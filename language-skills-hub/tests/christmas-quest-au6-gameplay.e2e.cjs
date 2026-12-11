'use strict';
// Exact old/new campaign bytes served over genuine loopback HTTP or TLS.
// Prior six countries are restored from the JP5b fixture, not re-played here.
// Read-only trajectory planning; gameplay is performed by real pointer/touch inputs.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),https=require('node:https'),crypto=require('node:crypto'),cp=require('node:child_process'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'../..'),rel='language-skills-hub/konverzace/christmas-quest/index.html',key='lsh.cq.progress.v2',gate='lsh:temporary-test-lock:developer:v1';
const base='4d8cc333e02c65bcd83d6a5304d6d389eeccf608',pin='2a4387c10e0154f33198d5b9f6055eb38353676c9b0dd5b3f18ff4e7126f3848',oldPin='7f29f1048e3c6a53c8bc621ff98559cf32bb52948c5d13643afc69606c269d96';
const live=fs.readFileSync(path.join(root,rel));
const livePin=crypto.createHash('sha256').update(live).digest('hex');
// Reproduce AU6 only against exact historical AU bytes, not a later campaign.
// The independently certified R9 successor is admitted only after exact live pair verification.
const r9Pin='0ff699ed43cef8d93f319c21031b671fcaea91811bbd8f718251fb3a0dc52939';
const {sha256, currentSha256, japanHotfix, sceneViewRelease, instructionsRelease}=require('../../tools/cq-intro-release.cjs');
const successorPins=[sha256.game,japanHotfix.game,sceneViewRelease.game,instructionsRelease.game,currentSha256.game,r9Pin];
if(successorPins.includes(livePin))require('./cq-r9-exact-successor.cjs').assertLive();
const bytes=[...successorPins,'4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142'].includes(livePin)?cp.execFileSync('git',['show','4f2b25863632216e1d215bc09f71753429146e4f:'+rel],{cwd:root,maxBuffer:40*1024*1024}):live,oldBytes=cp.execFileSync('git',['show',base+':'+rel],{cwd:root,maxBuffer:40*1024*1024});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
a.equal(sha(bytes),pin);a.equal(sha(oldBytes),oldPin);
const name=process.env.CQ_ENGINE||'chromium',tls=process.env.CQ_TLS==='1';
a.ok(['chromium','webkit'].includes(name));
const engine=name==='webkit'?webkit:chromium,lang=name==='webkit'?'fr':'en',level=name==='webkit'?'B2':'B1',mode=name==='webkit'?'solo':'pair';
const prefix=['IS','MX','ES','PH','CO','JP'];
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const out=path.join(root,'cq-au6-evidence',name+(tls?'-https':'-http'));fs.mkdirSync(out,{recursive:true});
const result={schema:1,scope:'Exact AU5 campaign, real local origin, six-country fixture, actual pointer and touch controls; not physical-device or live Pages certification',engine:name,tls,pin,oldPin,mode,lang,level,checks:[],rounds:[],requests:[],serverRequests:[],workers:[],errors:[],errorStacks:[],csp:[],sandboxProbe:[],captureProbe:[],styles:[]};
function record(label,detail={}){result.checks.push({label,pass:true,...detail});console.log('PASS '+label+' '+JSON.stringify(detail));}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=18000){const stop=Date.now()+ms;while(Date.now()<stop){const x=await fn();if(x)return x;await sleep(75)}throw Error('Timed out: '+label)}
let serving=oldBytes;
const probeStyle='body{color:rgb(1,2,3)}';
const probeHash=crypto.createHash('sha256').update(probeStyle).digest('base64');
const probeMeta='<meta http-equiv="Content-Security-Policy" content="style-src \'sha256-'+probeHash+'\'; script-src \'none\'">';
const probeChild='<!doctype html>'+probeMeta+'<style>'+probeStyle+'</style><p>Sandbox control</p><input value="test">';
const attrEscape=x=>x.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const cspProbeHtml='<!doctype html>'+probeMeta+'<style>'+probeStyle+'</style><p>Parent control</p><input value="test"><iframe sandbox="allow-scripts" srcdoc="'+attrEscape(probeChild)+'"></iframe>';
async function run(){
 const handler=(req,res)=>{const u=new URL(req.url,'http://127.0.0.1');result.serverRequests.push(u.pathname);if(u.pathname==='/__cq_au6_probe'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end('<!doctype html><meta charset="utf-8"><iframe sandbox="allow-scripts" srcdoc="<!doctype html><p>Sandbox control: no application JavaScript</p>"></iframe>');}else if(u.pathname==='/__cq_au6_csp_probe'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(cspProbeHtml)}else if(u.pathname==='/'+rel){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(serving)}else if(u.pathname==='/favicon.ico'){res.writeHead(204);res.end()}else{res.writeHead(404);res.end('Not found')}};
 const server=tls?https.createServer({key:fs.readFileSync(process.env.CQ_TLS_KEY),cert:fs.readFileSync(process.env.CQ_TLS_CERT)},handler):http.createServer(handler);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=(tls?'https':'http')+'://127.0.0.1:'+server.address().port,url=origin+'/'+rel+'?lang='+lang+'&level='+level+'&zamek=1&practice=1';
 let browser,page,context;
 try{
  browser=await engine.launch({headless:true});
  // Compare a script-free sandbox under the two Playwright context options.
  // No application code runs in this probe; do not filter page errors in the game.
  for(const serviceWorkers of ['block','allow']){
   const probe=await browser.newContext({ignoreHTTPSErrors:tls,serviceWorkers});
   try{
    const p=await probe.newPage(),errors=[];p.on('pageerror',e=>errors.push({message:e.message,stack:e.stack||''}));
    await probe.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(about|data):/.test(r.request().url())?r.continue():r.abort());
    await p.goto(origin+'/__cq_au6_probe');await p.frameLocator('iframe').locator('p').waitFor();await sleep(600);
    result.sandboxProbe.push({serviceWorkers,errors});console.log('SANDBOX_PROBE '+JSON.stringify({serviceWorkers,errors}));
    if(serviceWorkers==='allow')a.deepEqual(errors,[],'script-free sandbox must not throw with standard browser behavior');
   }finally{await probe.close()}
  }
  // Screenshot diagnostics are intentionally a separate, script-free CSP document.
  // The actual WebKit game session below has no screenshot calls at all.
  if(name==='webkit'){
   for(const capture of ['none','default','native-caret']){
    const probe=await browser.newContext({ignoreHTTPSErrors:tls,serviceWorkers:'allow'});
    try{
     const p=await probe.newPage(),violations=[],errors=[];
     p.on('pageerror',e=>errors.push({message:e.message,stack:e.stack||''}));
     p.on('console',m=>{if(/content security policy|violates the following|CQ_PROBE_CSP/i.test(m.text()))violations.push({message:m.text(),location:m.location()})});
     await probe.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('CQ_PROBE_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,target:e.target?.tagName,style:e.target?.textContent?.slice(0,300),document:location.href}))));
     await p.goto(origin+'/__cq_au6_csp_probe');await p.frameLocator('iframe').locator('p').waitFor();
     a.equal(await p.locator('body').evaluate(el=>getComputedStyle(el).color),'rgb(1, 2, 3)');
     a.equal(await p.frameLocator('iframe').locator('body').evaluate(el=>getComputedStyle(el).color),'rgb(1, 2, 3)');
     await sleep(250);a.deepEqual(errors,[]);a.deepEqual(violations,[],'clean probe before screenshot');
     if(capture!=='none'){
      const opts={path:path.join(out,'csp-probe-'+capture+'.png')};
      if(capture==='native-caret')Object.assign(opts,{caret:'initial',animations:'allow'});
      await p.screenshot(opts);
     }
     await sleep(600);
     result.captureProbe.push({capture,errors,violations});console.log('CAPTURE_PROBE '+JSON.stringify({capture,errors,violations}));
     if(capture==='none'){a.deepEqual(errors,[]);a.deepEqual(violations,[])}
    }finally{await probe.close()}
   }
  }
  // Use native sandbox behavior, not Playwright's serviceWorkers:block shim.
  // The server exposes no worker script; registration, requests and all uncaught errors remain strict gates.
  // Self-signed loopback TLS certificate is trusted only for this test context.
  context=await browser.newContext({viewport:{width:1366,height:820},hasTouch:true,ignoreHTTPSErrors:tls,serviceWorkers:'allow',reducedMotion:'reduce'});
  context.on('serviceworker',worker=>result.workers.push(worker.url()));
  page=await context.newPage();
  page.on('pageerror',e=>{result.errors.push(e.message);result.errorStacks.push(e.stack||'')});
  page.on('console',m=>{if(/content security policy|violates the following|CQ_AU6_CSP/i.test(m.text()))result.csp.push(m.text())});
  await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('CQ_AU6_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,column:e.columnNumber,target:e.target?.tagName,targetId:e.target?.id,style:e.target?.textContent?.slice(0,300),document:location.href}))));
  page.on('request',r=>result.requests.push(r.url()));
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(about|data):/.test(r.request().url())?r.continue():r.abort());
  const loaded=()=>page.waitForFunction(()=>typeof window.CQ==='object'&&document.documentElement.dataset.cqAccess==='developer',null,{timeout:20000});
  const storage=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const campaign=()=>page.evaluate(k=>CQ.campaign(JSON.parse(localStorage.getItem(k))),key);
  const frameLoc=()=>page.frameLocator('#auArcade');
  async function capture(nameOfFile){
   // Previous WebKit runs already produced screenshots; do not inject screenshot
   // styles into the strict certification session. Chromium retains its PASS path.
   if(name==='webkit')return;
   await page.screenshot({path:path.join(out,nameOfFile)});
  }
  async function styles(label,frames=[page.mainFrame()]){
   for(const frame of frames){
    const info=await frame.evaluate(()=>({document:location.href,policy:document.querySelector('meta[http-equiv="Content-Security-Policy" i]')?.content||'',body:getComputedStyle(document.body).backgroundColor,styles:[...document.querySelectorAll('style')].map(e=>({id:e.id,media:e.media,text:e.textContent,sheet:!!e.sheet,rules:e.sheet?.cssRules?.length??null}))}));
    const row={label,document:info.document,body:info.body,styles:info.styles.map(({text,...x})=>{const hash='sha256-'+crypto.createHash('sha256').update(text).digest('base64');return {...x,hash,declared:info.policy.includes("'"+hash+"'"),length:text.length}})};
    result.styles.push(row);console.log('STYLE_AUDIT '+JSON.stringify(row));
    a.ok(row.styles.length>0&&row.styles.every(x=>x.sheet&&x.declared&&x.rules>0),'Each runtime style must be authorized and applied: '+label);
   }
   await sleep(100);a.deepEqual(result.errors,[],'uncaught errors at '+label);a.deepEqual(result.csp,[],'CSP violations at '+label);
  }
  async function getFrame(){
   return until(async()=>{const f=page.frames().find(x=>x.parentFrame()===page.mainFrame()&&x.url()==='about:srcdoc');if(!f)return null;return await f.evaluate(()=>!!document.getElementById('game')&&!document.body.classList.contains('au-awaiting')).catch(()=>false)?f:null;},'AU sandbox ready');
  }
  async function openAU(){
   if(await page.locator('#auArcade').isVisible())return getFrame();
   const nav=page.locator('[data-go="atlas"]').filter({visible:true}).first();
   if(await nav.count())await nav.click();
   const chapter=page.locator('.route-chapter[data-country="AU"]').first();
   await chapter.waitFor({state:'visible',timeout:15000});await chapter.click();await page.locator('#travel').click();
   await page.locator('#auArcade').waitFor({state:'visible',timeout:15000});return getFrame();
  }
  async function start(f){
   await frameLoc().locator('#action').click();
   await f.waitForFunction(()=>phase==='play'&&AU_BRIDGE.canStart(),null,{timeout:15000});
  }
  async function shot(f,{touch=false}={}){
   // Use actual game geometry only to plan a trajectory, never call fire(),
   // settle(), reducers or write to the board. The actual shot must clear a group.
   async function plan(){
    return f.evaluate(()=>{
     function target(a,t){
      const p={x:SX,y:SY,vx:Math.sin(a)*760,vy:-Math.cos(a)*760},hit=step(p,3),cell=landing(hit,p.x,p.y);
      if(!cell)return null;const set=new Set();
      for(const [r,c] of neighbors(...cell)){const k=key(r,c),n=board.get(k);if(n&&n.t===t)for(const v of connected(k,t))set.add(v)}
      return set.size>=2?{cell:cell.join(','),count:set.size}:null;
     }
     function choose(t){
      const options=[];
      for(let i=-49;i<=49;i++){const a=i*.025,r=target(a,t);if(!r)continue;
       const stable=[-.012,.012].every(d=>target(a+d,t)?.cell===r.cell);
       options.push({angle:a,stable,count:r.count});
      }
      options.sort((a,b)=>Number(b.stable)-Number(a.stable)||b.count-a.count||Math.abs(a.angle)-Math.abs(b.angle));
      return options[0]||null;
     }
     const direct=choose(current),alt=!swapped&&!armed?choose(next):null;
     return {choice:direct||alt,swap:!direct&&!!alt,turn,hits,phase};
    });
   }
   let p=await plan();a.ok(p.choice,'read-only trajectory found for current/next colour: '+JSON.stringify(p));
   if(p.swap){await frameLoc().locator('#swap').click();p=await plan();a.ok(p.choice&&!p.swap,'swap makes planned shot available')}
   const pos=await f.evaluate(angle=>{const r=cv.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H),dy=78;return {x:(r.width-W*s)/2+(SX+Math.tan(angle)*dy)*s,y:(r.height-H*s)/2+(SY-dy)*s}},p.choice.angle);
   const cvLoc=frameLoc().locator('#game');
   if(touch)await cvLoc.tap({position:pos});else await cvLoc.click({position:pos});
   await f.waitForFunction(before=>!shot&&turn>before&&AU_BRIDGE.canStart(),p.turn,{timeout:12000});
   const after=await f.evaluate(()=>({turn,hits,phase,score,round}));
   a.equal(after.hits,p.hits+1,'real shot cleared a group; '+JSON.stringify({p,after}));
   return after;
  }
  async function confirm(cancel){
   const dialog=page.locator('dialog[open]').first();await dialog.waitFor({state:'visible'});
   await dialog.locator(cancel?'#confirmNo':'#confirmYes').click();await dialog.waitFor({state:'hidden'});
  }
  await page.goto(url);
  await page.evaluate(k=>localStorage.setItem(k,'enabled'),gate);
  await page.reload();await loaded();
  a.ok(!(await page.evaluate(()=>CQ.PLAYABLE)).includes('AU'));
  const seeded=await page.evaluate(({fixture,key,lang,level,mode})=>{
   const raw={...fixture,language:lang,level,mode,visitedIntro:true,settings:{...fixture.settings,music:false,effects:false,reducedMotion:'on'}};
   const s=CQ.sanitize(raw);if(!CQ.save(localStorage,s,key))throw Error('fixture save');return s;
  },{fixture,key,lang,level,mode});
  a.deepEqual(seeded.completed,prefix);
  await page.reload();await loaded();
  a.deepEqual((await storage()).completed,prefix);
  serving=bytes;await page.reload();await loaded();
  let s=await storage();a.deepEqual(s.completed,prefix);a.deepEqual(s.artifacts,seeded.artifacts);a.deepEqual(s.checkpoints.JP,seeded.checkpoints.JP);
  a.ok((await page.evaluate(()=>CQ.PLAYABLE)).includes('AU'));a.ok(!(await page.evaluate(()=>CQ.PLAYABLE)).includes('ET'));
  a.equal((await campaign()).chapters.find(c=>c.id==='AU').status,'available');
  const g=await page.evaluate(()=>CQ.canEnter(CQ.fresh(123),'AU'));a.equal(g,false);
  record('actual origin upgrade 0.9.0 -> 0.10.0 preserves six rewards, AU gating and JP checkpoint',{origin});
  await styles('candidate atlas');
  let f=await openAU();
  await styles('AU iframe mounted',[page.mainFrame(),f]);
  a.equal(await page.locator('#auArcade').getAttribute('sandbox'),'allow-scripts');
  a.deepEqual(await f.evaluate(()=>({language,level,mode})),{language:lang,level,mode});
  a.equal(await frameLoc().locator('#variant').isVisible(),false);a.equal(await frameLoc().locator('#modes').isVisible(),false);
  a.equal(await f.evaluate(()=>{try{void parent.localStorage;return false}catch{return true}}),true);
  record('isolated iframe, parent-owned configuration and no parent storage access');
  const shots=[6,8,10];
  for(let r=0;r<3;r++){
   // Between rounds the overlay still displays the completed round until Next round is clicked.
   a.deepEqual(await f.evaluate(()=>({round,phase})),r===0?{round:0,phase:'ready'}:{round:r-1,phase:'round'});
   await start(f);
   a.equal(await f.evaluate(()=>round),r,'Next round advances exactly once');
   if(r===0){
    await frameLoc().locator('#pause').click();a.equal(await f.evaluate(()=>phase),'pause');
    const before=await f.evaluate(()=>turn);await f.locator('#game').press('Space');a.equal(await f.evaluate(()=>turn),before);await frameLoc().locator('#action').click();
    await f.waitForFunction(()=>phase==='play');
    const beforeSpoof=await storage();await page.evaluate(()=>window.postMessage({cqAU:true,session:1,type:'action',action:{type:'finishRound',round:0,stats:{score:999,hits:6,shots:6,quizCorrect:0,powerUsed:0,emptyBoard:false}}},'*'));
    await sleep(150);a.deepEqual(await storage(),beforeSpoof);record('pause blocks keyboard shots; foreign parent messages ignored');
   }
   if(r===1){
    const checkpoint=(await storage()).checkpoints.AU;await shot(f);await page.reload();await loaded();f=await openAU();
    await styles('AU restored after reload',[page.mainFrame(),f]);
    a.deepEqual((await storage()).checkpoints.AU,checkpoint);
    a.deepEqual(await f.evaluate(()=>({round,hits,turn,score,phase})),{round:1,hits:0,turn:0,score:checkpoint.rounds[0].stats.score,phase:'ready'});
    record('real reload discards unfinished round, preserves completed checkpoint');await start(f);
   }
   let after;
   for(let i=0;i<shots[r];i++){after=await shot(f);if(after.phase!=='play')break}
   a.equal(after.phase,r===2?'win':'round');
   await until(async()=>((await storage()).checkpoints.AU?.rounds?.length||0)===r+1,'durable round '+r);
   s=await storage();const rec=s.checkpoints.AU.rounds[r];
   a.equal(rec.round,r);a.equal(rec.stats.hits,after.hits);a.equal(rec.stats.shots,after.turn);a.equal(rec.stats.score,after.score);
   a.equal(rec.mode,mode);a.equal(rec.lang,lang);a.equal(rec.level,level);
   a.equal(s.artifacts.filter(a=>a.countryId==='AU').length,r===2?1:0);
   a.deepEqual(s.artifacts.filter(a=>a.countryId!=='AU'),seeded.artifacts);
   result.rounds.push(rec);record('real pointer round '+(r+1)+' persisted',rec);
   await capture('round-'+(r+1)+'.png');
   await styles('round '+(r+1)+' complete',[page.mainFrame(),f]);
  }
  s=await storage();a.deepEqual(s.completed,[...prefix,'AU']);a.equal(s.artifacts.find(x=>x.countryId==='AU').artifactId,'au-summer-lantern');
  a.ok(!(await page.evaluate(()=>CQ.PLAYABLE)).includes('ET'));
  await frameLoc().locator('#auPassport').click();await page.locator('#passportArtifactName').waitFor({state:'visible'});
  await until(async()=>/Summer lantern|Lanterne/i.test(await page.locator('#passportArtifactName').innerText()),'AU journal');
  record('seventh artifact awarded once; real passport and Ethiopia remains unavailable');
  await capture('passport.png');await styles('passport');
  // Re-enter via atlas replay; approved previous six rewards must never change.
  const beforeReplay=await storage();await page.locator('[data-go="atlas"]').filter({visible:true}).first().click();
  await page.locator('.route-chapter[data-country="AU"]').first().click();await page.locator('#travel').click();await confirm(true);
  a.deepEqual(await storage(),beforeReplay);record('cancel replay preserves exact progress');
  await page.locator('#travel').click();await confirm(false);f=await getFrame();
  await until(async()=>(await storage()).checkpoints.AU?.rounds?.length===0,'replay reset');
  s=await storage();a.deepEqual(s.completed,beforeReplay.completed);a.deepEqual(s.artifacts,beforeReplay.artifacts);
  record('confirmed replay resets only AU checkpoint, not earned artifact');
  await styles('replay mounted',[page.mainFrame(),f]);
  await page.setViewportSize({width:390,height:844});await start(f);
  await shot(f,{touch:true});record('real touchscreen tap at mobile viewport');
  for(const [width,height] of [[390,844],[844,390],[768,1024]]){
   await page.setViewportSize({width,height});
   const layout=await f.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,canvas:!!document.getElementById('game')?.getClientRects().length}));
   a.ok(layout.canvas&&layout.scroll<=layout.width+3,JSON.stringify(layout));await capture('viewport-'+width+'x'+height+'.png');await styles('viewport '+width+'x'+height,[page.mainFrame(),f]);
  }
  record('responsive mobile/tablet viewport smoke checks');
  await sleep(600);record('runtime stylesheet hashes and CSSOM verified at all tested stages');
  const outside=result.requests.filter(u=>!u.startsWith(origin+'/')&&!/^(about|data):/.test(u));
  const registrations=await page.evaluate(async()=>('serviceWorker' in navigator)?(await navigator.serviceWorker.getRegistrations()).map(r=>r.scope):[]);
  a.deepEqual(outside,[]);a.deepEqual(result.errors,[]);a.deepEqual(result.csp,[]);a.deepEqual(result.workers,[]);a.deepEqual(registrations,[]);
  a.ok(result.serverRequests.every(p=>['/'+rel,'/favicon.ico','/__cq_au6_probe','/__cq_au6_csp_probe'].includes(p)),JSON.stringify(result.serverRequests));
  record('no external requests, uncaught JS errors, CSP violations or worker registrations',{registrations});
 }catch(e){result.failure=String(e.stack||e);if(page&&name!=='webkit')await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(result,null,2));if(browser)await browser.close();await new Promise(r=>server.close(r))}
}
run().catch(e=>{console.error(e);process.exitCode=1});
