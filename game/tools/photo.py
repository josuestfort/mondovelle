import sys, json, base64, time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 1300, 'height': 900}); g.on('console', lambda m: print('  page:', m.text[:500]) if m.type == 'error' else None); g.on('pageerror', lambda e: print('  error:', str(e)[:900])); g.goto('http://127.0.0.1:8123/'); g.evaluate('window.ready')
    for name, stage, sec, o in json.load(open(sys.argv[1])):
        t = time.time(); r = g.evaluate('([a,b,c])=>photo(a,b,c)', [stage, sec, o]); open(f'/tmp/photo-{name}.png', 'wb').write(base64.b64decode(g.evaluate('window.last').split(',')[1])); print(name, f'{time.time() - t:.1f}s', r)
    b.close()
