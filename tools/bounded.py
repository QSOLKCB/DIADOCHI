"""Adapted from blood-labs to run fixed Blood steps with bounded output."""
import os
import selectors
import signal
import subprocess
import time

FLAGS = ('build', '--offline', '--release', '--opt', '3', '--lto', 'full',
         '--target', 'wasm32-unknown', '--emit', 'cdylib')


def _start(step, cwd):
    # The installed compiler is resolved on the developer's trusted PATH.
    # No caller-supplied executable, compiler option or shell command.
    options = dict(stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                   stderr=subprocess.PIPE, cwd=cwd, shell=False,
                   start_new_session=True,
                   env=dict(os.environ, BLOOD_TOOLCHAIN='local',
                            BLOOD_THREADS='1', BLOOD_JOBS='1'))
    match step:
        case 'version':
            return subprocess.Popen(['blood', '--version'], **options)
        case 'check':
            return subprocess.Popen(['blood', 'check'], **options)
        case 'lint':
            return subprocess.Popen(['blood', 'lint'], **options)
        case 'test':
            return subprocess.Popen(['blood', 'test'], **options)
        case 'build':
            return subprocess.Popen(['blood', *FLAGS, '-o', 'nile.wasm'], **options)
        case _:
            raise ValueError('Unknown Blood step')


def _stop_group(process):
    # The leader may have exited with a descendant still holding a pipe.
    # Keep it unreaped until both signals have targeted the private group.
    try:
        os.killpg(process.pid, signal.SIGTERM)
        time.sleep(0.15)
        os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    process.wait()


def run_blood(step, *, cwd, timeout=150, limit=262144):
    deadline = time.monotonic() + timeout
    chunks = [bytearray(), bytearray()]
    with selectors.DefaultSelector() as pipes, _start(step, cwd) as process:
        try:
            for buffer, pipe in zip(chunks, (process.stdout, process.stderr)):
                pipes.register(pipe, selectors.EVENT_READ, buffer)
            while pipes.get_map():
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise TimeoutError('Blood timed out')
                for event, _ in pipes.select(remaining):
                    block = os.read(event.fd, 16384)
                    if not block:
                        pipes.unregister(event.fd)
                    elif len(event.data) + len(block) > limit:
                        raise ValueError('Blood output exceeded byte ceiling')
                    else:
                        event.data.extend(block)
            code = process.wait(timeout=max(0, deadline - time.monotonic()))
        except BaseException:
            _stop_group(process)
            raise
    out, err = (chunk.decode(errors='replace') for chunk in chunks)
    if code:
        raise RuntimeError((step, code, (err or out)[:1500]))
    return out + err
