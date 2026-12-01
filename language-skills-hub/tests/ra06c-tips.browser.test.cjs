'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const core=require('../self-check/reading/reading-core.js');
const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'cteni/asteroids/index.html'),'utf8'),data=core.parseReadingData(source);
const edits=['TIPS_A1_B1.json','TIPS_B2.json','TIPS_C1.json','TIPS_C2.json'].flatMap(f=>JSON.parse(fs.readFileSync(path.join(root,'docs/ra06c',f),'utf8')).edits);
assert.equal(edits.length,184);
const base='http://127.0.0.1:8765/language-skills-hub/';
const selected=e=>e.field==='unanswered.tip'?null:Number(e.field.match(/^D(\d+)\.tip$/)[1]);
function rounds(list){
 const by=new Map();for(const e of list){if(!by.has(e.id))by.set(e.id,[]);by.get(e.id).push(e);}
 const n=Math.max(0,...[...by.values()].map(v=>v.length));return Array.from({length:n},(_,i)=>[...by.values()].map(v=>v[i]).filter(Boolean));
}
// Matrix jobs can select one explicit combination; unconfigured full-suite
// runs must execute all four, not fail at import or silently skip coverage.
const requestedEngine=process.env.RA06C_ENGINE,requestedMode=process.env.RA06C_MODE;
const engines=['chromium','webkit'],modes=['practice','test'];
if(requestedEngine!==undefined)assert.ok(engines.includes(requestedEngine),'RA06C_ENGINE');
if(requestedMode!==undefined)assert.ok(modes.includes(requestedMode),'RA06C_MODE');
for(const engineName of requestedEngine===undefined?engines:[requestedEngine])
for(const mode of requestedMode===undefined?modes:[requestedMode]){
const engine={chromium,webkit}[engineName];
test('RA06C '+engineName+' '+mode+': all 184 revised tips, correct selection, disclosure and no added traffic',{timeout:1200000},async()=>{
 const browser=await engine.launch({headless:true});let count=0,variants=0,journeys=0;
 try{
  for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
   const variantEdits=edits.filter(e=>e.lang===lang&&e.level===level);
   if(!variantEdits.length)continue;
   const v=core.variantFromData(data,lang,level),questions=new Map(v.questions.map(q=>[q.id,q]));variants++;
   for(const round of rounds(variantEdits)){
    const context=await browser.newContext({viewport:mode==='practice'?{width:390,height:844}:{width:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});journeys++;
    try{
     const page=await context.newPage(),errors=[],traffic=[],dialogs=[];
     page.on('pageerror',e=>errors.push(e.message));
     page.on('dialog',async d=>{dialogs.push({type:d.type(),message:d.message()});if(d.type()==='confirm')await d.accept();else await d.dismiss();});
     if(mode==='practice'){
      await page.goto(base+'cteni/asteroids/index.html?lang='+lang+'&level='+level+'&practice=1',{waitUntil:'load'});
      await page.waitForFunction(k=>document.documentElement.dataset.sfPracticeVariant===k&&document.documentElement.dataset.sfPracticeStatus==='ready',lang+'/'+level);
      context.on('request',r=>{if(/^https?:/.test(r.url()))traffic.push(r.url())});await context.setOffline(true);
      for(const tab of new Set(round.map(e=>questions.get(e.id).tab))){
       const group=round.filter(e=>questions.get(e.id).tab===tab);
       await page.locator('#skillTabs [data-skill="'+tab+'"]').click();
       for(const e of group){
        const q=questions.get(e.id),card=page.locator('[data-question="'+q.id+'"]'),i=selected(e);
        assert.equal(await card.count(),1,q.id);assert.deepEqual(await card.locator('.choices .choice span').allTextContents(),q.choices);
        if(i!==null){assert.notEqual(i,q.answer);await card.locator('input').nth(i).check();}
        else assert.equal(await card.locator('input:checked').count(),0,q.id);
       }
       await page.locator('#check').click();const first=await page.locator('#result .first-try').textContent();
       for(const e of group){
        const q=questions.get(e.id),i=selected(e),card=page.locator('[data-question="'+q.id+'"]'),panel=card.locator('.sf-practice[data-state="'+(i===null?'unanswered':'wrong')+'"]');
        await panel.waitFor();assert.equal((await panel.locator('.sf-practice-tip p').textContent()).trim(),e.after,q.id+' '+e.field);
        assert.equal(await panel.locator('.sf-practice-answer').isVisible(),false,q.id+' premature disclosure');
        if(q.kind==='gap')assert.ok(!(await page.locator('#paragraph-'+v.gap.p).textContent()).includes(v.gap.sentence),'premature gap reveal');
        count++;
       }
       const e=group[0],q=questions.get(e.id),card=page.locator('[data-question="'+q.id+'"]'),panel=card.locator('.sf-practice');
       await panel.locator('summary').click();await panel.locator('.sf-practice-answer').waitFor();
       assert.equal(await panel.locator('.sf-practice-answer p').textContent(),q.choices[q.answer]);
       await panel.locator('summary').click();
       for(const e of group){const q=questions.get(e.id);await page.locator('[data-question="'+q.id+'"] input').nth(q.answer).check();}
       await page.locator('#check').click();
       for(const e of group)await page.locator('[data-question="'+e.id+'"] .sf-practice[data-state="correct"]').waitFor();
       assert.equal(await page.locator('#result .first-try').textContent(),first);
      }
     }else{
      await page.goto(base+'self-check/reading/index.html?topic=rl-asteroids&lang='+lang+'&level='+level,{waitUntil:'load'});
      await page.locator('#workspace:not([hidden])').waitFor();context.on('request',r=>{if(/^https?:/.test(r.url()))traffic.push(r.url())});await context.setOffline(true);
      assert.equal(await page.locator('.sf-practice').count(),0);
      const targetIds=new Set(round.map(e=>e.id)),control=v.questions.find(q=>!targetIds.has(q.id)),answers={};
      assert.ok(control,'control question available');
      await page.locator('#readingSkillTabs [data-skill="'+control.tab+'"]').click();await page.locator('input[name="'+control.id+'"]').nth(control.answer).check();answers[control.id]=control.answer;
      for(const tab of new Set(round.map(e=>questions.get(e.id).tab))){
       await page.locator('#readingSkillTabs [data-skill="'+tab+'"]').click();
       for(const e of round.filter(e=>questions.get(e.id).tab===tab)){const q=questions.get(e.id),i=selected(e),inputs=page.locator('input[name="'+q.id+'"]');assert.equal(await inputs.count(),q.choices.length,q.id);if(i!==null){assert.notEqual(i,q.answer);await inputs.nth(i).check();answers[q.id]=i;}else assert.equal(await page.locator('input[name="'+q.id+'"]:checked').count(),0);}
      }
      const expected=core.score(v,answers);
      assert.equal(await page.locator('#resultDetails .sf-card').count(),0);
      await page.locator('#submitButton').click();await page.locator('#sfAccept').waitFor();
      assert.equal(dialogs.length,1);assert.equal(dialogs[0].type,'confirm');assert.equal(await page.locator('#resultDetails').getAttribute('data-sf-phase'),'SUMMARY');assert.equal(await page.locator('#resultDetails article').count(),0);
      const tiles=await page.locator('#scoreSummary .score-value strong').allTextContents();assert.equal(tiles[0],expected.points+' / '+expected.maxPoints);assert.equal(tiles[2],expected.answered+' / '+expected.total);
      await page.locator('#sfAccept').click();await page.locator('#resultDetails .sf-card').first().waitFor();
      assert.equal(await page.locator('#resultDetails .sf-unavailable').count(),0);
      for(const e of round){const q=questions.get(e.id),i=selected(e),card=page.locator('#resultDetails .sf-card[data-question-id="'+q.id+'"]');assert.equal(await card.count(),1,q.id);assert.equal(await card.locator('.sf-tip p').textContent(),e.after,q.id+' '+e.field);assert.equal(await card.locator('.feedback-answer.expected dd').textContent(),q.choices[q.answer]);assert.equal(await card.locator('.feedback-answer.submitted dd').textContent(),i===null?'Bez odpovědi':q.choices[i]);count++;}
      await page.locator('#sfDone').click();assert.equal(await page.locator('#resultDetails').getAttribute('data-sf-phase'),'DONE');assert.equal(await page.locator('.sf-practice').count(),0);
     }
     assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
    }finally{await context.close();}
   }
  }
  assert.equal(count,184);console.log(JSON.stringify({status:'PASS',engine:engineName,mode,tipStates:count,variants,journeys,addedNetworkRequests:0}));
 }finally{await browser.close();}
});
}
