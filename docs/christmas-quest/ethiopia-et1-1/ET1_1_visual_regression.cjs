'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const playwright=require('playwright');
const root=__dirname,output=path.resolve('cq-et1-1-evidence'),baseline=fs.readFileSync(path.join(root,'../ethiopia-et1/ET_The_Lost_Calendar.html'),'utf8'),candidate=fs.readFileSync(path.join(root,'ET_The_Lost_Calendar_ET1_1.html'),'utf8');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),b64=s=>crypto.createHash('sha256').update(s).digest('base64');
const results=[],check=(name,v)=>{assert.ok(v,name);results.push(name)};
const script=s=>s.match(/<script>([\s\S]*?)<\/script>/)[1],style=s=>s.match(/<style>([\s\S]*?)<\/style>/)[1];
const a=script(baseline),b=script(candidate);
check('Exact baseline source',sha(baseline)==='8b36e8e4ffcceaff002655762ae096c2ebfd47c41898ab22c7d9a26ac805e918');
check('Exact candidate source',sha(candidate)==='445b049e555f8da288ed749f0bc0ad76e010cd4b2ac7bfe4342a2195911e540c');
check('Map, rules, score, input, overlays unchanged apart from version label',a.slice(0,a.indexOf('// Original procedural art.')).replace("AREA 1 COMPLETE · ET1'","AREA 1 COMPLETE · ET1.1'")===b.slice(0,b.indexOf('// ET1.1: original procedural')));
check('Simulation frame loop unchanged',a.slice(a.indexOf('function frame(t){'))===b.slice(b.indexOf('function frame(t){')));
check('Candidate script and CSS hashes match CSP',candidate.includes('sha256-'+b64(b))&&candidate.includes('sha256-'+b64(style(candidate))));
check('No connect, inline or eval exception',candidate.includes("connect-src 'none'")&&!candidate.includes('unsafe-inline')&&!candidate.includes('unsafe-eval'));
fs.mkdirSync(output,{recursive:true});
fs.copyFileSync(path.join(root,'ET_The_Lost_Calendar_ET1_1.html'),path.join(output,'ET_The_Lost_Calendar_ET1_1.html'));
const engine=process.env.CQ_ENGINE||'chromium';
const errors=[],requests=[],csp=[];
const server=http.createServer((req,res)=>{if(req.url==='/'||req.url==='/baseline'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(req.url==='/baseline'?baseline:candidate)}else if(req.url==='/favicon.ico'){res.writeHead(204);res.end()}else{res.writeHead(404);res.end()}});

async function monitor(p,origin){
 p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(!r.url().startsWith(origin+'/')||!['/','/baseline','/favicon.ico'].includes(new URL(r.url()).pathname))requests.push(r.url())});
 p.on('console',m=>{if(/Content Security Policy|violat.*policy/i.test(m.text()))csp.push(m.text())});
 await p.addInitScript(()=>{window.__cqCsp=[];document.addEventListener('securitypolicyviolation',e=>window.__cqCsp.push(e.violatedDirective))});
}
async function shot(p,n){await p.screenshot({path:path.join(output,engine+'-'+n+'.png'),fullPage:true,animations:'disabled'})}
async function keys(p,s){const codes={U:'ArrowUp',D:'ArrowDown',L:'ArrowLeft',R:'ArrowRight',P:'Space'};for(const k of s)await p.keyboard.press(codes[k])}
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await playwright[engine].launch({headless:true});
 try{
 const before=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});await monitor(before,origin);await before.goto(origin+'/baseline');await before.locator('#stepChoice').check();await before.getByRole('button',{name:'Read the briefing'}).click();await before.getByRole('button',{name:'Enter the archive'}).click();await before.waitForTimeout(150);await shot(before,'00-baseline-archive');csp.push(...await before.evaluate(()=>window.__cqCsp||[]));await before.close();
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});await monitor(page,origin);await page.goto(origin+'/');await page.locator('#soloChoice').waitFor();
 check('Intro visible',(await page.locator('#dlgTitle').innerText())==='The Lost Calendar');await shot(page,'01-intro');
 await page.locator('#stepChoice').check();await page.getByRole('button',{name:'Read the briefing'}).click();await page.getByRole('button',{name:'Enter the archive'}).click();await page.waitForTimeout(150);
 check('Canvas has rendered opaque, varied colors',await page.locator('#board').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=new Set();for(let i=0;i<d.length;i+=3204){if(d[i+3]!==255)return false;s.add(d[i]+','+d[i+1]+','+d[i+2])}return s.size>30}));
 check('Premium CSS active',await page.locator('.stage').evaluate(x=>getComputedStyle(x).borderTopColor)==='rgb(213, 182, 123)');
 await shot(page,'02-archive');
 await keys(page,'UUUUP');check('Light pulse countdown 3 steps',await page.locator('#fuse').innerText()==='3 steps');await shot(page,'03-armed-pulse');
 await keys(page,'DDR');check('Pulse disarmed after exactly three moves',await page.locator('#fuse').innerText()==='Ready');await shot(page,'04-discharge');
 await keys(page,'LUUR');check('Moon fragment earned',await page.locator('#frag-m').getAttribute('class').then(x=>x.includes('found')));check('Score positive',Number(await page.locator('#score').innerText())>0);
 await keys(page,'RPDDL');await keys(page,'RUURRRRUUPDDL');await keys(page,'RUURR');
 check('Two fragments, star second',await page.locator('#count').innerText()==='2 / 3');await shot(page,'05-fragments');
 await keys(page,'RRDDDDDDPUUL');await keys(page,'RDDLL');
 check('Sun earned third',await page.locator('#count').innerText()==='3 / 3');
 await keys(page,'RRUUU');await page.getByRole('heading',{name:'A different Christmas date'}).waitFor();check('Cultural reveal includes Genna and date',await page.locator('#dlgBody').innerText().then(s=>s.includes('Genna')&&s.includes('7 January')));await shot(page,'06-cultural-reveal');
 await page.getByRole('button',{name:'Collect the archive page'}).click();check('Prototype reward displayed',await page.getByRole('heading',{name:'The first page is restored'}).isVisible());await shot(page,'07-reward');
 csp.push(...await page.evaluate(()=>window.__cqCsp||[]));await page.close();
 const realtime=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});await monitor(realtime,origin);await realtime.goto(origin+'/');await realtime.getByRole('button',{name:'Read the briefing'}).click();await realtime.getByRole('button',{name:'Enter the archive'}).click();await realtime.keyboard.press('Space');check('Real-time fuse armed',/^\d\.\ds$/.test(await realtime.locator('#fuse').innerText()));await realtime.locator('#pause').click();const frozen=await realtime.locator('#fuse').innerText();await realtime.waitForTimeout(650);check('Real-time pause freezes fuse',await realtime.locator('#fuse').innerText()===frozen);await realtime.getByRole('button',{name:'Resume'}).click();await realtime.waitForFunction(()=>document.getElementById('fuse').textContent==='Ready',null,{timeout:5000});check('Real-time fuse discharges',await realtime.locator('#fuse').innerText()==='Ready');csp.push(...await realtime.evaluate(()=>window.__cqCsp||[]));await realtime.close();
 for(const [w,h] of [[320,568],[390,844],[768,1024],[844,390]]){
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});await monitor(p,origin);await p.goto(origin+'/');
 await p.locator('#pairChoice').tap();await p.locator('#stepChoice').check();await p.getByRole('button',{name:'Read the briefing'}).tap();check('PAIR private instructions '+w,await p.locator('#dlgKicker').innerText()==='PRIVATE · ARCHIVIST ONLY');await p.getByRole('button',{name:'Conceal briefing'}).tap();check('PAIR handoff hides briefing '+w,!(await p.locator('#dlgBody').innerText()).includes('western wing'));await p.getByRole('button',{name:'Explorer ready'}).tap();
 check('No horizontal overflow '+w,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));check('Essential touch controls >=44 CSS px '+w,await p.locator('[data-dir],#pulse,#wait,#full,#pause').evaluateAll(nodes=>nodes.every(x=>{const r=x.getBoundingClientRect();return r.width>=43.9&&r.height>=43.9})));await shot(p,'08-mobile-'+w+'x'+h);
 await p.locator('[data-dir="0,-1"]').tap();await p.locator('#pulse').tap();check('Touch input arms pulse '+w,await p.locator('#fuse').innerText()==='3 steps');
 await p.locator('#pause').tap();await p.waitForTimeout(300);check('Pause preserves countdown '+w,await p.locator('#fuse').innerText()==='3 steps');
 csp.push(...await p.evaluate(()=>window.__cqCsp||[]));await p.close();
 }
 check('No uncaught JavaScript errors',errors.length===0);check('No CSP violations',csp.length===0);check('No extra or external network requests',requests.length===0);
 }finally{await browser.close()}
}
main().then(()=>{console.log('PASS',results.length,engine)}).catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{fs.writeFileSync(path.join(output,engine+'-results.json'),JSON.stringify({engine,passed:results.length,results,errors,csp,requests,complete:!process.exitCode},null,2));server.close()});
