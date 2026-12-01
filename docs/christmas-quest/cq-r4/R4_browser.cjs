'use strict';
// UI-only retest: actual iframe/browser geometry and input, same R2 game rules.
// Prior seven destinations and completed ET prefix use valid synthetic saves.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {ROOT,REL,build}=require('./R4_build_candidate.cjs'),R=require('../cq-r2/R2_core.cjs'),D=require('./R4_text.cjs');
const R2=require('../cq-r2/R2_build_candidate.cjs');
const planner=require('../cq-r2/R2_route_planner.cjs');
const old=fs.readFileSync(path.join(ROOT,REL)),candidate=build(old);
a.equal(candidate.report.textBaseSha,'6161d1413cedc177c0a0bcc41915a21ef311e0c55d7eff5257b4661419c7d461');
a.equal(candidate.report.childSha,'efdc05e0bc60cf78fbce85f26da3df623abfaa11a95dcf3470ddfb951ba6b77c');
const sim=planner.simulator(R2.build(old).child);
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const source=fs.readFileSync(path.join(ROOT,'docs/christmas-quest/ethiopia-et5/ET4_1_CERTIFIED_SOURCE.html'),'utf8');
const config=JSON.parse(source.match(/const LEVELS=(.*);/)[1]);
const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'fr',li=R.langs.indexOf(lang);
a.ok(li>=0&&['chromium','webkit'].includes(engine));
const origin='https://cq-r4.example',KEY='lsh.cq.progress.v2',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'];
const evidence={variants:[],passportBands:[],parentGeometry:[],baselineGeometry:[],historicalPassports:[],scope:'R4-B02 baseline diagnostic and parent passport/vocabulary CSS-only retest; retained exact game runtime, no real device/Pages',engine,lang,sha:candidate.report.candidateSha,checks:[],geometry:[],fullscreen:[],errors:[],csp:[],external:[],workers:[]};
const out=path.join(ROOT,'cq-r4-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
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
async function context(browser,save,html=candidate.html){
 const c=await browser.newContext({viewport:{width:1366,height:820},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'allow',storageState:{cookies:[],origins:[{origin,localStorage:[{name:KEY,value:JSON.stringify(save)},{name:GATE,value:'enabled'}]}]}});
 c.on('serviceworker',w=>evidence.workers.push(w.url()));
 c.on('request',r=>{const u=new URL(r.url());if(u.origin!==origin&&!['about:','data:'].includes(u.protocol))evidence.external.push(u.href)});
 await c.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('R3_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,url:location.href}))));
 c.on('page',p=>{p.on('pageerror',e=>evidence.errors.push(e.message));p.on('console',m=>{if(/R3_CSP|violates the following Content Security Policy/i.test(m.text()))evidence.csp.push(m.text())})});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){evidence.external.push(u.href);return r.abort()}return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:u.pathname==='/new.html'?html:'<!doctype html><title>Fixture only</title>'})});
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
 if(mode==='pair')a.equal(await f.locator('.et4-pair').innerText(),D.pairEdits[lang]?.[1]||brief.pair);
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

const textExpected=(key)=>D.ui[lang]?.[key]||key;
const sampleViews=[[320,700],[844,390],[1366,820]];
async function assertTitle(f,r){
 const names=['Archive of Lanterns','Chamber of Echoes','Vault of Time'];
 const label=candidate.ui[lang]?.[names[r]]||names[r];
 a.equal(await f.locator('#area').innerText(),label);
 a.equal(await f.locator('.topright .tag').innerText(),textExpected('CHAPTER 08'));
 a.equal(await f.locator('.footer span').first().innerText(),textExpected('Christmas Quest · Ethiopia'));
 a.match(await f.title(),/v0\.12\.0/);
}
async function actualRoom(p,f,{level,mode,seed,round}){
 const base=(await board(f)).score,plan=planner.plan(sim,seed,round,base);
 for(const k of plan.actions)await f.locator('#board').press(k);
 await phase(f,'reveal');
 const saved=await until(async()=>{const v=await stored(p);return v.checkpoints.ET.rounds.length===round+1?v:null},'actual localized reveal saved');
 a.deepEqual(saved.checkpoints.ET.rounds[round].stats,JSON.parse(JSON.stringify(plan.stats)),'unchanged certified mechanics');
 const expected=candidate.bank.variants[lang][level].culture[round];
 a.ok((await f.locator('#dlgBody p').allTextContents()).includes(expected),'exact localized cultural reveal');
 if(round===0)a.equal(await f.locator('.resultcard b').innerText(),candidate.ui[lang]?.['07 JAN']||'07 JAN');
 await checkDialog(p,f,level+' localized room '+(round+1)+' reveal',sampleViews);
 if(engine==='chromium'&&round===0&&level==='A2'){await resize(p,f,844,390);await p.screenshot({path:path.join(out,'A2-culture-844x390.png')});}
 pass('real localized room reveal and unchanged stats',{level,mode,round:round+1,inputs:plan.actions.length});
 return saved;
}
async function variant(browser,level,mode,seed,legacy=0){
 const c=await context(browser,raw(level,mode,seed,legacy)),p=await c.newPage();
 try{
  await p.goto(url(level));await owner(p);const f=await frame(p);
  const initial=(await stored(p)).checkpoints.ET;
  a.equal(initial.rounds.length,legacy);a.equal(initial.seed,seed);a.equal(initial.started,legacy>0,'fresh vs resume fixture');
  await phase(f,'arrival');
  await resize(p,f,1366,820);await assertTitle(f,legacy);
  if(!legacy){
   // .small deliberately uses CSS text-transform:uppercase; innerText reports
   // rendered uppercase, whereas textContent is the actual localized text.
   const footer=f.locator('#dlgBody p.small');
   a.equal(await footer.count(),1,'one fresh arrival footer');
   const expected=lang.toUpperCase()+'/'+level+' · '+textExpected('Christmas Quest · Ethiopia');
   const actual=await footer.evaluate(e=>({raw:e.textContent,rendered:e.innerText,transform:getComputedStyle(e).textTransform,display:getComputedStyle(e).display,visibility:getComputedStyle(e).visibility,rects:e.getClientRects().length}));
   console.log('R4_ARRIVAL_FOOTER '+JSON.stringify({expected,...actual}));
   a.equal(actual.raw,expected,'exact localized arrival footer');
   a.equal(actual.transform,'uppercase','intentional typography unchanged');
   a.equal(actual.rendered.toLocaleUpperCase(lang),expected.toLocaleUpperCase(lang),'rendered uppercase footer');
   a.ok(actual.rects>0&&actual.display!=='none'&&actual.visibility==='visible','footer rendered');
   pass('fresh arrival footer source text and rendered typography',{level,mode});
  }else{
   a.equal(await f.locator('#dlgBody p.small').count(),0,'resume screen intentionally uses a different message');
   a.ok(await f.locator('#stepChoice').isVisible(),'resume can select step mode');
  }
  a.equal(await p.locator('footer span').last().textContent(),'LSH · Christmas Quest · v0.12.0 · DEV');
  await checkDialog(p,f,level+' localized arrival',sampleViews);
  await resize(p,f,844,390);await readBrief(f,mode,level,seed,legacy);
  await checkDialog(p,f,level+' localized briefing',sampleViews);
  await resize(p,f,844,390);
  if(mode==='pair'){
   await primary(f).click();await phase(f,'handoff');a.equal(await f.locator('.brief,.et4-pair').count(),0);
   a.ok((await f.locator('#dlgBody').innerText()).includes(candidate.ui[lang]?.['The private briefing is hidden. Ask your archivist for the order of the seals.']||'The private briefing is hidden. Ask your archivist for the order of the seals.'));
   await checkDialog(p,f,level+' localized handoff',sampleViews);await primary(f).click();await phase(f,'play');
  }else await enter(f,mode);
  await until(async()=>(await stored(p)).checkpoints.ET.activeRound===legacy,'ack start');
  await checkPlay(p,f,level+' localized play',sampleViews);await resize(p,f,844,390);
  const saved=await actualRoom(p,f,{level,mode,seed,round:legacy});
  if(legacy===2){
   a.deepEqual(saved.completed,all);a.equal(saved.artifacts.at(-1).artifactId,'et-lost-calendar');
   await primary(f).click();await phase(f,'final');await checkDialog(p,f,'localized destination finale',sampleViews);
  }
  evidence.variants.push({level,mode,seed,round:legacy+1,result:'PASS'});
 }finally{await c.close()}
}
const parentViews=[[320,700],[390,844],[768,1024],[844,390],[1366,820]];
async function parentLayout(p,view,w,h,label,baseline=false){
 await p.setViewportSize({width:w,height:h});
 await p.waitForFunction(({w,h})=>innerWidth===w&&innerHeight===h,{w,h});
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const m=await p.evaluate(view=>{
  const root=document.documentElement;
  const elements=view==='passport'?'#passport,#passport .page-head,#passport .page-head>*,#passportChapters,#passportChapters button,#passport .book,#passport .paper,#earned,#cultureDetails,#cultureBody,#passport .culture-block,#passport .culture-block>div,#passport .culture-block h3,#passport .culture-block p,#cultureExtraText,#passport .culture-source,#passport .actions,#passport .actions button':'#vocab,#vocab .page-head,#vocab .page-head>*,#vocab .panel,#vocabList,#vocab .vocab-row,#vocab .vocab-row>div,#vocab .vocab-row b,#vocab .vocab-row small,#vocab .vocab-row button,#vocabMsg';
  const issues=[],items=[];
  for(const e of document.querySelectorAll(elements)){
   if(!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;
   const r=e.getBoundingClientRect(),cs=getComputedStyle(e),id=e.id||e.className||e.tagName;
   const range=document.createRange();range.selectNodeContents(e);
   // Inspect text rectangles on leaves, not descendant rectangles on grids.
   const leaf=e.matches('h1,h2,h3,p,b,small,button,summary');
   const text=leaf?[...range.getClientRects()].filter(t=>t.width>0&&t.height>0).map(t=>({left:t.left,right:t.right})):null;
   const data={id,left:r.left,right:r.right,width:r.width,clientWidth:e.clientWidth,scrollWidth:e.scrollWidth,wrap:cs.overflowWrap,overflowX:cs.overflowX,grid:cs.gridTemplateColumns};
   if(e.classList.contains('culture-source'))data.text=e.textContent;
   items.push(data);
   if(r.left<-1.5||r.right>innerWidth+1.5||e.scrollWidth>e.clientWidth+1)issues.push({...data,reason:'horizontal box overflow'});
   if(text?.some(t=>t.left<r.left-1.5||t.right>r.right+1.5))issues.push({...data,reason:'text exceeds containing box'});
  }
  return {w:innerWidth,h:innerHeight,rootWidth:root.scrollWidth,bodyWidth:document.body.scrollWidth,items,issues};
 },view);
 const data={label,view,...m};(baseline?evidence.baselineGeometry:evidence.parentGeometry).push(data);
 console.log((baseline?'R4_BASELINE_GEOMETRY ':'R4_PARENT_GEOMETRY ')+JSON.stringify({label,w:m.w,h:m.h,rootWidth:m.rootWidth,bodyWidth:m.bodyWidth,issues:m.issues.slice(0,10),source:m.items.find(x=>x.id==='culture-source')}));
 if(!baseline){
  a.ok(m.rootWidth<=m.w+1&&m.bodyWidth<=m.w+1,label+' document overflow '+JSON.stringify(m.issues.slice(0,10)));
  a.deepEqual(m.issues,[],label+' content must be fully wrapped, not clipped');
 }
 return m;
}
async function openPassport(p,level){
 await p.goto(url(level));await owner(p);const before=await stored(p);a.deepEqual(before.completed,all);
 await p.locator('#resume').click();await p.locator('#atlas').waitFor({state:'visible'});
 await p.locator('#atlasFinale').click();await p.locator('#finale').waitFor({state:'visible'});
 await p.locator('[data-go="passport"]').filter({visible:true}).first().click();await p.locator('#passport').waitFor({state:'visible'});
 const j=candidate.journal[lang];await p.waitForFunction(t=>document.querySelector('#passportArtifactName')?.textContent===t,j.title);
 await p.locator('#earned').waitFor({state:'visible'});
 await p.locator('#stampArt').waitFor({state:'visible'});
 a.equal(await p.locator('#passport').getAttribute('data-chapter'),'ET');
 const details=p.locator('#cultureDetails');if(!await details.evaluate(e=>e.open))await p.locator('#cultureTitle').click();
 return before;
}
async function baselinePassport(browser,seed){
 const c=await context(browser,raw('A1','solo',seed,3),candidate.baseline),p=await c.newPage();
 try{
  await openPassport(p,'A1');
  const g=await parentLayout(p,'passport',320,700,'exact pre-fix A1 passport',true);
  console.log('R4_B02_REPRO '+JSON.stringify({rootOverflow:g.rootWidth>g.w+1,sourceOverflow:g.issues.some(e=>e.id==='culture-source'),overflowBoxes:g.issues.length}));
 }finally{await c.close()}
}
async function passport(browser,level,band,seed){
 const c=await context(browser,raw(level,'solo',seed,3)),p=await c.newPage();
 try{
  const before=await openPassport(p,level),j=candidate.journal[lang];
  a.equal(await p.locator('#etFact0').textContent(),j.bands[band].etFact0);
  a.equal(await p.locator('#etFact1').textContent(),j.bands[band].etFact1);
  a.equal(await p.locator('#etFact2').textContent(),j.bands[band].etFact2);
  a.equal(await p.locator('#cultureBody .culture-source').textContent(),j.sources);
  for(const [w,h] of parentViews)await parentLayout(p,'passport',w,h,level+' ET passport '+w+'x'+h);
  await parentLayout(p,'passport',320,700,level+' ET passport narrow again');
  if(engine==='chromium'&&level==='A1')await p.screenshot({path:path.join(out,'passport-320.png'),fullPage:true});
  // Shared CSS affects all passport pages; exercise every historical chapter
  // once per language and engine, without changing its content or game.
  if(level==='A1'){
   for(const [idx,id] of prefix.entries()){
    await p.locator('#passportChapters button').nth(idx).click();
    await p.waitForFunction(id=>document.querySelector('#passport')?.dataset.chapter===id,id);
    await p.locator('#earned').waitFor({state:'visible'});
    if(!await p.locator('#cultureDetails').evaluate(e=>e.open))await p.locator('#cultureTitle').click();
    a.ok((await p.locator('#passportArtifactName').textContent()).trim(),'historical artifact title');
    a.ok((await p.locator('#cultureBody .culture-source').textContent()).trim(),'historical source');
    await parentLayout(p,'passport',320,700,'historical '+id+' passport narrow');
    evidence.historicalPassports.push({id,result:'PASS'});
   }
   await p.locator('#passportChapters button').nth(7).click();await p.locator('#earned').waitFor({state:'visible'});
   a.equal(await p.locator('#passport').getAttribute('data-chapter'),'ET');
   a.equal(await p.locator('#cultureBody .culture-source').textContent(),j.sources);
  }
  await p.locator('#passport [data-go="vocab"]').click();await p.locator('#vocab').waitFor({state:'visible'});
  await p.waitForFunction(vocab=>vocab.every(([term,gloss])=>[...document.querySelectorAll('#vocabList .vocab-row')].some(row=>row.querySelector('b')?.textContent===term&&row.querySelector('small')?.textContent===gloss)),j.vocab);
  for(const [w,h] of parentViews)await parentLayout(p,'vocab',w,h,level+' vocabulary '+w+'x'+h);
  const [term,gloss]=j.vocab[5];
  const after=await stored(p);a.deepEqual(after.completed,before.completed);a.deepEqual(after.artifacts,before.artifacts);a.deepEqual(after.checkpoints.ET,before.checkpoints.ET);
  evidence.passportBands.push({level,band,term,gloss,termsVerified:j.vocab.length,result:'PASS'});
  pass('localized passport band and vocabulary, unchanged save',{level,band,term,gloss,termsVerified:j.vocab.length});
 }finally{await c.close()}
}
async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});
 try{
  a.equal(candidate.report.culturalTexts,24);a.equal(candidate.report.passportFacts,12);
  // Prior 46680999493 artifacts independently verified: 56/56 actual rooms,
  // 792/792 game geometry, all JS/CSP/network/worker arrays empty.
  // Exact child AND parent runtime are pinned; retest changed layout only.
  await baselinePassport(browser,777+li*1000);
  for(const [level,band] of [['A1','low'],['B1','mid'],['C1','high']])await passport(browser,level,band,777+li*1000);
  a.equal(evidence.passportBands.length,3);a.equal(evidence.historicalPassports.length,7);
  a.equal(evidence.parentGeometry.length,40,'three bands, six passport + five vocab viewports each; seven historic passport pages');
  a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);
  pass('strict offline and zero JS/CSP violations',{parentGeometry:evidence.parentGeometry.length,passportBands:evidence.passportBands.length,historicalPassports:evidence.historicalPassports.length,retainedGameplayRun:46680999493});
 }catch(e){evidence.failure=String(e.stack||e);throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
