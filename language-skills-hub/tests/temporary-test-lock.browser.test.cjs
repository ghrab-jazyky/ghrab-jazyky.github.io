#!/usr/bin/env node
'use strict';
/* Simulated production origin over local Playwright route: no external network. */
const {test}=require('node:test'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const ORIGIN='https://ghrab-jazyky.github.io';
const url=x=>ORIGIN+'/language-skills-hub/'+x;
function fakeGithubPages(page){
 return page.route(ORIGIN+'/**',route=>{
  const u=new URL(route.request().url()),relative=decodeURIComponent(u.pathname).replace(/^\/+/,'');
  let filename=path.resolve(root,relative);
  if(!filename.startsWith(root+path.sep))return route.fulfill({status:403,body:'Forbidden'});
  if(fs.existsSync(filename)&&fs.statSync(filename).isDirectory())filename=path.join(filename,'index.html');
  if(!fs.existsSync(filename))return route.fulfill({status:404,body:'Not found'});
  const type=filename.endsWith('.html')?'text/html; charset=utf-8':
   filename.endsWith('.js')?'text/javascript; charset=utf-8':
   filename.endsWith('.css')?'text/css; charset=utf-8':
   filename.endsWith('.json')?'application/json; charset=utf-8':
   filename.endsWith('.svg')?'image/svg+xml':
   filename.endsWith('.png')?'image/png':'application/octet-stream';
  return route.fulfill({status:200,contentType:type,body:fs.readFileSync(filename)});
 });
}
for(const [name,engine]of[['Chromium',chromium],['WebKit',webkit]]){
 test(name+' simulated GitHub Pages: both chooser buttons and direct catalog links locked; Conversation available',{timeout:90000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
   const page=await context.newPage();await fakeGithubPages(page);
   await page.goto(url('index.html?skill=konverzace'),{waitUntil:'load'});
   await page.locator('#cards .card').first().waitFor();
   await page.locator('#changeLab').click();
   const chooser=page.locator('#skillChooser'),dialog=page.locator('#lshTemporaryTestNotice');
   await chooser.waitFor({state:'visible'});
   for(const [skill,title] of [['cteni','Reading Lab'],['poslech','Listening Lab']]){
    await chooser.locator('[data-choose-skill="'+skill+'"]').click();
    await dialog.waitFor({state:'visible'});
    assert.match(await dialog.innerText(),new RegExp(title+' právě prochází úpravami'));
    assert.match(await dialog.innerText(),/Omlouvám se.*trpělivosti/s);
    assert.equal(new URL(page.url()).searchParams.get('skill'),'konverzace');
    await dialog.getByRole('button',{name:'Rozumím'}).click();
    assert.equal(await chooser.isVisible(),true);
   }
   await chooser.locator('[data-choose-skill="konverzace"]').click();
   await page.locator('#cards .card').first().waitFor();
   assert.equal(await page.locator('#heading').innerText(),'Conversation Lab');
   for(const [skill,title] of [['cteni','Reading Lab'],['poslech','Listening Lab']]){
    await page.goto(url('index.html?skill='+skill+'&lang=en&level=B2'),{waitUntil:'load'});
    await dialog.waitFor({state:'visible'});
    assert.match(await dialog.innerText(),new RegExp(title));
    assert.equal(new URL(page.url()).searchParams.has('skill'),false);
    assert.equal(new URL(page.url()).searchParams.has('lang'),false);
    assert.equal(await page.locator('#catalog').isVisible(),false);
    assert.equal(await page.locator('#whatsNewPrompt').isVisible(),false);
    await dialog.getByRole('button',{name:'Rozumím'}).click();
    await chooser.waitFor({state:'visible'});
   }
   await context.close();
  }finally{await browser.close()}
 });
 test(name+' simulated GitHub Pages: one-click preview link, confirmation, both labs, and opt-out',{timeout:80000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext();
   const page=await context.newPage();await fakeGithubPages(page);
   await page.goto(url('index.html?skill=cteni#lsh-test-preview=on'),{waitUntil:'load'});
   const banner=page.locator('#lshTemporaryTestPreviewStatus');
   await banner.waitFor({state:'visible'});
   assert.match(await banner.innerText(),/přístup k testům.*aktivní/i);
   assert.equal(await page.evaluate(()=>location.hash),'');
   assert.equal(await page.evaluate(()=>localStorage.getItem('lsh:temporary-test-lock:developer:v1')),'enabled');
   await page.goto(url('self-check/reading/teacher.html?topic=rl-asteroids&level=B2'),{waitUntil:'load'});
   await page.locator('#confirmTest:enabled').waitFor();
   assert.equal(await page.locator('#lshTemporaryTestNotice').count(),0);
   await page.goto(url('self-check/listening/teacher.html?topic=ll-sad&level=B2'),{waitUntil:'load'});
   await page.locator('#confirmTest:enabled').waitFor();
   assert.equal(await page.locator('#lshTemporaryTestNotice').count(),0);
   await page.goto(url('index.html?skill=poslech#lsh-test-preview=off'),{waitUntil:'load'});
   await page.locator('#lshTemporaryTestPreviewStatus').waitFor({state:'visible'});
   assert.match(await page.locator('#lshTemporaryTestPreviewStatus').innerText(),/vypnut/);
   assert.equal(await page.evaluate(()=>window.LSHTemporaryTestLock.isLocked()),true);
   assert.equal(await page.evaluate(()=>localStorage.getItem('lsh:temporary-test-lock:developer:v1')),null);
   await page.goto(url('self-check/reading/teacher.html?topic=rl-asteroids&level=B2'),{waitUntil:'load'});
   await page.locator('#lshTemporaryTestNotice').waitFor({state:'visible'});
   await context.close();
  }finally{await browser.close()}
 });
 test(name+' simulated GitHub Pages: pasted preview link, opt-out, history and cross-tab revocation',{timeout:90000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
   const page=await context.newPage();await fakeGithubPages(page);
   await page.goto(url('index.html?skill=cteni'),{waitUntil:'load'});
   const dialog=page.locator('#lshTemporaryTestNotice'),chooser=page.locator('#skillChooser');
   await dialog.waitFor({state:'visible'});
   await dialog.getByRole('button',{name:'Rozumím'}).click();
   await page.evaluate(()=>{location.hash='#lsh-test-preview=on'});
   const banner=page.locator('#lshTemporaryTestPreviewStatus');
   await banner.filter({hasText:/přístup k testům.*aktivní/i}).waitFor({state:'visible'});
   await chooser.locator('[data-choose-skill="cteni"]').click();
   await page.locator('#cards .card').first().waitFor();
   assert.equal(await page.locator('#heading').innerText(),'Reading Lab');
   const btn=page.locator('.card .action.test').first();
   assert.equal(await btn.evaluate(el=>{
    el.removeAttribute('href');
    const evt=new MouseEvent('click',{bubbles:true,cancelable:true});
    el.dispatchEvent(evt);return evt.defaultPrevented;
   }),false);
   await page.evaluate(()=>{location.hash='#lsh-test-preview=off'});
   await banner.filter({hasText:/přístup k testům.*vypnut/i}).waitFor({state:'visible'});
   await dialog.waitFor({state:'visible'});
   assert.equal(await page.locator('#catalog').isVisible(),false);
   assert.equal(new URL(page.url()).searchParams.has('skill'),false);
   await dialog.getByRole('button',{name:'Rozumím'}).click();
   await chooser.locator('[data-choose-skill="poslech"]').click();
   await dialog.waitFor({state:'visible'});
   assert.match(await dialog.innerText(),/Listening Lab/);
   await dialog.getByRole('button',{name:'Rozumím'}).click();
   await page.evaluate(()=>{history.pushState({skill:'cteni'},'',location.pathname+'?skill=cteni');window.dispatchEvent(new PopStateEvent('popstate'));});
   await dialog.waitFor({state:'visible'});
   assert.match(await dialog.innerText(),/Reading Lab/);
   assert.equal(await page.locator('#catalog').isVisible(),false);
   await dialog.getByRole('button',{name:'Rozumím'}).click();
   await page.goto(url('index.html?skill=poslech#lsh-test-preview=on'),{waitUntil:'load'});
   await page.locator('#cards .card').first().waitFor();
   assert.equal(await page.locator('#heading').innerText(),'Listening Lab');
   const other=await context.newPage();await fakeGithubPages(other);
   await other.goto(url('index.html?skill=konverzace#lsh-test-preview=off'),{waitUntil:'load'});
   await dialog.waitFor({state:'visible'});
   assert.match(await dialog.innerText(),/Listening Lab/);
   assert.equal(await page.locator('#catalog').isVisible(),false);
   await context.close();
  }finally{await browser.close()}
 });
 test(name+' simulated GitHub Pages: both direct teacher pages locked, local flag permits entry',{timeout:80000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   for(const lab of ['reading','listening']){
    const path=lab==='reading'?
     'self-check/reading/teacher.html?topic=rl-asteroids&level=B2':
     'self-check/listening/teacher.html?topic=ll-sad&level=B2';
    const context=await browser.newContext();
    const page=await context.newPage();await fakeGithubPages(page);
    await page.goto(url(path),{waitUntil:'load'});
    const dialog=page.locator('#lshTemporaryTestNotice');
    await dialog.waitFor({state:'visible'});
    assert.equal(await page.locator('html').getAttribute('data-lsh-temporary-test-access'),'locked');
    await dialog.getByRole('button',{name:/Rozumím/}).click();
    await page.waitForURL('**/index.html');
    await context.close();
    const dev=await browser.newContext();
    await dev.addInitScript(()=>localStorage.setItem('lsh:temporary-test-lock:developer:v1','enabled'));
    const developer=await dev.newPage();await fakeGithubPages(developer);
    await developer.goto(url(path),{waitUntil:'load'});
    await developer.locator('#confirmTest:enabled').waitFor();
    assert.equal(await developer.locator('#lshTemporaryTestNotice').count(),0);
    assert.equal(await developer.locator('html').getAttribute('data-lsh-temporary-test-access'),'developer');
    await dev.close();
   }
  }finally{await browser.close()}
 });
 test(name+' simulated GitHub Pages: practice and test keys locked; previously shared student pages unaffected',{timeout:80000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext(),page=await context.newPage();
   await fakeGithubPages(page);
   for(const [topic,skill,lab] of [['rl-asteroids','cteni','Reading Lab'],['ll-sad','poslech','Listening Lab']]){
    for(const mode of ['practice','test']){
     await page.goto(url('self-check/practice-answers/teacher.html?topic='+topic+'&skill='+skill+'&lang=en&level=B2&mode='+mode),{waitUntil:'load'});
     const notice=page.locator('#lshTemporaryTestNotice');await notice.waitFor({state:'visible'});
     assert.match(await notice.innerText(),new RegExp(lab));
     assert.equal(await page.locator('#practiceKeyApp').isVisible(),false);
     assert.equal(await page.locator('html').getAttribute('data-lsh-temporary-test-access'),'locked');
    }
   }
   await page.goto(url('self-check/reading/index.html?topic=rl-asteroids&lang=en&level=B2'),{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('#lshTemporaryTestNotice').count(),0);
   await page.goto(url('self-check/listening/student.html?topic=ll-sad&level=B2'),{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('#lshTemporaryTestNotice').count(),0);
   await context.close();
  }finally{await browser.close()}
 });
}
