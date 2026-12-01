'use strict';
// Exact R2.2 candidate. 48 language/CEFR/mode combinations distributed
// over eight real Chromium/WebKit jobs. Prior seven chapters use valid fixtures.
// All ET rooms use real keyboard controls; no production writes.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {ROOT,REL,build}=require('./R2_build_candidate.cjs'),R=require('./R2_core.cjs');
const old=fs.readFileSync(path.join(ROOT,REL)),candidate=build(old);
a.equal(candidate.report.candidateSha,'3367a73d095dfb77df0ac72d5abea933f4012f52b8e224280cfbb572ced69af1');
const planner=require('./R2_route_planner.cjs');
const simulator=planner.simulator(candidate.child);
const migrationOnly=process.env.CQ_MIGRATION_ONLY==='1',diagnostic=process.env.CQ_CSP_DIAGNOSTIC==='1';
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const source=fs.readFileSync(path.join(ROOT,'docs/christmas-quest/ethiopia-et5/ET4_1_CERTIFIED_SOURCE.html'),'utf8');
const config=JSON.parse(source.match(/const LEVELS=(.*);/)[1]);
const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'en',li=R.langs.indexOf(lang),ei=engine==='webkit'?1:0;
a.ok(li>=0&&['chromium','webkit'].includes(engine));
const origin='https://cq-r2.example',KEY='lsh.cq.progress.v2',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'];
const evidence={scope:'Actual keyboard input, routed HTTPS (not Pages), synthetic prior 7 destinations; no physical-device/language audit',engine,lang,sha:candidate.report.candidateSha,cases:[],checks:[],errors:[],csp:[],external:[],workers:[]};
const out=path.join(ROOT,'cq-r2-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=20000){const limit=Date.now()+ms;while(Date.now()<limit){const v=await fn();if(v)return v;await sleep(75)}throw Error('Timeout: '+label)}
function pass(label,detail={}){evidence.checks.push({label,...detail});console.log('PASS '+label+' '+JSON.stringify(detail))}
const scores=[1170,2600,4510];
function raw(level,mode,seed,legacy=0){
 const r={...fixture,language:lang,level,mode,visitedIntro:true,currentCountry:'ET',completed:legacy===3?all:prefix,artifacts:[...fixture.artifacts,{countryId:'AU',artifactId:'au-summer-lantern'},...(legacy===3?[{countryId:'ET',artifactId:'et-lost-calendar'}]:[])],checkpoints:{...fixture.checkpoints,AU:{missionVersion:1,seed:123456,started:true,rounds:[900,2100,3645].map((score,round)=>({round,stats:{score,hits:[6,8,10][round],shots:[6,8,10][round],quizCorrect:0,powerUsed:0,emptyBoard:false},lang,level,mode}))},ET:{missionVersion:1,seed,started:legacy>0,activeRound:legacy>0&&legacy<3?legacy:null,rounds:scores.slice(0,legacy).map((score,round)=>({round,stats:{score,hearts:[3,1,1][round],fragments:[...R.legacyOrders[round]]},lang,level,mode}))}},settings:{...fixture.settings,music:false,effects:false,reducedMotion:'on'},finalesSeen:legacy===3?['grand']:[]};
 return r;
}
const stored=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const url=(level,legacy=false)=>origin+'/'+(legacy?'old':'new')+'.html?lang='+lang+'&level='+level+'&zamek=1';
const owner=p=>p.waitForFunction(()=>typeof CQ==='object'&&document.documentElement.dataset.cqSession==='owner',null,{timeout:30000});
async function context(browser,save){
 const c=await browser.newContext({viewport:{width:1366,height:820},reducedMotion:'reduce',serviceWorkers:'allow',storageState:{cookies:[],origins:[{origin,localStorage:[{name:KEY,value:JSON.stringify(save)},{name:GATE,value:'enabled'}]}]}});
 c.on('serviceworker',w=>evidence.workers.push(w.url()));
 c.on('request',r=>{const u=new URL(r.url());if(u.origin!==origin&&!['about:','data:'].includes(u.protocol))evidence.external.push(u.href)});
 await c.addInitScript(()=>{
  document.addEventListener('securitypolicyviolation',e=>console.log('R2_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,column:e.columnNumber,disposition:e.disposition,sample:e.sample,url:location.href})));
  // Test-only canvas observer. Captures actual drawn glyphs, not solution data.
  const real=CanvasRenderingContext2D.prototype.fillText,seen={};
  Object.defineProperty(window,'__r2Glyphs',{value:seen});
  CanvasRenderingContext2D.prototype.fillText=function(t,x,y,...rest){
   if(this.canvas.id==='board'&&['?','☾','✦','☀','♢','♨'].includes(String(t))){
    const m=this.getTransform(),px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f;
    seen[Math.floor(px/76)+','+Math.floor(py/76)]=String(t);
   }
   return real.call(this,t,x,y,...rest);
  };
 });
 c.on('page',p=>{p.on('pageerror',e=>evidence.errors.push(e.message));p.on('console',m=>{if(/R2_CSP|violates the following Content Security Policy/i.test(m.text()))evidence.csp.push(m.text())})});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){evidence.external.push(u.href);return r.abort()}return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:u.pathname==='/old.html'?old:u.pathname==='/new.html'?candidate.html:'<!doctype html><title>Fixture only</title>'})});
 return c;
}
async function frame(p){
 if(!await p.locator('#etArcade').isVisible()){await p.locator('#resume').click();await p.locator('#etArcade').waitFor({state:'visible'})}
 a.equal(await p.locator('#etArcade').getAttribute('sandbox'),'allow-scripts');
 return until(async()=>{for(const f of p.frames())if(f.parentFrame()===p.mainFrame()&&f.url()==='about:srcdoc'&&await f.evaluate(()=>!!document.querySelector('#board')&&!['connecting',undefined].includes(document.body.dataset.phase)).catch(()=>false))return f},'ET handshake');
}
const dirs=[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']];
const coord=(x,y)=>x+','+y;
function pathTo(grid,from,to,allowMist=false,avoid=null){const q=[{x:from[0],y:from[1],path:[]}],seen=new Set([from.join(',')]);for(let j=0;j<q.length;j++){const v=q[j];if(v.x===to[0]&&v.y===to[1])return v.path;for(const [dx,dy,k] of dirs){const x=v.x+dx,y=v.y+dy,t=grid[y]?.[x],id=coord(x,y);if(!seen.has(id)&&(t==='.'||allowMist&&t==='M')&&(!avoid||!avoid.has(id))){seen.add(id);q.push({x,y,path:[...v.path,{x,y,k}]})}}}return null}
function blastZone(grid,pos,radius){const hit=new Set([pos.join(',')]);for(const [dx,dy] of dirs)for(let k=1;k<=radius;k++){const x=pos[0]+dx*k,y=pos[1]+dy*k,v=grid[y]?.[x];if(!v||v==='#')break;hit.add(coord(x,y));if(v==='M')break}return hit}
let inputCount=0;

async function board(f){return f.locator('#board').evaluate(c=>({pos:c.dataset.player.split(',').map(Number),grid:c.dataset.grid.split('/').map(r=>r.split('')),round:Number(c.dataset.round),mistakes:Number(c.dataset.mistakes),phase:document.body.dataset.phase,count:Number(document.querySelector('#count').textContent.split('/')[0]),charge:document.body.dataset.phase==='play'&&document.querySelector('#pulse').disabled,score:Number(document.querySelector('#score').textContent),hp:document.querySelector('#hearts').textContent.split('♥').length-1}))}
async function finishCharge(f){let s=await board(f);if(!s.charge)return;const avoid=blastZone(s.grid,s.pos,3);let best=null;for(let y=1;y<s.grid.length-1;y++)for(let x=1;x<s.grid[0].length-1;x++){if(s.grid[y][x]!=='.'||avoid.has(coord(x,y)))continue;const route=pathTo(s.grid,s.pos,[x,y]);if(route&&route.length<=3&&(!best||route.length<best.length))best=route}for(const v of best||[]){s=await board(f);if(s.phase!=='play'||!s.charge)return;await input(f,v.k)}for(let j=0;j<3;j++){s=await board(f);if(s.phase!=='play'||!s.charge)break;await input(f,'.')}}
async function navigate(f,to,expectedCount,avoid=null,wrongGoal=null){for(let j=0;j<520;j++){const s=await board(f);if(s.phase!=='play'||(wrongGoal!==null&&s.mistakes>=wrongGoal)||(expectedCount!==null&&s.count>=expectedCount)||(wrongGoal===null&&expectedCount===null&&s.pos.join(',')===to.join(',')))return s;if(s.charge){await finishCharge(f);continue}const route=pathTo(s.grid,s.pos,to,true,avoid)||pathTo(s.grid,s.pos,to,true);a.ok(route&&route.length,'path to '+to+' from '+s.pos);const v=route[0];if(s.grid[v.y][v.x]==='M'){await input(f,'Space');await finishCharge(f)}else await input(f,v.k)}throw Error('navigation exhausted to '+to)}

let tracking=null;
async function input(f,k){
 const b=await board(f);await f.locator('#board').press(k);inputCount++;const c=await board(f);
 if(!tracking||b.round!==c.round||b.phase!=='play'||c.phase!=='play')return;
 let newSeals=0,reopens=0;
 for(let y=0;y<b.grid.length;y++)for(let x=0;x<b.grid[y].length;x++){
  if(b.grid[y][x]==='M'&&c.grid[y][x]==='.'){
   const id=coord(x,y);if(tracking.opened.has(id))reopens++;else{tracking.opened.add(id);newSeals++}
  }
 }
 const gain=200*Math.max(0,c.count-b.count),item= c.pos.join(',')!==b.pos.join(',')&&config[b.round-1].items.some(v=>v.slice(0,2).join(',')===c.pos.join(','))?50:0;
 if(reopens&&!newSeals&&!gain&&!item){a.ok(c.score<=b.score,'reopened seal must not award points');tracking.reopenProof+=reopens}
 if(c.mistakes>b.mistakes){
  a.equal(c.mistakes,b.mistakes+1,'one mistake per wrong entry');
  a.ok(c.score<=Math.max(tracking.base,b.score+35*newSeals+gain+item-R.penaltyFor(b.round-1)),'wrong choice reduces score, bounded by room base');
  tracking.penalties++;
 }
}
const primary=f=>f.locator('#dlgActions button.primary').first();
const pieces=(seed,r)=>config[r].pieces.map(([x,y],j)=>[x,y,R.placementFor(seed,r)[j]]);
const avoidOthers=(ps,target)=>new Set(ps.filter(v=>v[2]!==target).map(v=>v.slice(0,2).join(',')));
async function start(f,seed,r,level,mode){
 await f.locator('#stepChoice').check();await primary(f).click();
 const b=R.briefing(seed,r,lang,level,mode);
 await f.locator('.brief li').first().waitFor();
 a.deepEqual(await f.locator('.brief li').allTextContents(),b.lines,'generated localized briefing shown verbatim');
 a.equal(await f.locator('html').getAttribute('lang'),lang);a.equal(await f.locator('body').getAttribute('data-cq-level'),level);
 if(mode==='pair'){
  a.equal(await f.locator('.et4-pair').innerText(),b.pair);
  await primary(f).click();await f.waitForFunction(()=>document.body.dataset.phase==='handoff');
  a.equal(await f.locator('.brief,.et4-pair').count(),0,'private clues removed from explorer screen');
 }
 await primary(f).click();await f.waitForFunction(()=>document.body.dataset.phase==='play');
 const coords=pieces(seed,r).map(v=>v.slice(0,2).join(','));
 await f.waitForFunction(cs=>cs.every(k=>window.__r2Glyphs?.[k]==='?'),coords);
 a.equal((await board(f)).mistakes,0);
}
async function wrongAttempt(f,ps,order){
 // The solver knows the expected rule and deliberately chooses a different
 // fragment first, as a controlled negative test, not a reading assessment.
 const wrong=ps.find(x=>x[2]!==order[0]),to=wrong.slice(0,2),avoid=avoidOthers(ps,wrong[2]);
 const s=await navigate(f,to,null,avoid,1);
 a.equal(s.count,0,'wrong symbol cannot advance sequence');a.equal(s.mistakes,1);
 if(s.pos.join(',')===to.join(',')){
  await input(f,'.');a.equal((await board(f)).mistakes,1,'standing on wrong tile is not repeatedly penalized');
 }
 let b=await board(f);
 if(b.pos.join(',')===to.join(',')){
  const leave=dirs.find(([dx,dy])=>b.grid[b.pos[1]+dy]?.[b.pos[0]+dx]==='.'&&!avoid.has(coord(b.pos[0]+dx,b.pos[1]+dy)));
  a.ok(leave,'exit wrong tile');await input(f,leave[2]);b=await board(f);
 }
 a.equal(b.grid[to[1]][to[0]],'M','wrong fragment resealed after departure');
 const again=await navigate(f,to,null,avoid,2);
 a.equal(again.count,0);a.equal(again.mistakes,2,'repeat wrong choice requires reopening and incurs new penalty');
 if(again.pos.join(',')===to.join(',')){
  const leave=dirs.find(([dx,dy])=>again.grid[again.pos[1]+dy]?.[again.pos[0]+dx]==='.'&&!avoid.has(coord(again.pos[0]+dx,again.pos[1]+dy)));
  a.ok(leave,'leave second wrong tile');await input(f,leave[2]);
 }
 a.ok(tracking.penalties>=2,'two actual penalty observations');
 a.ok(tracking.reopenProof>=1,'real reopened seal proved no duplicate score');
 pass('wrong symbol: two penalties, no repeated standing penalty, reseal and no extra score',{symbol:wrong[2]});
}
async function room(p,f,r,level,mode,seed,negative=false){
 await start(f,seed,r,level,mode);
 await until(async()=>(await stored(p)).checkpoints.ET.activeRound===r,'saved start');
 const ps=pieces(seed,r),order=R.orderFor(seed,r),before=inputCount,base=(await board(f)).score;
 tracking={base,opened:new Set(),reopenProof:0,penalties:0};
 if(negative)await wrongAttempt(f,ps,order);
 let predicted=null;
 if(r===2&&!negative){
  // The old greedy driver repeatedly ran through the same hazard. Plan an
  // informed route with the exact step mechanics, then play it in the browser.
  // Never inject moves/state into the page; all actions remain keyboard input.
  predicted=planner.plan(simulator,seed,r,base);
  for(const k of predicted.actions)await input(f,k);
  a.equal((await board(f)).count,order.length,'planned real keyboard route recovered all five symbols');
 }else{
  for(let j=0;j<order.length;j++){
   const piece=ps.find(v=>v[2]===order[j]),avoid=new Set(ps.filter(v=>!order.slice(0,j+1).includes(v[2])).map(v=>v.slice(0,2).join(',')));
   const s=await navigate(f,piece.slice(0,2),j+1,avoid);
   a.ok(s.count>=j+1,'real controls recovered '+piece[2]);
  }
  await navigate(f,config[r].exit,null);
 }
 await f.waitForFunction(()=>document.body.dataset.phase==='reveal',null,{timeout:20000});
 const state=await until(async()=>{const v=await stored(p);return v.checkpoints.ET.rounds.length===r+1?v:null},'acknowledged new round');
 const rec=state.checkpoints.ET.rounds[r],b=await board(f);
 a.deepEqual(rec.stats.fragments,order);a.equal(rec.stats.mistakes,b.mistakes);a.equal(rec.stats.score,b.score);a.equal(rec.stats.hearts,b.hp);
 if(predicted)a.deepEqual(rec.stats,JSON.parse(JSON.stringify(predicted.stats)),'actual browser route matches planned outcome');
 a.equal(rec.lang,lang);a.equal(rec.level,level);a.equal(rec.mode,mode);
 a.equal(state.artifacts.filter(x=>x.countryId==='ET').length,r===2?1:0);
 const result={round:r+1,seed,order,placement:ps,score:b.score,hearts:b.hp,mistakes:b.mistakes,inputs:inputCount-before,reopens:tracking.reopenProof};
 tracking=null;return result;
}
async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});let active=null;
 try{
  if(diagnostic){
   // Dedicated instrumentation reproduction, independent of the certification
   // arrays. No screenshot is performed in functional WebKit jobs.
   a.equal(engine,'webkit');const c=await context(browser,raw('A1','solo',3777));const p=await c.newPage();active=p;
   await p.goto(url('A1'));await owner(p);const f=await frame(p);await start(f,3777,0,'A1','solo');
   await sleep(250);a.deepEqual(evidence.csp,[],'no CSP before screenshot');
   const styles=await f.evaluate(()=>[...document.querySelectorAll('style')].map(e=>({sheet:!!e.sheet,rules:e.sheet?.cssRules?.length||0})));
   a.ok(styles.length&&styles.every(x=>x.sheet&&x.rules>0),'child stylesheet applied');
   const baseline={csp:[...evidence.csp],errors:[...evidence.errors]};
   await p.screenshot({path:path.join(out,'diagnostic-default.png')});await sleep(250);
   const defaultEvents=[...evidence.csp];console.log('R2_SCREENSHOT_DIAGNOSTIC '+JSON.stringify({baseline,defaultEvents}));
   evidence.screenshotDiagnostic={baseline,defaultEvents,styles};
   // A second isolated screenshot can help pinpoint the default caret shim.
   // Preserve all diagnostics, do not allow any of these events in the main matrix.
   await p.screenshot({path:path.join(out,'diagnostic-initial-caret.png'),caret:'initial',animations:'allow'});await sleep(250);
   evidence.screenshotDiagnostic.afterInitialCaret=[...evidence.csp];console.log('R2_SCREENSHOT_INITIAL_CARET '+JSON.stringify(evidence.screenshotDiagnostic.afterInitialCaret));
   a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);
   a.ok(defaultEvents.length>0&&defaultEvents.every(x=>x.includes('style-src-elem')&&x.includes('inline')),'reproduce screenshot-induced style violation');
   pass('isolated WebKit screenshot reproduces style CSP; pre-capture runtime had none');
   await c.close();return;
  }
  const variants=R.levels.flatMap((level,j)=>R.modes.map((mode,k)=>({level,mode,seed:777+li*1000+j*101+k*37,run:(li+j)%2===ei}))).filter(x=>x.run);
  a.equal(variants.length,6);
  for(const [idx,{level,mode,seed}] of (migrationOnly?[]:variants).entries()){
   const c=await context(browser,raw(level,mode,seed));let p=await c.newPage();active=p;
   await p.goto(url(level));await owner(p);
   let state=await stored(p);a.deepEqual(state.completed,prefix);a.equal(state.checkpoints.ET.missionVersion,2);a.equal(state.checkpoints.ET.seed,seed);
   const historical=state.artifacts,rounds=[];
   let f=await frame(p);
   for(let r=0;r<3;r++){
    rounds.push(await room(p,f,r,level,mode,seed,idx===0&&r===0));
    // Targeted handover test: carry v2 records through the R1 exclusive gate.
    if(idx===0&&r===0){
     const prior=await stored(p),q=await c.newPage();await q.goto(url(level));
     await q.waitForFunction(()=>document.documentElement.dataset.cqSession==='wait'&&typeof CQ==='undefined');
     await p.close();await owner(q);p=q;active=p;
     a.deepEqual((await stored(p)).checkpoints.ET,prior.checkpoints.ET);f=await frame(p);
     pass('R1 cross-tab handover preserves new v2 checkpoint',{level,mode});
    }else if(r<2){await p.reload();await owner(p);f=await frame(p)}
   }
   state=await stored(p);a.deepEqual(state.completed,all);a.deepEqual(state.artifacts.slice(0,7),historical);a.equal(state.artifacts[7].artifactId,'et-lost-calendar');
   await primary(f).click();await f.waitForFunction(()=>document.body.dataset.phase==='final');
   if(idx===0&&engine==='chromium')await p.screenshot({path:path.join(out,'final-'+level+'-'+mode+'.png')});
   evidence.cases.push({level,mode,seed,rounds,result:'PASS'});pass('completed actual three rooms '+lang+'/'+level+'/'+mode,{seed,rounds});await c.close();active=null;
  }
  // Old -> new migration via actual page load (v1 completed prefix).
  if(lang==='en'){
   for(const count of [2,3]){
    const level='B1',mode='solo',seed=777,save=raw(level,mode,seed,count),c=await context(browser,save),p=await c.newPage();active=p;
    await p.goto(url(level,true));await p.waitForFunction(()=>typeof CQ==='object');
    const before=await stored(p);
    a.deepEqual(before.checkpoints.ET.rounds,save.checkpoints.ET.rounds);
    await p.goto(url(level));await owner(p);
    const migrated=await stored(p);a.equal(migrated.checkpoints.ET.missionVersion,2);a.equal(migrated.checkpoints.ET.legacyPrefix,count);
    a.deepEqual(migrated.checkpoints.ET.rounds,before.checkpoints.ET.rounds);a.deepEqual(migrated.artifacts,before.artifacts);a.deepEqual(migrated.completed,before.completed);a.equal(migrated.checkpoints.ET.activeRound,null);
    if(count===2){const f=await frame(p);await room(p,f,2,level,mode,seed);a.deepEqual((await stored(p)).completed,all)}
    else{
     // Resume intentionally opens the atlas for a completed current chapter.
     await p.locator('#resume').click();await p.locator('#atlas').waitFor({state:'visible'});
     a.equal(await p.locator('.route-chapter.completed').count(),8);a.equal(await p.locator('#etArcade').count(),0);
     await p.locator('#atlasFinale').click();await p.locator('#finale').waitFor({state:'visible'});
     await p.locator('[data-go="passport"]').filter({visible:true}).first().click();
     await p.waitForFunction(()=>document.querySelector('#passportArtifactName')?.textContent==='The Lost Calendar');
     a.equal(await p.locator('#passport').getAttribute('data-chapter'),'ET');
     const after=await stored(p);a.deepEqual(after.completed,before.completed);a.deepEqual(after.artifacts,before.artifacts);a.deepEqual(after.checkpoints.ET.rounds,before.checkpoints.ET.rounds);a.deepEqual(after.finalesSeen,['grand']);
    }
    pass('actual v1 -> v2 migration '+count+'/3 legacy rounds',{legacyPrefix:count});await c.close();active=null;
   }
  }
  a.equal(evidence.cases.length,migrationOnly?0:6);a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);
  pass('strict offline, worker and JS/CSP checks');
 }catch(e){evidence.failure=String(e.stack||e);if(engine==='chromium'&&active&&!active.isClosed())await active.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
