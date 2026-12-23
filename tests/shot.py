import sys, json
from playwright.sync_api import sync_playwright
url = sys.argv[1]; out = sys.argv[2]; w = int(sys.argv[3]) if len(sys.argv)>3 else 1280; hgt = int(sys.argv[4]) if len(sys.argv)>4 else 900
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':w,'height':hgt})
    errs=[]
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
    pg.goto(url); pg.wait_for_timeout(2500)
    pg.screenshot(path=out, full_page=('full' in sys.argv))
    print(json.dumps([e for e in errs if 'fonts.g' not in e and 'ERR_' not in e and 'Failed to load resource' not in e], ensure_ascii=False))
    b.close()
