"""Play the settlement and carry one levy through The Partition offline."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from renderer import launch

root = (Path(__file__).resolve().parents[1] / 'index.html').as_uri()
with sync_playwright() as p:
    browser = launch(p)
    for width in (1360,390,320):
        page = browser.new_page(offline=True, viewport={'width':width, 'height':850},
                                reduced_motion='reduce' if width < 600 else 'no-preference')
        page.set_default_timeout(5000)
        errors, requests = [], []
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.on('request',lambda request: requests.append(request.url))
        start = datetime(2027,1,1,tzinfo=timezone.utc)
        page.clock.install(time=start)
        page.clock.pause_at(start+timedelta(seconds=5))
        page.goto(root)
        loc = page.locator
        def check_width():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

        check_width()
        expect(loc('#issue')).to_be_disabled()
        loc('#history').click()
        expect(loc('#town-title')).to_be_visible()
        page.keyboard.press('Escape')
        loc('#plans button').nth(2).click()
        expect(loc('#food')).to_have_text('4 / 16')
        loc('#lots > g').nth(3).click()
        loc('#plans button').first.click()
        loc('#plus').click()
        expect(loc('#idle')).to_have_text('0 / 4')
        loc('#work').click()
        page.clock.fast_forward(20100)
        expect(loc('#cycle-label')).to_contain_text('4 / 12')
        expect(loc('#food')).to_have_text('12 / 16')
        loc('#work').click()
        page.clock.fast_forward(15000)
        expect(loc('#wood')).to_have_text('4')
        loc('#lots > g').nth(4).press('Enter')
        loc('#plans button').nth(3).click()
        loc('#plot').select_option('1')
        loc('#minus').click()
        loc('#plot').select_option('4')
        loc('#plus').click()
        loc('#speed').click()
        loc('#work').click()
        page.clock.fast_forward(5100)
        expect(loc('#troops')).to_have_text('3 / 3')
        loc('#town-save').click()
        draft = loc('#code').input_value()
        page.keyboard.press('Escape')
        expect(loc('#cycle-label')).to_contain_text('Paused')
        loc('#campaign-link').click()
        expect(loc('#advance')).to_be_disabled()
        loc('#polis-link').click()
        page.clock.fast_forward(50000)
        expect(loc('#cycle-label')).to_contain_text('7 / 12')
        loc('#town-reset').click()
        loc('#town-save').click()
        loc('#code').fill(draft)
        loc('#restore').click()
        expect(loc('#troops')).to_have_text('3 / 3')
        loc('#shipment').select_option('6')
        loc('#issue').click()
        expect(loc('#stock')).to_have_text('17')
        expect(loc('#supply')).to_contain_text('Town reserve 6')
        loc('#advance').click()
        expect(loc('#stock')).to_have_text('15')
        loc('#rewind').click()
        expect(loc('#stock')).to_have_text('17')
        loc('#save').click()
        saved = loc('#code').input_value()
        # This unprovisioned legacy route would run out of grain on march three.
        loc('#code').fill('{"scenario":"DIA-001","version":1,"orders":[1,2,3,4,0]}')
        loc('#restore').click()
        expect(loc('#message')).to_contain_text('Current orders kept')
        page.keyboard.press('Escape')
        expect(loc('#stock')).to_have_text('17')
        loc('#new').click()
        loc('#save').click()
        loc('#code').fill(saved)
        loc('#restore').click()
        expect(loc('#stock')).to_have_text('17')
        loc('#polis-link').click()
        expect(loc('#issue')).to_be_disabled()
        expect(loc('#town-reset')).to_be_disabled()
        expect(loc('#food')).to_have_text('6 / 16')
        loc('#return-army').click()
        for city in (1,2,3,4,0):
            loc('#target').select_option(str(city))
            loc('#advance').click()
        expect(loc('#objective')).to_have_text('The council agrees')
        expect(loc('#stock')).to_have_text('6')
        check_width()
        loc('#new').click()
        loc('#polis-link').click()
        loc('#work').click()
        page.clock.fast_forward(61000)
        expect(loc('#cycle-label')).to_contain_text('12 / 12')
        expect(loc('#work')).to_be_disabled()
        loc('#town-undo').click()
        expect(loc('#cycle-label')).to_contain_text('11 / 12')
        assert not errors,errors
        assert [u.split('#')[0] for u in requests] == [root],requests
        print(width,'px · construction, labour, clock, saves, dispatch, march, deadline')
        page.close()

    # Two tabs from the same starting point try to save different towns.
    context = browser.new_context(offline=True)
    context.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
    tabs = [context.new_page(), context.new_page()]
    for i,tab in enumerate(tabs):
        tab.goto(root)
        tab.locator('#plans button').nth(i).click()
        tab.locator('#town-save').click()
    for tab in tabs:
        tab.locator('#write').click()
    for tab in tabs:
        expect(tab.locator('#message')).not_to_be_empty()
    messages = [tab.locator('#message').text_content() for tab in tabs]
    assert sum('Saved in this browser' in msg for msg in messages) == 1, messages
    assert sum('different campaign' in msg for msg in messages) == 1, messages
    context.close()
    print('No-Web-Locks fallback preserves the first save')
    # One genuine elapsed-time run in addition to controlled clock tests.
    page = browser.new_page(offline=True)
    page.goto(root)
    page.locator('#work').click()
    expect(page.locator('#wood')).to_have_text('9',timeout=10000)
    page.locator('#history').click()
    expect(page.locator('#cycle-label')).to_contain_text('Paused')
    print('Real-time harvest and automatic pause OK')
    browser.close()
