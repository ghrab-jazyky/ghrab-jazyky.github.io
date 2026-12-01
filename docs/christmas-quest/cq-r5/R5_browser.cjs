'use strict';
// UI-only retest: actual iframe/browser geometry and input, same R2 game rules.
// Prior seven destinations and completed ET prefix use valid synthetic saves.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {ROOT,REL,build}=require('./R5_build_candidate.cjs'),R=require('../cq-r2/R2_core.cjs');

const old=fs.readFileSync(path.join(ROOT,REL)),candidate=build(old);
a.equal(candidate.report.r4Sha,'ddecc5860c80a4d037a07a998decafbc92571274bdf70f9b7114981e64b5cafd');
a.equal(candidate.report.childSha,'efdc05e0bc60cf78fbce85f26da3df623abfaa11a95dcf3470ddfb951ba6b77c');

const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));

const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'fr',li=R.langs.indexOf(lang);
a.ok(li>=0&&['chromium','webkit'].includes(engine));
const origin='https://cq-r5.example',KEY='lsh.cq.progress.v2',GATE='lsh:temporary-test-lock:developer:v1';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],all=[...prefix,'ET'];
const evidence={scope:'R5 shell finale, synthetic canonical saves and actual navigation, no live deployment/device',engine,lang,sha:candidate.report.candidateSha,checks:[],geometry:[],errors:[],csp:[],external:[],workers:[]};
const out=path.join(ROOT,'cq-r5-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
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
async function context(browser,save,{gate=true,motion='reduce'}={}){
 const c=await browser.newContext({viewport:{width:1366,height:820},hasTouch:true,reducedMotion:motion,serviceWorkers:'allow',storageState:{cookies:[],origins:[{origin,localStorage:[{name:KEY,value:JSON.stringify(save)},...(gate?[{name:GATE,value:'enabled'}]:[])]}]}});
 c.on('serviceworker',w=>evidence.workers.push(w.url()));
 c.on('request',r=>{const u=new URL(r.url());if(u.origin!==origin&&!['about:','data:'].includes(u.protocol))evidence.external.push(u.href)});
 await c.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('R3_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,url:location.href}))));
 c.on('page',p=>{p.on('pageerror',e=>evidence.errors.push(e.message));p.on('console',m=>{if(/R3_CSP|violates the following Content Security Policy/i.test(m.text()))evidence.csp.push(m.text())})});
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){evidence.external.push(u.href);return r.abort()}return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:u.pathname==='/new.html'?candidate.html:'<!doctype html><title>Fixture only</title>'})});
 return c;
}

const COPY={"en":{"kicker":"EXPEDITION COMPLETE","intro":"Eight destinations, eight keepsakes. The Christmas atlas shines again.","places":"Destinations","keepsakes":"Keepsakes","collection":"The eight lights of the atlas","collectionText":"Select a keepsake to revisit its story in your passport.","skip":"Skip reveal","replay":"Replay reveal","reflection":"Your final language challenge","prompts":["Which Christmas tradition do you like best? Say where it comes from and why you like it.","Compare two traditions from the journey. Explain one similarity and one difference, then recommend one to a friend.","Reflect on how the journey challenged your assumptions about Christmas. Compare cultural perspectives without treating one tradition as the norm."],"optional":"Optional · discuss or write · no score","route":"Your completed expedition"},"es":{"kicker":"EXPEDICIÓN COMPLETADA","intro":"Ocho destinos, ocho recuerdos. El atlas navideño vuelve a brillar.","places":"Destinos","keepsakes":"Recuerdos","collection":"Las ocho luces del atlas","collectionText":"Elige un recuerdo para volver a descubrir su historia en el pasaporte.","skip":"Saltar animación","replay":"Repetir animación","reflection":"Tu último reto lingüístico","prompts":["¿Qué tradición navideña te gusta más? Di de dónde viene y por qué te gusta.","Compara dos tradiciones del viaje. Explica una semejanza y una diferencia, y recomienda una a alguien de tu clase.","Reflexiona sobre cómo el viaje ha cuestionado tus ideas sobre la Navidad. Compara perspectivas culturales sin considerar una tradición como la norma."],"optional":"Opcional · habla o escribe · sin puntuación","route":"Tu expedición completada"},"de":{"kicker":"EXPEDITION ABGESCHLOSSEN","intro":"Acht Reiseziele, acht Erinnerungsstücke. Der Weihnachtsatlas leuchtet wieder.","places":"Reiseziele","keepsakes":"Erinnerungsstücke","collection":"Die acht Lichter des Atlas","collectionText":"Wähle ein Erinnerungsstück, um seine Geschichte im Reisepass noch einmal zu entdecken.","skip":"Animation überspringen","replay":"Animation wiederholen","reflection":"Deine letzte Sprachaufgabe","prompts":["Welche Weihnachtstradition gefällt dir am besten? Sag, woher sie kommt und warum sie dir gefällt.","Vergleiche zwei Traditionen der Reise. Erkläre eine Gemeinsamkeit und einen Unterschied und empfehle eine Tradition jemandem aus deiner Klasse.","Überlege, wie die Reise deine Vorstellungen von Weihnachten hinterfragt hat. Vergleiche kulturelle Perspektiven, ohne eine Tradition als Norm zu betrachten."],"optional":"Freiwillig · sprechen oder schreiben · ohne Punkte","route":"Deine abgeschlossene Expedition"},"fr":{"kicker":"EXPÉDITION TERMINÉE","intro":"Huit destinations, huit souvenirs. L’atlas de Noël brille à nouveau.","places":"Destinations","keepsakes":"Souvenirs","collection":"Les huit lumières de l’atlas","collectionText":"Choisis un souvenir pour retrouver son histoire dans ton passeport.","skip":"Passer l’animation","replay":"Rejouer l’animation","reflection":"Ton dernier défi linguistique","prompts":["Quelle tradition de Noël préfères-tu ? Dis d’où elle vient et pourquoi tu l’aimes.","Compare deux traditions du voyage. Explique une ressemblance et une différence, puis recommande une tradition à une personne de ta classe.","Réfléchis à la manière dont le voyage a remis en question tes idées sur Noël. Compare les perspectives culturelles sans considérer une tradition comme la norme."],"optional":"Facultatif · à l’oral ou à l’écrit · sans points","route":"Ton expédition terminée"}};

const words=COPY[lang],viewports=[[320,700],[390,844],[768,1024],[1366,820],[568,320],[667,375],[844,390],[932,430],[1024,500]];
const visible=(p,id)=>p.locator(id).waitFor({state:'visible'});
const persisted=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
async function geometry(p,label,shortAction=false){
 const v=await p.evaluate(()=>{
  const root=document.documentElement,visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
  const elems=[...document.querySelectorAll('#grandFinale,#grandFinale header,#grandFinale h1,#grandFinale h2,#grandFinale p,#grandFinale .grand-stage,#grandFinale .grand-metrics>div,#grandFinale .grand-map,#grandArtifacts,#grandArtifacts li,#grandArtifacts button,#grandArtifacts b,#grandArtifacts small,#grandFinale .grand-reflection,#grandFinale .grand-actions button')].filter(visible);
  const items=elems.map(e=>{const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);
   const leaf=e.matches('h1,h2,p,b,small,button')&&!e.classList.contains('grand-artifact');
   return {id:e.id||e.dataset.country||String(e.className||e.tagName),left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,sw:e.scrollWidth,cw:e.clientWidth,button:e.tagName==='BUTTON',font:getComputedStyle(e).fontSize,lineHeight:getComputedStyle(e).lineHeight,txt:leaf?[...range.getClientRects()].filter(t=>t.width>0&&t.height>0).map(t=>({left:t.left,right:t.right,top:t.top,bottom:t.bottom})):[]}
  });
  const a=document.querySelector('#grandFinale .grand-actions').getBoundingClientRect();
  return {w:innerWidth,h:innerHeight,sw:root.scrollWidth,items,actions:{top:a.top,bottom:a.bottom},scrollY};
 });
 a.ok(v.sw<=v.w+1,label+' horizontal document overflow '+v.sw);
 for(const e of v.items){
  a.ok(e.left>=-1.5&&e.right<=v.w+1.5&&e.sw<=e.cw+1,label+' horizontal overflow '+JSON.stringify(e));
  if(e.button)a.ok(e.width>=43.5&&e.height>=43.5,label+' undersized control '+JSON.stringify(e));
  for(const t of e.txt)a.ok(t.left>=e.left-1.5&&t.right<=e.right+1.5&&t.top>=e.top-1.5&&t.bottom<=e.bottom+1.5,label+' clipped text '+JSON.stringify(e));
 }
 // Scroll only if needed: the primary actions should be in the first
 // viewport at the audit's 844x390. Test clickability independently.
 if(shortAction)a.ok(v.actions.bottom<=v.h+1,label+' actions below initial fold '+JSON.stringify(v.actions));
 evidence.geometry.push({label,...v});console.log('R5_GEOMETRY '+JSON.stringify({label,w:v.w,h:v.h,scrollW:v.sw,actionBottom:v.actions.bottom,title:v.items.find(x=>x.id==='grandTitle'),items:v.items.length}));
}
async function assertGrand(p,level){
 await visible(p,'#grandFinale');
 a.equal(await p.locator('#cqChapterBridge').isVisible(),false);
 await p.waitForFunction(()=>document.querySelectorAll('#grandArtifacts button').length===8&&[...document.querySelectorAll('#grandArtifacts small')].every(e=>e.textContent.trim().length>0));
 a.equal(await p.locator('#grandKicker').textContent(),words.kicker);
 a.equal(await p.locator('#grandIntro').textContent(),words.intro);
 a.equal(await p.locator('#grandPlaceCount').textContent(),'8 / 8');
 a.equal(await p.locator('#grandArtifactCount').textContent(),'8 / 8');
 const band=['A1','A2'].includes(level)?0:['B1','B2'].includes(level)?1:2;
 a.equal(await p.locator('#grandPrompt').textContent(),words.prompts[band]);
 a.equal(await p.locator('#grandBand').textContent(),['A1–A2','B1–B2','C1–C2'][band]);
 a.equal(await p.locator('#grandOptional').textContent(),words.optional);
 a.deepEqual(await p.locator('#grandArtifacts button').evaluateAll(es=>es.map(e=>e.dataset.country)),all);
 a.deepEqual(await p.locator('#grandPins .grand-pin').evaluateAll(es=>es.map(e=>e.dataset.country)),all);
 a.equal(await p.locator('#grandRoute #grandPath').evaluate(e=>(e.getAttribute('d').match(/ Q/g)||[]).length),7);
 await p.waitForFunction(()=>[...document.querySelectorAll('#grandMapImage,#grandArtifacts img')].every(e=>e.complete&&e.naturalWidth>0&&e.getClientRects().length),null,{timeout:15000});
 const assets=await p.locator('#grandArtifacts img').evaluateAll(es=>es.map(e=>({src:e.getAttribute('src'),width:e.naturalWidth,height:e.naturalHeight})));
 a.equal(new Set(assets.map(x=>x.src)).size,8);
 a.ok(assets.every(x=>x.src.startsWith('data:image/')),'all art embedded');
 a.match(await p.locator('#grandMapImage').getAttribute('src'),/^data:image\//);
 a.ok(await p.locator('#grandTitle').evaluate(e=>e===document.activeElement),'real grand heading receives focus');
 a.equal((await persisted(p)).finalesSeen.filter(x=>x==='grand').length,1);
 pass('eight actual keepsakes, map and localized reflection, no fabricated points',{level,band,images:assets.length});
}
async function goAtlas(p){
 await p.locator('header.top nav [data-go="atlas"]').click();await visible(p,'#atlas');
}
async function openGrand(p,level){
 await p.goto(url(level));await owner(p);
 await p.locator('#resume').click();await visible(p,'#atlas');
 await p.locator('#atlasFinale').click();await assertGrand(p,level);
}
async function partial(browser){
 const c=await context(browser,raw('B1','solo',777+li*1000,2)),p=await c.newPage();
 try{
  await p.goto(url('B1'));await owner(p);await goAtlas(p);
  a.equal(await p.locator('#atlasFinale').isVisible(),false);
  await p.locator('header.top nav [data-go="passport"]').click();await visible(p,'#passport');
  await p.locator('#passTravel').click();await visible(p,'#cqChapterBridge');
  a.equal(await p.locator('#grandFinale').isVisible(),false);
  a.equal(await p.locator('#grandArtifacts button').count(),0);
  a.ok(await p.locator('#bridgeContinue').isVisible());
  a.ok(!(await persisted(p)).finalesSeen.includes('grand'));
  pass('seven-artifact partial campaign retains original bridge; grand denied');
 }finally{await c.close()}
}
async function lockedGuest(browser){
 const c=await context(browser,raw('B1','solo',777+li*1000,3),{gate:false}),p=await c.newPage();
 try{
  await p.goto(url('B1'));await visible(p,'#cqDeveloperNotice');
  a.equal(await p.evaluate(()=>typeof CQ),'undefined');
  a.equal(await p.locator('#grandFinale').isVisible(),false);
  a.equal(await p.locator('#grandArtifacts button').count(),0);
  pass('developer lock keeps complete fixture inert for guest');
 }finally{await c.close()}
}
async function complete(browser,level,mode,settings,detail=false){
 const save=raw(level,mode,777+li*1000,3);save.settings={...save.settings,...settings};
 const c=await context(browser,save,{motion:settings.reducedMotion==='on'?'reduce':'no-preference'}),p=await c.newPage();
 try{
  await openGrand(p,level);const before=await persisted(p);
  const reduced=settings.reducedMotion==='on'||settings.quality==='performance';
  if(reduced){
   a.equal(await p.locator('#grandFinale').getAttribute('data-reveal'),'still');
   a.equal(await p.locator('#grandReveal').isDisabled(),true);
   a.equal(await p.locator('#grandArtifacts button').first().evaluate(e=>getComputedStyle(e).animationName),'none');
   pass('reduced motion or performance mode is static',{level,settings});
  }else{
   // Timing is not relied on for correctness: explicitly replay after the
   // automatic reveal completes, then immediately skip the next reveal.
   await p.waitForFunction(()=>document.querySelector('#grandFinale').dataset.reveal==='still');
   a.equal(await p.locator('#grandReveal').textContent(),words.replay);
   await p.locator('#grandReveal').click();
   await p.waitForFunction(()=>document.querySelector('#grandFinale').dataset.reveal==='playing');
   a.equal(await p.locator('#grandReveal').textContent(),words.skip);
   a.equal(await p.locator('#grandPassport').isEnabled(),true);
   a.equal(await p.locator('#grandAtlas').isEnabled(),true);
   await p.locator('#grandReveal').click();
   a.equal(await p.locator('#grandFinale').getAttribute('data-reveal'),'still');
   a.equal(await p.locator('#grandReveal').textContent(),words.replay);
   a.ok(await p.locator('#grandReveal').evaluate(e=>e===document.activeElement));
   // Leave during replay and re-enter: no stale reveal timer.
   await p.locator('#grandReveal').click();await p.locator('#grandAtlas').click();await visible(p,'#atlas');
   await p.locator('#atlasFinale').click();await assertGrand(p,level);
   a.equal(await p.locator('#grandFinale').getAttribute('data-reveal'),'still');
   pass('manual replay, immediate skip, focus and exit cleanup',{level});
  }
  for(const [w,h] of (detail?viewports:[[320,700],[844,390],[1366,820]])){
   await p.setViewportSize({width:w,height:h});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await p.evaluate(()=>window.scrollTo(0,0));
   await geometry(p,level+' '+w+'x'+h,w===844&&h===390);
  }
  if(detail){
   if(engine==='chromium'){
    await p.setViewportSize({width:1366,height:820});await p.screenshot({path:path.join(out,'grand-desktop.png'),fullPage:true});
    await p.setViewportSize({width:320,height:700});await p.screenshot({path:path.join(out,'grand-phone.png'),fullPage:true});
    await p.setViewportSize({width:844,height:390});await p.screenshot({path:path.join(out,'grand-landscape.png')});
   }
   for(const id of all){
    const card=p.locator('#grandArtifacts button[data-country="'+id+'"]');
    const title=await card.locator('small').textContent();
    await card.click();await visible(p,'#passport');await p.waitForFunction(id=>document.querySelector('#passport')?.dataset.chapter===id&&!document.querySelector('#earned').hidden,id);
    a.equal(await p.locator('#passportArtifactName').textContent(),title,'artifact journal matches selected country '+id);
    await p.locator('#passTravel').click();await visible(p,'#grandFinale');await assertGrand(p,level);
   }
   pass('all eight keepsake buttons navigate to exact localized passport page');
   await p.locator('#grandPassport').click();await visible(p,'#passport');await p.locator('#passTravel').click();await visible(p,'#grandFinale');
   await p.locator('#grandAtlas').click();await visible(p,'#atlas');
   await p.reload();await owner(p);await p.locator('#resume').click();await visible(p,'#atlas');await p.locator('#atlasFinale').click();await assertGrand(p,level);
   a.equal(await p.locator('#grandFinale').getAttribute('data-reveal'),'still','revisit is not forced to animate');
  }
  const after=await persisted(p);
  a.deepEqual(after.completed,before.completed);a.deepEqual(after.artifacts,before.artifacts);a.deepEqual(after.checkpoints,before.checkpoints);a.deepEqual(after.settings,before.settings);
  a.deepEqual(after.finalesSeen,before.finalesSeen);
  pass('completion, settings and all artifacts preserved through navigation/reload',{level,mode});
 }finally{await c.close()}
}
async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});
 try{
  await lockedGuest(browser);await partial(browser);
  await complete(browser,'A1','solo',{quality:'balanced',reducedMotion:'on'},true);
  await complete(browser,'B2','pair',{quality:'balanced',reducedMotion:'off'});
  await complete(browser,'C2','solo',{quality:'performance',reducedMotion:'off'});
  a.equal(evidence.geometry.length,15);
  a.deepEqual(evidence.external,[]);a.deepEqual(evidence.workers,[]);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.csp,[]);
  pass('strict offline and zero JS/CSP violations',{geometry:evidence.geometry.length});
 }catch(e){evidence.failure=String(e.stack||e);throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
