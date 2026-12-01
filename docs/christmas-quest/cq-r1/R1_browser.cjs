'use strict';
// Exact old vs R1 runtime, real browser storage + keyboard input in final room.
// Prior seven destinations and first two ET rooms are synthetic valid fixtures.
// HTTPS is a simulated origin with locally routed bytes, not live Pages.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {ROOT,REL,BASE,build,hash}=require('./R1_build_candidate.cjs');
const old=fs.readFileSync(path.join(ROOT,REL)),candidate=build(old);
a.equal(hash(candidate),'58c7a661177866cf813c529b0fb8db55bfc085148dbe7de65b79106df48c5ba5');
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const source=fs.readFileSync(path.join(ROOT,'docs/christmas-quest/ethiopia-et5/ET4_1_CERTIFIED_SOURCE.html'),'utf8');
const config=JSON.parse(source.match(/const LEVELS=(.*);/)[1]);
const engine=process.env.CQ_ENGINE||'chromium',origin='https://cq-r1.example',KEY='lsh.cq.progress.v2',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'],lang='en',level='B1',mode='solo';
const orders=[['moon','star','sun'],['bell','moon','flame','star'],['flame','moon','sun','bell','star']];
const out=path.join(ROOT,'cq-r1-evidence',engine);fs.mkdirSync(out,{recursive:true});
const evidence={scope:'routed HTTPS; synthetic 7 chapters + 2 ET rounds; actual ET room 3 in candidate; no production writes',engine,oldSha:BASE,candidateSha:hash(candidate),checks:[],errors:[],csp:[],external:[],workers:[]};
function pass(label,detail={}){evidence.checks.push({label,...detail});console.log('PASS '+label+' '+JSON.stringify(detail))}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=20000){const limit=Date.now()+ms;while(Date.now()<limit){const v=await fn();if(v)return v;await sleep(75)}throw Error('Timeout: '+label)}
const raw=complete=>({...fixture,language:lang,level,mode,visitedIntro:true,currentCountry:'ET',completed:complete?all:prefix,artifacts:[...fixture.artifacts,{countryId:'AU',artifactId:'au-summer-lantern'},...(complete?[{countryId:'ET',artifactId:'et-lost-calendar'}]:[])],checkpoints:{...fixture.checkpoints,AU:{missionVersion:1,seed:123456,started:true,rounds:[900,2100,3645].map((score,round)=>({round,stats:{score,hits:[6,8,10][round],shots:[6,8,10][round],quizCorrect:0,powerUsed:0,emptyBoard:false},lang,level,mode}))},ET:{missionVersion:1,seed:777,started:true,activeRound:null,rounds:[1170,2600,4510].slice(0,complete?3:2).map((score,round)=>({round,stats:{score,hearts:[3,1,1][round],fragments:orders[round]},lang,level,mode}))}},settings:{...fixture.settings,music:false,effects:false,reducedMotion:'on'},finalesSeen:[]});
const url=(name='new',language='en')=>origin+'/'+name+'.html?lang='+language+'&level=B1&zamek=1';
const stored=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const textSave=p=>p.evaluate(k=>localStorage.getItem(k),KEY);
const owner=p=>p.waitForFunction(()=>typeof CQ==='object'&&document.documentElement.dataset.cqSession==='owner',null,{timeout:30000});
const waiting=async p=>{await p.waitForFunction(()=>document.documentElement.dataset.cqSession==='wait'&&typeof CQ==='undefined');a.equal(await p.locator('#main').isVisible(),false);a.equal(await p.locator('#cqDeveloperNotice').isVisible(),true)};
async function settings(p,v){await p.locator('[data-go="settings"]').first().click();await p.locator('#graphicsConfig button[data-setting="effects"][data-value="'+v+'"]').click();await p.waitForFunction(({k,v})=>JSON.parse(localStorage.getItem(k)).settings.effects===v,{k:KEY,v})}
async function context(browser,{state=raw(false),gate=true,noLocks=false}={}){
 const localStorage=[...(state?[{name:KEY,value:JSON.stringify(state)}]:[]),...(gate?[{name:GATE,value:'enabled'}]:[])];
 const c=await browser.newContext({viewport:{width:1366,height:820},reducedMotion:'reduce',serviceWorkers:'allow',storageState:{cookies:[],origins:[{origin,localStorage}]}});
 // Playwright's serviceWorkers:block shim reads navigator.serviceWorker inside opaque
 // sandboxed srcdoc frames, which raises SecurityError in both engines. Use the same
 // context setting as certified ET6/ET7; fail on actual service workers or external requests.
 c.on('serviceworker',worker=>evidence.workers.push(worker.url()));
 c.on('request',request=>{const u=new URL(request.url());if(u.origin!==origin&&!['about:','data:'].includes(u.protocol))evidence.external.push(u.href)});
 await c.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('R1_CSP '+e.effectiveDirective+' '+e.blockedURI)));
 if(noLocks)await c.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
 c.on('page',p=>{p.on('pageerror',e=>evidence.errors.push(e.message));p.on('console',m=>{if(/R1_CSP|violates the following Content Security Policy/i.test(m.text()))evidence.csp.push(m.text())})});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){evidence.external.push(u.href);return r.abort()}const body=u.pathname==='/old.html'?old:u.pathname==='/new.html'?candidate:'<!doctype html><title>Fixture only</title>';return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body})});
 return c;
}
// Same real-control navigation approach as ET6, narrowed to the final ET room.
const dirs=[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']];
const coord=(x,y)=>x+','+y;
function pathTo(grid,from,to,allowMist=false,avoid=null){const q=[{x:from[0],y:from[1],path:[]}],seen=new Set([from.join(',')]);for(let j=0;j<q.length;j++){const v=q[j];if(v.x===to[0]&&v.y===to[1])return v.path;for(const [dx,dy,k] of dirs){const x=v.x+dx,y=v.y+dy,t=grid[y]?.[x],id=coord(x,y);if(!seen.has(id)&&(t==='.'||allowMist&&t==='M')&&(!avoid||!avoid.has(id))){seen.add(id);q.push({x,y,path:[...v.path,{x,y,k}]})}}}return null}
function blastZone(grid,pos,radius){const hit=new Set([pos.join(',')]);for(const [dx,dy] of dirs)for(let k=1;k<=radius;k++){const x=pos[0]+dx*k,y=pos[1]+dy*k,v=grid[y]?.[x];if(!v||v==='#')break;hit.add(coord(x,y));if(v==='M')break}return hit}
let inputCount=0;
async function input(f,k){await f.locator('#board').press(k);inputCount++}
async function board(f){return f.locator('#board').evaluate(c=>({pos:c.dataset.player.split(',').map(Number),grid:c.dataset.grid.split('/').map(r=>r.split('')),round:Number(c.dataset.round),phase:document.body.dataset.phase,count:Number(document.querySelector('#count').textContent.split('/')[0]),charge:document.body.dataset.phase==='play'&&document.querySelector('#pulse').disabled,score:Number(document.querySelector('#score').textContent),hp:document.querySelector('#hearts').textContent.split('♥').length-1}))}
async function finishCharge(f){let s=await board(f);if(!s.charge)return;const avoid=blastZone(s.grid,s.pos,3);let best=null;for(let y=1;y<s.grid.length-1;y++)for(let x=1;x<s.grid[0].length-1;x++){if(s.grid[y][x]!=='.'||avoid.has(coord(x,y)))continue;const route=pathTo(s.grid,s.pos,[x,y]);if(route&&route.length<=3&&(!best||route.length<best.length))best=route}for(const v of best||[]){s=await board(f);if(s.phase!=='play'||!s.charge)return;await input(f,v.k)}for(let j=0;j<3;j++){s=await board(f);if(s.phase!=='play'||!s.charge)break;await input(f,'.')}}
async function navigate(f,to,expectedCount){for(let j=0;j<520;j++){const s=await board(f);if(s.phase!=='play'||(expectedCount!==null&&s.count>=expectedCount)||(expectedCount===null&&s.pos.join(',')===to.join(',')))return s;if(s.charge){await finishCharge(f);continue}const route=pathTo(s.grid,s.pos,to,true);a.ok(route&&route.length,'path to '+to+' from '+s.pos);const v=route[0];if(s.grid[v.y][v.x]==='M'){await input(f,'Space');await finishCharge(f)}else await input(f,v.k)}throw Error('navigation exhausted to '+to)}
async function finalRoom(p){
 await p.locator('#resume').click();await p.locator('#etArcade').waitFor({state:'visible'});
 const f=await until(async()=>{for(const x of p.frames())if(x.parentFrame()===p.mainFrame()&&x.url()==='about:srcdoc'&&await x.evaluate(()=>!!document.querySelector('#board')&&!['connecting',undefined].includes(document.body.dataset.phase)).catch(()=>false))return x},'ET frame');
 a.equal((await board(f)).round,3);
 const primary=()=>f.locator('#dlgActions button.primary').first();
 await f.locator('#stepChoice').check();await primary().click();await f.locator('.brief').waitFor({state:'visible'});await primary().click();await f.waitForFunction(()=>document.body.dataset.phase==='play');
 await until(async()=>(await stored(p)).checkpoints.ET.activeRound===2,'last room start saved');
 for(let j=0;j<config[2].pieces.length;j++){const piece=config[2].pieces[j],s=await navigate(f,piece.slice(0,2),j+1);a.ok(s.count>=j+1,'real controls recovered fragment '+piece[2])}
 await navigate(f,config[2].exit,null);await f.waitForFunction(()=>document.body.dataset.phase==='reveal',null,{timeout:15000});
 const s=await until(async()=>{const v=await stored(p);return v.completed.length===8?v:null},'actual award persisted');
 a.deepEqual(s.completed,all);a.equal(s.artifacts.at(-1).artifactId,'et-lost-calendar');a.equal(s.checkpoints.ET.rounds.length,3);return s;
}
async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});let last;
 try{
  // Old baseline: fixture injection simulates the final committed award, then
  // the stale UI setting reproduces the overwrite. Claude's original test played ET.
  let c=await context(browser);let A=await c.newPage(),B=await c.newPage();
  await A.goto(url('old'));await A.waitForFunction(()=>typeof CQ==='object');
  await B.goto(url('old'));await B.waitForFunction(()=>typeof CQ==='object');
  a.equal((await stored(A)).completed.length,7);
  const completed=await A.evaluate(({state,k})=>{const s=CQ.sanitize(state);if(!CQ.save(localStorage,s,k))throw Error('fixture save');return s},{state:raw(true),k:KEY});
  a.equal(completed.completed.length,8);await settings(B,true);a.equal((await stored(A)).completed.length,7);
  pass('baseline old stale setting reproduces loss (synthetic final award)');await c.close();

  c=await context(browser);A=await c.newPage();B=await c.newPage();last=A;
  await A.goto(url());await owner(A);const initial=await stored(A);
  a.deepEqual(initial.completed,prefix);a.equal(initial.checkpoints.ET.rounds.length,2);
  const before=await textSave(A);await B.goto(url('new','fr'));await waiting(B);
  a.equal(await textSave(B),before);a.match(await B.locator('#cqDeveloperTitle').innerText(),/autre onglet/);
  if(engine==='chromium')await B.screenshot({path:path.join(out,'queued-fr.png')});
  pass('second tab is blocked before runtime starts; no stale write');
  await A.bringToFront();const done=await finalRoom(A);a.deepEqual(done.artifacts.slice(0,7),initial.artifacts);
  a.equal(await B.evaluate(()=>typeof CQ),'undefined');a.deepEqual(await stored(B),done);
  pass('real keyboard completion in owner while second tab waits',{inputs:inputCount,round:done.checkpoints.ET.rounds[2]});
  await A.close();await owner(B);last=B;
  a.deepEqual((await stored(B)).completed,all);a.deepEqual((await stored(B)).artifacts,done.artifacts);a.deepEqual((await stored(B)).checkpoints,done.checkpoints);
  await settings(B,true);a.deepEqual((await stored(B)).artifacts,done.artifacts);a.deepEqual((await stored(B)).checkpoints,done.checkpoints);
  pass('handover loads latest 8/8; setting cannot remove rewards or checkpoints');
  await B.locator('[data-go="atlas"]').first().click();await B.locator('#atlasFinale').click();await B.locator('#finale').waitFor({state:'visible'});
  a.deepEqual((await stored(B)).finalesSeen,['grand']);
  await B.reload();await owner(B);a.equal((await stored(B)).completed.length,8);a.deepEqual((await stored(B)).finalesSeen,['grand']);
  pass('grand finale and reload preserve progress');
  let C=await c.newPage();await C.goto(url());await waiting(C);
  await B.locator('#quickReset').click();await B.locator('#confirmNo').click();a.equal((await stored(B)).completed.length,8);
  await B.locator('#quickReset').click();await B.locator('#confirmYes').click();
  a.equal((await stored(B)).completed.length,0);a.equal((await stored(B)).settings.effects,true);
  await B.close();await owner(C);last=C;a.equal((await stored(C)).completed.length,0);a.equal((await stored(C)).artifacts.length,0);a.equal((await stored(C)).settings.effects,true);
  pass('explicit reset remains intentional; queued tab cannot resurrect progress');await c.close();

  // Race across multiple documents and cancellation. The same lock is never stolen.
  c=await context(browser,{state:raw(true)});
  const pages=await Promise.all([c.newPage(),c.newPage(),c.newPage()]);await Promise.all(pages.map(p=>p.goto(url())));
  await until(async()=>(await Promise.all(pages.map(p=>p.evaluate(()=>document.documentElement.dataset.cqSession)))).filter(x=>x==='owner').length===1,'one simultaneous owner');
  const states=await Promise.all(pages.map(p=>p.evaluate(()=>document.documentElement.dataset.cqSession)));
  a.equal(states.filter(x=>x==='owner').length,1);a.equal(states.filter(x=>x==='wait').length,2);
  const idx=states.indexOf('owner'),writer=pages[idx],queue=pages.filter((_,i)=>i!==idx);
  await queue[0].close();await waiting(queue[1]);await writer.goto(origin+'/seed');await owner(queue[1]);a.equal((await stored(queue[1])).completed.length,8);
  await writer.goBack();await waiting(writer);a.equal(await writer.evaluate(()=>typeof CQ),'undefined');
  await queue[1].close();await owner(writer);a.equal((await stored(writer)).completed.length,8);
  pass('simultaneous launch, cancelled waiter, navigation/back and reacquisition');await c.close();

  c=await context(browser,{state:raw(true)});A=await c.newPage();B=await c.newPage();await A.goto(url());await owner(A);await B.goto(origin+'/seed');
  const changed=await B.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));s.settings.effects=true;const x=JSON.stringify(s);localStorage.setItem(k,x);return x},KEY);
  await A.waitForFunction(()=>document.documentElement.dataset.cqSession==='conflict');a.equal(await A.locator('#main').isVisible(),false);
  await A.evaluate(()=>document.querySelector('#graphicsConfig button[data-setting="effects"][data-value="false"]').click());
  a.equal(await textSave(A),changed);a.equal((await stored(A)).completed.length,8);
  await A.locator('#cqSessionReload').click();await owner(A);a.equal((await stored(A)).settings.effects,true);
  pass('external save modification freezes owner, explicit reload restores current state');await c.close();

  c=await context(browser,{state:raw(true),gate:false});A=await c.newPage();await A.goto(url());
  a.equal(await A.evaluate(()=>typeof CQ),'undefined');a.equal(await A.locator('#main').isVisible(),false);
  const untouched=await textSave(A);a.equal(JSON.parse(untouched).completed.length,8);
  await A.evaluate(k=>localStorage.setItem(k,'enabled'),GATE);await A.reload();await owner(A);B=await c.newPage();await B.goto(url());await waiting(B);
  const safe=await textSave(A);await B.evaluate(k=>localStorage.removeItem(k),GATE);await B.reload();
  await A.waitForFunction(()=>typeof CQ==='undefined'&&document.documentElement.dataset.cqAccess==='locked');
  a.equal(await B.evaluate(()=>typeof CQ),'undefined');a.equal(await textSave(A),safe);pass('developer opt-out blocks both owner and queued tab without changing progress');await c.close();

  c=await context(browser,{state:raw(true),noLocks:true});A=await c.newPage();await A.goto(url());
  await A.waitForFunction(()=>document.documentElement.dataset.cqSession==='unsupported');
  a.equal(await A.evaluate(()=>typeof CQ),'undefined');a.equal(await textSave(A),JSON.stringify(raw(true)));pass('unsupported Web Locks fails closed, no unsafe fallback');await c.close();

  const ca=await context(browser,{state:raw(false)}),cb=await context(browser,{state:raw(true)});
  A=await ca.newPage();B=await cb.newPage();await Promise.all([A.goto(url()),B.goto(url())]);await Promise.all([owner(A),owner(B)]);
  a.equal((await stored(A)).completed.length,7);a.equal((await stored(B)).completed.length,8);pass('independent browser profiles retain independent progress');await ca.close();await cb.close();
  a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);pass('zero external requests, service workers and JS/CSP violations');
 }catch(e){evidence.failure=String(e.stack||e);if(last&&!last.isClosed())await last.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
