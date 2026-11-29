from pathlib import Path
from playwright.sync_api import sync_playwright
import json, math, time
P=Path(__file__).resolve().parent; url=(P/'Beach_Lights_Pop_AU1.html').as_uri()
R=23; SX=360; SY=613; TOP=64; DX=49; DY=42.4; LEFT=92; RIGHT=628
results=[]
def check(name,condition,detail=None):
    results.append(dict(name=name,pass_=bool(condition),detail=detail)); print(name, bool(condition),detail or '',flush=True)
    if not condition: raise AssertionError(name)
def snapshot(page): return page.evaluate('au1Snapshot()')
def shot_choice(state,wrong=False):
    board=state['board']; target=state['target']; offset=state['offset']; occ={(b['r'],b['c']):b for b in board}
    def cols(r): return 10 if (r+offset)%2 else 11
    def xy(r,c): return (SX+(c-(cols(r)-1)/2)*DX,TOP+r*DY)
    def near(r,c):
        x,y=xy(r,c)
        return [(rr,cc) for rr in range(max(0,r-1),r+2) for cc in range(max(0,c-2),min(cols(rr),c+3)) if 1<math.dist((x,y),xy(rr,cc))<DX+1]
    def predict(a):
        x,y=SX,SY; vx,vy=math.sin(a)*760,-math.cos(a)*760; hit=None
        for _ in range(600):
            x+=vx*.005;y+=vy*.005
            if x<LEFT:x=2*LEFT-x;vx=abs(vx)
            if x>RIGHT:x=2*RIGHT-x;vx=-abs(vx)
            d=2*R
            for b in board:
                dd=math.hypot(x-b['x'],y-b['y'])
                if dd<d:d=dd;hit=b
            if hit or y<=TOP:break
        if not hit:return None
        cand=[p for p in near(hit['r'],hit['c']) if p not in occ]
        if not cand:return None
        k=min(cand,key=lambda p:math.dist(xy(*p),(x,y)))
        if wrong:return (1 if hit['t']!=target else -100, a)
        if hit['t']!=target:return (-100,a)
        seen={k};q=[k]
        while q:
            for p in near(*q.pop()):
                if p not in seen and p in occ and occ[p]['t']==target:seen.add(p);q.append(p)
        return (len(seen),a)
    choices=[v for i in range(-120,121) if (v:=predict(i/100)) and v[0]>0]
    return max(choices,key=lambda v:(v[0],-abs(v[1]))) if choices else None
def shoot(page,wrong=False):
    s=snapshot(page); ch=shot_choice(s,wrong); assert ch is not None, ('no valid shot',s)
    a=ch[1]; cv=page.locator('#game'); rect=cv.bounding_box(); scale=min(rect['width']/720,rect['height']/680); px=rect['x']+(rect['width']-720*scale)/2+(SX+math.tan(a)*80)*scale; py=rect['y']+(rect['height']-680*scale)/2+(SY-80)*scale
    page.mouse.click(px,py); page.wait_for_function('!au1Snapshot().shot',timeout=4000); return snapshot(page)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']); page=browser.new_page(viewport={'width':1366,'height':900},reduced_motion='reduce'); errors=[]; requests=[]; page.on('pageerror',lambda e: errors.append(str(e))); page.on('request',lambda r:requests.append(r.url)); page.set_content((P/'Beach_Lights_Pop_AU1.html').read_text()); page.wait_for_function('typeof au1Snapshot === "function"'); page.screenshot(path=str(P/'AU1_start.png'));check('Ready and six vocabulary types available',snapshot(page)['phase']=='ready' and len(set(b['t'] for b in snapshot(page)['board']))==6)
    page.locator('#pair').click();page.locator('#action').click();check('PAIR start',snapshot(page)['mode']=='pair' and snapshot(page)['phase']=='play');page.screenshot(path=str(P/'AU1_gameplay.png'));check('PAIR initial role', 'A shoots' in page.locator('#role').inner_text());s=shoot(page,wrong=True);check('Wrong answer: no clear, pressure increases, roles alternate',s['hits']==0 and s['misses']==1 and s['turn']==1 and 'B shoots' in page.locator('#role').inner_text());page.locator('#pause').click();check('Pause',snapshot(page)['phase']=='pause');page.locator('#action').click();check('Resume',snapshot(page)['phase']=='play');page.locator('#reset').click();check('Reset returns to start',snapshot(page)['phase']=='ready' and snapshot(page)['score']==0)
    page.locator('#solo').click();page.locator('#action').click();check('SOLO start',snapshot(page)['mode']=='solo');
    # True pointer-driven run across all three rounds; oracle chooses aim, never mutates state.
    for r in range(3):
        tries=0
        while snapshot(page)['phase']=='play' and tries<22:
            before=snapshot(page);s=shoot(page);tries+=1;print('round',r+1,'shot',tries,'groups',s['hits'],'score',s['score'],'phase',s['phase'],flush=True)
        s=snapshot(page);check('Round '+str(r+1)+' completes by pointer-driven gameplay',s['phase']==('win' if r==2 else 'round'),{'score':s['score'],'shots':tries,'groups':s['hits']});
        if r<2:page.locator('#action').click()
    page.screenshot(path=str(P/'AU1_victory.png'));page.locator('#action').click();page.locator('#action').click();page.locator('#game').press('ArrowRight');page.locator('#game').press('Space');page.wait_for_function('!au1Snapshot().shot && au1Snapshot().turn===1',timeout=4000);check('Keyboard aim and fire',snapshot(page)['turn']==1);page.locator('#reset').click();page.locator('#action').click();forbidden_start=max(b['y'] for b in snapshot(page)['board']);
    for i in range(4): shoot(page,wrong=True)
    s=snapshot(page);check('Tide advances after four incorrect shots',s['offset']==1 and s['misses']==0 and max(b['y'] for b in s['board'])>forbidden_start);check('No browser exceptions',not errors,errors);check('No external network requests',not requests,requests)
    phone=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,reduced_motion='reduce');phone.set_content((P/'Beach_Lights_Pop_AU1.html').read_text());phone.locator('#action').tap();phone.screenshot(path=str(P/'AU1_mobile.png'),full_page=True);check('Mobile viewport no horizontal overflow',phone.evaluate('document.documentElement.scrollWidth <= innerWidth'));cv=phone.locator('#game');rect=cv.bounding_box();s=snapshot(phone);ch=shot_choice(s);a=ch[1];scale=min(rect['width']/720,rect['height']/680);phone.touchscreen.tap(rect['x']+(rect['width']-720*scale)/2+(SX+math.tan(a)*80)*scale,rect['y']+(rect['height']-680*scale)/2+(SY-80)*scale);phone.wait_for_function('!au1Snapshot().shot && au1Snapshot().turn===1',timeout=4000);check('Mobile touch shot resolved',snapshot(phone)['hits']==1);browser.close()
(P/'QA_RESULTS.json').write_text(json.dumps({'prototype':'AU1','results':results},indent=2)+'\n')


from pathlib import Path
from playwright.sync_api import sync_playwright
import json, math
P=Path(__file__).resolve().parent
results=[]
def check(name,condition,detail=None):
    results.append(dict(name=name,pass_=bool(condition),detail=detail));print(name, bool(condition),detail or '',flush=True);assert condition,name
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1366,'height':768},reduced_motion='no-preference');errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.set_content((P/'Beach_Lights_Pop_AU1.html').read_text());page.locator('#action').click();page.locator('#full').click();page.wait_for_function('document.fullscreenElement !== null',timeout=4000);check('Fullscreen entry',page.evaluate('!!document.fullscreenElement'));page.locator('#full').click();page.wait_for_function('document.fullscreenElement === null',timeout=4000);check('Fullscreen exit',page.evaluate('!document.fullscreenElement'))
    a=page.evaluate('''() => {const t=au1Snapshot().target; for(let i=-49;i<=49;i++){const a=i*.025,p={x:360,y:613,vx:Math.sin(a)*760,vy:-Math.cos(a)*760};const h=step(p,3);if(h&&h.t===t&&p.vx*Math.sin(a)<0&&landing(h,p.x,p.y)&&connected(key(h.r,h.c),h.t).size>=2)return a}return null}''');check('Reachable bank shot exists',a is not None,{'angle':a});r=page.locator('#game').bounding_box();scale=min(r['width']/720,r['height']/680);page.mouse.click(r['x']+(r['width']-720*scale)/2+(360+math.tan(a)*80)*scale,r['y']+(r['height']-680*scale)/2+533*scale);page.wait_for_function('!au1Snapshot().shot && au1Snapshot().turn===1',timeout=4000);check('Bank shot cleared a group with animations enabled',page.evaluate('au1Snapshot().hits')==1);check('Animation mode no browser errors',not errors,errors);browser.close()
(P/'QA_EXTRA.json').write_text(json.dumps({'prototype':'AU1','results':results},indent=2)+'\n')
