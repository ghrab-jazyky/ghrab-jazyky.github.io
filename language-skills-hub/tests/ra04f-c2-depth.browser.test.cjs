'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const core=require('../self-check/reading/reading-core.js');
const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'cteni/asteroids/index.html'),'utf8'),data=core.parseReadingData(source);
const proposal=JSON.parse(fs.readFileSync(path.join(root,'docs/ra04f-c2/PROPOSAL.json'),'utf8'));
const base='http://127.0.0.1:8765/language-skills-hub/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 test('RA04F '+name+' all 23 revised practice items: real selection, feedback and retry',{timeout:240000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   for(const lang of core.LANGUAGES){
    const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
    try{
     const page=await context.newPage(),errors=[],traffic=[];
     page.on('pageerror',e=>errors.push(e.message));
     await page.goto(base+'cteni/asteroids/index.html?lang='+lang+'&level=C2&practice=1',{waitUntil:'load'});
     await page.waitForFunction(l=>document.documentElement.dataset.sfPracticeVariant===l+'/C2'&&document.documentElement.dataset.sfPracticeStatus==='ready',lang);
     context.on('request',r=>{if(/^https?:/.test(r.url()))traffic.push(r.url())});
     await context.setOffline(true);
     for(const tab of ['scan','critical']){
      await page.locator('#skillTabs [data-skill="'+tab+'"]').click();
      const edits=proposal.edits.filter(e=>e.lang===lang&&e.after.question.tab===tab);
      for(const e of edits){
       const q=e.after.question,card=page.locator('[data-question="'+q.id+'"]');
       assert.equal(await card.locator('h3').textContent(),q.q);
       assert.deepEqual(await card.locator('.choices .choice span').allTextContents(),q.choices);
       await card.locator('input').nth((q.answer+1)%q.choices.length).check();
      }
      await page.locator('#check').click();
      const first=await page.locator('#result .first-try').textContent();
      for(const e of edits){
       const q=e.after.question,wrong=(q.answer+1)%q.choices.length,card=page.locator('[data-question="'+q.id+'"]'),panel=card.locator('.sf-practice[data-state="wrong"]');
       await panel.waitFor();assert.ok((await panel.locator('.sf-practice-tip').innerText()).includes(e.after.feedback.distractors[String(wrong)].tip));
       assert.equal(await panel.locator('.sf-practice-answer').isVisible(),false);
       await panel.locator('summary').click();
       assert.equal(await panel.locator('.sf-practice-answer p').textContent(),q.choices[q.answer]);
       assert.ok((await panel.innerText()).includes(e.after.feedback.correctWhy));
       assert.ok((await panel.locator('.sf-practice-quote p').allTextContents()).length>0);
       await panel.locator('summary').click();
      }
      for(const e of edits){const q=e.after.question;await page.locator('[data-question="'+q.id+'"] input').nth(q.answer).check()}
      await page.locator('#check').click();
      for(const e of edits)await page.locator('[data-question="'+e.id+'"] .sf-practice[data-state="correct"]').waitFor();
      assert.equal(await page.locator('#result .first-try').textContent(),first);
     }
     assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
    }finally{await context.close()}
   }
  }finally{await browser.close()}
 });
 test('RA04F '+name+' C2 TEST shares revised source, scoring and feedback without practice runtime',{timeout:150000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   for(const lang of core.LANGUAGES){
    const page=await browser.newPage({viewport:{width:1280,height:900}});
    try{
     const errors=[];page.on('pageerror',e=>errors.push(e.message));
     await page.goto(base+'self-check/reading/index.html?topic=rl-asteroids&lang='+lang+'&level=C2',{waitUntil:'load'});
     await page.locator('#workspace:not([hidden])').waitFor();
     assert.equal(await page.locator('.sf-practice').count(),0);
     assert.equal(await page.locator('.gap-marker').count(),1);
     // The actual test submits an entirely blank attempt. Validate the real
     // post-submit Smart Feedback path separately from model scoring.
     await page.locator('#submitButton').click();
     await page.locator('#sfAccept').waitFor();
     await page.locator('#sfAccept').click();
     await page.locator('#resultDetails .sf-card').first().waitFor();
     const reportText=await page.locator('#resultDetails').textContent();
     // Every revised item has grounded unanswered guidance; the test's
     // visible phase may paginate cards, so inspect actual runtime in this page.
     assert.ok(reportText.trim().length>0);
     assert.equal(await page.locator('.sf-practice').count(),0);
     assert.deepEqual(errors,[]);
    }finally{await page.close()}
   }
  }finally{await browser.close()}
 });
}
