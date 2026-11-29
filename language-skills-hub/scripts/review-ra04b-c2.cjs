#!/usr/bin/env node
'use strict';
// Review-only preview. Never overwrites application files or PDF assets.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),copy=x=>JSON.parse(JSON.stringify(x));
const sha=s=>createHash('sha256').update(s).digest('hex');
const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">';
const serialize=x=>JSON.stringify(x).replace(/</g,'\\u003c');
async function buildPreview(source,proposal){
 assert.equal(proposal.schema,'LSH_RA04B_C2_REVIEW_PROPOSAL_V1');
 assert.equal(proposal.status,'REVIEW_CANDIDATE_NOT_APPLIED');
 assert.equal(sha(source),proposal.baseSourceSHA256,'Wrong source revision');
 const original=core.parseReadingData(source),originalBank=core.parseSmartFeedback(source),data=copy(original),bank=copy(originalBank);
 const match=source.match(/\bconst DATA=(\{[^\n]+\});/);
 assert.equal(JSON.stringify(original),match[1]);
 assert.equal(source.split(marker).length,2);
 const start=source.indexOf(marker)+marker.length,end=source.indexOf('</script>',start),raw=source.slice(start,end);
 assert.equal(raw,serialize(originalBank));
 assert.equal(proposal.edits.length,8);
 const edited=new Set();
 for(const e of proposal.edits){
  assert.equal(e.level,'C2');assert.ok(core.LANGUAGES.includes(e.lang));
  assert.ok([e.lang+'-c2-structure-1',e.lang+'-c2-structure-2'].includes(e.id));
  assert.ok(!edited.has(e.id));edited.add(e.id);
  const v=data[e.lang].C2,i=v.questions.findIndex(q=>q.id===e.id);
  assert.ok(i>=0);assert.deepEqual(v.questions[i],e.before.question);
  assert.deepEqual(bank.variants[e.lang+'/C2'].questions[e.id],e.before.feedback);
  const q=e.after.question;
  assert.equal(q.id,e.id);assert.equal(q.answer,e.before.question.answer);
  assert.equal(q.tab,'structure');assert.equal(q.choices.length,e.before.question.choices.length);
  assert.equal(q.q,e.before.question.q);assert.equal(q.kind,e.before.question.kind);
  if(q.kind==='gap')assert.equal(q.choices[q.answer],v.gap.sentence);
  v.questions[i]=copy(q);bank.variants[e.lang+'/C2'].questions[e.id]=copy(e.after.feedback);
 }
 for(const lang of core.LANGUAGES){
  const key=lang+'/C2',f=proposal.fingerprints[lang];
  assert.equal(originalBank.variants[key].sourceFingerprint,f.before);
  const actual=await core.smartFeedbackFingerprint('rl-asteroids',lang,'C2',core.variantFromData(data,lang,'C2'));
  assert.equal(actual,f.after);bank.variants[key].sourceFingerprint=actual;
 }
 const preview=source.replace(match[0],'const DATA='+JSON.stringify(data)+';').replace(raw,serialize(bank));
 assert.equal(sha(preview),proposal.previewSourceSHA256);
 const result={variants:0,questions:0,states:0,changedItems:0,pdfChanged:[],pdfUnchanged:0,unchangedReadingTexts:0,unchangedCorrectIndices:0};
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const before=core.variantFromData(original,lang,level),after=core.variantFromData(data,lang,level);
  const old=await core.validateSmartFeedback(source,'rl-asteroids',lang,level,before);
  const fresh=await core.validateSmartFeedback(preview,'rl-asteroids',lang,level,after);
  assert.deepEqual(before.paragraphs,after.paragraphs);assert.deepEqual(before.gap,after.gap);assert.deepEqual(before.tabs,after.tabs);
  result.unchangedReadingTexts++;result.variants++;
  const keys=Object.fromEntries(after.questions.map(q=>[q.id,q.answer]));
  assert.equal(core.score(after,keys).correct,after.questions.length);
  assert.equal(core.score(after,{}).correct,0);
  for(const [i,q] of after.questions.entries()){
   const q0=before.questions[i];result.questions++;
   assert.equal(q.id,q0.id);assert.equal(q.answer,q0.answer);assert.equal(q.choices.length,q0.choices.length);
   result.unchangedCorrectIndices++;
   if(edited.has(q.id)){assert.notDeepEqual(q,q0);result.changedItems++;}
   else{assert.deepEqual(q,q0);assert.deepEqual(fresh.questions[q.id],old.questions[q.id]);}
   for(let j=0;j<q.choices.length;j++){
    const scored=core.score(after,{[q.id]:j}).details.find(d=>d.id===q.id);
    assert.equal(scored.correct,j===q.answer);
    if(!scored.correct)assert.ok(core.resolveSmartFeedback(scored,fresh,after)?.tip);
    result.states++;
   }
   const blank=core.score(after,{}).details.find(d=>d.id===q.id);
   assert.ok(core.resolveSmartFeedback(blank,fresh,after)?.tip);result.states++;
  }
  for(const mode of ['practice','test'])for(const format of ['text','all']){
   const same=JSON.stringify(print.printable(before,mode,format))===JSON.stringify(print.printable(after,mode,format));
   assert.equal(!same,level==='C2'&&format==='all');
   if(same)result.pdfUnchanged++;else result.pdfChanged.push([lang,level,mode,format].join('/'));
  }
 }
 assert.deepEqual(result,proposal.impact);
 // Exact reversal prevents accidental changes to unrelated content.
 for(const e of proposal.edits){
  const v=data[e.lang].C2,i=v.questions.findIndex(q=>q.id===e.id);
  v.questions[i]=copy(e.before.question);bank.variants[e.lang+'/C2'].questions[e.id]=copy(e.before.feedback);
 }
 for(const lang of core.LANGUAGES)bank.variants[lang+'/C2'].sourceFingerprint=proposal.fingerprints[lang].before;
 assert.deepEqual(data,original);assert.deepEqual(bank,originalBank);
 return {preview,result};
}
function verifyLedger(source,ledger,proposal){
 const data=core.parseReadingData(source);
 const items=core.LANGUAGES.flatMap(l=>data[l].C2.questions.map(q=>({lang:l,q})));
 assert.equal(ledger.baseCommit,proposal.baseCommit);assert.equal(items.length,84);assert.equal(ledger.items.length,84);
 const ids=new Set(),counts={};
 for(const row of ledger.items){
  assert.ok(!ids.has(row.id));ids.add(row.id);
  const found=items.find(e=>e.q.id===row.id);
  assert.ok(found);assert.equal(row.language,found.lang);assert.equal(row.level,'C2');
  assert.equal(row.skill,found.q.tab);assert.equal(row.correctIndex,found.q.answer);
  assert.ok(row.rationale.length>50);counts[row.decision]=(counts[row.decision]||0)+1;
 }
 assert.deepEqual(counts,ledger.counts);
 assert.deepEqual([...ledger.items.filter(x=>x.decision==='REVISED_PROPOSAL').map(x=>x.id)].sort(),proposal.edits.map(e=>e.id).sort());
}
// Executable acceptance specification only; not connected to the live card.
function revealGap({checked,selection,key,explicitReveal}){
 return checked===true&&(selection===key||explicitReveal===true);
}
function verifyGapPolicy(source){
 let variants=0,cases=0;
 const data=core.parseReadingData(source);
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=core.variantFromData(data,lang,level);
  if(!v.gap)continue;
  const q=v.questions.find(q=>q.kind==='gap'),wrong=(q.answer+1)%q.choices.length;
  assert.equal(q.choices[q.answer],v.gap.sentence);
  const scenarios=[
   [false,null,false,false],[false,q.answer,false,false],[false,wrong,true,false],
   [true,null,false,false],[true,wrong,false,false],[true,q.answer,false,true],
   [true,null,true,true],[true,wrong,true,true],
   // Change/clear/reset must invalidate both checked status and disclosure.
   [false,null,false,false],[false,wrong,false,false]
  ];
  for(const [checked,selection,explicitReveal,expected] of scenarios){
   assert.equal(revealGap({checked,selection,key:q.answer,explicitReveal}),expected);cases++;
  }
  variants++;
 }
 assert.equal(variants,16);assert.equal(cases,160);return {variants,cases};
}
(async()=>{
 const source=read('cteni/asteroids/index.html'),proposal=JSON.parse(read('docs/ra04b-c2/PROPOSAL.json')),ledger=JSON.parse(read('docs/ra04b-c2/ITEM_REVIEW.json'));
 verifyLedger(source,ledger,proposal);
 const {result}=await buildPreview(source,proposal);
 await assert.rejects(()=>buildPreview(source+'\n',proposal),/Wrong source revision/);
 const bad=copy(proposal);bad.edits[0].after.question.answer=(bad.edits[0].after.question.answer+1)%4;
 await assert.rejects(()=>buildPreview(source,bad));
 const policy=verifyGapPolicy(source);
 console.log(JSON.stringify({status:'PASS: review-only preview; no application files written',reviewedItems:ledger.items.length,decisions:ledger.counts,...result,gapPolicySpecification:policy},null,2));
})().catch(err=>{console.error(err);process.exitCode=1});
