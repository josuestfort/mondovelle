# Takes pictures of the whole game with its menus: python3 tools/ui.py prefix WxH[t] 'js' ['js' ...]. The drawing loop is stopped; frames are drawn one by one.
import sys, time
from playwright.sync_api import sync_playwright
size = sys.argv[2]; touch = size.endswith('t'); w, h = (int(x) for x in size.rstrip('t').split('x'))
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); c = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, device_scale_factor=1, locale='en-US'); g = c.new_page(); g.on('console', lambda m: print('  page:', m.text[:700]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); g.on('pageerror', lambda e: print('  error:', str(e)[:900])); g.goto('http://127.0.0.1:8123/'); t = time.time(); g.evaluate('window.ready'); g.evaluate("(app.stopLoop(), app.S.picture='fast', app.show.set(1), 1)"); print(f'ready {time.time() - t:.1f}s')
    for i, js in enumerate(sys.argv[3:]):
        t = time.time(); r = g.evaluate(js); g.wait_for_timeout(420); g.evaluate("app.show.frame(.001, 1, false)"); g.screenshot(path=f'{sys.argv[1]}-{i}.jpg', type='jpeg', quality=90); print(i, f'{time.time() - t:.1f}s', r)
    b.close()
