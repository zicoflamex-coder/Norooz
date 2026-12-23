import json, sys, urllib.request
from playwright.sync_api import sync_playwright
B='http://localhost:8765'
def setnow(iso): urllib.request.urlopen(urllib.request.Request(B+'/__mock/now', data=json.dumps({'iso':iso}).encode(), method='POST'))
res=[]
def ok(name, cond, extra=''):
    res.append((name, bool(cond))); print(('PASS' if cond else 'FAIL'), name, extra)
urllib.request.urlopen(B+'/__mock/reset'); setnow('2026-12-21T10:00:00Z')
SECRET_NAMED='آرزو می‌کنم امسال پر از سلامتی و شادی باشد سارا'
SECRET_ANON='یک نامه‌ی ناشناس و محرمانه برای تحویل سال'
with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(viewport={'width':1100,'height':900}, locale='fa-IR'); pg=ctx.new_page()
    errs=[]; reqs=[]; bodies=[]
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts.g' not in m.text and 'ERR_' not in m.text and 'Failed to load resource' not in m.text else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
    pg.on('request', lambda r: reqs.append(r.url))
    def onresp(r):
        if '/rest/v1/rpc/' in r.url:
            try: bodies.append((r.url.split('/')[-1], r.text()))
            except Exception: pass
    pg.on('response', onresp)
    pg.goto(B+'/'); pg.wait_for_selector('.hero-title')
    ok('home renders', pg.locator('.tree-svg').count()==1 and pg.locator('.cd-cell').count()==4)
    ok('no duplicated ids', pg.evaluate("()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size}"))
    # ---- create tree
    pg.click('#navCreate'); pg.wait_for_selector('dialog[open] #c-title')
    pg.fill('#c-title','درخت آرزوهای سارا'); pg.fill('#c-slug','Sara Tree'); 
    ok('slug sanitized', pg.input_value('#c-slug')=='sara-tree')
    pg.locator('#c-slug-state:has-text("آزاد")').wait_for()
    ok('slug availability shown', True)
    pg.fill('#c-desc','به درخت من خوش آمدی'); pg.check('input[name=theme][value=firuzeh]', force=True)
    pg.click('dialog[open] button[type=submit]'); pg.wait_for_selector('.success')
    ok('success screen', pg.locator('.success .link-input').first.input_value().endswith('?t=sara-tree'))
    tok=pg.locator('.success input[type=password]').input_value(); ok('owner token shown (48 hex)', len(tok)==48)
    ok('token in localStorage', pg.evaluate("()=>localStorage.getItem('norooz_owner_sara-tree')")==tok)
    pg.wait_for_timeout(3000); pg.screenshot(path='/tmp/success.png', full_page=True)
    # slug taken
    pg.goto(B+'/'); pg.click('#navCreate'); pg.fill('#c-title','دیگری'); pg.fill('#c-slug','sara-tree')
    pg.locator('#c-slug-state:has-text("گرفته")').wait_for(); ok('taken slug detected', True)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    # ---- tree page, send wishes
    pg.goto(B+'/?t=sara-tree'); pg.wait_for_selector('.tp-title')
    ok('tree title', pg.inner_text('.tp-title')=='درخت آرزوهای سارا'); ok('empty state text', 'هنوز گویی ندارد' in pg.inner_text('.empty-note'))
    ok('owner chip', pg.locator('.chip--owner').count()==1)
    pg.click('.cta-row .btn--primary'); pg.wait_for_selector('dialog[open] #w-msg')
    pg.check('#w-anon'); ok('anon disables name', pg.is_disabled('#w-name')); pg.uncheck('#w-anon'); ok('name re-enabled', pg.is_enabled('#w-name'))
    pg.fill('#w-name','سارا'); pg.fill('#w-msg',SECRET_NAMED); ok('counter live', pg.inner_text('#w-count').endswith('از ۵۰۰') and '۴۷' in pg.inner_text('#w-count'), pg.inner_text('#w-count'))
    pg.click('dialog[open] button[type=submit]'); pg.wait_for_selector('.sent'); ok('named wish sent', True)
    pg.click('.sent button'); pg.wait_for_timeout(1700)
    ok('ornament added', pg.locator('.orn[role=button]').count()==1); ok('count updated', '۱ گوی' in pg.inner_text('.chip'))
    pg.screenshot(path='/tmp/tree1.png')
    # validation + link spam
    pg.click('.cta-row .btn--primary'); pg.wait_for_selector('dialog[open] #w-msg'); pg.fill('#w-msg','ab'); pg.click('dialog[open] button[type=submit]')
    ok('short message rejected', 'دست‌کم' in pg.inner_text('dialog[open] .form-error'))
    pg.check('#w-anon'); pg.fill('#w-msg','سلام به سایت http://spam.example.com بروید'); pg.click('dialog[open] button[type=submit]'); pg.wait_for_timeout(500)
    ok('link rejected', 'پیوند' in pg.inner_text('dialog[open] .form-error'))
    pg.fill('#w-msg',SECRET_ANON); pg.click('dialog[open] button[type=submit]'); pg.wait_for_selector('.sent'); pg.click('.sent button'); pg.wait_for_timeout(1500)
    ok('anon wish sent', '۲ گوی' in pg.inner_text('.chip'))
    # ---- locked behaviour
    pg.reload(); pg.wait_for_selector('.orn[role=button]'); pg.wait_for_timeout(500)
    pg.locator('.orn[role=button]').first.click(force=True); pg.wait_for_selector('dialog[open] .locked')
    html=pg.content(); ok('locked dialog shows no message text', SECRET_NAMED not in html and SECRET_ANON not in html and 'dialog[open]' )
    ok('locked dialog has countdown', pg.locator('dialog[open] .cd-cell').count()==4); pg.screenshot(path='/tmp/locked.png'); pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    ornb=[b for f,b in bodies if f=='get_ornaments'][-1]; ok('ornament payload has no text/sender', 'message' not in ornb and 'sender' not in ornb)
    ok('no get_wishes before unlock', not any(f=='get_wishes' for f,_ in bodies))
    ok('app only used RPC endpoints', all('/rest/v1/rpc/' in u for u in reqs if '/rest/v1/' in u))
    r=pg.evaluate("async()=>{const r=await fetch('/rest/v1/rpc/get_wishes',{method:'POST',body:JSON.stringify({p_slug:'sara-tree'})});return [r.status,await r.text()]}")
    ok('direct get_wishes RPC refused while locked', r[0]==400 and 'NRZ_LOCKED' in r[1] and SECRET_ANON not in r[1], str(r))
    r=pg.evaluate("async()=>{const r=await fetch('/rest/v1/wishes?select=*');return r.status}"); ok('direct table read denied (mock mirrors revoke)', r==401)
    # rate limit (4 per tree / 10 min)
    for i in range(3):
        pg.click('.cta-row .btn--primary'); pg.wait_for_selector('dialog[open] #w-msg'); pg.check('#w-anon'); pg.fill('#w-msg', f'نامه شماره {i} برای آزمایش'); pg.click('dialog[open] button[type=submit]')
        try:
            pg.wait_for_selector('.sent', timeout=2500); pg.click('.sent button'); pg.wait_for_timeout(1400)
        except Exception: break
    ok('rate limit message shown', 'صبر' in pg.inner_text('dialog[open] .form-error'), pg.inner_text('dialog[open] .form-error')); pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    # honeypot (direct)
    r=pg.evaluate("async()=>{const r=await fetch('/rest/v1/rpc/send_wish',{method:'POST',body:JSON.stringify({p_slug:'sara-tree',p_sender_name:'x',p_message:'hello bot message',p_anonymous:true,p_hp:'bot'})});return await r.text()}"); ok('honeypot rejected', 'NRZ_SPAM' in r)
    # ---- owner manage
    pg.click('text=مدیریت درخت'); pg.wait_for_selector('dialog[open] #m-title'); pg.fill('#m-title','درخت سارا و دوستان'); pg.click('dialog[open] button[type=submit]'); pg.wait_for_timeout(800)
    ok('owner update works', pg.inner_text('.tp-title')=='درخت سارا و دوستان')
    # wrong token
    pg.evaluate("()=>localStorage.setItem('norooz_owner_sara-tree','0'.repeat(48))"); pg.reload(); pg.wait_for_selector('.tp-title'); pg.click('text=مدیریت درخت'); pg.fill('#m-title','هک شده'); pg.click('dialog[open] button[type=submit]'); pg.wait_for_timeout(600)
    ok('wrong token refused', 'معتبر نیست' in pg.inner_text('dialog[open] .form-error')); pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    pg.evaluate("(t)=>localStorage.setItem('norooz_owner_sara-tree',t)", tok)
    # ---- unlock live crossing
    setnow('2027-03-20T20:24:38Z'); pg.reload(); pg.wait_for_selector('.cd-cell')
    pg.wait_for_selector('dialog.reveal[open]', timeout=12000); ok('celebration appears at unlock', True); pg.wait_for_timeout(2600); pg.screenshot(path='/tmp/reveal.png')
    pg.click('dialog.reveal .btn'); pg.wait_for_selector('.reader .paper', timeout=5000); pg.wait_for_timeout(1800)
    txt=pg.inner_text('.reader .letter-body'); ok('letters readable after unlock', len(txt)>3, txt[:30]); pg.screenshot(path='/tmp/reader.png')
    seen=set()
    for i in range(6):
        seen.add(pg.inner_text('.reader .letter-body')+'|'+pg.inner_text('.reader .letter-sign'))
        if pg.is_disabled('.reader-nav .btn:last-child'): break
        pg.click('.reader-nav .btn:last-child'); pg.wait_for_timeout(450)
    allt=' '.join(seen); ok('named sender shown', 'از طرف سارا' in allt and SECRET_NAMED in allt); ok('anonymous stays anonymous', 'ناشناس' in allt and SECRET_ANON in allt)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    ok('send closed after unlock', pg.locator('.cta-row .btn--primary').inner_text()=='خواندن نامه‌ها')
    r=pg.evaluate("async()=>{const r=await fetch('/rest/v1/rpc/send_wish',{method:'POST',body:JSON.stringify({p_slug:'sara-tree',p_sender_name:'x',p_message:'late message here',p_anonymous:true})});return await r.text()}"); ok('server refuses wishes after unlock', 'NRZ_CLOSED' in r)
    # ---- error states
    pg.goto(B+'/?t=no-such-tree'); pg.wait_for_selector('.state-box'); ok('invalid tree state', 'پیدا نشد' in pg.inner_text('.state-box'))
    pg.route('**/rest/v1/rpc/get_tree', lambda r: r.abort()); pg.goto(B+'/?t=sara-tree'); pg.wait_for_selector('.state-box'); ok('network error state', 'اتصال' in pg.inner_text('.state-box') and pg.locator('.state-box .btn').count()==1)
    pg.unroute('**/rest/v1/rpc/get_tree')
    # delete
    setnow('2026-12-21T10:00:00Z'); pg.goto(B+'/?t=sara-tree'); pg.wait_for_selector('.tp-title'); pg.click('text=مدیریت درخت'); pg.click('text=حذف درخت…'); pg.click('text=بله، برای همیشه حذف شود'); pg.wait_for_selector('.hero-title'); 
    pg.goto(B+'/?t=sara-tree'); pg.wait_for_selector('.state-box'); ok('delete works', 'پیدا نشد' in pg.inner_text('.state-box'))
    ok('no console errors', not errs, str(errs))
    br.close()
print(sum(1 for _,c in res if c),'/',len(res),'passed')
sys.exit(0 if all(c for _,c in res) else 1)
