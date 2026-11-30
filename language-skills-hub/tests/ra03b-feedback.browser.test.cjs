'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const {CHANGES}=require('../scripts/ra03b-feedback-edits.cjs');
const base='http://127.0.0.1:8765/language-skills-hub/';
const evidence=process.env.RA03B_EVIDENCE||'ra03b-evidence';
fs.mkdirSync(evidence,{recursive:true});
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 for(const e of CHANGES)for(const mode of ['practice','test']){
  test('RA03B '+name+' '+e.lang+' B2 '+mode+' exact localized distractor tip, no post-READY traffic',{timeout:90000},async()=>{
   const browser=await engine.launch({headless:true});
   try{
    const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
    const page=await context.newPage(),traffic=[],errors=[];
    page.on('pageerror',err=>{if(!/^ResizeObserver loop completed with undelivered notifications\.$/.test(err.message))errors.push(err.message)});
    page.on('dialog',d=>d.accept());
    const practice=mode==='practice';
    await page.goto(base+(practice?'cteni/asteroids/index.html?practice=1&':'self-check/reading/index.html?topic=rl-asteroids&')+'lang='+e.lang+'&level=B2');
    if(practice)await page.waitForFunction(id=>document.documentElement.dataset.sfPracticeVariant===id&&document.documentElement.dataset.sfPracticeStatus==='ready',e.lang+'/B2');
    else await page.locator('#workspace:not([hidden])').waitFor();
    await page.waitForLoadState('networkidle');
    page.on('request',req=>{if(/^https?:/.test(req.url()))traffic.push(req.url())});
    await context.setOffline(true);
    let feedback;
    if(practice){
     const card=page.locator('.qcard[data-question="'+e.id+'"]');
     assert.equal(await card.locator('.sf-practice').count(),0);
     await card.locator('input[type=radio]').nth(Number(e.index)).check();
     await page.locator('#check').click();
     feedback=card.locator('.sf-practice[data-state="wrong"]');
    }else{
     await page.locator('#questionList fieldset.question').first().locator('input[type=radio]').nth(Number(e.index)).check();
     await page.locator('#submitButton').click();
     await page.locator('#sfAccept').click();
     feedback=page.locator('article.sf-card[data-question-id="'+e.id+'"]');
    }
    await feedback.waitFor();
    const text=await feedback.textContent();
    assert.ok(text.includes(e.tip),'new exact tip missing');
    assert.ok(!text.includes(e.before),'old tip retained');
    await feedback.screenshot({path:path.join(evidence,name+'-'+e.lang+'-'+mode+'.png'),animations:'disabled'});
    assert.deepEqual(traffic,[]);assert.deepEqual(errors,[]);
    await context.close();
   }finally{await browser.close()}
  });
 }
}
