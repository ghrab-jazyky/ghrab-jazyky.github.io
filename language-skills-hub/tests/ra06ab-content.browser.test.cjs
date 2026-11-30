'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const core=require('../self-check/reading/reading-core.js');
const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'cteni/asteroids/index.html'),'utf8'),data=core.parseReadingData(source);
const a=JSON.parse(fs.readFileSync(path.join(root,'docs/ra06a/PROPOSAL.json'),'utf8')),b=JSON.parse(fs.readFileSync(path.join(root,'docs/ra06b/PROPOSAL.json'),'utf8'));
const proposal={edits:[...a.edits,...b.edits]};assert.equal(proposal.edits.length,73);assert.equal(new Set(proposal.edits.map(e=>e.id)).size,73);
const base='http://127.0.0.1:8765/language-skills-hub/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 test('RA06AB '+name+' practice: exact options, first step, disclosure, retry and first attempt',{timeout:360000},async()=>{
  const browser=await engine.launch({headless:true});
  try{for(const lang of core.LANGUAGES)for(const level of ['C1','C2']){
   const v=core.variantFromData(data,lang,level),edits=proposal.edits.filter(e=>e.lang===lang&&e.level===level);
   const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    const page=await context.newPage(),errors=[],traffic=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'cteni/asteroids/index.html?lang='+lang+'&level='+level+'&practice=1',{waitUntil:'load'});
    await page.waitForFunction(k=>document.documentElement.dataset.sfPracticeVariant===k&&document.documentElement.dataset.sfPracticeStatus==='ready',lang+'/'+level);
    context.on('request',r=>{if(/^https?:/.test(r.url()))traffic.push(r.url())});
    await context.setOffline(true);
    for(const tab of new Set(edits.map(e=>e.after.question.tab))){
     const group=edits.filter(e=>e.after.question.tab===tab);
     await page.locator('#skillTabs [data-skill="'+tab+'"]').click();
     const wrong=q=>q.id==='en-c1-structure-1'?3:(q.answer+1)%q.choices.length;
     for(const e of group){
      const q=e.after.question,card=page.locator('[data-question="'+q.id+'"]');
      assert.equal(await card.locator('h3').textContent(),q.q);assert.deepEqual(await card.locator('.choices .choice span').allTextContents(),q.choices);
      await card.locator('input').nth(wrong(q)).check();
     }
     await page.locator('#check').click();const first=await page.locator('#result .first-try').textContent();
     for(const e of group){
      const q=e.after.question,card=page.locator('[data-question="'+q.id+'"]'),panel=card.locator('.sf-practice[data-state="wrong"]');
      await panel.waitFor();assert.ok((await panel.locator('.sf-practice-tip').innerText()).includes(e.after.feedback.distractors[String(wrong(q))].tip));
      assert.equal(await panel.locator('.sf-practice-answer').isVisible(),false);
      if(q.kind==='gap')assert.ok(!(await page.locator('#paragraph-'+v.gap.p).textContent()).includes(v.gap.sentence));
      await panel.locator('summary').click();await panel.locator('.sf-practice-answer').waitFor();
      assert.equal(await panel.locator('.sf-practice-answer p').textContent(),q.choices[q.answer]);
      assert.ok((await panel.innerText()).includes(e.after.feedback.correctWhy));
      if(q.kind==='gap')await page.waitForFunction(([p,s])=>document.querySelector('#paragraph-'+p).textContent.includes(s),[v.gap.p,v.gap.sentence]);
      await panel.locator('summary').click();
     }
     for(const e of group){const q=e.after.question;await page.locator('[data-question="'+q.id+'"] input').nth(q.answer).check()}
     await page.locator('#check').click();
     for(const e of group)await page.locator('[data-question="'+e.id+'"] .sf-practice[data-state="correct"]').waitFor();
     assert.equal(await page.locator('#result .first-try').textContent(),first);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
   }finally{await context.close()}
  }}finally{await browser.close()}
 });
 test('RA06AB '+name+' TEST: changed options and feedback share exact key, no practice runtime',{timeout:360000},async()=>{
  const browser=await engine.launch({headless:true});
  try{for(const lang of core.LANGUAGES)for(const level of ['C1','C2']){
   const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    const page=await context.newPage(),errors=[],dialogs=[],traffic=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('dialog',async d=>{dialogs.push({type:d.type(),message:d.message()});if(d.type()==='confirm')await d.accept();else await d.dismiss();});
    const v=core.variantFromData(data,lang,level),edits=proposal.edits.filter(e=>e.lang===lang&&e.level===level),answers={},edited=new Set(edits.map(e=>e.id)),correct=v.questions.find(q=>!edited.has(q.id)&&q.tab==='matching')||v.questions.find(q=>!edited.has(q.id));assert.ok(correct,'need unchanged correct response');
    await page.goto(base+'self-check/reading/index.html?topic=rl-asteroids&lang='+lang+'&level='+level,{waitUntil:'load'});
    await page.locator('#workspace:not([hidden])').waitFor();
    context.on('request',r=>{if(/^https?:/.test(r.url()))traffic.push(r.url())});
    await context.setOffline(true);
    assert.equal(await page.locator('.sf-practice').count(),0);assert.equal(await page.locator('.gap-marker').count(),1);
    await page.locator('#readingSkillTabs [data-skill="'+correct.tab+'"]').click();await page.locator('input[name="'+correct.id+'"]').nth(correct.answer).check();answers[correct.id]=correct.answer;
    for(const [i,e] of edits.entries()){
     const q=e.after.question;await page.locator('#readingSkillTabs [data-skill="'+q.tab+'"]').click();
     const inputs=page.locator('input[name="'+q.id+'"]'),card=page.locator('fieldset.question').filter({has:inputs.first()});
     assert.equal(await card.count(),1,q.id);assert.ok((await card.locator('legend').textContent()).endsWith('. '+q.q),q.id);assert.deepEqual(await card.locator('label.choice span').allTextContents(),q.choices,q.id);
     if(i%2===0){const wrong=(q.answer+1)%q.choices.length;await inputs.nth(wrong).check();answers[q.id]=wrong;}
     else assert.equal(await card.locator('input:checked').count(),0,q.id);
    }
    assert.deepEqual(dialogs,[]);const expected=core.score(v,answers);
    await page.locator('#submitButton').click();await page.locator('#sfAccept').waitFor();
    assert.equal(dialogs.length,1);assert.equal(dialogs[0].type,'confirm');assert.equal(await page.locator('#resultDetails').getAttribute('data-sf-phase'),'SUMMARY');assert.equal(await page.locator('#resultDetails article').count(),0);
    const tiles=await page.locator('#scoreSummary .score-value strong').allTextContents();assert.equal(tiles[0],expected.points+' / '+expected.maxPoints);assert.equal(tiles[2],expected.answered+' / '+expected.total);
    await page.locator('#sfAccept').click();await page.locator('#resultDetails .sf-card').first().waitFor();
    assert.equal(await page.locator('#resultDetails .sf-card').count(),expected.total-expected.correct);assert.equal(await page.locator('#resultDetails .sf-unavailable').count(),0);
    for(const e of edits){
     const q=e.after.question,f=e.after.feedback,selection=answers[q.id],card=page.locator('#resultDetails .sf-card[data-question-id="'+q.id+'"]');
     assert.equal(await card.count(),1,q.id);assert.equal(await card.locator('.feedback-answer.expected dd').textContent(),q.choices[q.answer]);
     assert.equal(await card.locator('.feedback-answer.submitted dd').textContent(),selection===undefined?'Bez odpovědi':q.choices[selection]);
     assert.ok((await card.innerText()).includes(f.correctWhy));assert.ok((await card.locator('.sf-tip p').textContent()).includes(selection===undefined?f.unanswered.tip:f.distractors[String(selection)].tip));
     assert.deepEqual(await card.locator('.sf-quote p').allTextContents(),f.evidence.map(e=>e.text));
    }
    await page.locator('#sfDone').click();assert.equal(await page.locator('#resultDetails').getAttribute('data-sf-phase'),'DONE');
    assert.equal(await page.locator('.sf-practice').count(),0);assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
   }finally{await context.close()}
  }}finally{await browser.close()}
 });
}
