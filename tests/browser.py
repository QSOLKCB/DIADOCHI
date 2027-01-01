"""Optional integration check. Requires local Python Playwright and Chromium."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

url = (Path(__file__).resolve().parents[1] / 'index.html').as_uri()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'), headless=True,
                                args=['--disable-gpu'])
    print('Chromium', browser.version)
    for width in (1360, 390, 320):
        page = browser.new_page(offline=True, viewport={'width':width, 'height':830},
                                reduced_motion='reduce' if width < 600 else 'no-preference')
        errors, requests = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('request', lambda request: requests.append(request.url))
        page.goto(url)
        loc = page.locator
        def expect_screen(title, grain, silver, arrived):
            for key, value in [('title',title), ('grain',grain), ('silver',silver), ('arrived',arrived)]:
                expect(loc('#'+key)).to_have_text(str(value))
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        def march():
            loc('#march').click()
            expect(loc('#march')).to_be_enabled()
        buttons = loc('#choices button')
        expect_screen('The vanguard',56,6,0)
        loc('#history').click()
        expect(loc('dialog')).to_be_visible()
        page.keyboard.press('Escape')
        expect(loc('dialog')).not_to_be_visible()
        loc('#pins g').nth(1).click()
        expect(loc('#forecast')).to_contain_text('42 grain')
        march()
        expect_screen('Rising waters',42,1,1)
        expect(buttons.nth(0)).to_be_disabled()
        expect(buttons.nth(2)).to_be_disabled()
        expect(buttons.nth(1)).to_contain_text('0 silver')
        march()
        expect_screen('The rear guard',28,1,2)
        expect(buttons.nth(1)).to_be_disabled()
        march()
        expect_screen('Fort supplied',8,1,3)
        loc('#undo').click()
        expect_screen('The rear guard',28,1,2)
        loc('#reset').click()
        march()
        march()
        buttons.nth(2).click()
        expect(loc('#forecast')).to_contain_text('short by 8')
        march()
        expect_screen('Stranded',0,4,2)
        for _ in range(3):
            loc('#undo').click()
        expect_screen('The vanguard',56,6,0)
        for id in (2,1,2):
            buttons.nth(id).click()
            march()
        expect_screen('Fort supplied',2,1,3)
        march()
        expect_screen('The vanguard',56,6,0)
        assert requests == [url], requests
        assert not errors, errors
        print(width, 'px · win, loss, undo, restart, notes, no network')
        page.close()
    page = browser.new_page(offline=True)
    # A future scenario name may contain markup-like text. Keep it literal.
    label = '<i>North</i> & ferry'
    html = (Path(__file__).resolve().parents[1] / 'index.html').read_text(encoding='utf8')
    page.set_content(html.replace("name:'North ferry'", "name:'" + label + "'"))
    first = page.locator('#choices strong').first
    expect(first).to_have_text(label)
    expect(first.locator('*')).to_have_count(0)
    print('Route label rendered as plain text')
    page.close()
    page = browser.new_page(offline=True)
    page.add_init_script('window.WebAssembly = undefined')
    page.goto(url)
    expect(page.locator('#title')).to_have_text('Orders unavailable')
    expect(page.locator('#march')).to_be_disabled()
    print('Missing WASM stops orders')
    browser.close()
