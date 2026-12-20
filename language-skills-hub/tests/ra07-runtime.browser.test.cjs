'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const core=require('../self-check/reading/reading-core.js'),{chromium,webkit}=require('playwright');
const source=fs.readFileSync(path.join(__dirname,'../cteni/asteroids/index.html'),'utf8'),data=core.parseReadingData(source);
const base='http://127.0.0.1:8765/language-skills-hub/',requested=process.env.RA07_ENGINE;
const engines={chromium,webkit};
if(requested!==undefined)assert.ok(Object.hasOwn(engines,requested),'RA07_ENGINE');
for(const name of requested===undefined?Object.keys(engines):[requested]){
const engine=engines[name];
const cases=[
 ['en','lang=en&level=B2&level=C1','This test link is not valid'],
 ['es','lang=es&level=','Este enlace de la prueba no es válido'],
 ['de','lang=de&topic=rl-asteroids&topic=rl-asteroids','Dieser Testlink ist ungültig'],
 ['fr','lang=fr&level=B2&timer=20&timer=20','Ce lien de test n’est pas valide'],
 ['en','lang=en&lang=fr','This test link is not valid'],
 ['en','lang=en&topic=../','This test link is not valid'],
 ['en','lang=en&level=B2&timer=20&attempt=','This test link is not valid'],
 ['fr','lang=fr&level=B2&timer=20&p=x&p=x','Ce lien de test n’est pas valide']
];
async function use(fn){
 const browser=await engine.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
 try{await fn(context);}finally{await context.close();await browser.close();}
}
test('RA07 '+name+' F07 invalid TEST and print links fail closed before fetching source',{timeout:120000},()=>use(async context=>{
 const page=await context.newPage(),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 for(const [lang,query,message] of cases){
  requests.length=0;await page.goto(base+'self-check/reading/index.html?'+query,{waitUntil:'load'});
  await page.locator('#loading.error').waitFor();
  assert.ok((await page.locator('#loading').textContent()).includes(message),query);
  assert.equal(await page.locator('#workspace').isVisible(),false,query);
  assert.ok(!requests.some(u=>/\/data\/cards\.json|\/cteni\/asteroids\/index\.html/.test(u)),query+' content request');
 }
 for(const query of ['lang=es&lang=es','level=','mode=test&mode=practice','format=','topic=../']){
  requests.length=0;await page.goto(base+'self-check/reading/print-page.html?'+query,{waitUntil:'load'});
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Neplatné parametry'));
  assert.equal(await page.locator('#paper').isVisible(),false,query);assert.equal(await page.locator('#printButton').isEnabled(),false,query);
  assert.ok(!requests.some(u=>/\/data\/cards\.json|\/cteni\/asteroids\/index\.html/.test(u)),query+' content request');
 }
 for(const query of ['', '?topic=rl-asteroids&lang=fr&level=C1']){
  await page.goto(base+'self-check/reading/index.html'+query,{waitUntil:'load'});
  await page.locator('#workspace:not([hidden])').waitFor();
  const lang=query?'fr':'en',level=query?'C1':'B2',v=core.variantFromData(data,lang,level);
  assert.equal(await page.locator('input[name="'+v.questions[0].id+'"]').count(),v.questions[0].choices.length);
 }
 await page.goto(base+'self-check/reading/print-page.html?topic=rl-asteroids&lang=fr&level=C1&mode=test&format=all');
 await page.locator('#printButton:not([disabled])').waitFor();
 assert.equal(await page.locator('#paper').isVisible(),true);assert.equal(await page.locator('#readingTitle').innerText(),'Texte à lire');
 assert.deepEqual(errors,[]);
}));
test('RA07 '+name+' F08 explicit verdict state, retry, variant switch and fallback',{timeout:120000},()=>use(async context=>{
 const page=await context.newPage(),errors=[],traffic=[];
 page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width:390,height:844});
 const url=base+'cteni/asteroids/index.html?lang=en&level=B2&practice=1';
 await page.goto(url,{waitUntil:'load'});
 await page.waitForFunction(()=>document.documentElement.dataset.sfPracticeStatus==='ready');
 const css=await page.locator('#sf-practice-style').textContent();
 assert.ok(css.includes('[data-sf-practice-ready="1"]'));assert.ok(!css.includes(':has('));
 context.on('request',r=>traffic.push(r.url()));await context.setOffline(true);
 async function exercise(level){
  const q=core.variantFromData(data,'en',level).questions.find(q=>q.kind!=='gap');
  await page.locator('#skillTabs [data-skill="'+q.tab+'"]').click();
  const card=page.locator('[data-question="'+q.id+'"]'),verdict=card.locator('.verdict');
  await card.locator('input').nth((q.answer+1)%q.choices.length).check();
  await page.locator('#check').click();const panel=verdict.locator('.sf-practice[data-state="wrong"]');await panel.waitFor();
  assert.equal(await verdict.getAttribute('data-sf-practice-ready'),'1');
  const legacy=await verdict.locator(':scope > strong,:scope > div,:scope > .reason,:scope > .gap-legacy-solution').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).display));
  assert.ok(legacy.length>0&&legacy.every(x=>x==='none'),'legacy solution hidden');
  assert.equal(await panel.locator('.sf-practice-answer').isVisible(),false);
  const evidence=verdict.locator('.evidence-button');
  assert.equal(await evidence.count(),1);
  assert.equal(await evidence.isVisible(),false);
  await panel.locator('summary').click();await panel.locator('.sf-practice-answer').waitFor();
  await evidence.waitFor();
  await panel.locator('summary').click();await evidence.waitFor({state:'hidden'});
  await panel.locator('summary').click();await evidence.waitFor();
  assert.equal(await panel.locator('.sf-practice-answer p').textContent(),q.choices[q.answer]);
  await card.locator('input').nth(q.answer).check();await page.locator('#check').click();await card.locator('.sf-practice[data-state="correct"]').waitFor();
  assert.equal(await verdict.getAttribute('data-sf-practice-ready'),'1');
 }
 await exercise('B2');
 await page.locator('#levels [data-level="C1"]').click();
 await page.waitForFunction(()=>document.documentElement.dataset.sfPracticeVariant==='en/C1'&&document.documentElement.dataset.sfPracticeStatus==='ready');
 await exercise('C1');assert.deepEqual(traffic,[]);
 await context.setOffline(false);
 const broken=source.replace('id="lsh-smart-feedback-asteroids-v1"','id="lsh-smart-feedback-asteroids-v1-invalid"');
 assert.notEqual(broken,source,'bank marker changed');
 const fallback=await context.newPage();fallback.on('pageerror',e=>errors.push(e.message));
 await fallback.route(/\/cteni\/asteroids\/index\.html(?:\?.*)?$/,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:broken}));
 await fallback.goto(url,{waitUntil:'load'});await fallback.waitForFunction(()=>document.documentElement.dataset.sfPracticeStatus==='fallback');
 const q=core.variantFromData(data,'en','B2').questions.find(q=>q.kind!=='gap');
 await fallback.locator('#skillTabs [data-skill="'+q.tab+'"]').click();
 const verdict=fallback.locator('[data-question="'+q.id+'"] .verdict');
 await fallback.locator('[data-question="'+q.id+'"] input').nth((q.answer+1)%q.choices.length).check();await fallback.locator('#check').click();
 await verdict.locator('.sf-practice-fallback').waitFor();
 assert.equal(await verdict.getAttribute('data-sf-practice-ready'),null);assert.equal(await verdict.locator('.sf-practice').count(),0);
 assert.equal(await verdict.locator(':scope > strong').first().isVisible(),true);
 assert.equal(await verdict.locator('.evidence-button').isVisible(),true);
 assert.deepEqual(errors,[]);
}));
test('RA07 '+name+' F09 manifest refresh, pending state, late response isolation and failure fallback',{timeout:120000},()=>use(async context=>{
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const manifest=hash=>({schema:'RL_PDF_PRINT_ASSET_V1',topic:'rl-asteroids',sourceSha256:hash.repeat(64),files:core.LANGUAGES.flatMap(lang=>core.LEVELS.flatMap(level=>['practice','test'].flatMap(mode=>['text','all'].map(format=>({path:'printouts/rl-asteroids/'+lang+'/'+level+'/'+mode+'-'+format+'.pdf',bytes:30000,sha256:hash.repeat(64)})))))});
 let calls=0,release,started;const delayed=new Promise(r=>release=r),entered=new Promise(r=>started=r);
 const fulfill=(route,body)=>route.fulfill({contentType:'application/json',body:JSON.stringify(body)});
 await page.route('**/printouts/rl-asteroids/manifest-all.json',async route=>{
  const n=++calls;
  if(n===1)return fulfill(route,manifest('a'));
  if(n===2){started();await delayed;return fulfill(route,manifest('b'));}
  if(n===3)return fulfill(route,manifest('c'));
  if(n===4){const bad=manifest('d');bad.files.push(bad.files[0]);return fulfill(route,bad);}
  if(n===5)return route.abort();
  throw new Error('Unexpected manifest request '+n);
 });
 await page.goto(base+'index.html?skill=cteni');
 const materials=page.locator('[data-topic-id="rl-asteroids"] button').filter({hasText:'Materiály PDF'});
 const dialog=page.locator('#materialsDialog'),link=page.locator('#materialsPracticeAll');
 async function open(){await materials.click();await dialog.waitFor({state:'visible'});}
 async function close(){await page.locator('#materialsClose').click();await dialog.waitFor({state:'hidden'});}
 async function version(hash){await page.waitForFunction(h=>{const a=document.getElementById('materialsPracticeAll');return a.href.includes('v='+h.repeat(16));},hash);}
 try{
  await open();await version('a');assert.equal(calls,1);
  await page.locator('#materialsLanguage').selectOption('fr');await version('a');assert.equal(calls,1,'no fetch on variant change');
  await close();await open();await entered;
  assert.equal(await link.getAttribute('href'),null);assert.equal(await link.getAttribute('aria-disabled'),'true');
  await close();await open();await version('c');assert.equal(calls,3);
  const old=page.waitForResponse(r=>r.url().endsWith('/manifest-all.json')&&r.status()===200);
  release();await (await old).body();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.ok((await link.getAttribute('href')).includes('v='+'c'.repeat(16)),'late previous response cannot overwrite current');
  await close();await open();await page.waitForFunction(()=>document.getElementById('materialsStatus').textContent.includes('Předgenerovaná PDF nejsou dostupná'));
  assert.match(await link.getAttribute('href'),/print-page\.html/);assert.equal(calls,4);
  await close();await open();await page.waitForFunction(()=>document.getElementById('materialsStatus').textContent.includes('Předgenerovaná PDF nejsou dostupná'));
  assert.match(await link.getAttribute('href'),/print-page\.html/);assert.equal(calls,5);
  assert.deepEqual(errors,[]);
 }finally{release();}
}));
}
