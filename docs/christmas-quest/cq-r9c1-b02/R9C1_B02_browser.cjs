'use strict';
// R9-B2 actual UI gate: prior rooms use valid migration fixtures; real plan, wrong submissions and selected gameplay. No production writes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright'),planner=require('../cq-r9a/R9A_up_planner.cjs');
const FORWARD='e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e',CHILD='0c87abb7414ab63a8b2c8d3bedfe99ef0fcbd6db9eae6cd45fabf54e72dd183f';
const ROOT=path.resolve(__dirname,'../../..'),dir=path.resolve(process.env.CQ_R9_ARTIFACT||path.join(ROOT,'cq-r9c1-b02-build'));
const old=fs.readFileSync(path.join(ROOT,'language-skills-hub/konverzace/christmas-quest/index.html'),'utf8'),html=fs.readFileSync(path.join(dir,'candidate.html'),'utf8'),rollback=fs.readFileSync(path.join(dir,'rollback.html'),'utf8'),report=JSON.parse(fs.readFileSync(path.join(dir,'build-report.json'),'utf8'));
const R9=require(path.join(dir,'R9C1_core.cjs'));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const baseline=fs.readFileSync(path.join(ROOT,'cq-r9b-b01-build/candidate.html'),'utf8');a.equal(sha(baseline),'acd5e7ecb0ffab3a679c82232036b1fb118bd4fef42c09b131cf7308976fa297');
const B02=require('./R9C1_B02_build.cjs'),sourceDir=path.join(ROOT,'cq-r9c1-build');
a.equal(report.b02.sourceForward,B02.FORWARD);a.equal(report.b02.sourceRollback,B02.ROLLBACK);a.equal(report.b02.sourceChild,B02.CHILD);a.equal(report.b02.exactReverse,true);
const exactForward=B02.transform(fs.readFileSync(path.join(sourceDir,'candidate.html'),'utf8'),B02.FORWARD);
const exactRollback=B02.transform(fs.readFileSync(path.join(sourceDir,'rollback.html'),'utf8'),B02.ROLLBACK);
a.equal(sha(html),exactForward.candidateSha);a.equal(sha(rollback),exactRollback.candidateSha);
a.equal(report.b02.candidateSha,exactForward.candidateSha);a.equal(report.b02.rollbackSha,exactRollback.candidateSha);
a.equal(sha(old),FORWARD);a.equal(sha(html),report.candidateSha);a.equal(sha(rollback),report.rollback.candidateSha);
a.equal(report.baseSha,'acd5e7ecb0ffab3a679c82232036b1fb118bd4fef42c09b131cf7308976fa297');a.equal(report.exactReverse,true);a.equal(sha(fs.readFileSync(path.join(dir,'R9C1_core.cjs'),'utf8')),report.coreSha);
const extract=h=>Buffer.from(h.match(/window\.CQ_ET_DOCUMENT="([^"]+)";/)[1],'base64').toString('utf8');
const oldChild=extract(old),newChild=extract(html);a.equal(sha(oldChild),CHILD);a.equal(sha(newChild),report.childSha);a.equal(extract(rollback),newChild);a.equal(sha(newChild),exactForward.childSha);a.equal(report.b02.childSha,exactForward.childSha);
const script=oldChild.match(/<script>([\s\S]*?)<\/script>/)[1],box={};vm.runInNewContext(script.slice(script.indexOf('/* CQ-R2.1:'),script.indexOf('(function game(){')),box);const R=box.CQ_ET_R2;
const config=JSON.parse(script.match(/^const LEVELS=(.*);$/m)[1]),sim=planner.simulator(oldChild);
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'en',li=R.langs.indexOf(lang),ei=engine==='webkit'?1:0;a.ok(li>=0&&['chromium','webkit'].includes(engine));
const origin='https://cq-r9b.example',KEY='lsh.cq.progress.v3',OLD='lsh.cq.progress.v2',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'];
const evidence={scope:'Actual Chromium/WebKit language plan UI and selected gameplay; synthetic prior rounds; no student/physical device/independent CEFR certification',engine,lang,sha:sha(html),checks:[],cases:[],geometry:[],baseline:[],axe:[],errors:[],csp:[],external:[],workers:[]};
const out=path.join(ROOT,'cq-r9c1-b02-browser-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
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
 a.deepEqual(await f.locator('.r9-note-text').allTextContents(),v.notes.map(n=>n.text),'actual localized private/solo note text');
 a.equal(await f.locator('#r9PlanForm').count(),0);
 a.equal(await f.locator('.r9-agreed').count(),reviewing?1:0);
}
async function readToPlan(f,t,reviewing=false){
 await phase(f,'brief');
 await notes(f,t,t.mode==='pair'?'a':'solo',reviewing);
 if(t.mode==='pair'){
  await primary(f).click();await phase(f,'handoff');
  a.equal(await f.locator('[data-r9-notes],.r9-note-text,#r9PlanForm,.r9-agreed').count(),0,'private A notes removed during handoff');
  await primary(f).click();await phase(f,'brief');await notes(f,t,'b',reviewing);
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
 a.equal(await f.locator('[data-r9-answer],[data-answer-key],[data-correct]').count(),0,'no correctness hints rendered in UI');
}
async function planGeometry(p,f,label,diagnostic=false){
 const parent=await p.evaluate(()=>{const r=document.getElementById('etArcade').getBoundingClientRect();return {w:innerWidth,h:innerHeight,x:r.x,y:r.y,fw:r.width,fh:r.height}});
 const g=await f.evaluate(()=>{
  const rect=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {tag:e.tagName,id:e.id,cls:typeof e.className==='string'?e.className:'',x:r.x,y:r.y,w:r.width,h:r.height,sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight,display:s.display,minWidth:s.minWidth,width:s.width,maxWidth:s.maxWidth,whiteSpace:s.whiteSpace,font:s.fontSize}};
  const body=document.querySelector('#dlgBody'),b=body.getBoundingClientRect(),left=b.left+body.clientLeft,right=left+body.clientWidth;
  const elements=[...body.querySelectorAll('.r9-plan,fieldset,legend,.r9-route-grid,.r9-position,.r9-position select,.r9-option,.r9-option span,.r9-reference,.r9-reference summary,.r9-note-text,.r9-instructions,.r9-plan h3,#r9PlanStatus')].filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0);
  const bounds=elements.map(rect);
  const outside=bounds.filter(r=>r.x<left-2||r.x+r.w>right+2||r.sw>r.cw+2);
  const textOverflow=[];
  // Measure actual line boxes, not merely the clipped outer viewport.
  for(const e of elements.filter(e=>e.matches('legend,.r9-option span,.r9-note-text,.r9-instructions,.r9-position>span,.r9-plan h3,#r9PlanStatus'))){
   const range=document.createRange();range.selectNodeContents(e);
   for(const r of range.getClientRects())if(r.width>0&&(r.left<left-2||r.right>right+2))textOverflow.push({text:e.textContent,x:r.x,w:r.width,left,right});
  }
  return {dialog:rect(document.querySelector('.dialog')),body:rect(body),controls:[...document.querySelectorAll('.r9-position select,.r9-option,.r9-reference summary')].map(rect),buttons:[...document.querySelectorAll('#dlgActions button')].map(rect),overflow:document.documentElement.scrollWidth>innerWidth+1,bounds,outside,textOverflow,scrollLeft:body.scrollLeft};
 });
 const visible=r=>Math.max(0,Math.min(r.x+r.w+parent.x,parent.w,parent.x+parent.fw)-Math.max(r.x+parent.x,0,parent.x))*Math.max(0,Math.min(r.y+r.h+parent.y,parent.h,parent.y+parent.fh)-Math.max(r.y+parent.y,0,parent.y))/(r.w*r.h||1);
 const record={label,parent,...g};(diagnostic?evidence.baseline:evidence.geometry).push(record);
 const overflow=g.body.sw>g.body.cw+2||g.outside.length>0||g.textOverflow.length>0;
 if(diagnostic||overflow)console.log('R9B_LAYOUT_DIAGNOSTIC '+JSON.stringify({label,body:g.body,overflow,outside:g.outside,textOverflow:g.textOverflow}));
 if(diagnostic)return overflow;
 a.ok(visible(g.dialog)>=.995,label+' dialog clipped');a.equal(g.overflow,false);
 a.ok(g.body.sw<=g.body.cw+2,label+' horizontal plan overflow '+g.body.sw+'/'+g.body.cw);a.ok(g.body.ch>=40,label+' body unavailable');
 a.deepEqual(g.outside,[],label+' intrinsic element overflow');a.deepEqual(g.textOverflow,[],label+' visible text overflow');a.ok(Math.abs(g.scrollLeft)<=1,label+' horizontal scroll offset');
 for(const b of g.buttons){a.ok(b.h>=43.9&&b.w>=43.9,label+' small CTA');a.ok(visible(b)>=.995,label+' CTA outside viewport')}
 for(const c of g.controls){a.ok(c.h>=43.9&&c.w>=43.9,label+' small plan target');a.ok(c.sw<=c.cw+2,label+' horizontal control overflow')}
 const body=f.locator('#dlgBody');
 await body.focus();await body.press('End');
 a.ok(await body.evaluate(e=>Math.abs(e.scrollTop-Math.max(0,e.scrollHeight-e.clientHeight))<=2),'keyboard reaches end of plan');
 await body.press('Home');a.ok(await body.evaluate(e=>e.scrollTop<=1),'keyboard reaches top');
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
async function checkRestart(p,f,t){
 const before=await playSnapshot(p,f);
 await f.locator('#pause').click();await phase(f,'paused');await f.locator('#dlgActions button').nth(1).click();await readToPlan(f,t,true);
 a.deepEqual(await playSnapshot(p,f),before,'review while playing preserves exact game and save');
 await f.locator('#pause').click();await phase(f,'paused');await f.locator('#dlgActions button').nth(2).click();await phase(f,'confirm');
 await f.locator('#dlgActions button').nth(1).click();await phase(f,'paused');await primary(f).click();await phase(f,'play');a.deepEqual(await playSnapshot(p,f),before,'cancelled restart resumes approved room');
 await f.locator('#restart').click();await phase(f,'confirm');await primary(f).click();await phase(f,'brief');await unchanged(p,before.state);
 const fresh=task(t.seed,t.round,t.level,t.mode);await readToPlan(f,fresh);
 await primary(f).click();await phase(f,'plan');a.equal(await f.locator('#r9PlanStatus').textContent(),fresh.ui.empty);await unchanged(p,before.state);
 await correct(f,fresh);
 // Real reload must not use a previous in-memory approval; historical records
 // and active round survive, but the new transient plan must be completed.
 const persisted=await stored(p);const reloaded=await entry(p,'new',t.level,t.seed,t.round);
 a.deepEqual(await stored(p),persisted);await readToPlan(reloaded,fresh);
 await primary(reloaded).click();await phase(reloaded,'plan');await unchanged(p,persisted);await correct(reloaded,fresh);
 pass('actual hint review, cancelled restart, confirmed restart, reload and mandatory plan; progress preserved',{level:t.level,mode:t.mode,round:t.round+1});return reloaded;
}

const axeSource=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
async function axeCheck(target,label,rules){
 // Inject the independent audit library via the automation realm. No
 // production script tags, CSP relaxation, or network loading.
 if(!await target.evaluate(()=>typeof window.axe==='object'))await target.evaluate(axeSource);
 const result=await target.evaluate(async rules=>{
  const r=await axe.run(document,{runOnly:{type:'rule',values:rules},iframes:false});
  return {version:r.testEngine.version,violations:r.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})),passes:r.passes.map(v=>v.id),incomplete:r.incomplete.map(v=>v.id)};
 },rules);
 evidence.axe.push({label,...result});
 a.deepEqual(result.violations,[],label+' original axe findings');
 for(const rule of rules)a.ok(result.passes.includes(rule)||result.incomplete.includes(rule)||rule==='region',label+' rule evaluated '+rule);
 a.deepEqual(result.incomplete,[],label+' no incomplete axe evaluation');
 pass('targeted axe '+label,result);
}
const modeLabel={en:'PAIR / STEP MODE',es:'PAREJA / POR TURNOS',de:'PAAR / SCHRITTMODUS',fr:'DUO / PAS À PAS'}[lang];
const dossierLabel={en:'Mission dossier',es:'Misión',de:'Missionsakte',fr:'Dossier de mission'}[lang];
const backToPause={en:'Back to pause',es:'Volver a la pausa',de:'Zurück zur Pause',fr:'Retour à la pause'}[lang];
async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});let active=null;
 try{
  const variants=[{level:'A1',mode:'pair',r:2,seed:901+li*1000+ei*37},{level:'C2',mode:'solo',r:2,seed:1201+li*1000+ei*37}];
  for(const [idx,v] of variants.entries()){
   const {level,mode,r,seed}=v;
   const c=await context(browser,raw(level,mode,seed,r),{width:844,height:390}),p=await c.newPage();active=p;
   try{
    const f=await entry(p,'new',level,seed,r),t=task(seed,r,level,mode),prior=await stored(p);
    a.equal(await f.locator('.r9-instructions').textContent(),mode==='pair'?t.ui.a:t.ui.solo);
    a.equal(await f.locator('.et4-compass').count(),0,'obsolete compass lesson removed');
    a.equal(await f.locator('#r9Dossier').getAttribute('aria-label'),dossierLabel);
    a.equal(await f.locator('#r9Dossier').getAttribute('tabindex'),'0');
    await readToPlan(f,t);await planGeometry(p,f,level+' landscape');
    await setSize(p,f,320,700);await planGeometry(p,f,level+' portrait');
    await primary(f).click();await phase(f,'plan');a.equal(await f.locator('#r9PlanStatus').textContent(),t.ui.empty);await unchanged(p,prior);
    await correct(f,t);
    a.equal(await f.locator('#modeLabel').textContent(),mode==='pair'?modeLabel:'SOLO / '+modeLabel.split(' / ')[1]);
    // Real keyboard events, never dispatchEvent or a JS-set scroll position.
    // The production handler must preserve focus and exact game/save state after every key.
    await setSize(p,f,844,390);
    const panel=f.locator('#r9Dossier'),before=await playSnapshot(p,f);
    const dims=await panel.evaluate(e=>({ch:e.clientHeight,sh:e.scrollHeight,overflow:getComputedStyle(e).overflowY}));
    a.ok(dims.sh>dims.ch+2,'short landscape scrollable dossier');
    a.equal(dims.overflow,'auto');
    await panel.focus();a.equal(await panel.evaluate(e=>document.activeElement===e),true);
    const scroll=()=>panel.evaluate(e=>e.scrollTop);
    const max=dims.sh-dims.ch,pageStep=Math.max(1,Math.floor(dims.ch*.9));
    async function scrollKey(key,expected){
     await panel.press(key);
     await until(async()=>Math.abs(await scroll()-expected)<=2,'dossier '+key+' reaches '+expected,4000);
     a.equal(await panel.evaluate(e=>document.activeElement===e),true,'focus retained '+key);
     a.deepEqual(await playSnapshot(p,f),before,'no avatar/score/save change '+key);
    }
    await scrollKey('End',max);await scrollKey('ArrowDown',max);await scrollKey('Home',0);
    await scrollKey('ArrowUp',0);await scrollKey('ArrowDown',Math.min(40,max));await scrollKey('ArrowUp',0);
    await scrollKey('PageDown',Math.min(pageStep,max));await scrollKey('PageUp',0);
    await scrollKey('Space',Math.min(pageStep,max));await scrollKey('Shift+Space',0);
    await scrollKey('ArrowLeft',0);await scrollKey('ArrowRight',0);
    pass('deterministic real focused dossier keyboard scrolling without avatar movement',{level,mode,seed,dims,keys:12});
    const h=await f.locator('#area').evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {text:e.textContent,display:s.display,visibility:s.visibility,hidden:!!e.closest('[hidden],[aria-hidden="true"]'),parentDisplay:getComputedStyle(e.closest('.hero')).display,w:r.width}});
    a.ok(h.text&&h.display!=='none'&&h.visibility!=='hidden'&&!h.hidden&&h.parentDisplay!=='none','existing h1 remains accessible in compact game');
    if(engine==='chromium')await axeCheck(f,level+' landscape play',['scrollable-region-focusable','page-has-heading-one']);
    await panel.press('p');await phase(f,'paused');await f.locator('#dlgActions button').nth(1).click();await phase(f,'brief');
    const back=f.locator('#dlgActions button').filter({hasText:backToPause});a.equal(await back.count(),1);
    await back.click();await phase(f,'paused');await primary(f).click();await phase(f,'play');
    a.deepEqual(await playSnapshot(p,f),before,'back-to-pause label matches destination; exact state retained');
    await setSize(p,f,390,844);await geometry(p,f,'portrait HUD '+level,true);
    await f.locator('#etAtlas').click();await p.locator('#atlas').waitFor({state:'visible'});await p.locator('#etArcade').waitFor({state:'detached'});
    const passportNav=p.locator('header button[data-t="passport"][data-go="passport"]');
    a.equal(await passportNav.count(),1,'unique ordinary passport navigation button');
    await passportNav.click();await p.locator('#passport').waitFor({state:'visible'});
    if(lang==='es'||lang==='fr')a.equal(await p.locator('#passportH').textContent(),lang==='es'?'Pasaporte de viaje':'Passeport de voyage');
    a.equal(await p.locator('header .skip').count(),1);a.equal(await p.locator('header .skip').getAttribute('href'),'#main');
    if(engine==='chromium'&&idx===0)await axeCheck(p,'parent passport region',['region']);
    evidence.cases.push({level,mode,seed,keyboardScroll:true,localized:true});
    pass('real revised language, compact h1, dossier keyboard scroll, correct pause and parent passport',{level,mode,seed,dims,h});
   }finally{await c.close();active=null}
  }
  a.equal(evidence.cases.length,2);
  a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);
  pass('strict offline and zero JS/CSP violations',{cases:2,geometry:evidence.geometry.length,axe:evidence.axe.length});
 }catch(e){evidence.failure=String(e.stack||e);if(engine==='chromium'&&active&&!active.isClosed())await active.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
