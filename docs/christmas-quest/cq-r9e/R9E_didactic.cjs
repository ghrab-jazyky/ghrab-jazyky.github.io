'use strict';
// Actual plan comparison: blind UI-order and literal mention-order heuristics versus
// solver-assisted correct submission. Synthetic fixtures, not a learner efficacy study.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),cp=require('node:child_process'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright'),P=require('./PINS.json'),planner=require('./R9A_up_planner.cjs');
const ROOT=path.resolve(__dirname,'../../..'),dir=path.join(ROOT,'cq-r9c2-build');
const html=fs.readFileSync(path.join(ROOT,'language-skills-hub/konverzace/christmas-quest/index.html'),'utf8'),rollback=fs.readFileSync(path.join(dir,'rollback.html'),'utf8'),report=JSON.parse(fs.readFileSync(path.join(dir,'build-report.json'),'utf8'));
const R9=require(path.join(dir,'R9C1_core.cjs')),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const old=cp.execFileSync('git',['show',P.prior+':language-skills-hub/konverzace/christmas-quest/index.html'],{cwd:ROOT,encoding:'utf8',maxBuffer:40*1024*1024}),baseline=old;
a.equal(sha(old),'e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e');
a.equal(sha(html),P.forward);a.equal(sha(rollback),P.rollback);a.equal(sha(fs.readFileSync(path.join(dir,'candidate.html'),'utf8')),P.forward);
a.equal(report.c2.childSha,P.child);a.equal(report.c2.candidateSha,P.forward);a.equal(report.c2.rollbackSha,P.rollback);a.equal(report.c2.exactReverse,true);a.equal(sha(fs.readFileSync(path.join(dir,'R9C1_core.cjs'),'utf8')),report.coreSha);
const extract=h=>Buffer.from(h.match(/window\.CQ_ET_DOCUMENT="([^"]+)";/)[1],'base64').toString('utf8');
const oldChild=extract(old),newChild=extract(html);a.equal(sha(newChild),P.child);a.equal(extract(rollback),newChild);
const script=oldChild.match(/<script>([\s\S]*?)<\/script>/)[1],box={};vm.runInNewContext(script.slice(script.indexOf('/* CQ-R2.1:'),script.indexOf('(function game(){')),box);const R=box.CQ_ET_R2,sim=planner.simulator(oldChild);
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'en',li=R.langs.indexOf(lang),ei=engine==='webkit'?1:0;a.ok(li>=0&&['chromium','webkit'].includes(engine));
const origin='https://cq-r9b.example',KEY='lsh.cq.progress.v3',OLD='lsh.cq.progress.v2',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'];
const evidence={scope:'Actual blind heuristics and solver-assisted plan UI; synthetic fixtures, no human learning efficacy claim',engine,lang,sha:sha(html),checks:[],cases:[],geometry:[],baseline:[],axe:[],errors:[],csp:[],external:[],workers:[]};
const out=path.join(ROOT,'cq-r9e-didactic-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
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
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){evidence.external.push(u.href);return r.abort()}return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:u.pathname==='/old.html'?old:u.pathname==='/baseline.html'?baseline:u.pathname==='/new.html'?html:u.pathname==='/rollback.html'?rollback:'<!doctype html><title>Fixture only</title>'})});
 return c;
}
async function frame(p){
 if(!await p.locator('#etArcade').isVisible()){await p.locator('#resume').click();await p.locator('#etArcade').waitFor({state:'visible'})}
 a.equal(await p.locator('#etArcade').getAttribute('sandbox'),'allow-scripts');a.equal(await p.locator('#etArcade').getAttribute('allow'),'fullscreen *');
 return until(async()=>{for(const f of p.frames())if(f.parentFrame()===p.mainFrame()&&f.url()==='about:srcdoc'&&await f.evaluate(()=>!!document.querySelector('#board')&&!['connecting',undefined].includes(document.body.dataset.phase)).catch(()=>false))return f},'ET handshake');
}
const primary=f=>f.locator('#dlgActions button.primary').first();
async function phase(f,s){await f.waitForFunction(s=>document.body.dataset.phase===s,s,{timeout:20000})}
const task=(seed,r,level,mode,revision=0)=>R9.create(seed,r,Array.from(R.orderFor(seed,r)),lang,level,mode,revision);
const answers=t=>Object.fromEntries(t.questions.map(q=>[q.id,q.answer]));
async function entry(p,kind,level,seed,r){
 await p.goto(url(kind,level));await owner(p);
 const before=await stored(p);a.deepEqual(before.completed,prefix);a.equal(before.checkpoints.ET.seed,seed);a.equal(before.checkpoints.ET.rounds.length,r);
 const f=await frame(p);await f.locator('#stepChoice').check();await primary(f).click();await phase(f,'brief');return f;
}
async function notes(f,t,role,reviewing=false){
 const v=R9.publicView(t,role);
 a.equal(await f.locator('[data-r9-notes]').count(),1);
 a.equal(await f.locator('[data-r9-notes]').getAttribute('data-r9-notes'),role);
 const observed=await f.locator('.r9-note-text').allTextContents();a.deepEqual(observed,v.notes.map(n=>n.text),'actual localized private/solo note text');
 a.equal(await f.locator('#r9PlanForm').count(),0);
 a.equal(await f.locator('.r9-agreed').count(),reviewing?1:0);return observed;
}
async function readToPlan(f,t,reviewing=false){
 await phase(f,'brief');
 const observed=await notes(f,t,t.mode==='pair'?'a':'solo',reviewing);
 if(t.mode==='pair'){
  await primary(f).click();await phase(f,'handoff');
  a.equal(await f.locator('[data-r9-notes],.r9-note-text,#r9PlanForm,.r9-agreed').count(),0,'private A notes removed during handoff');
  await primary(f).click();await phase(f,'brief');observed.push(...await notes(f,t,'b',reviewing));
 }
 await primary(f).click();
 if(reviewing){await phase(f,'play');return}
 await phase(f,'plan');
 a.equal(await f.locator('#r9PlanForm').count(),1);
 if(t.mode==='pair')a.equal(await f.locator('[data-r9-notes],.r9-note-text').count(),0,'both private notes removed in plan');
 else{
  const d=f.locator('.r9-reference');a.equal(await d.count(),1);
  await d.locator('summary').click();a.equal(await d.getAttribute('open'),'');
  a.deepEqual(await d.locator('.r9-note-text').allTextContents(),t.notes.map(n=>n.text));await d.locator('summary').click();
 }
 const v=R9.publicView(t,'plan');
 a.deepEqual(await f.locator('select[data-r9-position]').evaluateAll(es=>es.map(e=>[...e.options].map(o=>o.value))),Array.from({length:t.fragments.length},()=>['',...t.fragments]));
 a.deepEqual(await f.locator('.r9-question legend').allTextContents(),v.questions.map(q=>q.prompt));
 a.deepEqual(await f.locator('.r9-question').evaluateAll(es=>es.map(e=>[...e.querySelectorAll('.r9-option span')].map(o=>o.textContent))),v.questions.map(q=>q.options.map(o=>o.text)));
 a.equal(await f.locator('[data-r9-answer],[data-answer-key],[data-correct]').count(),0,'no correctness hints rendered in UI');return observed;
}
async function fill(f,t,route,ans){
 const inputs=f.locator('select[data-r9-position]');
 a.equal(await inputs.count(),route.length);
 for(const [j,key] of route.entries())await inputs.nth(j).selectOption(key);
 for(const q of t.questions)if(ans[q.id]!==undefined)await f.locator('input[data-r9-question="'+q.id+'"][value="'+ans[q.id]+'"]').check();
}
async function correct(f,t){await fill(f,t,t.sequence,answers(t));await primary(f).click();await phase(f,'play')}
async function unchanged(p,prior){a.deepEqual(await stored(p),prior,'language review does not modify campaign save')}
async function negative(p,f,t,kind,prior){
 const bad=answers(t),route=[...t.sequence];
 if(kind==='route')[route[0],route[1]]=[route[1],route[0]];
 else bad[t.questions[0].id]=t.questions[0].options.find(o=>o.id!==t.questions[0].answer).id;
 await fill(f,t,route,bad);await primary(f).click();await phase(f,'plan-review');
 a.equal(await f.locator('.r9-review').textContent(),t.ui.retry);a.equal(await f.locator('select[data-r9-position],input[data-r9-question],.r9-agreed').count(),0);
 a.equal(await f.locator('#board').getAttribute('data-round'),String(t.round+1));await unchanged(p,prior);
 await f.locator('#board').press('ArrowUp');await phase(f,'plan-review');await unchanged(p,prior);
 await primary(f).click();await phase(f,'brief');
 const next=task(t.seed,t.round,t.level,t.mode,t.revision+1);
 a.deepEqual(next.notes,t.notes);await readToPlan(f,next);return next;
}
async function playSnapshot(p,f){
 return {state:await stored(p),board:await f.locator('#board').evaluate(e=>({...e.dataset})),score:await f.locator('#score').textContent(),hearts:await f.locator('#hearts').textContent()};
}

function mentions(texts,fragments){
 // Match literal displayed symbol names/descriptions in the actual note text only;
 // deliberately ignore temporal syntax, negation, corrections and conditions.
 const body=texts.join('\n').toLocaleLowerCase();
 return fragments.map((key,i)=>{
  const words=[R9.word(lang,key,false,0),R9.word(lang,key,false,1),R9.word(lang,key,true,0),R9.word(lang,key,true,1)].map(x=>x.toLocaleLowerCase());
  const indices=words.map(w=>body.indexOf(w)).filter(n=>n>=0);return {key,i,pos:indices.length?Math.min(...indices):Infinity};
 }).sort((x,y)=>x.pos-y.pos||x.i-y.i).map(x=>x.key);
}
async function blind(browser,v,strategy){
 const {level,mode,seed,r}=v,c=await context(browser,raw(level,mode,seed,r)),p=await c.newPage();
 try{
  const f=await entry(p,'new',level,seed,r),t=task(seed,r,level,mode),prior=await stored(p);
  a.equal(prior.checkpoints.ET.activeRound,null,'no start before correct plan');
  const observed=await readToPlan(f,t),initial=await playSnapshot(p,f);
  // Real movement key and empty submit must not enter gameplay.
  await f.locator('#board').press('ArrowRight');await phase(f,'plan');
  a.deepEqual(await playSnapshot(p,f),initial,'no gameplay while plan is pending');
  await primary(f).click();await phase(f,'plan');a.equal(await f.locator('#r9PlanStatus').textContent(),t.ui.empty);await unchanged(p,prior);
  // Inputs are chosen from rendered options, not the answer key. Expected
  // result is checked against the exact task only AFTER selection.
  const order=await f.locator('select[data-r9-position]').first().evaluate(e=>[...e.options].map(o=>o.value).filter(Boolean));
  const first=await f.locator('.r9-question').evaluateAll(es=>es.map(e=>{const i=e.querySelector('input[data-r9-question]');return [i.dataset.r9Question,i.value]}));
  const route=strategy==='mention-order'?mentions(observed,order):order,ans=Object.fromEntries(first);
  await fill(f,t,route,ans);await primary(f).click();
  await f.waitForFunction(()=>['play','plan-review'].includes(document.body.dataset.phase),null,{timeout:20000});
  const actual=await f.evaluate(()=>document.body.dataset.phase),expected=R9.evaluate(t,route,ans);
  a.equal(actual,expected==='accepted'?'play':'plan-review');
  if(actual==='plan-review'){await unchanged(p,prior);a.deepEqual((await playSnapshot(p,f)).board,initial.board);a.equal(await f.locator('#score').textContent(),initial.score)}
  else{const s=await stored(p);a.equal(s.checkpoints.ET.activeRound,r);a.deepEqual(s.checkpoints.ET.rounds,prior.checkpoints.ET.rounds)}
  return {strategy,accepted:actual==='play',routeMatches:route.every((x,i)=>x===t.sequence[i]),questions:t.questions.length};
 }finally{await c.close()}
}
async function informed(browser,v,idx){
 const {level,mode,seed,r}=v,c=await context(browser,raw(level,mode,seed,r)),p=await c.newPage();
 try{
  let f=await entry(p,'new',level,seed,r),t=task(seed,r,level,mode),prior=await stored(p);
  a.equal(prior.checkpoints.ET.activeRound,null);await readToPlan(f,t);
  // Actual deliberately wrong route and wrong interpretation independently
  // rejected (not counted as blind heuristic attempts).
  if(idx===0){t=await negative(p,f,t,'route',prior);t=await negative(p,f,t,'answer',prior)}
  const solved=R9.solve(t.facts,r);a.equal(solved.length,1);a.deepEqual(solved[0],t.sequence);
  await fill(f,t,solved[0],answers(t));await primary(f).click();await phase(f,'play');
  const started=await stored(p);a.equal(started.checkpoints.ET.activeRound,r);a.deepEqual(started.checkpoints.ET.rounds,prior.checkpoints.ET.rounds);
  a.equal(await p.evaluate(k=>localStorage.getItem(k+'.initialized.v1'),KEY),'1');
  let fullRoom=false,rollbackChecked=false;
  if(idx===0&&lang==='en'&&r===2){
   const plan=planner.plan(sim,seed,2,started.checkpoints.ET.rounds[1].stats.score);
   for(const k of plan.actions)await f.locator('#board').press(k);
   await phase(f,'reveal');
   await until(async()=>{const s=await stored(p);return s.completed.includes('ET')&&s.checkpoints.ET.rounds.length===3},'actual final room checkpoint');
   const done=await stored(p);a.deepEqual(done.completed,all);a.deepEqual(done.checkpoints.ET.rounds.slice(0,2),started.checkpoints.ET.rounds);a.deepEqual(done.checkpoints.ET.rounds[2].stats,JSON.parse(JSON.stringify(plan.stats)));
   a.ok(await f.locator('.resultcard').isVisible());await primary(f).click();await phase(f,'final');a.ok(await f.locator('.et4-reflection').isVisible());
   await p.goto(url('rollback',level));await owner(p);a.deepEqual(await stored(p),done);
   await p.locator('#resume').click();await p.locator('#atlas').waitFor({state:'visible'});
   fullRoom=true;rollbackChecked=true;pass('actual completed ET room, reveal, reflection and compatible rollback exact v3',{seed,level,mode,actions:plan.actions.length});
  }else if(idx===0){
   // Reload the other exact artifact while a round is active, with no transient approval.
   f=await entry(p,'rollback',level,seed,r);a.deepEqual(await stored(p),started);
   const fresh=task(seed,r,level,mode);await readToPlan(f,fresh);await primary(f).click();await phase(f,'plan');await unchanged(p,started);
   await correct(f,fresh);a.deepEqual(await stored(p),started);
   rollbackChecked=true;pass('active-round compatible rollback restores data but requires plan again',{seed,level,mode});
  }
  return {accepted:true,wrongRouteAndAnswerChecked:idx===0,fullRoom,rollbackChecked};
 }finally{await c.close()}
}
async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});
 const variants=R9.levels.flatMap((level,j)=>R9.modes.map((mode,k)=>({level,mode,j,k,seed:777+li*1000+j*101+k*37}))).filter(x=>(li+x.j+x.k)%2===ei);
 a.equal(variants.length,6);
 try{
  for(const [idx,x] of variants.entries()){
   const v={...x,r:idx===0?2:(x.j+x.k+li+ei)%3};
   const b1=await blind(browser,v,'ui-order'),b2=await blind(browser,v,'mention-order'),good=await informed(browser,v,idx);
   const result={level:v.level,mode:v.mode,round:v.r+1,seed:v.seed,blind:[b1,b2],informed:good};
   evidence.cases.push(result);pass('actual comparison; blind outcome observed, not assumed',result);
  }
  a.equal(evidence.cases.length,6);a.equal(evidence.cases.filter(x=>x.informed.accepted).length,6);
  a.equal(evidence.cases.filter(x=>x.informed.rollbackChecked).length,1);
  a.equal(evidence.cases.filter(x=>x.informed.fullRoom).length,lang==='en'?1:0);
  a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);
  pass('actual comparison summary',{informedAccepted:6,blindAccepted:evidence.cases.flatMap(x=>x.blind).filter(x=>x.accepted).length,blindAttempts:12,scope:'machine strategies only; chance success possible'});
 }catch(e){evidence.failure=String(e.stack||e);throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
