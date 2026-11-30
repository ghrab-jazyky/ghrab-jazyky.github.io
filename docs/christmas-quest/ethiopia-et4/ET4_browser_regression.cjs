'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const {chromium,webkit}=require('playwright');
const source=path.join(__dirname,'ET_The_Lost_Calendar_ET4.html'),html=fs.readFileSync(source,'utf8'),out=path.resolve('cq-et4-1-evidence'),engine=process.env.CQ_ENGINE||'chromium';
fs.mkdirSync(out,{recursive:true});fs.copyFileSync(source,path.join(out,path.basename(source)));
const bank=JSON.parse(fs.readFileSync(path.join(__dirname,'ET4_CONTENT.json'),'utf8')),lex=JSON.parse(fs.readFileSync(path.join(__dirname,'ET4_UI.json'),'utf8'));
const lang=process.env.CQ_LANG||'en',level={en:'B1',es:'A1',de:'C2',fr:'B2'}[lang],pairMode=lang==='fr'||lang==='de';
assert.ok(bank.languages.includes(lang));
const tr=s=>lex[lang]?.[s]||s,ready=tr('Ready'),step3={en:'3 steps',es:'3 pasos',de:'3 Schritte',fr:'3 pas'}[lang];
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),b64=x=>crypto.createHash('sha256').update(x).digest('base64'),checks=[],errors=[],csp=[],requests=[],screens=[],rounds=[];
function check(n,v){assert.ok(v,n);checks.push(n)}
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1],css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
const cfg=JSON.parse(script.match(/const LEVELS=(.*);/)[1]);
const staticScope={};vm.runInNewContext(script.slice(0,script.indexOf('(function game(){'))+'\nthis.levels=LEVELS;this.layout=layout;',staticScope);
const dirs=[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']];
const key=(x,y)=>x+','+y;
function closure(z,i){let grid=staticScope.layout(z,i).map(r=>Array.from(r)),cleared=0,seen,q,changed=true;while(changed){changed=false;q=[z.start];seen=new Set([z.start.join(',')]);for(let j=0;j<q.length;j++)for(let [dx,dy] of dirs){let x=q[j][0]+dx,y=q[j][1]+dy,k=key(x,y);if(grid[y]?.[x]==='.'&&!seen.has(k)){seen.add(k);q.push([x,y])}}for(let [x,y] of q)for(let [dx,dy] of dirs)for(let k=1;k<=2;k++){let X=x+k*dx,Y=y+k*dy,v=grid[Y]?.[X];if(!v||v==='#')break;if(v==='M'){grid[Y][X]='.';cleared++;changed=true;break}}}return {cleared,seen}}
check('exact source identity',sha(html)==='b29db542233ac88e7aec964b8ef3c084b475b7a96f91058b63e48c7f93b61e78');
check('exact script and CSS hashes',html.includes('sha256-'+b64(script))&&html.includes('sha256-'+b64(css)));
check('strict offline CSP',html.includes("connect-src 'none'")&&!html.includes("'unsafe-inline'")&&!html.includes("'unsafe-eval'"));
const variants=Object.values(bank.variants).flatMap(x=>Object.values(x));
check('24 level-specific records, 48 variants',variants.length===24&&bank.modes.length===2);
check('72 unique route clues',new Set(variants.flatMap(v=>v.clues)).size===72);
check('72 unique cultural texts',new Set(variants.flatMap(v=>v.culture)).size===72);
check('24 unique PAIR mediation prompts',new Set(variants.map(v=>v.pair)).size===24);
check('24 unique optional reflection prompts',new Set(variants.map(v=>v.reflection)).size===24&&variants.every(v=>typeof v.reflection==='string'&&v.reflection.length>20));
check('complete fields for each level',bank.languages.every(l=>bank.levels.every(v=>{const r=bank.variants[l][v];return r.clues.length===3&&r.culture.length===3&&[...r.clues,...r.culture,r.pair].every(x=>typeof x==='string'&&x.trim().length>20)})));
const baseline=fs.readFileSync(path.join(__dirname,'../ethiopia-et2/ET_The_Lost_Calendar_ET2.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const same=(start,end)=>{let a=baseline.indexOf(start),b=script.indexOf(start);return a>=0&&b>=0&&baseline.slice(a,baseline.indexOf(end,a))===script.slice(b,script.indexOf(end,b))};
check('level and map definitions byte-identical',same('const LEVELS=','(function game(){'));
check('simulation, scoring, enemies and controls byte-identical',same('function burst(','function floor(')&&same('function frame(t)','$(\'overlay\').onkeydown='));
check('original EN/B1 route preserved',bank.variants.en.B1.clues.every((x,j)=>x===cfg[j].clue));
check('three distinct sizes and progressive content',cfg.map(x=>x.w+'x'+x.h).join(',')==='15x11,17x13,19x13'&&cfg.map(x=>x.pieces.length).join(',')==='3,4,5'&&cfg.map(x=>x.enemies.length).join(',')==='2,4,5');
for(let i=0;i<3;i++){let z=cfg[i],c=closure(z,i);check('all seals and fragments reachable by standard pulse in area '+(i+1),c.cleared===z.pieces.length+z.seals.length&&[z.exit,...z.pieces,...z.items].every(a=>c.seen.has(a.slice(0,2).join(','))))}
const server=http.createServer((req,res)=>{if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)}else if(req.url==='/favicon.ico'){res.writeHead(204);res.end()}else{res.writeHead(404);res.end()}});
let origin;
async function pageOf(browser,opts){let p=await browser.newPage(opts);p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(!r.url().startsWith(origin+'/')||!['/','/favicon.ico'].includes(new URL(r.url()).pathname))requests.push(r.url())});p.on('console',m=>{if(/Content Security Policy|violat.*policy/i.test(m.text()))csp.push({type:'console',message:m.text()})});await p.addInitScript(()=>{window.__etCsp=[];document.addEventListener('securitypolicyviolation',e=>window.__etCsp.push({directive:e.violatedDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,sample:e.sample}))});await p.goto(origin+'/');await p.locator('#soloChoice').waitFor();return p}
// WebKit screenshot preparation injects an inline stylesheet. Never disable CSP
// or suppress its events; exercise the complete strict gameplay run without captures.
async function shot(p,n){if(engine==='webkit')return;await p.screenshot({path:path.join(out,engine+'-'+n+'.png'),fullPage:true,animations:'allow',caret:'initial'});screens.push(n)}
async function close(p){csp.push(...await p.evaluate(()=>window.__etCsp||[]));await p.close()}
async function state(p){return p.locator('#board').evaluate(c=>({pos:c.dataset.player.split(',').map(Number),grid:c.dataset.grid.split('/').map(r=>r.split('')),round:Number(c.dataset.round),foes:c.dataset.foes,phase:document.body.dataset.phase,count:Number(document.querySelector('#count').textContent.split('/')[0]),fuse:document.querySelector('#fuse').textContent,score:Number(document.querySelector('#score').textContent),hp:document.querySelector('#hearts').getAttribute('aria-label')}))}
function pathTo(grid,from,to,allowMist=false,avoid=null){let q=[{x:from[0],y:from[1],path:[]}],seen=new Set([from.join(',')]);for(let i=0;i<q.length;i++){let a=q[i];if(a.x===to[0]&&a.y===to[1])return a.path;for(let [dx,dy,k] of dirs){let x=a.x+dx,y=a.y+dy,v=grid[y]?.[x],id=key(x,y);if(!seen.has(id)&&(v==='.'||allowMist&&v==='M')&&(!avoid||!avoid.has(id))){seen.add(id);q.push({x,y,path:[...a.path,{x,y,k}]})}}}return null}
function blastZone(grid,pos,radius){let hit=new Set([pos.join(',')]);for(let [dx,dy] of dirs)for(let k=1;k<=radius;k++){let x=pos[0]+dx*k,y=pos[1]+dy*k,v=grid[y]?.[x];if(!v||v==='#')break;hit.add(key(x,y));if(v==='M')break}return hit}
let inputCount=0;
async function input(p,k){await p.keyboard.press(k);inputCount++}
async function finishCharge(p){let s=await state(p);if(s.fuse===ready)return;let radius=await p.locator('#surge').innerText(); // surge count is consumed on arming; conservative radius three
let avoid=blastZone(s.grid,s.pos,3),best=null;
for(let y=1;y<s.grid.length-1;y++)for(let x=1;x<s.grid[0].length-1;x++){if(s.grid[y][x]!=='.'||avoid.has(key(x,y)))continue;let r=pathTo(s.grid,s.pos,[x,y]);if(r&&r.length<=3&&(!best||r.length<best.length))best=r}
for(let a of best||[]){s=await state(p);if(s.phase!=='play'||s.fuse===ready)return;await input(p,a.k)}
for(let j=0;j<3;j++){s=await state(p);if(s.phase!=='play'||s.fuse===ready)break;await input(p,'.')}
}
async function navigate(p,to,expectedCount){for(let j=0;j<520;j++){let s=await state(p);if(s.phase!=='play'||(expectedCount!==null&&s.count>=expectedCount)||(expectedCount===null&&s.pos.join(',')===to.join(',')))return s;
if(s.fuse!==ready){await finishCharge(p);continue}
let route=pathTo(s.grid,s.pos,to,true);assert.ok(route&&route.length,'path to '+to+' from '+s.pos);
let a=route[0];if(s.grid[a.y][a.x]==='M'){await input(p,'Space');await finishCharge(p)}else await input(p,a.k);
}throw Error('navigation exhausted to '+to)}
async function start(p,step=true,pair=false,selected=level){
 await p.locator('#et4Lang').selectOption(lang);await p.locator('#et4Level').selectOption(selected);
 check('configuration applied '+lang+'/'+selected,await p.locator('html').getAttribute('lang')===lang&&await p.locator('body').getAttribute('data-cq-level')===selected);
check('preview tag translated '+lang,await p.locator('.tag').textContent()===tr('ET4 · 48 VARIANTS'));
 if(pair)await p.locator('#pairChoice').click();if(step)await p.locator('#stepChoice').check();
 await p.getByRole('button',{name:tr('Read the briefing'),exact:true}).click();
 check('first briefing exact '+lang+'/'+selected+' '+(pair?'PAIR':'SOLO'),await p.locator('.brief').innerText()===bank.variants[lang][selected].clues[0]);
const elementary=selected==='A1'||selected==='A2';
check('compass only for elementary '+lang+'/'+selected,await p.locator('.et4-compass').count()===(elementary?1:0));
if(elementary){const compass=await p.locator('.et4-compass').innerText();check('all eight compass directions '+lang+'/'+selected,[...'↑↗→↘↓↙←↖'].every(s=>compass.includes(s)))}
 if(pair){check('PAIR private briefing',await p.locator('#dlgKicker').innerText()===tr('PRIVATE · ARCHIVIST ONLY'));
 check('PAIR mediation exact',await p.locator('.et4-pair').innerText()===bank.variants[lang][selected].pair);
 await p.getByRole('button',{name:tr('Conceal briefing'),exact:true}).click();
 check('neutral handoff hides route',await p.locator('.brief,.et4-pair').count()===0&&!(await p.locator('#dlgBody').innerText()).includes(bank.variants[lang][selected].clues[0]));
 await p.getByRole('button',{name:tr('Explorer ready'),exact:true}).click()}
 else await p.getByRole('button',{name:tr('Enter the archive'),exact:true}).click()
}
async function main(){await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;let browser=await ({chromium,webkit})[engine].launch({headless:true});
try{
let p=await pageOf(browser,{viewport:{width:1366,height:768},reducedMotion:'reduce'});await shot(p,'00-intro');await start(p,true,pairMode);
for(let i=0;i<3;i++){let z=cfg[i],s=await state(p);check('area '+(i+1)+' starts independently',s.round===i+1&&s.count===0&&s.pos.join(',')===z.start.join(',')&&s.foes.split(';').length===z.enemies.length);check('canvas actual dimensions '+(i+1),await p.locator('#board').evaluate(c=>c.width===c.dataset.grid.split('/')[0].length*76&&c.height===c.dataset.grid.split('/').length*76));check('theme '+(i+1),await p.locator('body').getAttribute('data-zone')===String(i));await p.waitForTimeout(100);check('canvas renders diverse opaque pixels '+(i+1),await p.locator('#board').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=new Set();for(let j=0;j<d.length;j+=4*997){if(d[j+3]!==255)return false;s.add(d[j]+','+d[j+1]+','+d[j+2])}return s.size>30}));await shot(p,'0'+(i+1)+'-area-'+(i+1));
let startScore=s.score,startInputs=inputCount;
if(i===0){await navigate(p,z.items[0].slice(0,2),null);check('shield picked up',Number(await p.locator('#shield').innerText())===1);await input(p,'Space');check('step pulse armed',await p.locator('#fuse').innerText()===step3);await input(p,'p');let fuse=await p.locator('#fuse').innerText();await p.waitForTimeout(300);check('pause freezes step pulse',await p.locator('#fuse').innerText()===fuse);await p.getByRole('button',{name:tr('Resume'),exact:true}).click();await finishCharge(p)}
if(i===1){await navigate(p,z.items[1].slice(0,2),null);check('freeze pickup',Number(await p.locator('#freeze').innerText())===1);let before=(await state(p)).foes;await input(p,'f');check('freeze consumed',Number(await p.locator('#freeze').innerText())===0);await input(p,'.');check('freeze halts enemies',(await state(p)).foes===before)}
for(let j=0;j<z.pieces.length;j++){let piece=z.pieces[j];let got=await navigate(p,piece.slice(0,2),j+1);check('actual keyboard area '+(i+1)+' fragment '+(j+1),got.count>=j+1&&await p.locator('#frag-'+piece[2]).getAttribute('class').then(x=>x.includes('found')))}
await shot(p,'0'+(i+4)+'-collected-'+(i+1));await navigate(p,z.exit,null);await p.getByRole('heading',{name:tr('The calendar: '+['The day','The months','The year'][i]),exact:true}).waitFor();check('cultural reveal exact area '+(i+1),(await p.locator('#dlgBody').innerText()).includes(bank.variants[lang][level].culture[i]));s=await state(p);check('area '+(i+1)+' completion',s.count===z.pieces.length&&s.phase==='reveal'&&s.score>startScore);rounds.push({area:i+1,inputs:inputCount-startInputs,fragments:s.count,score:s.score,hp:s.hp});await shot(p,'0'+(i+7)+'-reward-'+(i+1));
if(i<2){await p.getByRole('button',{name:tr('Continue the expedition'),exact:true}).click();await p.getByRole('button',{name:tr('Read the next briefing'),exact:true}).click();check('next briefing exact '+(i+2),await p.locator('.brief').innerText()===bank.variants[lang][level].clues[i+1]);if(pairMode){await p.getByRole('button',{name:tr('Conceal briefing'),exact:true}).click();check('next private briefing hidden '+(i+2),await p.locator('.brief,.et4-pair').count()===0);await p.getByRole('button',{name:tr('Explorer ready'),exact:true}).click()}else await p.getByRole('button',{name:tr('Enter the '+['archive','chamber','vault'][i+1]),exact:true}).click();check('score carried to next area',(await state(p)).score===s.score)}else{await p.getByRole('button',{name:tr('Restore the calendar'),exact:true}).click();check('actual three-round final',await p.getByRole('heading',{name:tr('The Lost Calendar restored'),exact:true}).isVisible()&&/12\/12/.test(await p.locator('#dlgBody').innerText()));check('exact optional finale language challenge',await p.locator('.et4-reflection').isVisible()&&(await p.locator('.et4-reflection').innerText()).includes(bank.variants[lang][level].reflection));
const reflectionTitle=p.locator('.et4-reflection strong'),reflectionNote=p.locator('.et4-reflection p.small');
check('optional label and no scoring impact stated',await reflectionTitle.isVisible()&&await reflectionNote.isVisible()&&(await reflectionTitle.textContent())===tr('Optional language challenge')&&(await reflectionNote.textContent())===tr('Discuss or write your response. This does not affect your score.'));
check('reflection does not affect score',(await state(p)).score===s.score);
if(lang==='fr'){const hearts=await p.locator('#hearts').innerText(),hp=[...hearts].filter(x=>x==='♥').length;check('French heart number agrees',await p.locator('#hearts').getAttribute('aria-label')===hp+(hp===1?' cœur sur 3':' cœurs sur 3'))}
await shot(p,'10-finale');await p.getByRole('button',{name:tr('Play again'),exact:true}).click();check('replay resets campaign',(await state(p)).round===1&&(await state(p)).score===0)}
}
await close(p);
let r=await pageOf(browser,{viewport:{width:1280,height:720},reducedMotion:'reduce'});await start(r,false,false);await input(r,'Space');check('real-time pulse armed',/^\d\.\ds$/.test(await r.locator('#fuse').innerText()));await r.locator('#pause').click();let f=await r.locator('#fuse').innerText();await r.waitForTimeout(700);check('real-time pause preserves fuse',await r.locator('#fuse').innerText()===f);await r.getByRole('button',{name:tr('Resume'),exact:true}).click();await r.waitForFunction(expected=>document.querySelector('#fuse').textContent===expected,ready,{timeout:6000});check('real-time pulse discharges',await r.locator('#fuse').innerText()===ready);await close(r);
for(let [w,h] of [[320,568],[390,844],[768,1024],[844,390]]){let m=await pageOf(browser,{viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});await start(m,true,true);check('no horizontal overflow '+w,await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));check('44px touch targets '+w,await m.locator('[data-dir],#pulse,#freezeButton,#wait,#full,#pause,#audio').evaluateAll(nodes=>nodes.every(x=>{let r=x.getBoundingClientRect();return r.width>=43.9&&r.height>=43.9})));await m.locator('[data-dir="0,-1"]').tap();await m.locator('#pulse').tap();check('touch arms pulse '+w,await m.locator('#fuse').innerText()===step3);await shot(m,'mobile-'+w+'x'+h);await close(m)}
// Every level in SOLO and PAIR is exercised through actual controls. Each engine runs
// this 12-case slice; the four-language CI matrix covers the full 48 configurations.
for(const lv of bank.levels)for(const pm of [false,true]){
 let v=await pageOf(browser,{viewport:{width:1280,height:800},reducedMotion:'reduce'});
 await start(v,true,pm,lv);
 check('initial gameplay phase '+lang+'/'+lv+'/'+pm,(await state(v)).phase==='play');
 check('fragment count starts empty '+lang+'/'+lv+'/'+pm,(await state(v)).count===0);
 check('selected level persists '+lang+'/'+lv+'/'+pm,await v.locator('body').getAttribute('data-cq-level')===lv);
 check('selector cannot change mid-play '+lang+'/'+lv+'/'+pm,await v.locator('#et4Lang,#et4Level').count()===0);
 await input(v,'Space');check('pulse works '+lang+'/'+lv+'/'+pm,await v.locator('#fuse').innerText()===step3);
 await v.locator('#hint').click();check('briefing reopens exact '+lang+'/'+lv+'/'+pm,await v.locator('.brief').innerText()===bank.variants[lang][lv].clues[0]);
 if(pm){await v.getByRole('button',{name:tr('Conceal briefing'),exact:true}).click();check('reopened PAIR briefing concealed '+lang+'/'+lv,await v.locator('.brief,.et4-pair').count()===0);await v.getByRole('button',{name:tr('Explorer ready'),exact:true}).click()}
 else await v.getByRole('button',{name:tr('Enter the archive'),exact:true}).click();
 check('reopening preserves armed pulse '+lang+'/'+lv+'/'+pm,await v.locator('#fuse').innerText()===step3);
 await close(v)
}
check('no uncaught JS errors',errors.length===0);check('no CSP violations',csp.length===0);check('no external/extra requests',requests.length===0);
}finally{await browser.close()}}
main().then(()=>console.log('PASS',engine,lang,checks.length,JSON.stringify(rounds))).catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{fs.writeFileSync(path.join(out,engine+'-results.json'),JSON.stringify({engine,lang,level,pairMode,sourceSha:sha(html),passed:checks.length,checks,rounds,inputCount,screens,errors,csp,requests,complete:!process.exitCode},null,2));server.close()});
