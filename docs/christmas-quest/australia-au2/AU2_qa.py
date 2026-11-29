from pathlib import Path
from playwright.sync_api import sync_playwright
import json, math, hashlib
P=Path(__file__).resolve().parent
SRC=P/'Beach_Lights_Pop_AU2.html'
results=[]
def check(name,condition,detail=None):
    results.append({'name':name,'pass':bool(condition),'detail':detail});print(name,bool(condition),detail or '',flush=True)
    if not condition:raise AssertionError(name)
def snap(p):return p.evaluate('au1Snapshot()')
def shot_choice(p,want='best',use_next=False,bank=False):
    # Read-only geometry oracle. Gameplay is performed by real UI input, never direct mutation.
    return p.evaluate('''({want,use_next,bank})=>{const s=au1Snapshot(),t=use_next?s.next:s.current;const options=[];for(let i=-49;i<=49;i++){const a=i*.025,p={x:360,y:613,vx:Math.sin(a)*760,vy:-Math.cos(a)*760};const h=step(p,3),cell=landing(h,p.x,p.y);if(bank&&p.vx*Math.sin(a)>=0)continue;if(want==='power'){if(h)options.push({a,n:connected(key(h.r,h.c),h.t).size,hit:h.t});continue}if(!cell)continue;const seen=new Set();for(const [r,c] of neighbors(...cell)){const k=key(r,c);if(board.get(k)?.t===t)for(const v of connected(k,t))seen.add(v)}const n=seen.size+1;if(want==='miss'?(n<3&&h&&h.t!==t):n>=3)options.push({a,n,hit:h?.t??null,cell})}return options.sort((a,b)=>b.n-a.n||Math.abs(a.a)-Math.abs(b.a))[0]??null}''',dict(want=want,use_next=use_next,bank=bank))
def launch(p,ch,touch=False):
    assert ch is not None,('no shot choice',snap(p))
    a=ch['a'];c=p.locator('#game');c.scroll_into_view_if_needed();rect=c.bounding_box();scale=min(rect['width']/720,rect['height']/680);x=rect['x']+(rect['width']-720*scale)/2+(360+math.tan(a)*80)*scale;y=rect['y']+(rect['height']-680*scale)/2+533*scale
    before=snap(p)['turn'];(p.touchscreen.tap if touch else p.mouse.click)(x,y);p.wait_for_function('(before)=>{const s=au1Snapshot();return !s.shot&&s.turn===before+1}',arg=before,timeout=5000);return snap(p)
def setup(p,mode='solo'):
    p.set_content(SRC.read_text());p.wait_for_function('typeof au1Snapshot === "function"');p.locator('#'+mode).click();p.locator('#action').click();return snap(p)
def answer(p,correct):
    s=snap(p);i=[[0,1,2,3],[2,0,1,3],[1,2,0,3]][s['round']][s['questionIndex']];p.locator('#answers button').nth(i if correct else (i+1)%4).click();return snap(p)
def good(p):
    ch=shot_choice(p)
    if ch is None and not snap(p)['swapped'] and shot_choice(p,use_next=True):p.locator('#swap').click();ch=shot_choice(p)
    return ch or shot_choice(p,'miss')
def main():
 with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1366,'height':900},reduced_motion='reduce');errors=[];requests=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('request',lambda r:requests.append(r.url));
    page.set_content(SRC.read_text());page.screenshot(path=str(P/'AU2_start.png'));check('Ready overlay, not charged, no quiz choices before start',snap(page)['phase']=='ready' and page.locator('#answers button').count()==0 and page.locator('#power').is_disabled());page.locator('#pair').click();page.locator('#action').click();s=snap(page);page.screenshot(path=str(P/'AU2_gameplay.png'));check('PAIR start and visible current and next colours',s['mode']=='pair' and s['current']!=s['next'] and page.locator('#currentName').inner_text() in ['AMBER','AQUA','CORAL','BLUE'] and page.locator('#nextName').inner_text() in ['AMBER','AQUA','CORAL','BLUE']);check('Four starting colours, distinct current and next swatches',len(set(b['t'] for b in s['board']))==4 and page.locator('#currentSwatch').get_attribute('style')!=page.locator('#nextSwatch').get_attribute('style'));check('PAIR A shoots / B explains','A shoots / B explains' in page.locator('#role').inner_text());
    before=snap(page);page.locator('#swap').click();s=snap(page);check('Swap preserves both colours and allowed only once per shot',s['current']==before['next'] and s['next']==before['current'] and page.locator('#swap').is_disabled());
    ch=shot_choice(page,'miss');before=snap(page);s=launch(page,ch);check('Non-clearing regular shot attaches actual colour and advances tide',s['misses']==before['misses']+1 and s['hits']==0 and len(s['board'])==len(before['board'])+1 and next(b for b in s['board'] if [b['r'],b['c']]==ch['cell'])['t']==before['current']);check('Next becomes current; PAIR swaps roles and allows next swap',s['current']==before['next'] and s['turn']==1 and 'B shoots / A explains' in page.locator('#role').inner_text() and not page.locator('#swap').is_disabled());
    before=s;s=answer(page,False);check('Wrong language answer: one tide point, no score or charge',s['misses']==before['misses']+1 and s['score']==before['score'] and not s['charged']);check('Wrong language answer reveals explanation and locks choices',all(page.locator('#answers button').nth(i).is_disabled() for i in range(4)) and 'Correct answer:' in page.locator('#quizFeedback').inner_text());
    page.locator('#pause').click();check('Pause blocks all shot and language actions',snap(page)['phase']=='pause' and page.locator('#swap').is_disabled() and page.locator('#power').is_disabled());page.locator('#action').click();check('Resume preserves board and queue',snap(page)['phase']=='play' and snap(page)['board']==s['board'] and snap(page)['current']==s['current']);
    page.locator('#reset').click();check('Reset clears score, quiz state, tide and charge',snap(page)['phase']=='ready' and snap(page)['score']==0 and snap(page)['misses']==0 and not snap(page)['charged'] and snap(page)['answered'] is None);page.locator('#solo').click();page.locator('#action').click();
    before=snap(page);s=answer(page,True);check('Correct answer charges exactly one Sunburst and adds 50 points',s['charged'] and s['score']==before['score']+50 and s['quizCorrect']==1);check('No multiple claims while charged',all(page.locator('#answers button').nth(i).is_disabled() for i in range(4)) and not page.locator('#power').is_disabled());page.locator('#power').click();s=snap(page);check('Special ball visibly selected, regular queue unchanged',s['armed'] and s['current']==before['current'] and s['next']==before['next'] and page.locator('#currentName').inner_text()=='SUNBURST');page.screenshot(path=str(P/'AU2_sunburst.png'));page.locator('#power').click();check('Cancel power preserves charge',snap(page)['charged'] and not snap(page)['armed']);page.locator('#power').click();s=launch(page,shot_choice(page,'power'));check('Real Sunburst shot clears connected group, spends charge once',s['hits']==1 and s['powerUsed']==1 and not s['charged'] and s['score']>before['score']+50 and s['current']==before['current'] and s['next']==before['next']);check('No next quiz after only one shot',s['questionIndex']==0 and s['answered'] is not None);s=launch(page,good(page));check('New question after two resolved shots',s['questionIndex']==1 and s['answered'] is None and not page.locator('#answers button').first.is_disabled());
    page.locator('#reset').click();page.locator('#action').click();
    for r in range(3):
        initial=snap(page);tries=0
        check('Round '+str(r+1)+' starts with '+str([6,7,8][r])+' rows',len(set(b['r'] for b in initial['board']))==[6,7,8][r])
        while snap(page)['phase']=='play' and tries<35:
            ch=good(page);prev=snap(page);s=launch(page,ch);tries+=1;print('round',r+1,'shot',tries,'groups',s['hits'],'score',s['score'],'phase',s['phase'],flush=True)
            if ch['n']>=3:assert s['hits']==prev['hits']+1,('expected connected clear',ch,s)
        s=snap(page);check('Round '+str(r+1)+' completes by ordinary coloured shots',s['phase']==('win' if r==2 else 'round'),{'score':s['score'],'shots':tries,'groups':s['hits']});check('No language bonus required in round '+str(r+1),s['quizCorrect']==0 and s['powerUsed']==0)
        check('Round '+str(r+1)+' requires more shots than AU1B',tries>[3,4,5][r],{'shots':tries,'old_shots':[3,4,5][r]})
        if r<2:page.locator('#action').click()
    page.screenshot(path=str(P/'AU2_victory.png'))
    page.locator('#action').click();page.locator('#action').click();page.locator('#game').press('x');check('Keyboard X swaps colours',snap(page)['swapped']);before=snap(page)['turn'];page.locator('#game').press('ArrowRight');page.locator('#game').press('Space');page.wait_for_function('(t)=>{const s=au1Snapshot();return s.turn===t+1&&!s.shot}',arg=before,timeout=5000);check('Keyboard aim and fire',snap(page)['turn']==before+1)
    page.locator('#reset').click();page.locator('#action').click();old=max(b['y'] for b in snap(page)['board']);s=snap(page)
    for _ in range(4):s=launch(page,shot_choice(page,'miss'))
    check('Tide lowers board after four non-clearing shots',s['offset']==1 and s['misses']==0 and max(b['y'] for b in s['board'])>old);check('No browser exceptions',not errors,errors);check('Zero external network requests',not requests,requests)
    phone=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,reduced_motion='reduce');setup(phone);phone.screenshot(path=str(P/'AU2_mobile.png'),full_page=True);check('Mobile no horizontal overflow',phone.evaluate('document.documentElement.scrollWidth <= innerWidth'));check('Mobile current colour readable before canvas',phone.locator('#currentName').bounding_box()['y']<phone.locator('#game').bounding_box()['y']);s=launch(phone,shot_choice(phone),touch=True);check('Mobile genuine touch clears matching group',s['hits']==1)
    p=browser.new_page(viewport={'width':1366,'height':768},reduced_motion='no-preference');errors2=[];p.on('pageerror',lambda e:errors2.append(str(e)));setup(p);p.locator('#full').click();p.wait_for_function('document.fullscreenElement !== null',timeout=4000);check('Fullscreen entry',p.evaluate('!!document.fullscreenElement'));p.locator('#full').click();p.wait_for_function('document.fullscreenElement === null',timeout=4000);check('Fullscreen exit',p.evaluate('!document.fullscreenElement'))
    ch=shot_choice(p,bank=True)
    if ch is None and shot_choice(p,use_next=True,bank=True):p.locator('#swap').click();ch=shot_choice(p,bank=True)
    check('Reachable bank shot with loaded colour',ch is not None,ch);s=launch(p,ch);check('Reflected bank shot clears a group with animations',s['hits']==1);check('Animations produce no JS exceptions',not errors2,errors2)
    browser.close()
try:main()
finally:
 (P/'AU2_QA_RESULTS.json').write_text(json.dumps({'prototype':'AU2','source_sha256':hashlib.sha256(SRC.read_bytes()).hexdigest(),'results':results,'passed':sum(x['pass'] for x in results),'total':len(results)},indent=2)+'\n')
