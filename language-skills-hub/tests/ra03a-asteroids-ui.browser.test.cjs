'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const url='http://127.0.0.1:8765/language-skills-hub/cteni/asteroids/index.html';
const labels={en:'Offline once loaded',es:'Sin conexión tras cargar',de:'Offline nach dem Laden',fr:'Hors ligne après chargement'};
const privacy={en:/Opening or reloading the page may require internet access/,es:/Abrir o recargar la página puede requerir acceso a internet/,de:/Zum Öffnen oder Neuladen kann eine Internetverbindung erforderlich sein/,fr:/Une connexion à Internet peut être nécessaire pour ouvrir ou recharger la page/};
async function ready(page){await page.locator('#questions .qcard').first().waitFor();}
async function state(page,lang,level){
 await ready(page);
 assert.equal(await page.locator('#language').inputValue(),lang);
 assert.equal(await page.locator('html').getAttribute('lang'),lang);
 assert.equal(await page.locator('#levels button[data-level="'+level+'"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#offlineMeta').textContent(),labels[lang]);
 assert.match(await page.locator('#privacy').textContent(),privacy[lang]);
}
for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
 test('RA03A '+name+' valid language persistence, invalid URL and explicit teacher preset',{timeout:90000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>{if(!/^ResizeObserver loop completed with undelivered notifications\.$/.test(e.message))errors.push(e.message)});
   await page.goto(url+'?lang=en&level=B1');await state(page,'en','B1');
   for(const lang of Object.keys(labels)){
    await page.locator('#language').selectOption(lang);
    await page.locator('#levels button[data-level="B2"]').click();
    await state(page,lang,'B2');
    await page.goto(url);await state(page,lang,'B2');
    await page.reload();await state(page,lang,'B2');
   }
   for(const q of ['?lang=__proto__','?lang=constructor','?lang=en&lang=de','?level=A1&level=C2']){
    await page.goto(url+q);await state(page,'fr','B2');
   }
   await page.goto(url+'?lang=es&level=C1&practice=1&zamek=1');await state(page,'es','C1');
   assert.equal(await page.locator('#language').isDisabled(),true);
   assert.equal(await page.locator('#levels button[data-level="C1"]').isDisabled(),true);
   assert.deepEqual(errors,[]);
   await context.close();
  }finally{await browser.close()}
 });
 test('RA03A '+name+' already loaded card can switch variants offline',{timeout:90000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[],traffic=[];
   page.on('pageerror',e=>{if(!/^ResizeObserver loop completed with undelivered notifications\.$/.test(e.message))errors.push(e.message)});
   await page.goto(url+'?lang=en&level=B1');await state(page,'en','B1');
   await page.waitForLoadState('networkidle');
   page.on('request',req=>{if(/^https?:/.test(req.url()))traffic.push(req.url())});
   await context.setOffline(true);
   for(const lang of Object.keys(labels)){
    await page.locator('#language').selectOption(lang);
    await page.locator('#levels button[data-level="A2"]').click();
    await state(page,lang,'A2');
   }
   assert.deepEqual(traffic,[]);assert.deepEqual(errors,[]);
   await context.close();
  }finally{await browser.close()}
 });
}
