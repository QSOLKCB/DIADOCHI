"""Test the launch policy without requiring a display, driver or Playwright."""
import sys
import unittest
from unittest.mock import Mock, patch

from renderer import launch, SWIFT


def fake_browser(name):
    browser = Mock(version='fixture')
    browser.new_page.return_value.evaluate.return_value = {
        'webgl2':bool(name), 'unmasked':bool(name), 'renderer':name
    }
    return browser


class RendererTests(unittest.TestCase):
    def run_mode(self, mode, *names):
        self.driver = Mock()
        self.browsers = [fake_browser(n) for n in names]
        self.driver.chromium.launch.side_effect = self.browsers
        with patch.object(sys, 'argv', ['browser.py', '--renderer', mode]), patch('builtins.print'):
            return launch(self.driver)

    def test_default_without_webgl_can_continue(self):
        self.run_mode('default', '')
        self.assertEqual(self.driver.chromium.launch.call_args.kwargs['args'], [])

    def test_fallback_retries_only_missing_context(self):
        self.run_mode('fallback', 'ANGLE GPU')
        self.driver.chromium.launch.assert_called_once()
        self.run_mode('fallback', '', 'ANGLE SwiftShader')
        calls = self.driver.chromium.launch.call_args_list
        self.assertEqual([call.kwargs['args'] for call in calls], [[], SWIFT])
        self.browsers[0].close.assert_called_once()
        for browser in self.browsers:
            browser.new_page.assert_called_once_with(offline=True)

    def test_fail_closed_on_unconfirmed_software_or_hardware(self):
        with self.assertRaises(SystemExit):
            self.run_mode('swiftshader','ANGLE GPU')
        for renderer in ('', 'unknown', 'ANGLE SwiftShader', 'llvmpipe'):
            with self.assertRaises(SystemExit):
                self.run_mode('hardware',renderer)
            self.assertFalse(self.driver.chromium.launch.call_args.kwargs['headless'])
            self.assertEqual(self.driver.chromium.launch.call_args.kwargs['args'], [])
