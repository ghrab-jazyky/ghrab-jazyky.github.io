'use strict';
// UI-only retest: actual iframe/browser geometry and input, same R2 game rules.
// Prior seven destinations and completed ET prefix use valid synthetic saves.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {ROOT,REL,build}=require('./R6_build_candidate.cjs'),R=require('../cq-r2/R2_core.cjs'),crypto=require('node:crypto'),exec=require('node:child_process').execFileSync;
const R2=require('../cq-r2/R2_build_candidate.cjs');
const planner=require('../cq-r2/R2_route_planner.cjs');
const old=fs.readFileSync(path.join(ROOT,REL)),candidate=build(old);
a.equal(candidate.report.forward.candidateSha,'63fb85a001f90259aa1a92027edde512f42950dc969c1645a96cf8a5667cfd00');
a.equal(candidate.report.rollback.candidateSha,'a69b31257dec5732be6ac769c5978a7a365b3a1e0e35f7173716e3ec17f99a4b');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const historic=(ref,pin)=>{const s=exec('git',['show',ref+':'+REL],{cwd:ROOT,encoding:'utf8',maxBuffer:40*1024*1024});a.equal(hash(s),pin,'exact historic runtime');return s};
const old10=historic('4f2b25863632216e1d215bc09f71753429146e4f','2a4387c10e0154f33198d5b9f6055eb38353676c9b0dd5b3f18ff4e7126f3848');
const old11=historic('91755b87dce440be79019958785f25b7bb58a6ee','4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142');
const sim=planner.simulator(R2.build(old).child);
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const source=fs.readFileSync(path.join(ROOT,'docs/christmas-quest/ethiopia-et5/ET4_1_CERTIFIED_SOURCE.html'),'utf8');
const config=JSON.parse(source.match(/const LEVELS=(.*);/)[1]);
const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'fr',li=R.langs.indexOf(lang);
a.ok(li>=0&&['chromium','webkit'].includes(engine));
const origin='https://cq-r6.example',KEY='lsh.cq.progress.v3',OLD='lsh.cq.progress.v2',MARK=KEY+'.initialized.v1',ARCHIVE=KEY+'.migration-source.v1',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'];
const evidence={scope:'R6 actual browser migration/rollback/forward and historic overwrite isolation, no live deployment/device',engine,lang,sha:candidate.report.forward.candidateSha,rollbackSha:candidate.report.rollback.candidateSha,checks:[],errors:[],csp:[],external:[],workers:[]};
const out=path.join(ROOT,'cq-r6-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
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
async function context(browser,save,{gate=true,extra={},omitLegacy=false}={}){
 const c=await browser.newContext({viewport:{width:1366,height:820},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'allow',storageState:{cookies:[],origins:[{origin,localStorage:[...(!omitLegacy?[{name:OLD,value:JSON.stringify(save)}]:[]),...(gate?[{name:GATE,value:'enabled'}]:[]),...Object.entries(extra).map(([name,value])=>({name,value}))]}]}});
 c.on('serviceworker',w=>evidence.workers.push(w.url()));
 c.on('request',r=>{const u=new URL(r.url());if(u.origin!==origin&&!['about:','data:'].includes(u.protocol))evidence.external.push(u.href)});
 await c.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('R3_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,url:location.href}))));
 c.on('page',p=>{p.on('pageerror',e=>{const detail={url:p.url(),stage:evidence.stage||'unknown',message:e.message,stack:e.stack};evidence.errors.push(detail);console.log('R6_PAGEERROR '+JSON.stringify(detail))});p.on('console',m=>{if(/R3_CSP|violates the following Content Security Policy/i.test(m.text()))evidence.csp.push(m.text())})});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){evidence.external.push(u.href);return r.abort()}return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:({'/new.html':candidate.html,'/rollback.html':candidate.rollback,'/old10.html':old10,'/old11.html':old11})[u.pathname]||'<!doctype html><title>Fixture only</title>'})});
 return c;
}
async function frame(p){
 if(!await p.locator('#etArcade').isVisible()){await p.locator('#resume').click();await p.locator('#etArcade').waitFor({state:'visible'})}
 a.equal(await p.locator('#etArcade').getAttribute('sandbox'),'allow-scripts');
 a.equal(await p.locator('#etArcade').getAttribute('allow'),'fullscreen *');
 a.equal(await p.locator('#etArcade').getAttribute('allowfullscreen'),'');
 return until(async()=>{for(const f of p.frames())if(f.parentFrame()===p.mainFrame()&&f.url()==='about:srcdoc'&&await f.evaluate(()=>!!document.querySelector('#board')&&!['connecting',undefined].includes(document.body.dataset.phase)).catch(()=>false))return f},'ET handshake');
}

const rawValue=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
const locationFor=(kind,level='B2')=>origin+'/'+kind+'.html?lang='+lang+'&level='+level+'&zamek=1';
const visible=(p,q)=>p.locator(q).waitFor({state:'visible'});
const primary=f=>f.locator('#dlgActions button.primary').first();
const phase=(f,s)=>f.waitForFunction(s=>document.body.dataset.phase===s,s,{timeout:20000});
async function open(p,kind,level='B2'){
 await p.goto(locationFor(kind,level));
 if(kind.startsWith('old'))await p.waitForFunction(()=>typeof CQ==='object'&&document.documentElement.dataset.cqAccess==='developer');
 else await owner(p);
 await visible(p,'#intro');
}
const qualitySelect=p=>p.locator('#graphicsConfig select').filter({has:p.locator('option[value="performance"]')});
async function setQuality(p,quality){
 await p.locator('header.top nav [data-go="settings"]').click();await visible(p,'#settings');
 a.equal(await qualitySelect(p).count(),1);
 await qualitySelect(p).selectOption(quality);
 await p.waitForFunction(({key,quality})=>JSON.parse(localStorage.getItem(key)).settings.quality===quality,{key:KEY,quality});
}
async function actualFinalRoom(p,seed){
 const f=await frame(p);
 await f.locator('#stepChoice').check();await primary(f).click();
 await f.locator('.brief li').first().waitFor();
 await primary(f).click();await phase(f,'handoff');await primary(f).click();await phase(f,'play');
 await until(async()=>(await stored(p)).checkpoints.ET.activeRound===2,'protected start acknowledgement');
 const plan=planner.plan(sim,seed,2,2600);
 for(const k of plan.actions)await f.locator('#board').press(k);
 await phase(f,'reveal');
 const s=await until(async()=>{const v=await stored(p);return v.checkpoints.ET.rounds.length===3?v:null},'protected final room acknowledgement');
 a.deepEqual(s.checkpoints.ET.rounds[2].stats,JSON.parse(JSON.stringify(plan.stats)));
 a.deepEqual(s.completed,all);a.equal(s.artifacts.length,8);
 pass('actual final room writes protected ET v2 score, fragments and artifact',{inputs:plan.actions.length});
 // The shell header is intentionally hidden in html.et-active. Follow the
 // real child reveal -> destination finale -> Atlas bridge navigation.
 const awarded=await rawValue(p,KEY);
 a.equal(await p.locator('header.top nav [data-go="atlas"]').isVisible(),false,'shell nav is intentionally hidden in ET');
 await primary(f).click();await phase(f,'final');
 const atlas=f.locator('#dlgActions').getByRole('button',{name:'Atlas',exact:true});
 a.equal(await atlas.count(),1,'one actual localized Atlas dialog action');
 a.equal(await atlas.isVisible(),true);a.equal(await atlas.isEnabled(),true);
 a.equal(await rawValue(p,KEY),awarded,'destination finale preserves committed bytes');
 await atlas.click();
 await visible(p,'#atlas');await p.locator('#etArcade').waitFor({state:'detached'});
 a.equal(await p.locator('header.top nav [data-go="atlas"]').isVisible(),true);
 a.equal(await rawValue(p,KEY),awarded,'child-to-parent Atlas navigation preserves committed bytes');
 pass('actual child finale Atlas action restores shell without altering saved data');
}
async function migrationAndRollback(browser){
 const seed=1282+li*1000,legacy=raw('B2','pair',seed,2),legacyString=JSON.stringify(legacy),c=await context(browser,legacy),p=await c.newPage();
 try{
  await open(p,'new');
  const first=await stored(p);
  a.equal(first.checkpoints.ET.legacyPrefix,2);a.equal(first.checkpoints.ET.rounds.length,2);
  a.deepEqual(first.checkpoints.ET.rounds,legacy.checkpoints.ET.rounds);
  a.equal(await rawValue(p,OLD),legacyString);a.equal(await rawValue(p,MARK),'1');
  a.deepEqual(JSON.parse(await rawValue(p,ARCHIVE)),{sourceKey:OLD,raw:legacyString});
  pass('one-time migration preserves legacy rooms, original bytes and immutable source archive');
  await actualFinalRoom(p,seed);
  await p.locator('#atlasFinale').click();await visible(p,'#grandFinale');
  await p.waitForFunction(()=>document.querySelectorAll('#grandArtifacts button').length===8);
  const completed=await until(async()=>{const v=await stored(p);return v.finalesSeen.includes('grand')?v:null},'grand completion recorded in protected storage');a.deepEqual(completed.finalesSeen,['grand']);
  const before=await rawValue(p,KEY);
  await open(p,'rollback');
  a.equal(await rawValue(p,KEY),before);
  await p.locator('#resume').click();await visible(p,'#atlas');await p.locator('#atlasFinale').click();await visible(p,'#finale');
  a.equal(await p.locator('#grandFinale').count(),0);
  await setQuality(p,'performance');const fallback=await stored(p);
  a.deepEqual(fallback.checkpoints,completed.checkpoints);a.deepEqual(fallback.completed,all);a.deepEqual(fallback.artifacts,completed.artifacts);
  a.equal(await rawValue(p,OLD),legacyString);
  pass('compatible rollback loads full campaign and safely writes new setting');
  const protectedBytes=await rawValue(p,KEY);
  // Controlled legacy copy reproduces the original audit, not app synchronization.
  await p.evaluate(({key,value})=>localStorage.setItem(key,value),{key:OLD,value:protectedBytes});
  await open(p,'old10');
  const reduced=JSON.parse(await rawValue(p,OLD));
  a.ok(!reduced.completed.includes('ET')&&!reduced.checkpoints.ET,'exact old10 removes unknown ET');
  a.equal(await rawValue(p,KEY),protectedBytes);pass('historic v0.10.0 reproduced ET loss in legacy key; protected save unchanged');
  await p.evaluate(({key,value})=>localStorage.setItem(key,value),{key:OLD,value:protectedBytes});
  await open(p,'old11');
  const old=JSON.parse(await rawValue(p,OLD));
  a.ok(old.checkpoints.ET?.missionVersion===1&&old.checkpoints.ET.rounds.length<3,'historic v0.11.0 cannot retain new ET checkpoint');
  a.equal(await rawValue(p,KEY),protectedBytes);pass('historic v0.11.0 incompatible ET schema isolated from protected key');
  await open(p,'new');a.equal(await rawValue(p,KEY),protectedBytes);
  await p.locator('#resume').click();await visible(p,'#atlas');await p.locator('#atlasFinale').click();await visible(p,'#grandFinale');
  a.equal(await p.locator('#grandArtifacts button').count(),8);a.deepEqual((await stored(p)).checkpoints,completed.checkpoints);
  a.equal(await p.locator('#grandReveal').isDisabled(),true);
  pass('forward restored after both historic overwrites, exact latest checkpoint and setting');
  evidence.stage='forward-grand-reset';
  const errorCount=evidence.errors.length;
  await p.locator('#quickReset').click();await visible(p,'#confirmDialog');await p.locator('#confirmYes').click();
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).completed.length===0,KEY);
  await visible(p,'#intro');
  a.equal(await p.locator('#finale').isVisible(),false);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  a.equal(evidence.errors.length,errorCount,'no render against emptied completion list');
  const reset=await rawValue(p,KEY);
  await open(p,'rollback');a.equal(await rawValue(p,KEY),reset);
  await open(p,'new');a.equal(await rawValue(p,KEY),reset);
  a.equal((await stored(p)).settings.quality,'performance');
  a.equal(await rawValue(p,MARK),'1');a.deepEqual(JSON.parse(await rawValue(p,ARCHIVE)),{sourceKey:OLD,raw:legacyString});
  pass('confirmed reset remains reset across both candidates, archive unchanged');
 }finally{await c.close()}
}
async function safeStop(browser){
 const legacy=raw('B2','pair',777+li*1000,3),original=JSON.stringify(legacy);
 for(const [name,extra] of [['missing protected',{[MARK]:'1'}],['invalid protected',{[MARK]:'1',[KEY]:'{bad'}],['unknown schema',{[MARK]:'1',[KEY]:JSON.stringify({...legacy,schemaVersion:9})}]]){
  const c=await context(browser,legacy,{extra}),p=await c.newPage();
  try{
   for(const kind of ['new','rollback']){
    await p.goto(locationFor(kind));
    await p.waitForFunction(()=>document.documentElement.dataset.cqSession==='storage');
    await visible(p,'#cqDeveloperNotice');
    a.equal(await p.locator('#intro').isVisible(),false);
    a.equal(await rawValue(p,OLD),original);
    a.equal(await rawValue(p,KEY),extra[KEY]??null);
    a.equal(await rawValue(p,MARK),'1');
    a.ok(await p.locator('#cqSessionReload').isVisible());
   }
   pass('both candidates fail closed without modifying protected or historical data',{name});
  }finally{await c.close()}
 }
 const c=await context(browser,legacy,{gate:false}),p=await c.newPage();
 try{await p.goto(locationFor('new'));await visible(p,'#cqDeveloperNotice');a.equal(await p.evaluate(()=>typeof CQ),'undefined');a.equal(await rawValue(p,KEY),null);a.equal(await rawValue(p,ARCHIVE),null);a.equal(await rawValue(p,OLD),original);pass('locked guest cannot migrate or write')}finally{await c.close()}
}
async function concurrent(browser){
 const c=await context(browser,raw('B2','pair',777+li*1000,3)),p=await c.newPage(),q=await c.newPage();
 try{
  await open(p,'new');const first=await rawValue(p,KEY);
  await q.goto(locationFor('rollback'));await q.waitForFunction(()=>document.documentElement.dataset.cqSession==='wait');
  a.equal(await q.evaluate(()=>typeof CQ),'undefined');a.equal(await rawValue(q,KEY),first);
  await setQuality(p,'performance');const latest=await rawValue(p,KEY);
  await p.close();await owner(q);await visible(q,'#intro');a.equal(await rawValue(q,KEY),latest);
  const r=await c.newPage();await r.goto(origin+'/blank.html');await r.evaluate(k=>localStorage.setItem(k,'old changed'),OLD);await r.close();
  await setQuality(q,'balanced');a.equal((await stored(q)).settings.quality,'balanced');
  pass('shared Web Lock serializes forward/rollback, old-key writes do not affect protected session');
 }finally{await c.close()}
}
async function quota(browser){
 const legacy=raw('B2','pair',777+li*1000,3);
 const c=await context(browser,legacy),p=await c.newPage();
 try{
  await p.addInitScript(k=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException('simulated quota','QuotaExceededError');return set.call(this,key,value)}},KEY);
  await p.goto(locationFor('new'));await p.waitForFunction(()=>document.documentElement.dataset.cqSession==='storage');
  a.equal(await rawValue(p,KEY),null);a.equal(await rawValue(p,OLD),JSON.stringify(legacy));a.equal(JSON.parse(await rawValue(p,ARCHIVE)).raw,JSON.stringify(legacy));
  pass('simulated browser migration quota error retains byte-exact archive and old save');
 }finally{await c.close()}
 const d=await context(browser,legacy),q=await d.newPage();
 try{
  await open(q,'new');const prior=await rawValue(q,KEY);
  await q.evaluate(k=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException('simulated quota','QuotaExceededError');return set.call(this,key,value)}},KEY);
  await q.locator('header.top nav [data-go="settings"]').click();await visible(q,'#settings');
  await qualitySelect(q).selectOption('performance');await q.waitForFunction(()=>document.documentElement.dataset.cqSession==='storage');
  a.equal(await rawValue(q,KEY),prior);pass('failed browser write stops session, prior protected save unchanged');
 }finally{await d.close()}
}

async function resetViews(browser){
 // Explicit reset from both versions' full and partial finales, not a fake reducer.
 for(const kind of ['new','rollback'])for(const count of [2,3]){
  evidence.stage=kind+'-'+(count===3?'full':'partial')+'-reset';
  const legacy=raw('B2','pair',777+li*1000,count),c=await context(browser,legacy),p=await c.newPage();
  try{
   await open(p,kind);const before=await stored(p);
   if(count===3){await p.locator('#resume').click();await visible(p,'#atlas');await p.locator('#atlasFinale').click();}
   else{
    await p.locator('header.top nav [data-go="passport"]').click();await visible(p,'#passport');
    await p.locator('#passTravel').click();
   }
   await visible(p,'#finale');
   if(kind==='new')a.equal(await p.locator('#grandFinale').isVisible(),count===3);
   const errors=evidence.errors.length;
   await p.locator('#quickReset').click();await visible(p,'#confirmDialog');
   await p.locator('#confirmNo').click();
   await visible(p,'#finale');
   const kept=await stored(p);
   a.deepEqual(kept.completed,before.completed);a.deepEqual(kept.checkpoints,before.checkpoints);a.deepEqual(kept.artifacts,before.artifacts);
   await p.locator('#quickReset').click();await visible(p,'#confirmDialog');await p.locator('#confirmYes').click();
   await visible(p,'#intro');
   a.equal(await p.locator('#finale').isVisible(),false);
   const reset=await stored(p);a.deepEqual(reset.completed,[]);a.deepEqual(reset.artifacts,[]);a.deepEqual(reset.finalesSeen,[]);
   for(const k of ['language','level','mode','settings'])a.deepEqual(reset[k],before[k]);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   a.equal(evidence.errors.length,errors,'reset must not render stale finale');
   await p.reload();await owner(p);await visible(p,'#intro');a.deepEqual(await stored(p),reset);
   pass('real cancel and confirmed reset from full or partial finale, no JS exception',{kind,count});
  }finally{await c.close()}
 }
 // A failed reset must preserve the previous committed state; a storage-stop
 // notice replaces the interactive shell. No fake success or navigation.
 evidence.stage='quota-reset';
 const c=await context(browser,raw('B2','pair',777+li*1000,3)),p=await c.newPage();
 try{
  await open(p,'new');await p.locator('#resume').click();await visible(p,'#atlas');
  await p.locator('#atlasFinale').click();await visible(p,'#grandFinale');
  await p.waitForFunction(()=>document.querySelectorAll('#grandArtifacts button').length===8);
  const prior=await rawValue(p,KEY);
  await p.evaluate(k=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException('simulated reset quota','QuotaExceededError');return set.call(this,key,value)}},KEY);
  await p.locator('#quickReset').click();await visible(p,'#confirmDialog');await p.locator('#confirmYes').click();
  await p.waitForFunction(()=>document.documentElement.dataset.cqSession==='storage');
  a.equal(await rawValue(p,KEY),prior);await visible(p,'#cqDeveloperNotice');
  a.equal(await p.locator('#intro').isVisible(),false);
  pass('failed reset preserves all protected bytes and stops session');
 }finally{await c.close()}
}

async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});
 try{
  evidence.stage='migration-and-rollback';await migrationAndRollback(browser);evidence.stage='safe-stop';await safeStop(browser);evidence.stage='concurrent';await concurrent(browser);evidence.stage='quota';await quota(browser);await resetViews(browser);
  a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);
  pass('strict offline and zero JS/CSP violations',{checks:evidence.checks.length});
 }catch(e){evidence.failure=String(e.stack||e);throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
