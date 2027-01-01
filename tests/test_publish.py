"""Check cancellation before publication and rollback after a racing edit."""
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

from tools import build


class PublicationTests(unittest.TestCase):
    def test_changed_sources_preserve_previous_generation(self):
        with tempfile.TemporaryDirectory() as td, patch.object(build, 'ROOT', Path(td)):
            binary = Path(td) / 'nile.wasm'
            html = Path(td) / 'index.html'
            binary.write_bytes(b'original')
            outputs = {binary:b'changed', html:b'new'}
            for checks in ([SystemExit()], [None, SystemExit()]):
                with self.assertRaises(SystemExit):
                    build.publish(outputs, Mock(side_effect=checks))
                self.assertEqual(binary.read_bytes(), b'original')
                self.assertFalse(html.exists())
            build.publish(outputs, lambda: None)
            self.assertEqual(binary.read_bytes(), b'changed')
            self.assertEqual(html.read_bytes(), b'new')
