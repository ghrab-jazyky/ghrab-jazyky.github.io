'use strict';
// Candidate QA: simulated release signal/date ONLY inside routed browser tests.
// Real production game and developer access remain untouched.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const base='http://127.0.0.1:8765/language-skills-hub/';
const PREVIEW_KEY='lsh:cq-launch-preview:v1',HTTPS_BASE='https://lsh-preview.example.test/language-skills-hub/';
const KEY='lsh:cq-launch-invitation:v1',NEWS='lsh:teacher-whats-new:last-offered-sequence:v1',PWA='lsh:pwa-install-choice:v1';
const start='2026-12-10T12:00:00.000Z',t0=Date.parse(start),day=86400000;
const originalApp=read('assets/whats-new-app.js'),originalHub=read('assets/hub.js'),news=read('data/teacher-changelog.json');
// The original gate is loaded unchanged. Use its existing local preference
// only inside an isolated synthetic HTTPS browser profile; never ship a bypass.
const gateKey=read('assets/temporary-test-lock.js').match(/const KEY='([^']+)'/)?.[1];
assert.ok(gateKey,'Existing development gate storage contract');
const invite=p=>p.locator('#cqLaunchInvitation[open]');
const chooser=p=>p.locator('#skillChooser:not([hidden])');
async function profile(browser,{publicRelease=true,launch=start,now=t0,seen=true,width=390,height=844,denyStorage=false,httpsPreview=false}={}){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
 await context.addInitScript(({now,seen,denyStorage,NEWS})=>{
  // A single init script owns the clock, including subsequent reloads.
  // Playwright does not guarantee relative ordering of multiple init scripts.
  let effectiveNow=now;
  try{
   const stored=sessionStorage.getItem('cq-launch-qa-clock');
   if(stored!==null&&Number.isFinite(Number(stored)))effectiveNow=Number(stored);
  }catch(_){}
  window.__cqTestNow=effectiveNow;
  Date.now=()=>window.__cqTestNow;
  if(seen){try{localStorage.setItem(NEWS,'2147483647')}catch(_){}}
  if(denyStorage)Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new Error('test denied storage')}});
 },{now,seen,denyStorage,NEWS});
 if(httpsPreview){
  await context.route('https://lsh-preview.example.test/**',async route=>{
   const incoming=new URL(route.request().url());
   const local=new URL(incoming.pathname+incoming.search,'http://127.0.0.1:8765');
   const response=await route.fetch({url:local.href});
   await route.fulfill({response});
  });
 }
 const app=originalApp.replace('const CQ_LAUNCH_AT=null;','const CQ_LAUNCH_AT='+JSON.stringify(launch)+';');
 const hub=publicRelease?originalHub.replace('LSHWhatsNew.offerInitial(goToChooser)','LSHWhatsNew.offerInitial(goToChooser,{christmasQuestPublic:true})'):originalHub;
 assert.ok(originalApp.includes('const CQ_LAUNCH_AT=null;'));
 if(publicRelease)assert.notEqual(hub,originalHub);
 await context.route('**/assets/whats-new-app.js',r=>r.fulfill({contentType:'text/javascript',body:app}));
 await context.route('**/assets/hub.js*',r=>r.fulfill({contentType:'text/javascript',body:hub}));
 await context.route('**/data/teacher-changelog.json',r=>r.fulfill({contentType:'application/json',body:news}));
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 return {context,page,errors};
}
async function go(p){await p.goto(base)}
async function noOverlap(p){
 assert.equal(await p.locator('#whatsNewPrompt').evaluate(e=>e.open),false);
 assert.equal(await p.locator('#whatsNewCatalog').evaluate(e=>e.open),false);
 assert.equal(await p.locator('#skillChooser').evaluate(e=>e.hidden),true);
 assert.equal(await p.locator('#pwaInstallOffer').isVisible(),false);
 assert.equal(await p.locator('dialog[open]').count(),1);
}
async function noInvite(p){
 await chooser(p).waitFor();
 assert.equal(await invite(p).count(),0);
}
for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
 test(name+' CQ developer preview: real HTTPS gate, isolated choices, repeat link and actual game navigation',{timeout:120000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const {context,page,errors}=await profile(browser,{publicRelease:false,launch:null,httpsPreview:true});
   const forced=HTTPS_BASE+'?lumi=preview';
   // A normal guest cannot activate this preview even with its repeat link.
   await page.goto(forced);await noInvite(page);
   assert.equal(await page.evaluate(()=>window.LSHTemporaryTestLock.hasPreviewAccess()),false);
   await page.evaluate(k=>localStorage.setItem(k,'enabled'),gateKey);
   await page.goto(HTTPS_BASE);await invite(page).waitFor();await noOverlap(page);
   // innerText includes CSS text-transform: uppercase; assert the actual visible label.
   assert.match(await invite(page).innerText(),/Vývojářský náhled/i);
   assert.equal(await page.evaluate(()=>window.LSHTemporaryTestLock.hasPreviewAccess()),true);
   await page.locator('#cqLaunchNever').click();await noInvite(page);
   assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).choice,PREVIEW_KEY),'never');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),KEY),null);
   await page.reload();await noInvite(page);
   await page.goto(forced);await invite(page).waitFor();await noOverlap(page);
   // Revocation in another tab must close the preview without enabling the game.
   const other=await context.newPage();await other.goto(HTTPS_BASE+'?skill=konverzace');
   await other.evaluate(k=>localStorage.removeItem(k),gateKey);
   await noInvite(page);await other.close();
   await page.goto(forced);await noInvite(page);
   await page.evaluate(k=>localStorage.setItem(k,'enabled'),gateKey);
   await page.goto(forced);await invite(page).waitFor();
   await Promise.all([page.waitForURL('**/konverzace/christmas-quest/index.html?practice=1'),page.locator('#cqLaunchPlay').click()]);
   assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).choice,PREVIEW_KEY),'played');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),KEY),null);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),gateKey),'enabled');
   assert.deepEqual(errors,[]);
   await context.close();
  }finally{await browser.close()}
 });
 test(name+' CQ launch: lock, missing/invalid/future date, exact start and expiry', {timeout:120000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   for(const options of [
    {publicRelease:false},{launch:null},{launch:'not-a-date'},
    {now:t0-1},{now:t0+14*day},{now:t0+15*day},{denyStorage:true}
   ]){
    const {context,page,errors}=await profile(browser,options);
    try{
     await go(page);
     if(options.denyStorage){
      // Denying localStorage also makes the existing changelog look unseen.
      // Respect its independent prompt rather than waiting for the chooser
      // while that prompt is still open; the CQ invitation must stay absent.
      await page.locator('#whatsNewPrompt[open]').waitFor();
      assert.equal(await invite(page).count(),0);
      await page.locator('#wnPromptNo').click();
     }
     await noInvite(page);
     assert.deepEqual(errors,[]);
    }catch(error){
     throw new Error('Unexpected outcome for '+JSON.stringify(options),{cause:error});
    }finally{await context.close();}
   }
   // The exact expiration boundary is checked above. Keep enough wall-clock
   // time for slow browser CI to observe the last seconds of an active campaign.
   for(const now of [t0,t0+14*day-10000]){
    const {context,page,errors}=await profile(browser,{now});
    await go(page);await invite(page).waitFor();await noOverlap(page);
    assert.deepEqual(errors,[]);await context.close();
   }
  }finally{await browser.close()}
 });
 test(name+' CQ launch: real changelog prompt/history, PWA ordering, responsive portrait and controls',{timeout:120000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const {context,page,errors}=await profile(browser,{seen:false});
   await go(page);
   await page.locator('#whatsNewPrompt[open]').waitFor();assert.equal(await invite(page).count(),0);
   await page.locator('#wnPromptYes').click();
   await page.locator('#whatsNewCatalog[open]').waitFor();assert.equal(await invite(page).count(),0);
   await page.locator('#wnCatalogContinue').click();await invite(page).waitFor();await noOverlap(page);
   await page.waitForFunction(()=>{const img=document.querySelector('#cqLaunchInvitation img');return img?.complete&&img.naturalWidth===520&&img.naturalHeight===484});
   assert.match(await invite(page).innerText(),/Už jste zkoušeli novou vánoční hru/);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'cqLaunchLater');
   for(const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[1440,900]]){
    await page.setViewportSize({width,height});
    const m=await invite(page).evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,scroll:el.scrollWidth-el.clientWidth}});
    assert.ok(m.x>=-1&&m.y>=-1&&m.right<=width+1&&m.bottom<=height+1&&m.scroll<=2,JSON.stringify(m));
   }
   if(process.env.CQ_LAUNCH_SCREENSHOTS){
    await page.setViewportSize({width:1440,height:900});
    await page.screenshot({path:process.env.CQ_LAUNCH_SCREENSHOTS+'/'+name+'-desktop.png'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:process.env.CQ_LAUNCH_SCREENSHOTS+'/'+name+'-mobile.png'});
   }
   await page.locator('#cqLaunchLater').click();await noInvite(page);
   await page.locator('#pwaInstallOffer:visible').waitFor();
   const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
   assert.deepEqual(saved,{campaign:start,choice:'later',until:t0+day});
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),PWA),null);
   await page.reload();await noInvite(page);
   await page.evaluate(t=>sessionStorage.setItem('cq-launch-qa-clock',String(t)),t0+day);
   await page.reload();await invite(page).waitFor();await noOverlap(page);
   await page.locator('#cqLaunchNever').click();await noInvite(page);
   await page.reload();await noInvite(page);
   assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).choice,KEY),'never');
   await page.locator('#pwaOfferNever').click();await page.reload();await noInvite(page);
   assert.equal(await page.locator('#pwaInstallOffer').isHidden(),true);
   assert.deepEqual(errors,[]);
  }finally{await browser.close()}
 });
 test(name+' CQ launch: direct links, Escape, live expiry and direct play navigation',{timeout:120000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   let x=await profile(browser);
   await x.page.goto(base+'?skill=konverzace');await x.page.locator('#catalog:not([hidden])').waitFor();
   assert.equal(await invite(x.page).count(),0);
   await x.page.locator('#changeLab').click();await noInvite(x.page);
   await x.context.close();
   x=await profile(browser);await go(x.page);await invite(x.page).waitFor();
   await x.page.keyboard.press('Escape');await noInvite(x.page);
   assert.equal(await x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)).choice,KEY),'later');
   assert.deepEqual(x.errors,[]);await x.context.close();
   x=await profile(browser);await go(x.page);await invite(x.page).waitFor();
   await x.page.evaluate(t=>{window.__cqTestNow=t;document.dispatchEvent(new Event('visibilitychange'))},t0+14*day);
   await noInvite(x.page);assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),KEY),null);
   await x.context.close();
   x=await profile(browser);await x.context.route('**/konverzace/christmas-quest/index.html?practice=1',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Navigation target fixture</title><p>Christmas Quest test destination</p>'}));
   await go(x.page);await invite(x.page).waitFor();
   await Promise.all([x.page.waitForURL('**/konverzace/christmas-quest/index.html?practice=1'),x.page.locator('#cqLaunchPlay').click()]);
   assert.equal(await x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)).choice,KEY),'played');
   await go(x.page);await noInvite(x.page);assert.deepEqual(x.errors,[]);
  }finally{await browser.close()}
 });
}
