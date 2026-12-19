'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const core=require('../self-check/reading/reading-core.js');
const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'cteni/asteroids/index.html'),'utf8'),data=core.parseReadingData(source);
const proposal={edits:require('./ra09-certified-editorial.cjs').expectedEdits('RA04F')};assert.equal(proposal.edits.length,23);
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
 test('RA04F '+name+' C2 TEST shares revised source, scoring and feedback without practice runtime',{timeout:240000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   for(const lang of core.LANGUAGES){
    const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
    try{
     const page=await context.newPage(),errors=[],dialogs=[],traffic=[];
     page.on('pageerror',e=>errors.push(e.message));
     // Playwright otherwise dismisses confirmation dialogs automatically.
     // Accept only the explicit submit confirmation; reject unexpected alerts.
     page.on('dialog',async d=>{
      const record={type:d.type(),message:d.message()};dialogs.push(record);
      if(record.type==='confirm')await d.accept();else await d.dismiss();
     });
     const v=core.variantFromData(data,lang,'C2'),edits=proposal.edits.filter(e=>e.lang===lang);
     const answers={},correct=v.questions.find(q=>q.tab==='gist');
     await page.goto(base+'self-check/reading/index.html?topic=rl-asteroids&lang='+lang+'&level=C2',{waitUntil:'load'});
     await page.locator('#workspace:not([hidden])').waitFor();
     context.on('request',r=>{if(/^https?:/.test(r.url()))traffic.push(r.url())});
     await context.setOffline(true);
     assert.equal(await page.locator('.sf-practice').count(),0);
     assert.equal(await page.locator('.gap-marker').count(),1);
     assert.equal(await page.locator('#resultDetails .sf-card').count(),0);
     await page.locator('#readingSkillTabs [data-skill="gist"]').click();
     await page.locator('input[name="'+correct.id+'"]').nth(correct.answer).check();
     answers[correct.id]=correct.answer;
     // Actual UI: every revised item is checked against the exact revised prompt
     // and options. Alternate wrong and blank so both diagnostics are exercised.
     for(const [i,e] of edits.entries()){
      const q=e.after.question;
      await page.locator('#readingSkillTabs [data-skill="'+q.tab+'"]').click();
      const inputs=page.locator('input[name="'+q.id+'"]'),card=page.locator('fieldset.question').filter({has:inputs.first()});
      assert.equal(await card.count(),1,q.id);
      assert.ok((await card.locator('legend').textContent()).endsWith('. '+q.q),q.id);
      assert.deepEqual(await card.locator('label.choice span').allTextContents(),q.choices,q.id);
      if(i%2===0){const wrong=(q.answer+1)%q.choices.length;await inputs.nth(wrong).check();answers[q.id]=wrong;}
      else assert.equal(await card.locator('input:checked').count(),0,q.id);
     }
     assert.deepEqual(dialogs,[],'no dialog before submit');
     const expected=core.score(v,answers);
     await page.locator('#submitButton').click();
     await page.locator('#sfAccept').waitFor();
     assert.equal(await page.locator('#results').isVisible(),true);
     assert.equal(dialogs.length,1,JSON.stringify(dialogs));
     assert.equal(dialogs[0].type,'confirm');
     assert.ok(dialogs[0].message.includes(String(expected.unanswered)),JSON.stringify(dialogs));
     assert.equal(await page.locator('#resultDetails').getAttribute('data-sf-phase'),'SUMMARY');
     assert.equal(await page.locator('#resultDetails article').count(),0);
     const tiles=await page.locator('#scoreSummary .score-value strong').allTextContents();
     assert.equal(tiles[0],expected.points+' / '+expected.maxPoints);
     assert.equal(tiles[2],expected.answered+' / '+expected.total);
     assert.equal(await page.locator('#submitButton').isDisabled(),true);
     await page.locator('#sfAccept').click();
     await page.locator('#resultDetails .sf-card').first().waitFor();
     assert.equal(await page.locator('#resultDetails').getAttribute('data-sf-phase'),'FEEDBACK');
     assert.equal(await page.locator('#resultDetails .sf-card').count(),expected.total-expected.correct);
     assert.equal(await page.locator('#resultDetails .sf-unavailable').count(),0,'validated feedback bank required');
     assert.equal(await page.locator('#resultDetails .sf-card[data-question-id="'+correct.id+'"]').count(),0);
     for(const e of edits){
      const q=e.after.question,f=e.after.feedback,selection=answers[q.id],card=page.locator('#resultDetails .sf-card[data-question-id="'+q.id+'"]');
      assert.equal(await card.count(),1,q.id);
      assert.equal(await card.locator('.sf-prompt').textContent(),q.q,q.id);
      assert.equal(await card.locator('.feedback-answer.expected dd').textContent(),q.choices[q.answer],q.id);
      assert.equal(await card.locator('.feedback-answer.submitted dd').textContent(),selection===undefined?'Bez odpovědi':q.choices[selection],q.id);
      await card.locator('.sf-solution').click();
      const content=await card.innerText();
      assert.ok(content.includes(f.correctWhy),q.id+' correct reasoning');
      assert.ok((await card.locator('.sf-tip p').textContent()).includes(selection===undefined?f.unanswered.tip:f.distractors[String(selection)].tip),q.id+' exact tip');
      if(selection!==undefined)assert.ok(content.includes(f.distractors[String(selection)].whyWrong),q.id+' exact distractor diagnosis');
      assert.deepEqual(await card.locator('.sf-quote p').allTextContents(),f.evidence.map(e=>e.text),q.id+' exact evidence');
     }
     assert.equal(await page.locator('.sf-practice').count(),0);
     await page.locator('#sfDone').click();
     assert.equal(await page.locator('#resultDetails').getAttribute('data-sf-phase'),'DONE');
     assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
    }finally{await context.close()}
   }
  }finally{await browser.close()}
 });
}
