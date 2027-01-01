"""Report the browser's WebGL2 probe separately from the game's SVG rendering."""
import argparse
import json
import os
import platform

SWIFT = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']


def launch(playwright):
    parser = argparse.ArgumentParser()
    parser.add_argument('--renderer', choices=['default', 'fallback', 'swiftshader', 'hardware'],
                        default='default')
    mode = parser.parse_args().renderer
    attempts = ['default', 'swiftshader'] if mode == 'fallback' else [mode]
    for attempt in attempts:
        args = SWIFT if attempt == 'swiftshader' else []
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                             headless=mode != 'hardware', args=args)
        page = browser.new_page(offline=True)
        probe = page.evaluate("""() => {
          const gl = document.createElement('canvas').getContext('webgl2')
          if (!gl) return {webgl2:false}
          const ext = gl.getExtension('WEBGL_debug_renderer_info')
          return {webgl2:true, renderer:gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
            vendor:gl.getParameter(ext ? ext.UNMASKED_VENDOR_WEBGL : gl.VENDOR), unmasked:!!ext}
        }""")
        page.close()
        renderer = probe.get('renderer','').lower()
        software = any(name in renderer for name in ('swiftshader','llvmpipe','softpipe','software','swrast','warp'))
        classification = 'unavailable' if not probe['webgl2'] else (
            'software' if software else 'unverified')
        print(json.dumps(dict(probe, chromium=browser.version, os=platform.platform(),
                              requested=attempt, extra_args=args, classification=classification,
                              purpose='functional only', game_renderer='SVG')))
        if mode == 'fallback' and attempt == 'default' and not probe['webgl2']:
            browser.close()
            continue
        if attempt == 'swiftshader' and 'swiftshader' not in renderer:
            browser.close()
            raise SystemExit('SwiftShader was requested but could not be confirmed')
        unknown = renderer.strip() in ('', 'unknown', 'masked', 'webgl', 'webgl renderer')
        if mode == 'hardware' and (software or not probe.get('unmasked') or unknown):
            browser.close()
            raise SystemExit('Hardware unavailable or masked. No hardware result.')
        return browser
