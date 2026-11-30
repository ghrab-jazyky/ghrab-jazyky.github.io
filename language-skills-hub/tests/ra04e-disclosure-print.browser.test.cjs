'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const core=require('../self-check/reading/reading-core.js');
const html=fs.readFileSync(path.join(__dirname,'../cteni/asteroids/index.html'),'utf8');
const data=core.parseReadingData(html);
const base='http://127.0.0.1:8765/language-skills-hub/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 test('RA04E '+name+' actual feedback follows gap visibility in all 16 variants',{timeout:240000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   for(const lang of core.LANGUAGES)for(const level of ['B1','B2','C1','C2']){
    const v=core.variantFromData(data,lang,level),q=v.questions.find(q=>q.kind==='gap');
    assert.ok(q);
    const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
    try{
     const page=await context.newPage(),errors=[],traffic=[];
     page.on('pageerror',e=>errors.push(e.message));
     await page.goto(base+'cteni/asteroids/index.html?lang='+lang+'&level='+level+'&practice=1',{waitUntil:'load'});
     await page.waitForFunction(([lang,level])=>document.documentElement.dataset.sfPracticeVariant===lang+'/'+level&&document.documentElement.dataset.sfPracticeStatus==='ready',[lang,level]);
     context.on('request',r=>{if(/^https?:/.test(r.url()))traffic.push(r.url())});
     await context.setOffline(true);
     await page.locator('#skillTabs [data-skill="structure"]').click();
     const card=page.locator('[data-question="'+q.id+'"]'),panel=card.locator('.sf-practice'),para=page.locator('#paragraph-'+v.gap.p);
     const visible=async expected=>assert.equal((await para.textContent()).includes(v.gap.sentence),expected,lang+'/'+level);
     const disclosed=async()=>page.waitForFunction(id=>document.querySelector('[data-question="'+id+'"] .sf-practice details')?.open===true&&document.querySelector('[data-question="'+id+'"] .sf-practice').innerText.includes('Řešení mezery je nyní v textu'),q.id);
     await page.locator('#check').click();await panel.waitFor();await visible(false);
     assert.match(await panel.innerText(),/Vynechaná věta zůstává skrytá/);
     await panel.locator('summary').click();await disclosed();await visible(true);
     assert.doesNotMatch(await panel.innerText(),/Vynechaná věta zůstává skrytá/);
     await panel.locator('summary').click();
     assert.match(await panel.innerText(),/Řešení mezery je nyní v textu/);await visible(true);
     const first=await page.locator('#result .first-try').textContent();
     await card.locator('input').nth((q.answer+1)%q.choices.length).check();await visible(false);
     await page.locator('#check').click();await panel.waitFor();await visible(false);
     assert.match(await panel.innerText(),/Vynechaná věta zůstává skrytá/);
     await panel.locator('summary').click();await disclosed();await visible(true);
     assert.doesNotMatch(await panel.innerText(),/Vynechaná věta zůstává skrytá/);
     assert.equal(await page.locator('#result .first-try').textContent(),first);
     await card.locator('input').nth(q.answer).check();await visible(false);
     await page.locator('#check').click();await panel.waitFor();await visible(true);
     assert.equal(await panel.getAttribute('data-state'),'correct');
     assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
    }finally{await context.close()}
   }
  }finally{await browser.close()}
 });
 test('RA04E '+name+' real writing lines in print preview for 24 variants, both modes',{timeout:240000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const page=await browser.newPage({viewport:{width:1280,height:900}});
   await page.emulateMedia({media:'print'});
   for(const lang of core.LANGUAGES)for(const level of core.LEVELS)for(const mode of ['practice','test']){
    const expected=level==='C1'&&['es','fr'].includes(lang)?5:3;
    const url=base+'self-check/reading/print-page.html?topic=rl-asteroids&lang='+lang+'&level='+level+'&mode='+mode+'&format=';
    await page.goto(url+'all',{waitUntil:'load'});await page.locator('#paper:not([hidden])').waitFor();
    assert.equal(await page.locator('#reflectionLines > .writing-line').count(),expected);
    const geometry=await page.locator('#reflectionLines').evaluate(node=>({height:node.getBoundingClientRect().height,lines:[...node.children].map(c=>({height:c.getBoundingClientRect().height,border:parseFloat(getComputedStyle(c).borderBottomWidth)})),background:getComputedStyle(node).backgroundImage}));
    assert.equal(geometry.background,'none');
    assert.ok(Math.abs(geometry.height-(expected*20+10)*4/3)<1,JSON.stringify(geometry));
    for(const l of geometry.lines){assert.ok(Math.abs(l.height-20*4/3)<.8);assert.ok(l.border>0)}
    await page.goto(url+'text',{waitUntil:'load'});await page.locator('#paper:not([hidden])').waitFor();
    assert.equal(await page.locator('#reflectionSection').isVisible(),false);assert.equal(await page.locator('#reflectionLines > .writing-line').count(),0);
   }
  }finally{await browser.close()}
 });
}
