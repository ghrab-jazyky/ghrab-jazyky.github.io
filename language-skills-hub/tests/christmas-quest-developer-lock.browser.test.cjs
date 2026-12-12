#!/usr/bin/env node
'use strict';
// Simulated production HTTPS origin with REAL browser localStorage, routed bytes.
// This is not a live Pages or real HTTP persistence test.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),origin='https://ghrab-jazyky.github.io';
const url=p=>origin+'/language-skills-hub/'+p;
const catalog=url('index.html?skill=konverzace');
const game=url('konverzace/christmas-quest/index.html');
const key='lsh:temporary-test-lock:developer:v1';
const progress='lsh.cq.progress.v3';
async function routeContext(context){
 await context.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.origin!==origin)return route.abort();
  let filename=path.resolve(root,decodeURIComponent(u.pathname).replace(/^\/+/,''));
  if(!filename.startsWith(root+path.sep))return route.fulfill({status:403,body:'Forbidden'});
  if(fs.existsSync(filename)&&fs.statSync(filename).isDirectory())filename=path.join(filename,'index.html');
  if(!fs.existsSync(filename))return route.fulfill({status:404,body:'Not found'});
  const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
  return route.fulfill({status:200,contentType:types[path.extname(filename)]||'application/octet-stream',body:fs.readFileSync(filename)});
 });
}
const card=p=>p.locator('[data-topic-id="cl-christmas-quest"]');
const city=p=>p.locator('[data-topic-id="cl-city-quest-f2"]');
async function guest(page){
 await page.locator('#intro #begin').waitFor();
 assert.equal(await page.locator('html').getAttribute('data-cq-access'),'public');
 assert.equal(await page.locator('#cqSessionNotice').isVisible(),false);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
}
for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
 if(process.env.CQ_INTRO_ENGINE&&process.env.CQ_INTRO_ENGINE!==name.toLowerCase())continue;
 test(name+' Christmas Quest: public catalog, sharing and safe session handover',{timeout:150000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});await routeContext(context);
   const p=await context.newPage();await p.goto(catalog);await card(p).waitFor();
   assert.equal(await card(p).locator('.catalog-game-label').innerText(),'Interaktivní hra');
   assert.doesNotMatch(await card(p).innerText(),/pouze pro vývojáře/);
   await city(p).getByRole('button',{name:/Sdílet se studenty/}).click();
   assert.match(await p.locator('#qrUrl').inputValue(),/city-quest-f2/);
   await p.locator('#qrClose').click();
   await card(p).getByRole('button',{name:/Sdílet se studenty/}).click();
   const shared=new URL(await p.locator('#qrUrl').inputValue());
   assert.equal(shared.pathname,new URL(game).pathname);
   assert.equal(shared.searchParams.get('practice'),'1');
   await p.locator('#qrMount svg').waitFor({state:'visible'});
   await p.locator('#qrClose').click();

   await p.locator('#language').selectOption('de');
   await p.locator('#level').selectOption('B2');
   const open=card(p).locator('.action.primary');
   const fixed=new URL(await open.getAttribute('href'));
   for(const [k,v] of Object.entries({lang:'de',level:'B2',zamek:'1',practice:'1'}))assert.equal(fixed.searchParams.get(k),v,k);
   const [player]=await Promise.all([context.waitForEvent('page'),open.click()]);
   await guest(player);
   assert.equal(await player.locator('#variant').textContent(),'DE · B2');
   await player.locator('#intro #begin').click();
   await player.locator('#atlas').waitFor();
   const saved=await player.evaluate(k=>localStorage.getItem(k),progress);
   assert.ok(JSON.parse(saved).visitedIntro);

   const queued=await context.newPage();await queued.goto(shared.href);
   await queued.locator('html[data-cq-session="wait"] #cqSessionNotice').waitFor();
   assert.equal(await queued.locator('#main').isVisible(),false);
   await player.close();
   await queued.locator('#intro #resume').waitFor();
   assert.equal(await queued.locator('html').getAttribute('data-cq-access'),'public');
   assert.ok(await queued.evaluate(k=>JSON.parse(localStorage.getItem(k)).visitedIntro,progress));

   const fresh=await browser.newContext({serviceWorkers:'block'});await routeContext(fresh);
   const direct=await fresh.newPage();await direct.goto(game);await guest(direct);
   await fresh.close();await context.close();
  }finally{await browser.close()}
 });
 test(name+' Christmas Quest: safe startup without JavaScript or storage',{timeout:60000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const nojs=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block'});await routeContext(nojs);
   const a=await nojs.newPage();await a.goto(game);
   await a.locator('#cqSessionNotice noscript p').waitFor();
   assert.equal(await a.locator('#main').isVisible(),false);
   await nojs.close();
   const denied=await browser.newContext({serviceWorkers:'block'});
   await routeContext(denied);
   await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new Error('test storage denied')}}));
   const b=await denied.newPage();await b.goto(game);
   await b.locator('html[data-cq-session="storage"] #cqSessionNotice').waitFor();
   assert.equal(await b.locator('#main').isVisible(),false);
   await denied.close();
  }finally{await browser.close()}
 });
}
