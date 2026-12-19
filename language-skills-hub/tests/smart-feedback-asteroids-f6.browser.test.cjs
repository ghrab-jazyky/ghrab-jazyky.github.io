'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const core=require('../self-check/reading/reading-core.js');
const html=fs.readFileSync(path.join(__dirname,'../cteni/asteroids/index.html'),'utf8');
const data=core.parseReadingData(html),bank=core.parseSmartFeedback(html);
const base='http://127.0.0.1:8765/language-skills-hub/';
const artifact=process.env.F6_EVIDENCE||'sf-f6-evidence';fs.mkdirSync(artifact,{recursive:true});
const practice=(l,v)=>base+'cteni/asteroids/index.html?lang='+l+'&level='+v+'&practice=1';
async function mobileWorkspaceLayout(page,tag){
 // Allow the browser to paint the new viewport; no retry or relaxed threshold.
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const geometry=await page.evaluate(()=>{
  const reader=document.getElementById('reading'),tasks=document.getElementById('tasks'),workspace=reader.parentElement;
  const r=reader.getBoundingClientRect(),t=tasks.getBoundingClientRect();
  return {workspaceDisplay:getComputedStyle(workspace).display,readerPosition:getComputedStyle(reader).position,tasksPosition:getComputedStyle(tasks).position,
   readerBottom:r.bottom,tasksTop:t.top,readerRight:r.right,tasksRight:t.right,width:innerWidth};
 });
 assert.equal(geometry.workspaceDisplay,'block',tag+' mobile workspace flow');
 assert.equal(geometry.readerPosition,'static',tag+' reader not sticky');
 assert.equal(geometry.tasksPosition,'static',tag+' tasks not sticky');
 assert.ok(geometry.tasksTop>=geometry.readerBottom+12,tag+' panels must not overlap '+JSON.stringify(geometry));
 return geometry;
}
async function clickSkill(page,index,tag){
 const tab=page.locator('#skillTabs button').nth(index);
 try{
  // Exercise actual pointer input. No force, dispatchEvent or keyboard fallback.
  await tab.scrollIntoViewIfNeeded();
  await tab.click({timeout:10000});
  assert.equal(await page.locator('#skillTabs button').nth(index).getAttribute('aria-selected'),'true',tag+' selected skill');
 }catch(error){
  const diagnostics=await tab.evaluate(el=>{
   const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom};};
   const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
   return {tab:rect(el),hit:hit?.outerHTML.slice(0,500),reader:rect(document.getElementById('reading')),tasks:rect(document.getElementById('tasks')),width:innerWidth,scrollY};
  }).catch(()=>null);
  const filename=tag.replace(/[^a-zA-Z0-9_-]/g,'-');
  fs.writeFileSync(path.join(artifact,filename+'-navigation-failure.json'),JSON.stringify(diagnostics,null,2));
  await page.screenshot({path:path.join(artifact,filename+'-navigation-failure.png')}).catch(()=>{});
  throw error;
 }
}
async function mobileChoiceLayout(page,tag){
 await mobileWorkspaceLayout(page,tag);
 const choices=page.locator('#questions .qcard .choice');
 const layouts=await page.locator('#questions .qcard .choices').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).display));
 assert.ok(layouts.length&&layouts.every(x=>x==='block'),tag+' mobile answer list uses normal block flow');
 assert.ok(await choices.count()>0,tag+' expected visible answer choices');
 const issues=await choices.evaluateAll(nodes=>nodes.flatMap(label=>{
  const span=label.querySelector('span');if(!span)return ['missing answer span'];
  const range=document.createRange();range.selectNodeContents(span);
  const a=label.getBoundingClientRect(),b=range.getBoundingClientRect();
  return b.bottom>a.bottom+2||b.top<a.top-2||b.right>a.right+2||b.left<a.left-2?
   [{answer:span.textContent,label:{top:a.top,bottom:a.bottom,left:a.left,right:a.right},
    text:{top:b.top,bottom:b.bottom,left:b.left,right:b.right},
    css:[label.parentElement,label,span].map(el=>{const s=getComputedStyle(el);return {display:s.display,fontSize:s.fontSize,lineHeight:s.lineHeight,textSizeAdjust:s.getPropertyValue('-webkit-text-size-adjust'),height:s.height,padding:s.padding,clientHeight:el.clientHeight,scrollHeight:el.scrollHeight};})}]:[];
 }));
 assert.deepEqual(issues,[],tag+' wrapped answer containment');
 const panels=await page.locator('#questions .sf-practice').evaluateAll(nodes=>nodes.map(el=>el.scrollWidth-el.clientWidth));
 assert.ok(panels.every(n=>n<=3),tag+' feedback horizontal overflow '+JSON.stringify(panels));
}
const ready=async(page,lang,level,status='ready')=>{
 await page.waitForFunction(([id,s])=>document.documentElement.dataset.sfPracticeVariant===id&&document.documentElement.dataset.sfPracticeStatus===s,[lang+'/'+level,status]);
};
for(const [name,engine]of [['chromium',chromium],['webkit',webkit]]){
 test('F6 '+name+' all 24 practice variants: checked-only feedback, retry, evidence, first attempt, offline',{timeout:600000},async()=>{
  const browser=await engine.launch({headless:true});
  const evidence=[];
  try{
   for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
    const tag=name+'-'+lang+'-'+level,v=core.variantFromData(data,lang,level),authored=bank.variants[lang+'/'+level];
    const context=await browser.newContext({viewport:{width:level==='A1'?390:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
    const traffic=[],errors=[],workers=[],sockets=[];let active=false;
    context.on('request',r=>{if(active&&/^https?:/.test(r.url()))traffic.push(r.url())});
    context.on('serviceworker',w=>workers.push(w.url()));
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('worker',w=>workers.push(w.url()));page.on('websocket',w=>sockets.push(w.url()));
    try{
     await page.goto(practice(lang,level),{waitUntil:'load'});await ready(page,lang,level);
     assert.equal(await page.locator('#questions .sf-practice').count(),0,tag+' before check');
     assert.ok(await page.locator('#readingAnnotationTools, .lsh-anno-header-toggle').count(),tag+' existing annotations');
     const qs=v.questions.filter(q=>q.tab===v.tabs[0].id);assert.equal(qs.length,3,tag);
     const card=q=>page.locator('.qcard[data-question="'+q.id+'"]');
     const wrong=(qs[0].answer+1)%qs[0].choices.length;
     active=true;await context.setOffline(true);
     await card(qs[0]).locator('input[type="radio"]').nth(wrong).check();
     await card(qs[2]).locator('input[type="radio"]').nth(qs[2].answer).check();
     assert.equal(await page.locator('#questions .sf-practice').count(),0,tag+' no premature answers');
     await page.locator('#check').click();
     await card(qs[0]).locator('.sf-practice[data-state="wrong"]').waitFor();
     await card(qs[1]).locator('.sf-practice[data-state="unanswered"]').waitFor();
     await card(qs[2]).locator('.sf-practice[data-state="correct"]').waitFor();
     for(const [i,q]of qs.entries()){
      const feedback=card(q).locator('.sf-practice'),f=authored.questions[q.id];
      if(i===0){assert.ok((await feedback.textContent()).includes(f.distractors[wrong].whyWrong),tag+' wrong');assert.ok((await feedback.textContent()).includes(f.distractors[wrong].tip),tag+' tailored tip');}
      if(i===1)assert.ok((await feedback.textContent()).includes(f.unanswered.tip),tag+' blank tip');
      // RA04A: check actual rendered visibility, not textContent (which
      // includes closed native details and the legacy fallback DOM).
      const verdict=card(q).locator('.verdict');
      assert.equal(await feedback.locator('details').evaluate(el=>el.open),false,tag+' deliberate reveal');
      assert.equal(await verdict.locator(':scope > strong').isVisible(),false,tag+' duplicate status concealed');
      for(const legacy of await verdict.locator(':scope > div, :scope > .reason').all())
       assert.equal(await legacy.isVisible(),false,tag+' legacy solution concealed');
      if(i!==2){
       const answer=feedback.locator('.sf-practice-answer');
       assert.equal(await answer.isVisible(),false,tag+' answer hidden before reveal');
       assert.equal(await answer.locator('p').textContent(),q.choices[q.answer]);
       assert.equal(await feedback.locator('.sf-practice-retry').isVisible(),true,tag+' retry available');
       const visibleTip=await feedback.locator('.sf-practice-tip').innerText();
       assert.ok(visibleTip.includes(i===0?f.distractors[wrong].tip:f.unanswered.tip));
      }
      assert.equal(await feedback.locator('.sf-practice-detail > .sf-practice-part').first().isVisible(),false,tag+' detailed reasoning concealed');
      if(lang==='en'&&level==='B2'&&i===0)
       await feedback.screenshot({path:path.join(artifact,tag+'-ra04a-before-reveal.png')});
      await feedback.locator('summary').click();
      assert.equal(await feedback.locator('details').evaluate(el=>el.open),true);
      if(i!==2)assert.equal(await feedback.locator('.sf-practice-answer').isVisible(),true,tag+' answer visible on explicit reveal');
      assert.ok((await feedback.innerText()).includes(f.correctWhy),tag+' visible correct why');
      assert.equal(await verdict.locator('.evidence-button').isVisible(),true,tag+' original evidence navigation stays available');
      for(const e of f.evidence){
       const visible=(await page.locator('#paragraph-'+e.p).textContent()).includes(e.text);
       assert.equal((await feedback.locator('.sf-practice-quote p').allTextContents()).includes(e.text),visible,tag+' quote visibility');
      }
      assert.equal(await card(q).locator('.evidence-button').count(),1,tag+' original evidence control');
      await feedback.locator('summary').click();
      if(i!==2)assert.equal(await feedback.locator('.sf-practice-answer').isVisible(),false,tag+' disclosure collapses again');
     }
     if(lang==='en'&&level==='B2'){
      await card(qs[0]).scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(artifact,tag+'-desktop.png')});
      for(const [i,s]of ['wrong','unanswered','correct'].entries())
       await card(qs[i]).locator('.sf-practice').screenshot({path:path.join(artifact,tag+'-'+s+'-dark.png')});
     }
     await page.setViewportSize({width:390,height:844});
     await mobileChoiceLayout(page,tag+' 390px dark');
     await page.setViewportSize({width:320,height:844});
     await mobileChoiceLayout(page,tag+' 320px dark');
     if(lang==='en'&&level==='B2'){
      await card(qs[0]).scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(artifact,tag+'-320-dark.png')});
      await card(qs[0]).screenshot({path:path.join(artifact,tag+'-320-question-dark.png')});
     }
     await page.setViewportSize({width:390,height:844});
     await mobileChoiceLayout(page,tag+' restored 390px');
     if(lang==='en'&&level==='B2'){
      await page.locator('#theme').click();
      await mobileChoiceLayout(page,tag+' 390px light');
      await card(qs[0]).scrollIntoViewIfNeeded();await page.screenshot({path:path.join(artifact,tag+'-mobile-light.png')});
      for(const [i,s]of ['wrong','unanswered','correct'].entries())
       await card(qs[i]).locator('.sf-practice').screenshot({path:path.join(artifact,tag+'-'+s+'-light.png')});
     }
     const first=await page.locator('#result .first-try').textContent();
     assert.equal(await card(qs[0]).locator('.sf-practice-answer').isVisible(),false,tag+' genuine retry without visible solution');
     const retry=card(qs[0]).locator('.sf-practice-retry');
     assert.equal(await retry.innerText(),'Zkusit znovu');
     assert.equal(await card(qs[0]).locator('.evidence-button').isVisible(),false);
     await retry.click();
     assert.equal(await card(qs[0]).locator('input:checked').count(),0,tag+' clear wrong choice');
     assert.equal(await card(qs[0]).locator('.verdict').isVisible(),false);
     assert.equal(await card(qs[2]).locator('input:checked').inputValue(),String(qs[2].answer));
     assert.equal(await card(qs[2]).locator('.sf-practice[data-state="correct"]').isVisible(),true);
     assert.equal(await card(qs[0]).locator('input').first().evaluate(e=>e===document.activeElement),true,tag+' retry focus');
     await card(qs[0]).locator('input[type="radio"]').nth(qs[0].answer).check();
     await card(qs[0]).locator('.sf-practice').waitFor({state:'detached'});
     await page.locator('#check').click();
     await card(qs[0]).locator('.sf-practice[data-state="correct"]').waitFor();
     assert.equal(await page.locator('#result .first-try').textContent(),first,tag+' first attempt preserved');
     await clickSkill(page,1,tag+' unchecked other skill');
     assert.equal(await page.locator('#questions .sf-practice').count(),0,tag+' unchecked other skill');
     await page.locator('#checkAll').click();
     await page.locator('#questions .sf-practice').first().waitFor();
     await page.setViewportSize({width:320,height:844});
     await mobileWorkspaceLayout(page,tag+' 320px before navigation');
     for(let i=0;i<v.tabs.length;i++){
      await clickSkill(page,i,tag+' 320px checked '+v.tabs[i].id);
      await page.locator('#questions .sf-practice').first().waitFor();
      await mobileChoiceLayout(page,tag+' 320px checked '+v.tabs[i].id);
      if(v.tabs[i].id==='structure'){
       const gap=v.questions.find(q=>q.kind==='gap');
       if(gap){
        const panel=card(gap).locator('.sf-practice');
        const para=page.locator('#paragraph-'+v.gap.p);
        const hidden=async()=>{assert.equal((await para.textContent()).includes(v.gap.sentence),false,tag+' gap concealed');};
        const shown=async()=>{await page.waitForFunction(([p,s])=>document.getElementById('paragraph-'+p).textContent.includes(s),[v.gap.p,v.gap.sentence]);};
        assert.match(await panel.innerText(),/Vynechaná věta zůstává skrytá/i,tag+' gap policy explained');
        await hidden();assert.equal(await panel.locator('.sf-practice-answer').isVisible(),false);
        const other=v.questions.find(q=>q.tab==='structure'&&q.id!==gap.id);
        await card(other).locator('.evidence-button').click();await hidden();
        const firstGap=await page.locator('#result .first-try').textContent();
        await card(gap).locator('input[type="radio"]').nth((gap.answer+1)%gap.choices.length).check();
        await hidden();await page.locator('#check').click();await panel.waitFor();
        await hidden();assert.equal(await panel.locator('.sf-practice-answer').isVisible(),false);
        await panel.locator('summary').click();await shown();
        await page.waitForFunction(id=>document.querySelector('[data-question="'+id+'"] .sf-practice details')?.open===true,gap.id);
        assert.equal(await panel.locator('.sf-practice-answer').isVisible(),true);
        assert.ok((await panel.locator('.sf-practice-quote p').allTextContents()).some(t=>t.includes(v.gap.sentence)));
        await panel.locator('summary').click();await shown();
        assert.match(await panel.innerText(),/Řešení mezery je nyní v textu/);
        assert.doesNotMatch(await panel.innerText(),/Vynechaná věta zůstává skrytá/);
        await card(gap).locator('input[type="radio"]').nth(gap.answer).check();await hidden();
        await page.locator('#check').click();await shown();
        assert.equal(await page.locator('#result .first-try').textContent(),firstGap,tag+' gap first attempt immutable');
        await page.locator('#clear').click();await hidden();
       }
      }
     }
     await page.setViewportSize({width:390,height:844});
     await mobileWorkspaceLayout(page,tag+' 390px before navigation');
     await clickSkill(page,0,tag+' restored first skill');
     await card(qs[0]).locator('.sf-practice[data-state="correct"]').waitFor();
     await page.locator('#clear').click();
     assert.equal(await page.locator('#questions .sf-practice').count(),0,tag+' cleared');
     assert.deepEqual(traffic,[],tag+' post-ready traffic');
     assert.deepEqual(errors,[],tag+' page errors');assert.deepEqual(workers,[],tag+' workers');assert.deepEqual(sockets,[],tag+' sockets');
     evidence.push({tag,result:'PASS',widths:[320,390],checkedSkillLayouts:v.tabs.length,traffic,errors,workers,sockets});
    }finally{await context.close();}
   }
   assert.equal(evidence.length,24);
  }finally{fs.writeFileSync(path.join(artifact,name+'-matrix.json'),JSON.stringify(evidence,null,2));await browser.close();}
 });
 test('F6 '+name+' variant switching, invalid bank fallback and TEST isolation',{timeout:150000},async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:320,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.goto(practice('en','B2'),{waitUntil:'load'});await ready(page,'en','B2');
   await mobileChoiceLayout(page,name+' direct 320px initial');
   await page.locator('#check').click();await page.locator('.sf-practice').first().waitFor();
   await mobileChoiceLayout(page,name+' direct 320px checked');
   await page.setViewportSize({width:390,height:844});
   await page.locator('#language').selectOption('es');await ready(page,'es','B2');
   assert.equal(await page.locator('.sf-practice').count(),0);
   await page.locator('#check').click();await page.locator('.sf-practice').first().waitFor();
   await page.locator('#levels button[data-level="A1"]').click();await ready(page,'es','A1');
   assert.equal(await page.locator('.sf-practice').count(),0);
   // Corrupt just the selected fingerprint: the original practice UI must remain functional.
   const fp=bank.variants['fr/C2'].sourceFingerprint;
   await page.route('**/cteni/asteroids/index.html?*',async route=>{
    const response=await route.fetch(),body=await response.text();
    await route.fulfill({response,body:body.replace(fp,'0'.repeat(64))});
   });
   await page.goto(practice('fr','C2'),{waitUntil:'load'});await ready(page,'fr','C2','fallback');
   await page.locator('#check').click();
   await page.locator('.sf-practice-fallback').first().waitFor();
   assert.equal(await page.locator('.sf-practice').count(),0);
   assert.ok(await page.locator('.verdict:not([hidden]) .evidence-button').count());
   assert.equal(await page.locator('.verdict:not([hidden]) > div').first().isVisible(),true,'invalid bank retains ordinary visible answer');
   await page.locator('#skillTabs [data-skill="structure"]').click();
   await page.locator('#check').click();
   const badVariant=core.variantFromData(data,'fr','C2');
   const badGap=badVariant.questions.find(q=>q.kind==='gap');
   const gapPara=page.locator('#paragraph-'+badVariant.gap.p);
   const gapSentence=badGap.choices[badGap.answer];
   const fallback=page.locator('[data-question="'+badGap.id+'"] .gap-legacy-solution');
   assert.equal((await gapPara.textContent()).includes(gapSentence),false);
   assert.equal(await fallback.locator('div').isVisible(),false);
   await fallback.locator('summary').click();
   await page.waitForFunction(([p,s])=>document.getElementById('paragraph-'+p).textContent.includes(s),[badVariant.gap.p,gapSentence]);
   assert.equal(await fallback.locator('div').isVisible(),true);
   await page.reload({waitUntil:'load'});await ready(page,'fr','C2','fallback');
   assert.equal((await gapPara.textContent()).includes(gapSentence),true,'explicit disclosure survives reload');
   await page.unrouteAll();
   await page.goto(base+'self-check/reading/index.html?topic=rl-asteroids&lang=en&level=B2',{waitUntil:'load'});
   await page.locator('#workspace:not([hidden])').waitFor();
   assert.equal(await page.locator('.sf-practice').count(),0);
   await page.locator('#submitButton').click();
   await page.locator('#sfAccept').waitFor();
   assert.equal(await page.locator('#resultDetails').getAttribute('data-sf-phase'),'SUMMARY');
   assert.equal(await page.locator('#resultDetails article').count(),0);
   await page.locator('#sfAccept').click();await page.locator('#resultDetails .sf-card').first().waitFor();
   assert.equal(await page.locator('.sf-practice').count(),0);assert.deepEqual(errors,[]);
   await context.close();
  }finally{await browser.close();}
 });
}
