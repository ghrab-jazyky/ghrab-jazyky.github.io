'use strict';
// UI-only retest: actual iframe/browser geometry and input, same R2 game rules.
// Prior seven destinations and completed ET prefix use valid synthetic saves.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {ROOT,REL,build}=require('./R3_build_candidate.cjs'),R=require('../cq-r2/R2_core.cjs');
const R2=require('../cq-r2/R2_build_candidate.cjs');
const planner=require('../cq-r2/R2_route_planner.cjs');
const old=fs.readFileSync(path.join(ROOT,REL)),candidate=build(old);
const sim=planner.simulator(R2.build(old).child);
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const source=fs.readFileSync(path.join(ROOT,'docs/christmas-quest/ethiopia-et5/ET4_1_CERTIFIED_SOURCE.html'),'utf8');
const config=JSON.parse(source.match(/const LEVELS=(.*);/)[1]);
const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'fr',li=R.langs.indexOf(lang);
a.ok(li>=0&&['chromium','webkit'].includes(engine));
const origin='https://cq-r3.example',KEY='lsh.cq.progress.v2',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'];
const evidence={scope:'R3 actual browser geometry and touch + keyboard, routed HTTPS, no real device/Pages',engine,lang,sha:candidate.report.candidateSha,checks:[],geometry:[],fullscreen:[],errors:[],csp:[],external:[],workers:[]};
const out=path.join(ROOT,'cq-r3-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=20000){const limit=Date.now()+ms;while(Date.now()<limit){const v=await fn();if(v)return v;await sleep(75)}throw Error('Timeout: '+label)}
function pass(label,detail={}){evidence.checks.push({label,...detail});console.log('PASS '+label+' '+JSON.stringify(detail))}
const scores=[1170,2600,4510];
function raw(level,mode,seed,legacy=0){
 return {...fixture,language:lang,level,mode,visitedIntro:true,currentCountry:'ET',completed:legacy===3?all:prefix,artifacts:[...fixture.artifacts,{countryId:'AU',artifactId:'au-summer-lantern'},...(legacy===3?[{countryId:'ET',artifactId:'et-lost-calendar'}]:[])],checkpoints:{...fixture.checkpoints,AU:{missionVersion:1,seed:123456,started:true,rounds:[900,2100,3645].map((score,round)=>({round,stats:{score,hits:[6,8,10][round],shots:[6,8,10][round],quizCorrect:0,powerUsed:0,emptyBoard:false},lang,level,mode}))},ET:{missionVersion:1,seed,started:legacy>0,activeRound:legacy>0&&legacy<3?legacy:null,rounds:scores.slice(0,legacy).map((score,round)=>({round,stats:{score,hearts:[3,1,1][round],fragments:[...R.legacyOrders[round]]},lang,level,mode}))}},settings:{...fixture.settings,music:false,effects:false,reducedMotion:'on'},finalesSeen:[]};
}
const stored=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const url=level=>origin+'/new.html?lang='+lang+'&level='+level+'&zamek=1';
const owner=p=>p.waitForFunction(()=>typeof CQ==='object'&&document.documentElement.dataset.cqSession==='owner',null,{timeout:30000});
async function context(browser,save){
 const c=await browser.newContext({viewport:{width:1366,height:820},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'allow',storageState:{cookies:[],origins:[{origin,localStorage:[{name:KEY,value:JSON.stringify(save)},{name:GATE,value:'enabled'}]}]}});
 c.on('serviceworker',w=>evidence.workers.push(w.url()));
 c.on('request',r=>{const u=new URL(r.url());if(u.origin!==origin&&!['about:','data:'].includes(u.protocol))evidence.external.push(u.href)});
 await c.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('R3_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,url:location.href}))));
 c.on('page',p=>{p.on('pageerror',e=>evidence.errors.push(e.message));p.on('console',m=>{if(/R3_CSP|violates the following Content Security Policy/i.test(m.text()))evidence.csp.push(m.text())})});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){evidence.external.push(u.href);return r.abort()}return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:u.pathname==='/new.html'?candidate.html:'<!doctype html><title>Fixture only</title>'})});
 return c;
}
async function frame(p){
 if(!await p.locator('#etArcade').isVisible()){await p.locator('#resume').click();await p.locator('#etArcade').waitFor({state:'visible'})}
 a.equal(await p.locator('#etArcade').getAttribute('sandbox'),'allow-scripts');
 a.equal(await p.locator('#etArcade').getAttribute('allow'),'fullscreen *');
 a.equal(await p.locator('#etArcade').getAttribute('allowfullscreen'),'');
 return until(async()=>{for(const f of p.frames())if(f.parentFrame()===p.mainFrame()&&f.url()==='about:srcdoc'&&await f.evaluate(()=>!!document.querySelector('#board')&&!['connecting',undefined].includes(document.body.dataset.phase)).catch(()=>false))return f},'ET handshake');
}
const primary=f=>f.locator('#dlgActions button.primary').first();
const phase=(f,s)=>f.waitForFunction(s=>document.body.dataset.phase===s,s,{timeout:20000});
const views=[[320,700],[390,844],[768,1024],[1366,820],[568,320],[667,375],[844,390],[932,430],[1024,500]];
const landscapes=views.filter(([w,h])=>h<=500&&w>h);
async function resize(p,f,w,h){
 await p.setViewportSize({width:w,height:h});
 await f.waitForFunction(({w,h})=>innerWidth===w&&Math.abs(innerHeight-h)<=2,{w,h},{timeout:10000});
 await f.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
}
async function geometry(f,kind,label){
 const data=await f.evaluate(()=>{
  const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
  const vis=e=>{const s=getComputedStyle(e);return e.getClientRects().length&&s.visibility!=='hidden'&&s.display!=='none'};
  function item(e){
   const b=rect(e),r=document.createRange();r.selectNodeContents(e);
   const txt=[...r.getClientRects()].filter(x=>x.width&&x.height).map(x=>({left:x.left,right:x.right,top:x.top,bottom:x.bottom}));
   const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2,hit=document.elementFromPoint(x,y);
   return {id:e.id||e.dataset.dir||e.textContent.trim(),text:e.textContent.trim(),b,txt,hit:hit===e||e.contains(hit),disabled:e.disabled,sw:e.scrollWidth,cw:e.clientWidth};
  }
  const board=document.querySelector('#board'),b=rect(board),scale=Math.min(b.width/board.width,b.height/board.height);
  const dlg=document.querySelector('.dialog'),body=document.querySelector('#dlgBody'),actions=document.querySelector('#dlgActions');
  return {w:innerWidth,h:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,bodyScroll:document.body.scrollHeight,
   board:b,bitmap:{width:board.width*scale,height:board.height*scale},phase:document.body.dataset.phase,
   play:[...document.querySelectorAll('.topright button,.dpad button,.act button,.actions button')].filter(vis).map(item),
   dialog:rect(dlg),body:rect(body),bodySH:body.scrollHeight,bodyCH:body.clientHeight,bodyOverflow:getComputedStyle(body).overflowY,bodyTop:body.scrollTop,actions:rect(actions),
   ctas:[...actions.querySelectorAll('button')].filter(vis).map(item)};
 });
 const fail=(m,detail={})=>a.fail(label+' '+m+' '+JSON.stringify(detail));
 const inside=(b,w,h)=>b.left>=-1&&b.top>=-1&&b.right<=w+1&&b.bottom<=h+1;
 function button(e,withinViewport){
  if(e.b.width<43.5||e.b.height<43.5)fail('undersized control',e);
  if(e.sw>e.cw+1||e.txt.some(t=>t.left<e.b.left-1||t.right>e.b.right+1||t.top<e.b.top-1||t.bottom>e.b.bottom+1))fail('clipped label',e);
  if(withinViewport&&(!inside(e.b,data.w,data.h)||!e.hit))fail('control outside viewport or covered',e);
 }
 if(data.scrollW>data.w+1)fail('document horizontal overflow',data);
 if(kind==='play'){
  if(data.board.width<=0||data.board.height<=0||data.bitmap.width<100||data.bitmap.height<80||data.board.left<-1||data.board.right>data.w+1)fail('board layout',data);
  const short=data.h<=500&&data.w>data.h&&data.w>=480;
  for(const e of data.play){button(e,short);if(e.b.left<-1||e.b.right>data.w+1)fail('horizontal control overflow',e)}
  if(short){
   if(data.scrollH>data.h+1||data.bodyScroll>data.h+1||!inside(data.board,data.w,data.h))fail('landscape page scroll or board clipped',data);
   a.equal(data.play.filter(x=>['0,-1','-1,0','0,1','1,0'].includes(x.id)).length,4,'all four directional buttons');
   a.ok(data.play.some(x=>x.id==='pulse'),'pulse visible');
  }
 }else{
  if(!inside(data.dialog,data.w,data.h)||!inside(data.actions,data.w,data.h))fail('dialog/action bounds',data);
  if(data.body.height<24||!['auto','scroll'].includes(data.bodyOverflow))fail('dialog body is not independently scrollable',data);
  if(data.body.bottom>data.actions.top+1)fail('dialog body overlaps actions',data);
  a.ok(data.ctas.length>=1,label+' dialog actions');
  for(const e of data.ctas)button(e,true);
  a.equal(await f.locator('#dlgActions button>.r3-cta-label').count(),data.ctas.length,'one explicit label per dialog action');
 }
 evidence.geometry.push({label,kind,...data});
 console.log('GEOMETRY '+JSON.stringify({label,kind,w:data.w,h:data.h,playButtons:data.play.length,ctas:data.ctas.length,bodyHeight:data.body.height,scrollHeight:data.bodySH,bitmap:data.bitmap}));
 return data;
}
async function checkDialog(p,f,label,viewset=views){
 for(const [w,h] of viewset){await resize(p,f,w,h);await geometry(f,'dialog',label+' '+w+'x'+h)}
}
async function checkPlay(p,f,label,viewset=views){
 for(const [w,h] of viewset){await resize(p,f,w,h);await geometry(f,'play',label+' '+w+'x'+h)}
}
async function readBrief(f,mode,level,seed,r){
 await f.locator('#stepChoice').check();await primary(f).click();
 const brief=R.briefing(seed,r,lang,level,mode);
 await f.locator('.brief li').first().waitFor();
 a.deepEqual(await f.locator('.brief li').allTextContents(),brief.lines);
 a.equal(await f.locator('.et-touch-guide').count(),1);
 a.ok((await f.locator('.et-touch-guide').innerText()).length>80);
 if(mode==='pair')a.equal(await f.locator('.et4-pair').innerText(),brief.pair);
}
async function enter(f,mode){
 if(mode==='pair'){await primary(f).click();await phase(f,'handoff');a.equal(await f.locator('.brief,.et4-pair').count(),0)}
 await primary(f).click();await phase(f,'play');
}
const board=f=>f.locator('#board').evaluate(c=>({pos:c.dataset.player.split(',').map(Number),grid:c.dataset.grid.split('/').map(r=>r.split('')),count:Number(document.querySelector('#count').textContent.split('/')[0]),score:Number(document.querySelector('#score').textContent),hp:document.querySelector('#hearts').textContent.split('♥').length-1,phase:document.body.dataset.phase}));
async function tapCell(p,f,x,y){
 const q=await f.locator('#board').evaluate((c,{x,y})=>{const b=c.getBoundingClientRect(),s=Math.min(b.width/c.width,b.height/c.height);return {x:b.left+(b.width-c.width*s)/2+(x+.5)*76*s,y:b.top+(b.height-c.height*s)/2+(y+.5)*76*s}},{x,y});
 const iframe=await p.locator('#etArcade').boundingBox();a.ok(iframe,'iframe rect');
 await p.touchscreen.tap(iframe.x+q.x,iframe.y+q.y);
}
async function scrollBody(f){
 const body=f.locator('#dlgBody'),m=await body.evaluate(e=>({ch:e.clientHeight,sh:e.scrollHeight,top:e.scrollTop}));
 if(m.sh>m.ch+2){
  const read=()=>body.evaluate(e=>({top:e.scrollTop,max:Math.max(0,e.scrollHeight-e.clientHeight),height:e.clientHeight,focused:document.activeElement===e}));
  async function press(key,predicate){
   await body.press(key);
   const v=await until(async()=>{const s=await read();return s.focused&&predicate(s)?s:null},'keyboard scroll '+key,4000);
   a.ok(v.focused,'scroll body retains keyboard focus');return v;
  }
  await body.focus();
  await press('Home',s=>s.top===0);
  const end=await press('End',s=>s.max>2&&Math.abs(s.top-s.max)<=1);
  await geometry(f,'dialog','after keyboard End');
  await press('Home',s=>s.top===0);
  const down=await press('PageDown',s=>s.top>0);
  await press('PageUp',s=>s.top===0);
  const arrow=await press('ArrowDown',s=>s.top>0);
  await press('ArrowUp',s=>s.top===0);
  // Repeated endpoint changes test against lingering native smooth scrolling.
  await press('End',s=>Math.abs(s.top-s.max)<=1);
  await press('Home',s=>s.top===0);
  await sleep(120);
  const final=await read();a.equal(final.top,0,'Home remains at top after rendering');
  await geometry(f,'dialog','after keyboard Home');
  pass('R3-B01 explicit keyboard scroll endpoints and focus',{max:end.max,pageDown:down.top,arrowDown:arrow.top,final:final.top});
 }
}
async function fullscreen(p,f){
 await resize(p,f,844,390);
 const support=await f.evaluate(()=>({api:typeof document.documentElement.requestFullscreen==='function',enabled:document.fullscreenEnabled===true,
  isolated:(()=>{try{void parent.localStorage;return false}catch{return true}})()}));
 a.equal(support.isolated,true,'fullscreen delegation must not grant parent storage access');
 const button=f.locator('#full');a.equal(await button.getAttribute('aria-pressed'),'false');
 if(!support.api){
  const before=await board(f);await button.click();
  a.equal(await f.evaluate(()=>!!document.fullscreenElement),false);
  a.deepEqual(await board(f),before,'unsupported fullscreen leaves game unchanged');
  evidence.fullscreen.push({supported:false,reason:'Fullscreen API not present',fallback:true});
  pass('fullscreen unavailable: graceful fallback, no game state change');return;
 }
 a.equal(support.enabled,true,'native fullscreen API present but permission not delegated');
 const before=await board(f);
 await button.click();
 await until(async()=>await f.evaluate(()=>!!document.fullscreenElement),'actual native fullscreen entry',8000);
 await p.waitForFunction(()=>document.fullscreenElement?.id==='etArcade',null,{timeout:8000});
 await until(async()=>await button.getAttribute('aria-pressed')==='true','fullscreen active accessibility state',4000);
 const actual=await geometry(f,'play','actual fullscreen');
 a.deepEqual(await board(f),before,'entry does not mutate step-mode game state');
 evidence.fullscreen.push({supported:true,entered:true,viewport:[actual.w,actual.h]});
 await button.click();await f.waitForFunction(()=>!document.fullscreenElement,null,{timeout:8000});
 await p.waitForFunction(()=>!document.fullscreenElement,null,{timeout:8000});
 await until(async()=>await button.getAttribute('aria-pressed')==='false','fullscreen exited accessibility state',4000);
 await resize(p,f,844,390);
 a.deepEqual(await board(f),before,'exit does not mutate step-mode game state');
 pass('actual fullscreen entry/exit in parent and opaque child, state preserved',{viewport:[actual.w,actual.h]});
}
async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});let active=null;
 try{
  for(const [idx,{level,mode,seed,legacy}] of [{level:'A1',mode:'solo',seed:777+li*1000,legacy:0},{level:'C2',mode:'pair',seed:1282+li*1000,legacy:2}].entries()){
   const c=await context(browser,raw(level,mode,seed,legacy));const p=await c.newPage();active=p;
   await p.goto(url(level));await owner(p);let f=await frame(p);
   a.equal((await stored(p)).checkpoints.ET.rounds.length,legacy);
   await checkDialog(p,f,level+' arrival');
   await resize(p,f,844,390);await readBrief(f,mode,level,seed,legacy);
   await checkDialog(p,f,level+' briefing');await resize(p,f,844,390);await scrollBody(f);
   if(engine==='chromium')await p.screenshot({path:path.join(out,level+'-briefing-844x390.png')});
   if(mode==='pair'){await primary(f).click();await phase(f,'handoff');a.equal(await f.locator('.brief,.et4-pair').count(),0);await checkDialog(p,f,level+' handoff');await primary(f).click();await phase(f,'play')}else await enter(f,mode);
   await until(async()=>(await stored(p)).checkpoints.ET.activeRound===legacy,'ack start');
   await checkPlay(p,f,level+' play');
   await resize(p,f,844,390);
   if(engine==='chromium')await p.screenshot({path:path.join(out,level+'-play-844x390.png')});
   await fullscreen(p,f);
   // Real pause/briefing navigation, all long French buttons remain inside targets.
   await f.locator('#pause').click();await phase(f,'paused');await checkDialog(p,f,level+' paused');
   await resize(p,f,844,390);if(engine==='chromium')await p.screenshot({path:path.join(out,level+'-pause-844x390.png')});
   await primary(f).click();await phase(f,'play');await resize(p,f,844,390);
   // Actual direction button and adjacent-cell/own-cell touch. Reset afterwards
   // so the deterministic final-room regression starts from the original state.
   const before=await board(f),neighbors=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>before.grid[before.pos[1]+dy]?.[before.pos[0]+dx]==='.');
   a.ok(neighbors.length);const [dx,dy]=neighbors[0];
   await f.locator('[data-dir="'+dx+','+dy+'"]').tap();
   let after=await board(f);a.deepEqual(after.pos,[before.pos[0]+dx,before.pos[1]+dy],'real D-pad touch');
   await tapCell(p,f,before.pos[0],before.pos[1]);after=await board(f);a.deepEqual(after.pos,before.pos,'letterboxed canvas tap maps correct tile');
   await tapCell(p,f,...after.pos);await f.waitForFunction(()=>document.querySelector('#pulse').disabled&&document.body.dataset.phase==='play');
   pass('actual touch: D-pad, adjacent board tile and own-tile pulse',{level,mode});
   await f.locator('#restart').click();await phase(f,'confirm');await checkDialog(p,f,level+' restart',landscapes);
   await primary(f).click();await phase(f,'brief');a.equal(await f.locator('.et-touch-guide').count(),1);
   if(idx===1){
    // Full real final room at landscape resolution, using the certified R2
    // step-model solely to plan a route. No injected game state or fake award.
    await resize(p,f,844,390);await enter(f,mode);
    const base=(await board(f)).score,plan=planner.plan(sim,seed,2,base);
    for(const k of plan.actions)await f.locator('#board').press(k);
    await phase(f,'reveal');
    const done=await until(async()=>{const v=await stored(p);return v.completed.length===8?v:null},'real final room saved');
    a.deepEqual(done.checkpoints.ET.rounds[2].stats,JSON.parse(JSON.stringify(plan.stats)));
    a.deepEqual(done.completed,all);a.equal(done.artifacts.at(-1).artifactId,'et-lost-calendar');
    await checkDialog(p,f,level+' reveal');
    await resize(p,f,844,390);await scrollBody(f);
    if(engine==='chromium')await p.screenshot({path:path.join(out,level+'-reveal-844x390.png')});
    await primary(f).click();await phase(f,'final');await checkDialog(p,f,level+' destination finale');
    pass('real final room/reveal/finale and persisted seeded stats unchanged',{level,mode,inputs:plan.actions.length});
   }
   await c.close();active=null;pass('responsive variant complete',{level,mode});
  }
  a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);
  a.equal(evidence.fullscreen.length,2,'two fullscreen scenarios covered');
  pass('strict offline and zero JS/CSP violations',{geometry:evidence.geometry.length,fullscreen:evidence.fullscreen});
 }catch(e){evidence.failure=String(e.stack||e);if(engine==='chromium'&&active&&!active.isClosed())await active.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
