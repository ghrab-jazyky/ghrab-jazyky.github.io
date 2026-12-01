'use strict';
// Exact baseline and R9-A pair; real inputs, synthetic prior rooms, no game-state writes.
// Scope: N01/N02 only, not a new game/didactic certification.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright'),planner=require('./R9A_up_planner.cjs');
const {FORWARD,CHILD,FALLBACK}=require('./R9A_build.cjs');
const ROOT=path.resolve(__dirname,'../../..'),dir=path.resolve(process.env.CQ_R9_ARTIFACT||path.join(ROOT,'cq-r9a-build'));
const old=fs.readFileSync(path.join(ROOT,'language-skills-hub/konverzace/christmas-quest/index.html'),'utf8'),html=fs.readFileSync(path.join(dir,'candidate.html'),'utf8'),rollback=fs.readFileSync(path.join(dir,'rollback.html'),'utf8'),report=JSON.parse(fs.readFileSync(path.join(dir,'build-report.json'),'utf8'));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
a.equal(sha(old),FORWARD);a.equal(sha(html),report.candidateSha);a.equal(sha(rollback),report.rollback.candidateSha);
const extract=h=>Buffer.from(h.match(/window\.CQ_ET_DOCUMENT="([^"]+)";/)[1],'base64').toString('utf8');
const oldChild=extract(old),newChild=extract(html);a.equal(sha(oldChild),CHILD);a.equal(sha(newChild),report.childSha);a.equal(extract(rollback),newChild);
const script=oldChild.match(/<script>([\s\S]*?)<\/script>/)[1],box={};vm.runInNewContext(script.slice(script.indexOf('/* CQ-R2.1:'),script.indexOf('(function game(){')),box);const R=box.CQ_ET_R2;
const config=JSON.parse(script.match(/^const LEVELS=(.*);$/m)[1]),sim=planner.simulator(oldChild);
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'en',li=R.langs.indexOf(lang),ei=engine==='webkit'?1:0;a.ok(li>=0&&['chromium','webkit'].includes(engine));
const origin='https://cq-r9a.example',KEY='lsh.cq.progress.v3',OLD='lsh.cq.progress.v2',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'];
const evidence={scope:'Actual Chromium/WebKit input, top-level and iframe clipping, synthetic prior rounds, routed HTTPS; no physical devices',engine,lang,sha:sha(html),checks:[],geometry:[],errors:[],csp:[],external:[],workers:[]};
const out=path.join(ROOT,'cq-r9a-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=20000){const limit=Date.now()+ms;while(Date.now()<limit){const v=await fn();if(v)return v;await sleep(50)}throw Error('Timeout: '+label)}
function pass(label,detail={}){evidence.checks.push({label,...detail});console.log('PASS '+label+' '+JSON.stringify(detail))}
const scores=[1170,2600,4510];
function raw(level,mode,seed,legacy=2){
 return {...fixture,language:lang,level,mode,visitedIntro:true,currentCountry:'ET',completed:prefix,artifacts:[...fixture.artifacts,{countryId:'AU',artifactId:'au-summer-lantern'}],checkpoints:{...fixture.checkpoints,AU:{missionVersion:1,seed:123456,started:true,rounds:[900,2100,3645].map((score,round)=>({round,stats:{score,hits:[6,8,10][round],shots:[6,8,10][round],quizCorrect:0,powerUsed:0,emptyBoard:false},lang,level,mode}))},ET:{missionVersion:1,seed,started:legacy>0,activeRound:legacy>0?legacy:null,rounds:scores.slice(0,legacy).map((score,round)=>({round,stats:{score,hearts:[3,1,1][round],fragments:[...R.legacyOrders[round]]},lang,level,mode}))}},settings:{...fixture.settings,music:false,effects:false,reducedMotion:'on'},finalesSeen:[]};
}
const stored=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const url=(kind,level='B1')=>origin+'/'+kind+'.html?lang='+lang+'&level='+level+'&zamek=1';
const owner=p=>p.waitForFunction(()=>typeof CQ==='object'&&document.documentElement.dataset.cqSession==='owner',null,{timeout:30000});
async function context(browser,save,viewport={width:390,height:844}){
 const c=await browser.newContext({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'allow',storageState:{cookies:[],origins:[{origin,localStorage:[{name:OLD,value:JSON.stringify(save)},{name:GATE,value:'enabled'}]}]}});
 c.on('serviceworker',w=>evidence.workers.push(w.url()));
 c.on('request',r=>{const u=new URL(r.url());if(u.origin!==origin&&!['about:','data:'].includes(u.protocol))evidence.external.push(u.href)});
 await c.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('R9_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,url:location.href}))));
 c.on('page',p=>{p.on('pageerror',e=>{evidence.errors.push(e.stack||e.message);console.log('R9_PAGEERROR '+(e.stack||e.message))});p.on('console',m=>{if(/R9_CSP|violates the following Content Security Policy/i.test(m.text()))evidence.csp.push(m.text())})});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){evidence.external.push(u.href);return r.abort()}return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:u.pathname==='/old.html'?old:u.pathname==='/new.html'?html:u.pathname==='/rollback.html'?rollback:'<!doctype html><title>Fixture only</title>'})});
 return c;
}
async function frame(p){
 if(!await p.locator('#etArcade').isVisible()){await p.locator('#resume').click();await p.locator('#etArcade').waitFor({state:'visible'})}
 a.equal(await p.locator('#etArcade').getAttribute('sandbox'),'allow-scripts');
 return until(async()=>{for(const f of p.frames())if(f.parentFrame()===p.mainFrame()&&f.url()==='about:srcdoc'&&await f.evaluate(()=>!!document.querySelector('#board')&&!['connecting',undefined].includes(document.body.dataset.phase)).catch(()=>false))return f},'ET handshake');
}
const primary=f=>f.locator('#dlgActions button.primary').first();
async function phase(f,s){await f.waitForFunction(s=>document.body.dataset.phase===s,s,{timeout:20000})}
async function start(p,kind,level,seed,r){
 await p.goto(url(kind,level));await owner(p);
 const before=await stored(p);a.deepEqual(before.completed,prefix);a.equal(before.checkpoints.ET.seed,seed);a.equal(before.checkpoints.ET.rounds.length,r);
 const f=await frame(p);await f.locator('#stepChoice').check();await primary(f).click();
 const brief=await f.locator('.brief li').allTextContents();a.ok(brief.length);
 a.deepEqual(brief,Array.from(R.briefing(seed,r,lang,level,'solo').lines));
 await primary(f).click();await phase(f,'play');
 await until(async()=>(await stored(p)).checkpoints.ET.activeRound===r,'protected start');
 return f;
}
const sels=['#board','.dpad','#pulse','#freezeButton','#wait','#score','#count','#fuse','#hearts','#shield','#surge','#freeze','#frags','#msg','#hint','#restart','#etAtlas','#audio','#full','#pause'];
const interactive=['.dpad button','#pulse','#freezeButton','#wait','#hint','#restart','#etAtlas','#audio','#full','#pause'];
async function geometry(p,f,label,portrait,baseline=false){
 const parent=await p.evaluate(()=>{const r=document.getElementById('etArcade').getBoundingClientRect();return {w:innerWidth,h:innerHeight,x:r.x,y:r.y,fw:r.width,fh:r.height,scrollX,scrollY,fullscreen:!!document.fullscreenElement}});
 const result=await f.evaluate(({sels,interactive})=>{
  const box=e=>{const r=e.getBoundingClientRect();let x=Math.max(0,r.left),y=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);
   for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p),b=p.getBoundingClientRect();if(/hidden|clip|auto|scroll/.test(s.overflowX)){x=Math.max(x,b.left+p.clientLeft);right=Math.min(right,b.left+p.clientLeft+p.clientWidth)}if(/hidden|clip|auto|scroll/.test(s.overflowY)){y=Math.max(y,b.top+p.clientTop);bottom=Math.min(bottom,b.top+p.clientTop+p.clientHeight)}}
   const range=document.createRange();range.selectNodeContents(e);const text=[...range.getClientRects()].map(q=>({x:q.x,y:q.y,w:q.width,h:q.height}));return {x:r.x,y:r.y,w:r.width,h:r.height,clip:{x,y,right,bottom},text,scrollW:e.scrollWidth,clientW:e.clientWidth,scrollH:e.scrollHeight,clientH:e.clientHeight,textContent:e.textContent}};
  return {rects:Object.fromEntries(sels.map(s=>[s,box(document.querySelector(s))])),buttons:interactive.flatMap(s=>[...document.querySelectorAll(s)].map(e=>({id:e.id||e.dataset.dir, ...box(e)}))),scroll:{w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,vw:innerWidth,vh:innerHeight,x:scrollX,y:scrollY},phase:document.body.dataset.phase,msg:document.querySelector('#msg').textContent,warn:document.querySelector('#msg').classList.contains('warn')};
 },{sels,interactive});
 const visible=r=>{const {x,y,right,bottom}=r.clip;return Math.max(0,Math.min(right+parent.x,parent.w,parent.x+parent.fw)-Math.max(x+parent.x,0,parent.x))*Math.max(0,Math.min(bottom+parent.y,parent.h,parent.y+parent.fh)-Math.max(y+parent.y,0,parent.y))/(r.w*r.h||1)*100};
 const pct=Object.fromEntries(Object.entries(result.rects).map(([k,r])=>[k,Math.round(visible(r)*100)/100]));
 evidence.geometry.push({label,parent,...result,pct});
 if(baseline){a.ok(pct['#msg']<1,'baseline must reproduce missing top-level feedback');return pct}
 a.equal(result.phase,'play');const required=portrait?sels:['#board','.dpad','#pulse','#score','#count','#msg'];
 for(const k of required){a.ok(pct[k]>=99.5,label+' '+k+' top-level visibility '+pct[k]);const r=result.rects[k];a.ok(r.scrollW<=r.clientW+2,label+' '+k+' horizontal clipping');if(k==='#msg')a.ok(r.scrollH<=r.clientH+2,label+' feedback height')}
 for(const r of result.buttons){a.ok(r.w>=43.9&&r.h>=43.9,label+' small target '+r.id);if(portrait)a.ok(visible(r)>=99.5,label+' target outside fold '+r.id)}
 if(portrait){a.ok(result.scroll.w<=result.scroll.vw+1&&result.scroll.h<=result.scroll.vh+1,label+' portrait document overflow');a.equal(result.scroll.x,0);a.equal(result.scroll.y,0);a.ok(result.rects['#board'].h>=120,label+' board height')}
 a.equal(parent.scrollX,0);a.equal(parent.scrollY,0);
 return pct;
}
async function resumeIfPaused(f){if(await f.evaluate(()=>document.body.dataset.phase)==='paused'){await primary(f).click();await phase(f,'play')}}
async function setSize(p,f,w,h){await p.setViewportSize({width:w,height:h});await until(async()=>await f.evaluate(({w,h})=>Math.abs(innerWidth-w)<=1&&Math.abs(innerHeight-h)<=1,{w,h}),'iframe resize');await sleep(120);await resumeIfPaused(f)}
async function fullscreen(p,f,on){
 await f.locator('#full').click();
 await until(async()=>Boolean(await p.evaluate(()=>document.fullscreenElement)||await f.evaluate(()=>!!document.fullscreenElement))===on,'native fullscreen '+on);
 await sleep(120);await resumeIfPaused(f);
}
async function finishRoom(p,f,seed,mode,level){
 const prev=await stored(p),base=prev.checkpoints.ET.rounds[1].stats.score,plan=planner.plan(sim,seed,2,base);a.equal(plan.actions.at(-1),'ArrowUp');
 const k=await f.locator('#board').getAttribute('data-round');a.equal(k,'3');
 // Actual blocked move at the west wall; no step advances, then execute plan.
 await f.locator('#board').press('ArrowLeft');a.equal(await f.locator('#msg').evaluate(e=>e.classList.contains('warn')),true);
 await geometry(p,f,'actual stone warning before route',true);
 for(const key of plan.actions.slice(0,-1)){await f.locator('#board').press(key)}
 a.equal(await f.locator('#board').getAttribute('data-player'),config[2].exit[0]+','+(config[2].exit[1]+1));
 a.equal(await f.locator('#count').textContent(),'5 / 5');
 await f.evaluate(()=>{const observations=[];Object.defineProperty(window,'__r9Phases',{value:observations});
  const observe=()=>{const phase=document.body.dataset.phase,buttons=[...document.querySelectorAll('#dlgActions button')].map(e=>e.textContent);const last=observations.at(-1);if(!last||last.phase!==phase||JSON.stringify(last.buttons)!==JSON.stringify(buttons))observations.push({phase,buttons})};
  new MutationObserver(observe).observe(document.body,{attributes:true,attributeFilter:['data-phase']});
  new MutationObserver(observe).observe(document.querySelector('#dlgActions'),{childList:true,subtree:true});observe();
 });
 if(mode==='hold'&&engine==='chromium'){
  const b=await f.locator('.dpad .up').boundingBox(),cdp=await p.context().newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
  await phase(f,'reveal');await sleep(250);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
 }else if(mode==='canvas'){
  const v=await f.locator('#board').evaluate((e,exit)=>{const r=e.getBoundingClientRect(),s=Math.min(r.width/e.width,r.height/e.height);return {x:(r.width-e.width*s)/2+(exit[0]+.5)*76*s,y:(r.height-e.height*s)/2+(exit[1]+.5)*76*s}},config[2].exit);
  await f.locator('#board').tap({position:v});
 }else await f.locator('.dpad .up').tap();
 await phase(f,'reveal');await sleep(650);a.equal(await p.locator('#etArcade').isVisible(),true);a.equal(await f.evaluate(()=>document.body.dataset.phase),'reveal');
 const stages=await f.evaluate(()=>window.__r9Phases);a.ok(stages.some(x=>x.phase==='saving'&&x.buttons.length===0),'initial saving has no navigation');a.ok(stages.every(x=>x.phase!=='saving'||x.buttons.length===0),'no ghost navigation in initial save');
 const done=await stored(p);a.deepEqual(done.completed,all);a.deepEqual(done.checkpoints.ET.rounds.slice(0,2),prev.checkpoints.ET.rounds);a.deepEqual(done.checkpoints.ET.rounds[2].stats,JSON.parse(JSON.stringify(plan.stats)));
 a.ok(await f.locator('.resultcard').isVisible());a.equal(await f.locator('.et4-reflection').count(),0);
 // A new intentional touch must be accepted. A subsequent keyboard activation
 // and actual Atlas exit remain possible; no permanent pointer or timer lock.
 await primary(f).tap();await phase(f,'final');a.ok(await f.locator('.et4-reflection').isVisible());a.equal(await p.locator('#etArcade').isVisible(),true);
 const atlas=f.locator('#dlgActions').getByRole('button',{name:'Atlas',exact:true});await atlas.focus();await atlas.press('Enter');await p.locator('#atlas').waitFor({state:'visible'});await p.locator('#etArcade').waitFor({state:'detached'});
 a.deepEqual(await stored(p),done);pass('actual final upward input, save, cultural reveal, intentional touch, reflection, keyboard Atlas exit',{level,mode,seed,inputs:plan.actions.length,stats:plan.stats,stages});
}
async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});
 const level=li%2?'C1':'B1',seed=777+li*1000+ei*101;
 try{
  // Reproduce N02 on exact R8 baseline, then test the fixed deck. R8 N01
  // is independently reproduced in Claude's archive; do not require a flaky
  // failure to recur as a prerequisite to the deterministic fixed test.
  if(engine==='chromium'&&lang==='fr'){
   const c=await context(browser,raw(level,'solo',seed)),p=await c.newPage();try{const f=await start(p,'old',level,seed,2);const pct=await geometry(p,f,'exact audited baseline 390x844',true,true);pass('reproduced N02 against exact R8',{pct});await p.screenshot({path:path.join(out,'baseline-portrait.png')})}finally{await c.close()}
  }
  const c=await context(browser,raw(level,'solo',seed)),p=await c.newPage();
  try{
   const f=await start(p,'new',level,seed,2);
   for(const [w,h] of [[320,700],[390,844],[768,1024],[320,568]]){
    await setSize(p,f,w,h);await geometry(p,f,w+'x'+h+' normal',true);
    if(engine==='chromium'&&lang==='fr'&&w===320)await p.screenshot({path:path.join(out,w+'x'+h+'-normal.png')});
    await fullscreen(p,f,true);await geometry(p,f,w+'x'+h+' fullscreen',true);await fullscreen(p,f,false);
   }
   for(const [w,h] of [[844,390],[1366,820]]){await setSize(p,f,w,h);await geometry(p,f,w+'x'+h+' nonportrait control',false)}
   await setSize(p,f,390,844);pass('portrait normal/native fullscreen HUD + 44px targets + landscape/desktop parity',{count:evidence.geometry.length});
   await finishRoom(p,f,seed,engine==='chromium'&&li===0?'hold':li===3?'canvas':'tap',level);
   const completed=await stored(p);await p.goto(url('rollback',level));await owner(p);a.deepEqual(await stored(p),completed);await p.locator('#resume').click();await p.locator('#atlas').waitFor({state:'visible'});
   pass('compatible fallback preserves all eight earned artifacts and exact protected checkpoint');
  }finally{await c.close()}
  a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);pass('strict offline and zero JS/CSP violations');
 }catch(e){evidence.failure=String(e.stack||e);throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
