'use strict';
// R8-F01 targeted real re-opening, same prior seven-country fixtures.
// Use real keyboard path, no new game hooks, observe rendered message and score.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {ROOT,REL,build,AFTER}=require('./R8_build_candidate.cjs'),R=require('../cq-r2/R2_core.cjs');
const old=fs.readFileSync(path.join(ROOT,REL)),candidate=build(old);
a.equal(candidate.report.candidateSha,AFTER);
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const source=fs.readFileSync(path.join(ROOT,'docs/christmas-quest/ethiopia-et5/ET4_1_CERTIFIED_SOURCE.html'),'utf8');
const config=JSON.parse(source.match(/const LEVELS=(.*);/)[1]);
const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'en',li=R.langs.indexOf(lang),ei=engine==='webkit'?1:0;
a.ok(li>=0&&['chromium','webkit'].includes(engine));
const origin='https://cq-r8.example',KEY='lsh.cq.progress.v3',OLD='lsh.cq.progress.v2',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'];
const evidence={scope:'Actual keyboard input, routed HTTPS (not Pages), synthetic prior 7 destinations; no physical-device/language audit',engine,lang,sha:candidate.report.candidateSha,cases:[],checks:[],errors:[],csp:[],external:[],workers:[]};
const out=path.join(ROOT,'cq-r8-f01-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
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
 const c=await browser.newContext({viewport:{width:1366,height:820},reducedMotion:'reduce',serviceWorkers:'allow',storageState:{cookies:[],origins:[{origin,localStorage:[{name:OLD,value:JSON.stringify(save)},{name:GATE,value:'enabled'}]}]}});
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
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){evidence.external.push(u.href);return r.abort()}return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:u.pathname==='/rollback.html'?candidate.rollback:u.pathname==='/new.html'?candidate.html:'<!doctype html><title>Fixture only</title>'})});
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
const expectedMessage=(n)=>lang==='en'?n+' mist '+(n===1?'seal':'seals')+' dispelled.':lang==='es'?n+(n===1?' sello eliminado.':' sellos eliminados.'):lang==='de'?n+' Nebelsiegel entfernt.':n+(n===1?' sceau dissipé.':' sceaux dissipés.');
async function input(f,k){
 const b=await board(f);await f.evaluate(()=>window.__r8Messages.length=0);await f.locator('#board').press(k);inputCount++;const c=await board(f);
 if(!tracking||b.round!==c.round||b.phase!=='play'||c.phase!=='play')return;
 let newSeals=0,reopens=0;
 for(let y=0;y<b.grid.length;y++)for(let x=0;x<b.grid[y].length;x++){
  if(b.grid[y][x]==='M'&&c.grid[y][x]==='.'){
   const id=coord(x,y);if(tracking.opened.has(id))reopens++;else{tracking.opened.add(id);newSeals++}
  }
 }
 const gain=200*Math.max(0,c.count-b.count),item= c.pos.join(',')!==b.pos.join(',')&&config[b.round-1].items.some(v=>v.slice(0,2).join(',')===c.pos.join(','))?50:0;
 if(reopens){
  const messages=await f.evaluate(()=>[...window.__r8Messages,document.querySelector('#msg').textContent]);
  a.ok(messages.includes(expectedMessage(newSeals+reopens)),'actual localized message counts all opened seals: '+JSON.stringify({newSeals,reopens,messages}));
  if(!newSeals&&!gain&&!item){a.ok(c.score<=b.score,'reopened seal must not award points');tracking.reopenProof+=reopens}
  tracking.feedbackProof++;pass('real reopened seal localized feedback',{newSeals,reopens,scoreBefore:b.score,scoreAfter:c.score,messages});
 }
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
 a.ok(tracking.reopenProof>=1,'real reopened seal proved no duplicate score');a.ok(tracking.feedbackProof>=1,'real rendered feedback verified');
 pass('wrong symbol: two penalties, no repeated standing penalty, reseal and no extra score',{symbol:wrong[2]});
}

async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});
 try{
  // Exactly the first previously certified R2 negative scenario for this
  // engine/locale: A1 or A2 SOLO. Both forward and fallback use same child.
  const j=(li+ei)%2,level=R.levels[j],mode='solo',seed=777+li*1000+j*101;
  const c=await context(browser,raw(level,mode,seed)),p=await c.newPage();
  try{
   await p.goto(url(level));await owner(p);
   const state=await stored(p);a.deepEqual(state.completed,prefix);a.equal(state.checkpoints.ET.seed,seed);a.equal(state.checkpoints.ET.missionVersion,2);
   const f=await frame(p);await start(f,seed,0,level,mode);
   await until(async()=>(await stored(p)).checkpoints.ET.activeRound===0,'protected start');
   // Observe actual DOM feedback, including text briefly replaced by damage
   // or collection in the same frame. Mutation records preserve added nodes.
   await f.evaluate(()=>{
    const msg=document.querySelector('#msg'),messages=[];
    Object.defineProperty(window,'__r8Messages',{value:messages});
    const observer=new MutationObserver(records=>{for(const r of records){for(const node of r.addedNodes)messages.push(node.textContent);if(r.type==='characterData'){messages.push(r.oldValue);messages.push(r.target.textContent)}}});
    observer.observe(msg,{childList:true,subtree:true,characterData:true,characterDataOldValue:true});
   });
   tracking={base:0,opened:new Set(),reopenProof:0,feedbackProof:0,penalties:0};
   await wrongAttempt(f,pieces(seed,0),R.orderFor(seed,0));
   a.equal((await stored(p)).completed.length,7);a.equal((await stored(p)).checkpoints.ET.rounds.length,0);
   pass('actual two wrong choices, resealed/reopened fragment, localized feedback and no duplicate points',{level,seed,inputs:inputCount,feedback:tracking.feedbackProof,reopens:tracking.reopenProof});
   // Verify compatible fallback loads the current protected room checkpoint.
   const before=await stored(p);
   await p.goto(origin+'/rollback.html?lang='+lang+'&level='+level+'&zamek=1');await owner(p);
   a.deepEqual((await stored(p)).checkpoints,before.checkpoints);
   a.deepEqual((await stored(p)).artifacts,before.artifacts);
   pass('compatible fallback retains protected checkpoint and earned artifacts');
  }finally{await c.close()}
  a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);
  pass('strict offline and zero JS/CSP violations');
 }catch(e){evidence.failure=String(e.stack||e);throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
