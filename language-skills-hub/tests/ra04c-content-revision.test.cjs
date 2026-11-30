#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {test}=require('node:test');
const {createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const core=require('../self-check/reading/reading-core.js');
const attempts=require('../self-check/session/attempt-core.js');
const rev=require('../self-check/reading/reading-content-revision-core.js');
const {LEGACY,CURRENT}=rev;
const copy=x=>JSON.parse(JSON.stringify(x)),sha=s=>createHash('sha256').update(s).digest('hex');
const original=read('cteni/asteroids/index.html');
const proposal=JSON.parse(read('docs/ra04b-c2/PROPOSAL.json'));
const archive=rev.archiveFromProposal(proposal);
function preview(){
 assert.equal(sha(original),proposal.baseSourceSHA256);
 const data=core.parseReadingData(original),bank=core.parseSmartFeedback(original);
 const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">';
 const start=original.indexOf(marker)+marker.length,end=original.indexOf('</script>',start);
 for(const e of proposal.edits){
  const v=data[e.lang].C2,i=v.questions.findIndex(q=>q.id===e.id);
  assert.deepEqual(v.questions[i],e.before.question);
  assert.deepEqual(bank.variants[e.lang+'/C2'].questions[e.id],e.before.feedback);
  v.questions[i]=copy(e.after.question);
  bank.variants[e.lang+'/C2'].questions[e.id]=copy(e.after.feedback);
 }
 for(const lang of core.LANGUAGES)bank.variants[lang+'/C2'].sourceFingerprint=proposal.fingerprints[lang].after;
 const updated=(original.slice(0,start)+JSON.stringify(bank).replace(/</g,'\\u003c')+original.slice(end))
  .replace(/\bconst DATA=(\{[^\n]+\});/,()=> 'const DATA='+JSON.stringify(data)+';');
 assert.equal(sha(updated),proposal.previewSourceSHA256);
 return updated;
}
const revised=preview();
const resolve=(language,revision,overrides={})=>rev.resolveC2({core,html:revised,language,revision,archive,...overrides});
const state=(registry,snapshot)=>({
 registryState:registry===null?'missing':'readable',registry,
 snapshotState:snapshot===null?'missing':'readable',snapshot
});
test('new attempts, legacy registrations and snapshots, and consistent explicit pins',()=>{
 for(const [registry,snapshot,want] of [
  [null,null,CURRENT],[{},null,LEGACY],[null,{},LEGACY],[{},{},LEGACY],
  [{contentRevision:LEGACY},{},LEGACY],[{},{contentRevision:LEGACY},LEGACY],
  [{contentRevision:CURRENT},null,CURRENT],
  [{contentRevision:CURRENT},{contentRevision:CURRENT},CURRENT],
  [null,{contentRevision:CURRENT},CURRENT]
 ])assert.equal(rev.selectTimedRevision(state(registry,snapshot)),want);
});
test('unknown, contradictory or unreadable revision state fails closed',()=>{
 for(const [registry,snapshot] of [
  [{contentRevision:null},null],[null,{contentRevision:'v99'}],
  [{contentRevision:CURRENT},{}],[{},{contentRevision:CURRENT}],
  [{contentRevision:CURRENT},{contentRevision:LEGACY}]
 ])assert.throws(()=>rev.selectTimedRevision(state(registry,snapshot)));
 for(const key of ['registryState','snapshotState'])for(const status of ['unreadable','unavailable'])
  assert.throws(()=>rev.selectTimedRevision({...state(null,null),[key]:status}));
 const old={session:'existing',limitMinutes:20,consumed:false};
 const pinned=rev.pinRecord(old,LEGACY);
 assert.deepEqual(old,{session:'existing',limitMinutes:20,consumed:false});
 assert.deepEqual(pinned,{...old,contentRevision:LEGACY});
 assert.throws(()=>rev.pinRecord(pinned,CURRENT),/immutable/);
 assert.throws(()=>rev.pinRecord(old,'v99'));
});
test('pin copies preserve R30 fields and a ready legacy registration',()=>{
 const registry={session:'123456789012345678901234',variant:'rl-asteroids|en|C2',limitMinutes:20,consumed:false};
 const snapshot={kind:attempts.KIND,phase:'submitted',startedAt:1700000000000,deadlineAt:1700001200000,submittedAt:1700000300000,answers:{x:1},incidents:[{kind:'reload',at:1700000010000}],reviewMarks:[1]};
 assert.equal(rev.selectTimedRevision(state(registry,null)),LEGACY);
 const r=rev.pinRecord(registry,LEGACY),s=rev.pinRecord(snapshot,LEGACY);
 assert.equal(rev.selectTimedRevision(state(r,s)),LEGACY);
 assert.deepEqual({...r,contentRevision:undefined},{...registry,contentRevision:undefined});
 assert.deepEqual({...s,contentRevision:undefined},{...snapshot,contentRevision:undefined});
 assert.equal(Object.hasOwn(registry,'contentRevision'),false);
 assert.equal(Object.hasOwn(snapshot,'contentRevision'),false);
 assert.throws(()=>rev.selectTimedRevision({...state(null,null),registry:{}}));
});
for(const language of core.LANGUAGES){
 test(language+' C2: actual historical variant and Smart Feedback restored exactly',async()=>{
  const old=core.variantFromData(core.parseReadingData(original),language,'C2');
  const oldBank=await core.validateSmartFeedback(original,'rl-asteroids',language,'C2',old);
  const latest=await resolve(language,CURRENT),historical=await resolve(language,LEGACY);
  assert.deepEqual(historical.variant,old);
  assert.deepEqual(historical.bank,oldBank);
  assert.deepEqual(latest.variant,core.variantFromData(core.parseReadingData(revised),language,'C2'));
  assert.notDeepEqual(latest.variant,old);
  assert.deepEqual(latest.variant.paragraphs,old.paragraphs);
  assert.deepEqual(latest.variant.questions.map(q=>[q.id,q.answer]),old.questions.map(q=>[q.id,q.answer]));
 });
 test(language+' C2: 9 old timed snapshots retain deadline, answers, score and labels',async()=>{
  const old=core.variantFromData(core.parseReadingData(original),language,'C2');
  const historical=await resolve(language,LEGACY),latest=await resolve(language,CURRENT);
  const target=old.questions.find(q=>q.id===language+'-c2-structure-1');
  const wrong=(target.answer+1)%target.choices.length;
  for(const phase of ['running','interrupted','submitted'])for(const selection of ['wrong','blank','correct']){
   const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
   let now=1700000000000;
   const config={skill:'reading',topic:'rl-asteroids',lang:language,level:'C2',attempt:'legacytest-abcdef',limitMinutes:20,storage,now:()=>now};
   const first=attempts.open(config);first.start();
   const answers=selection==='blank'?{}:{[target.id]:selection==='wrong'?wrong:target.answer};
   first.saveAnswers(answers);now+=60000;
   if(phase==='interrupted')first.interrupt('reload');
   if(phase==='submitted')first.finish();
   const raw=map.get(first.id),saved=JSON.parse(raw);
   const registry={session:'abcdef',limitMinutes:20,consumed:false};
   assert.equal(rev.selectTimedRevision(state(registry,saved)),LEGACY);
   const opened=attempts.open(config);
   const restored=opened.status();
   assert.equal(restored.phase,phase);assert.equal(restored.deadlineAt,1700001200000);
   assert.deepEqual(restored.answers,answers);
   assert.deepEqual(core.score(historical.variant,restored.answers),core.score(old,answers));
   assert.equal(core.score(latest.variant,answers).correct,core.score(old,answers).correct);
   const detail=core.score(historical.variant,answers).details.find(q=>q.id===target.id);
   if(selection==='wrong'){
    assert.equal(detail.selectedAnswer,target.choices[wrong]);
    assert.notEqual(core.score(latest.variant,answers).details.find(q=>q.id===target.id).selectedAnswer,detail.selectedAnswer);
   }
   assert.equal(map.get(first.id),raw,'revision preflight must not rewrite a stored attempt');
  }
 });
}
test('stale source, tampered historical item, unknown version and corrupt bank are rejected',async()=>{
 await assert.rejects(()=>resolve('en',CURRENT,{html:original}),/Unexpected current C2 fingerprint/);
 await assert.rejects(()=>resolve('en','v99'));
 const changed=copy(archive);changed.languages.en.items[0].question.choices[0]+=' Changed';
 await assert.rejects(()=>resolve('en',LEGACY,{archive:changed}),/fingerprint mismatch/);
 const missing=copy(archive);missing.languages.en.items.pop();
 await assert.rejects(()=>resolve('en',LEGACY,{archive:missing}));
 const corrupted=copy(archive);corrupted.languages.en.items[0].feedback.correctIndex=99;
 await assert.rejects(()=>resolve('en',LEGACY,{archive:corrupted}),/Invalid feedback/);
});
