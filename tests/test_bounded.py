"""Exercise compiler dispatch without requiring a Blood installation."""
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

from tools.bounded import FLAGS, run_blood


class CompilerTests(unittest.TestCase):
    def test_only_known_steps_launch(self):
        with patch('tools.bounded.subprocess.Popen') as launch:
            for value in ('blood', 'check --extra', 'build; test', ['blood', 'check']):
                with self.assertRaises(ValueError):
                    run_blood(value, cwd='.')
            launch.assert_not_called()

    def test_exact_commands(self):
        with tempfile.TemporaryDirectory() as temp:
            compiler = Path(temp) / 'blood'
            compiler.write_text(f'#!{sys.executable}\nimport sys\nprint(*sys.argv[1:])\n')
            compiler.chmod(0o700)
            with patch.dict(os.environ, PATH=temp):
                for step, expected in [('version', '--version'), ('check', 'check'),
                                       ('lint', 'lint'), ('test', 'test'),
                                       ('build', ' '.join((*FLAGS, '-o', 'nile.wasm')))]:
                    self.assertEqual(run_blood(step, cwd=temp).strip(), expected)

    def test_cleanup_after_leader_exits(self):
        # A compiler child inherits both pipes and ignores the first signal.
        # The lock proves it is no longer running even when PID 1 reaps slowly.
        import fcntl
        import time
        with tempfile.TemporaryDirectory() as temp:
            compiler = Path(temp) / 'blood'
            compiler.write_text(f'#!{sys.executable}\n' + """
import fcntl, os, signal, sys, time
if os.fork():
    os._exit(0)
signal.signal(signal.SIGTERM, signal.SIG_IGN)
with open('active', 'w') as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    if sys.argv[1] == 'check':
        print('x' * 512, file=sys.stderr, flush=True)
    time.sleep(5)
""")
            compiler.chmod(0o700)
            with patch.dict(os.environ, PATH=temp):
                for step, error in [('check', ValueError), ('test', TimeoutError)]:
                    with self.assertRaises(error):
                        run_blood(step, cwd=temp, timeout=1, limit=64)
                    active = Path(temp) / 'active'
                    with active.open() as lock:
                        deadline = time.monotonic() + 1
                        while True:
                            try:
                                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                                break
                            except BlockingIOError:
                                if time.monotonic() >= deadline:
                                    self.fail('compiler child survived cancellation')
                                time.sleep(0.01)
                    active.unlink()
