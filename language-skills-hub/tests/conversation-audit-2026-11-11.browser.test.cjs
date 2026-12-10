#!/usr/bin/env node
'use strict';
// Conversation Lab audit 2026-11-11: the AI card explains B2+ questions like every other card.
const test=require('node:test'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base='http://127.0.0.1:8765/language-skills-hub/konverzace/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 test('Conversation audit '+name+' AI card Explain button and default level',async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'umela-inteligence/index.html?practice=1');
   assert.equal(await page.locator('#levelSwitch button[aria-pressed="true"]').getAttribute('data-level'),'B1');
   for(const lang of ['en','es','de','fr'])for(const level of ['B2','C1','C2']){
    await page.goto(base+'umela-inteligence/index.html?practice=1&lang='+lang+'&level='+level+'&zamek=1');
    const btn=page.locator('#mainExplainBtn');
    await btn.waitFor();
    const label=(await btn.textContent()).trim();
    assert.doesNotMatch(label,/undefined/,lang+' '+level);
    assert.ok(label.length>3,lang+' '+level);
    await btn.click();
    assert.ok(((await page.locator('#mainExplainText').textContent())||'').trim().length>20,lang+' '+level);
    for(const aria of await page.locator('#questions button').evaluateAll(b=>b.map(x=>x.getAttribute('aria-label')||'')))
     assert.doesNotMatch(aria,/undefined|\{n\}/,lang+' '+level);
   }
   await page.goto(base+'rodina/index.html?practice=1&lang=de&level=B1&zamek=1');
   assert.equal((await page.locator('#timerLabel').textContent()).trim(),'RESTZEIT');
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 });
}

for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 test('CL-CRISIS '+name+' compact main-question typography and readable follow-ups',async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const go=async(card,lang='en',level='B2')=>{
    await page.goto(base+card+'/index.html?practice=1&lang='+lang+'&level='+level+'&zamek=1');
    await page.locator('#questions .question').first().waitFor();
   };
   const metrics=()=>page.locator('#mainQuestion').evaluate(el=>{
    const css=getComputedStyle(el),q=document.querySelector('#questions .question'),title=document.querySelector('#stationTitle');
    return {size:parseFloat(css.fontSize),weight:Number(css.fontWeight),lineHeight:parseFloat(css.lineHeight),
     overflow:el.scrollWidth-el.clientWidth,followSize:parseFloat(getComputedStyle(q).fontSize),
     titleSize:parseFloat(getComputedStyle(title).fontSize),count:document.querySelectorAll('#questions .question').length};
   });
   for(const [width,height,size] of [[360,800,19.2],[390,844,20],[1366,768,22.539],[1920,1080,29.45]]){
    await page.setViewportSize({width,height});
    await go('human-rights');
    const reference=await metrics();
    await go('krizove-situace');
    for(let n=0;n<8;n++){
     await page.locator('#sectionNav button').nth(n).evaluate(el=>el.click());
     const m=await metrics();
     assert.ok(Math.abs(m.size-size)<0.15,name+' '+width+' '+n+' font-size '+m.size);
     assert.equal(m.weight,750);
     assert.ok(Math.abs(m.lineHeight/m.size-1.3)<0.02);
     assert.ok(m.overflow<=1,name+' '+width+' '+n+' main question overflow '+m.overflow);
     assert.equal(m.followSize,reference.followSize);
     assert.equal(m.titleSize,reference.titleSize);
     assert.equal(m.count,3);
    }
   }
   await page.setViewportSize({width:390,height:844});
   for(const lang of ['en','es','de','fr'])for(const level of ['A1','A2','B1','B2','C1','C2']){
    await go('krizove-situace',lang,level);
    for(let n=0;n<8;n++){
     await page.locator('#sectionNav button').nth(n).evaluate(el=>el.click());
     const m=await metrics();
     assert.ok(Math.abs(m.size-20)<0.15);
     assert.equal(m.weight,750);
     assert.equal(m.count,3);
     assert.ok(m.overflow<=1,lang+' '+level+' '+n+' overflow '+m.overflow);
    }
   }
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 });
}
