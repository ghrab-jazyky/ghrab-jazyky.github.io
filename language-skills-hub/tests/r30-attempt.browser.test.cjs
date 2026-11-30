#!/usr/bin/env node
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base='http://127.0.0.1:8765/language-skills-hub/';
for(const [engineName,engine] of [['chromium',chromium],['webkit',webkit]]){
 test('R30 '+engineName+' Reading timed attempt restores answers, pauses and resumes, then persists submitted result',async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844}});
   const page=await context.newPage(),errors=[],writes=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.method())});
   page.on('dialog',d=>d.accept());
   const url=new URL('self-check/reading/index.html?topic=rl-asteroids&lang=en&level=B1&timer=5&attempt=classabc1234',base);
   assert.equal((await page.goto(url.href)).status(),200);
   await page.waitForSelector('#sessionIntro:not([hidden])');
   assert.equal(await page.locator('#workspace').isHidden(),true);
   assert.equal(await page.locator('#results').isHidden(),true);
   await page.locator('#sessionStart').click();
   await page.locator('#workspace:not([hidden])').waitFor();
   assert.match(await page.locator('#timeRemaining').textContent(),/Time remaining: 0[45]:/);
   await page.locator('fieldset.question').first().locator('input').first().check();
   assert.match(page.url(),/#lsh_session=[a-f0-9]{24}$/);
   const other=await context.newPage();
   await other.goto(url.href);
   // R64: one attempt per device – the same QR opened again returns to the SAME attempt, locked.
   await other.locator('#sessionLock:not([hidden])').waitFor();
   assert.equal(other.url(),page.url(),'Reopening the class QR must not create a second attempt on this device');
   assert.equal(await other.locator('#sessionStart').isVisible(),false);
   await other.close();
   await page.reload();
   await page.locator('#sessionLock:not([hidden])').waitFor();
   for(const c of ['tl','tr','bl','br'])await page.locator('.lsh-corner-'+c).click();
   await page.locator('#sessionLock').waitFor({state:'hidden'});
   await page.locator('#workspace:not([hidden])').waitFor();
   assert.equal(await page.locator('fieldset.question').first().locator('input').first().isChecked(),true);
   assert.equal(await page.locator('#sessionIntro').isHidden(),true);
   await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document,'hidden',{configurable:true,value:false});
   });
   await page.locator('#sessionLock:not([hidden])').waitFor();
   assert.equal(await page.locator('#workspace').getAttribute('inert'),'');
   for(const c of ['tl','tr','bl','br'])await page.locator('.lsh-corner-'+c).click();
   await page.locator('#sessionLock').waitFor({state:'hidden'});
   assert.equal(await page.locator('#workspace').getAttribute('inert'),null);
   await page.locator('#submitButton').click();
   await page.locator('#results:not([hidden])').waitFor();
   assert.match((await page.locator('#gradeProposal .grade-number').textContent()).trim(),/^[1-5]$/);
   await page.reload();
   await page.locator('#results:not([hidden])').waitFor();
   assert.equal(await page.locator('#submitButton').isDisabled(),true);
   await page.locator('#sessionErase').click();
   assert.equal(await page.locator('#results').isHidden(),true);
   assert.match(await page.locator('#timeRemaining').textContent(),/Local answers erased/);
   await page.reload();
   // R64: an erased submitted attempt stays consumed; no second attempt on this device.
   await page.locator('#sessionBlocked').waitFor();
   assert.equal(await page.locator('#sessionStart').count(),0);
   assert.equal(await page.locator('#workspace').isHidden(),true);
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   await context.close();
  }finally{await browser.close()}
 });
 test('R30 '+engineName+' Listening teacher link includes timer and factual cloze survives reload',async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844}});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('dialog',d=>d.accept());
   const url=new URL('self-check/listening/teacher.html?topic=ll-harrison-ford&level=B1',base);
   assert.equal((await page.goto(url.href)).status(),200);
   assert.equal(await page.locator('#qrMount svg').count(),0,'No QR before publication');
   await page.locator('#timerMinutes').fill('5');
    await page.locator('#confirmTest:enabled').click();
    await page.locator('#qrMount svg').waitFor();
   const student=await page.locator('#studentUrl').inputValue();
   assert.match(student,/timer=5/);
   assert.match(student,/attempt=class/);
   await page.goto(student);
   await page.locator('#sessionIntro:not([hidden])').waitFor();
   await page.locator('#sessionStart').click();
   await page.locator('#workspace:not([hidden])').waitFor();
   await page.locator('fieldset.question').first().locator('input').first().check();
   await page.locator('#cloze-0').fill('fifteen');
   await page.reload();
   await page.locator('#sessionLock:not([hidden])').waitFor();
   for(const c of ['tl','tr','bl','br'])await page.locator('.lsh-corner-'+c).click();
   await page.locator('#sessionLock').waitFor({state:'hidden'});
   await page.locator('#workspace:not([hidden])').waitFor();
   assert.equal(await page.locator('fieldset.question').first().locator('input').first().isChecked(),true);
   assert.equal(await page.locator('#cloze-0').inputValue(),'fifteen');
   if(await page.locator('#sessionLock').isVisible()){
    for(const c of ['tl','tr','bl','br'])await page.locator('.lsh-corner-'+c).click();
    await page.locator('#sessionLock').waitFor({state:'hidden'});
   }
   await page.locator('#submitButton').click();
   await page.locator('#results:not([hidden])').waitFor();
   assert.match((await page.locator('#gradeProposal .grade-number').textContent()).trim(),/^[1-5]$/);
   assert.equal(await page.locator('#manualGrade').count(),0);
   assert.deepEqual(errors,[]);
   await context.close();
  }finally{await browser.close()}
 });
 test('R30 '+engineName+' expired Reading timer auto-submits without opening any confirm dialog',async()=>{
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport:{width:390,height:844}});
   const page=await context.newPage(),errors=[];
   await page.clock.install();
   page.on('pageerror',e=>errors.push(e.message));
   page.on('dialog',d=>{errors.push('Unexpected dialog: '+d.message());d.accept()});
   const url=new URL('self-check/reading/index.html?topic=rl-asteroids&lang=en&level=B1&timer=5&attempt=class-expired',base);
   assert.equal((await page.goto(url.href)).status(),200);
   await page.locator('#sessionIntro:not([hidden])').waitFor();
   await page.locator('#sessionStart').click();
   await page.locator('#workspace:not([hidden])').waitFor();
   await page.locator('fieldset.question').first().locator('input').first().check();
   // Playwright's clock must be installed before page scripts: the attempt
   // engine captures Date.now when initialized. Jumping ahead fires the due
   // timer once and models a suspended device returning after the deadline.
   await page.clock.fastForward(6*60*1000);
   await page.locator('#results:not([hidden])').waitFor({timeout:9000});
   assert.equal(await page.locator('#sessionLock').isHidden(),true);
   await page.reload();
   await page.locator('#results:not([hidden])').waitFor({timeout:12000});
   assert.equal(await page.locator('#submitButton').isDisabled(),true);
   assert.equal(await page.locator('#sessionIntro').isHidden(),true);
   assert.deepEqual(errors,[]);
   await context.close();
  }finally{await browser.close()}
 });
}


// RA-02: advance only Date.now inside a single browser task, reproducing F01
// without letting the interval dispatch between the late edit and deadline.
const ra02Fs=require('node:fs'),ra02Path=require('node:path');
const ra02Root=ra02Path.resolve(__dirname,'..');
const ra02Reading=require('../self-check/reading/reading-core.js');
const ra02Listening=require('../self-check/listening/listening-core.js');
function ra02Expected(skill,topic,accepted){
 const html=ra02Fs.readFileSync(ra02Path.join(ra02Root,skill==='reading'?'cteni/asteroids/index.html':'poslech/'+(topic==='ll-sad'?'sad':'harrison-ford')+'/index.html'),'utf8');
 if(skill==='reading'){
  const v=ra02Reading.variantFromData(ra02Reading.parseReadingData(html),'en','B1');
  const r=ra02Reading.score(v,accepted.answers);
  return {earned:r.points,max:r.maxPoints};
 }
 const v=ra02Listening.variant(ra02Listening.extractJson(html,'DATA'),'B1');
 const r=ra02Listening.assessAuto(v,accepted,topic,'B1');
 return {earned:r.objectiveCorrect,max:r.objectiveMax};
}
function ra02Csv(content){
 const rows=content.replace(/^\uFEFF/,'').trimEnd().split('\r\n').map(row=>row.slice(1,-1).split('","'));
 const index=rows[0].indexOf('exported_utc');assert.ok(index>=0);
 return rows.map((row,i)=>i===0?row:row.map((v,j)=>j===index?'EXPORT_TIMESTAMP':v));
}
async function ra02Results(page){
 const screen=await page.evaluate(()=>({
  score:document.querySelector('#scoreSummary').textContent,
  grade:document.querySelector('#gradeProposal').textContent
 }));
 await page.evaluate(()=>{
  const api=window.LSHPdfReport;
  window.LSHPdfReport={...api,copy:async report=>{window.ra02Report=report}};
 });
 await page.locator('#exportCopy').click();
 const value=await page.evaluate(()=>window.ra02Report);
 assert.ok(value&&value.questions.length,'complete report model missing');
 const pending=page.waitForEvent('download');await page.locator('#exportResult').click();
 const csv=ra02Csv(ra02Fs.readFileSync(await (await pending).path(),'utf8'));
 return {screen,summary:value.summary,questions:value.questions,reflection:value.reflection,csv};
}
for(const [engineName,engine] of [['chromium',chromium],['webkit',webkit]]){
 for(const [skill,topic,types,mode] of [
  ['reading','rl-asteroids',['reflection'],'auto'],
  ['listening','ll-harrison-ford',['checkbox','sequence','cloze'],'auto'],
  ['listening','ll-sad',['matching'],'auto'],
  ['reading','rl-asteroids',['reflection'],'manual'],
  ['listening','ll-harrison-ford',['checkbox','sequence','cloze'],'manual'],
  ['reading','rl-asteroids',['reflection'],'locked']
 ]){
  test('RA02 '+engineName+' '+topic+' '+mode+' deadline integrity',{timeout:90000},async()=>{
   const browser=await engine.launch({headless:true});
   try{
    const context=await browser.newContext({viewport:{width:1200,height:900},acceptDownloads:true,reducedMotion:'reduce'});
    const page=await context.newPage(),errors=[];
    await page.addInitScript(()=>{
     const realNow=Date.now.bind(Date);
     Date.now=()=>Number.isSafeInteger(window.ra02Now)?window.ra02Now:realNow();
    });
    page.on('pageerror',e=>errors.push(e.message));
    page.on('dialog',d=>{errors.push('Unexpected dialog: '+d.message());d.accept()});
    const url=new URL('self-check/'+skill+'/'+(skill==='reading'?'index.html':'student.html')+'?topic='+topic+'&lang=en&level=B1&timer=5&attempt=ra02deadline',base);
    assert.equal((await page.goto(url.href)).status(),200);
    await page.locator('#sessionIntro:not([hidden])').waitFor();
    await page.locator('#sessionStart').click();
    await page.locator('#workspace:not([hidden])').waitFor();
    await page.locator('#sessionLock').waitFor({state:'hidden'});
    const evidence=await page.evaluate(({skill,types,mode})=>{
     const root=document.querySelector(skill==='reading'?'#questionList':'#taskList');
     const radio=root.querySelector('input[type=radio]');
     const radios=[...root.querySelectorAll('input[type=radio]')].filter(x=>x.name===radio.name);
     const blank=[...root.querySelectorAll('input[type=radio]')].find(x=>x.name!==radio.name);
     const emit=(el,type)=>el.dispatchEvent(new Event(type,{bubbles:true}));
     const key=Object.keys(localStorage).find(k=>k.startsWith('lsh:local-attempt:r30:'));
     const snapshot=()=>JSON.parse(localStorage.getItem(key));
     const deadline=snapshot().deadlineAt;
     function mutate(late){
      const selected=radios[late?1:0];selected.checked=true;emit(selected,'change');
      if(types.includes('reflection')){
       const input=document.querySelector('#reflection');input.value=late?'late reflection':'accepted reflection';emit(input,'input');
      }
      if(types.includes('checkbox')){
       const box=root.querySelector('input[type=checkbox]');if(!box)throw Error('Missing checkbox');box.checked=!late;emit(box,'change');
      }
      for(const [type,prefix] of [['sequence','seq-'],['matching','matching-']]){
       if(!types.includes(type))continue;
       const select=document.getElementById(prefix+'0');if(!select)throw Error('Missing '+type);
       select.selectedIndex=late?2:1;emit(select,'change');
      }
      if(types.includes('cloze')){
       const input=document.getElementById('cloze-0');if(!input)throw Error('Missing cloze');
       input.value=late?'late fact':'accepted fact';emit(input,'input');
      }
      if(late&&blank){blank.checked=true;emit(blank,'change');}
     }
     function controls(){
      return {first:radios[0].checked,second:radios[1].checked,blank:blank?.checked,
       reflection:document.getElementById('reflection')?.value,
       checkbox:root.querySelector('input[type=checkbox]')?.checked,
       sequence:document.getElementById('seq-0')?.selectedIndex,
       matching:document.getElementById('matching-0')?.selectedIndex,
       cloze:document.getElementById('cloze-0')?.value};
     }
     window.ra02Now=deadline-1;mutate(false);
     const accepted=snapshot(),acceptedControls=controls();
     let lockedRejected=false;
     if(mode==='locked'){
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      Object.defineProperty(document,'hidden',{configurable:true,value:false});
      mutate(true);
      lockedRejected=snapshot().phase==='interrupted'&&JSON.stringify(snapshot().answers)===JSON.stringify(accepted.answers);
     }
     if(mode==='manual'){
      window.confirm=()=>{window.ra02Now=deadline;mutate(true);return true;};
      document.getElementById('submitButton').click();
     }else{
      window.ra02Now=deadline;mutate(true);
     }
     return {accepted,after:snapshot(),acceptedControls,afterControls:controls(),lockedRejected};
    },{skill,types,mode});
    assert.equal(evidence.accepted.phase,'running');
    assert.equal(evidence.acceptedControls.first,true);
    assert.equal(evidence.acceptedControls.second,false);
    assert.equal(evidence.acceptedControls.blank,false);
    if(skill==='reading'){
     assert.equal(Object.keys(evidence.accepted.answers.answers).length,1);
     assert.equal(evidence.accepted.answers.reflection,'accepted reflection');
    }else{
     assert.equal(evidence.accepted.answers.gist[0],0);
     if(types.includes('checkbox'))assert.deepEqual(evidence.accepted.answers.gist[1],[0]);
     if(types.includes('sequence'))assert.ok(Number.isInteger(evidence.accepted.answers.sequence[0]));
     if(types.includes('matching'))assert.ok(Number.isInteger(evidence.accepted.answers.matching[0]));
     if(types.includes('cloze'))assert.equal(evidence.accepted.answers.cloze[0],'accepted fact');
    }
    assert.deepEqual(evidence.after.answers,evidence.accepted.answers);
    assert.deepEqual(evidence.afterControls,evidence.acceptedControls,'late DOM edits must roll back, including blank controls');
    if(mode==='locked')assert.equal(evidence.lockedRejected,true);
    await page.locator('#results:not([hidden])').waitFor({timeout:15000});
    const final=await page.evaluate(()=>{
     const key=Object.keys(localStorage).find(k=>k.startsWith('lsh:local-attempt:r30:'));
     return JSON.parse(localStorage.getItem(key));
    });
    assert.equal(final.phase,'submitted');assert.deepEqual(final.answers,evidence.accepted.answers);
    assert.equal(final.deadlineAt,evidence.accepted.deadlineAt);
    const before=await ra02Results(page);
    const expected=ra02Expected(skill,topic,evidence.accepted.answers);
    assert.equal(before.summary.earned,expected.earned);assert.equal(before.summary.max,expected.max);
    if(skill==='reading')assert.equal(before.reflection,'accepted reflection');
    await page.reload();await page.locator('#results:not([hidden])').waitFor();
    assert.deepEqual(await ra02Results(page),before,'score, complete PDF/copy model and detailed CSV must match after reload');
    assert.deepEqual(errors,[]);
    await context.close();
   }finally{await browser.close()}
  });
 }
}
