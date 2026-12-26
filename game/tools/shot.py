# Takes pictures of the trial pages: python3 tools/shot.py out-prefix 'js expression' ['js expression' ...]
import sys, time, base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 1200, 'height': 675}); g.on('console', lambda m: print('  page:', m.text[:900]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); g.on('pageerror', lambda e: print('  error:', str(e)[:900])); g.goto('http://127.0.0.1:8123/'); t = time.time(); g.wait_for_function('window.ready', timeout=60000); g.evaluate('window.ready'); print(f'ready {time.time() - t:.1f}s')
    for i, js in enumerate(sys.argv[2:]):
        t = time.time(); r = g.evaluate(js); d = g.evaluate("window.last || document.getElementById('c').toDataURL('image/jpeg', .92)"); open(f'{sys.argv[1]}-{i}.jpg', 'wb').write(base64.b64decode(d.split(',')[1])); print(i, f'{time.time() - t:.1f}s', r)
    b.close()
