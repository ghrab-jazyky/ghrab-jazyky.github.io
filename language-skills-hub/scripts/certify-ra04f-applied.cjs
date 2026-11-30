#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const sha=x=>createHash('sha256').update(x).digest('hex');
const proposal=JSON.parse(read('docs/ra04f-c2/PROPOSAL.json'));
const {execFileSync}=require('node:child_process'),repo=path.dirname(root),applied=read('cteni/asteroids/index.html');
const source=execFileSync('git',['show',proposal.baseCommit+':language-skills-hub/cteni/asteroids/index.html'],{cwd:repo,maxBuffer:16000000}).toString('utf8');
const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">';
const copy=x=>JSON.parse(JSON.stringify(x));
(async()=>{
 assert.equal(sha(source),proposal.baseSourceSHA256);
 assert.equal(proposal.schema,'LSH_RA04F_C2_DEPTH_PROPOSAL_V1');
 assert.equal(proposal.status,'REVIEW_CANDIDATE_NOT_APPLIED');
 const original=core.parseReadingData(source),d=copy(original),oldBank=core.parseSmartFeedback(source),bank=copy(oldBank);
 const expected=new Set(JSON.parse(read('docs/ra04b-c2/ITEM_REVIEW.json')).items.filter(x=>x.decision==='UPGRADE_LATER').map(x=>x.id));
 assert.equal(expected.size,23);assert.equal(proposal.edits.length,23);
 for(const e of proposal.edits){
  assert.ok(expected.delete(e.id),e.id);assert.equal(e.level,'C2');
  const v=d[e.lang].C2,i=v.questions.findIndex(q=>q.id===e.id);
  assert.deepEqual(v.questions[i],e.before.question);
  assert.deepEqual(bank.variants[e.lang+'/C2'].questions[e.id],e.before.feedback);
  const q=e.after.question;
  assert.equal(q.id,e.id);assert.equal(q.kind,e.before.question.kind);assert.equal(q.tab,e.before.question.tab);
  assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);
  assert.notEqual(q.q,e.before.question.q);assert.equal(q.answer,e.after.feedback.correctIndex);
  assert.ok(q.evidence.length);for(const ev of q.evidence)assert.ok(v.paragraphs[ev.p].includes(ev.text),e.id);
  assert.ok(q.explanation.length>=45);v.questions[i]=copy(q);bank.variants[e.lang+'/C2'].questions[e.id]=copy(e.after.feedback);
 }
 assert.equal(expected.size,0);
 const fingerprints={};
 for(const lang of core.LANGUAGES){
  const v=core.variantFromData(d,lang,'C2'),counts=[0,0,0,0];
  for(const q of v.questions)counts[q.answer]++;
  assert.deepEqual(counts,proposal.tally[lang]);assert.equal(Math.max(...counts)-Math.min(...counts),1);
  const key=lang+'/C2';fingerprints[lang]=await core.smartFeedbackFingerprint('rl-asteroids',lang,'C2',v);
  bank.variants[key].sourceFingerprint=fingerprints[lang];
 }
 const at=source.indexOf(marker)+marker.length,end=source.indexOf('</script>',at);
 assert.ok(at>=marker.length&&end>at);
 const preview=(source.slice(0,at)+JSON.stringify(bank).replace(/</g,'\\u003c')+source.slice(end))
  .replace(/\bconst DATA=(\{[^\n]+\});/,()=> 'const DATA='+JSON.stringify(d)+';');
 const ids=new Set(proposal.edits.map(e=>e.id));let variants=0,questions=0,states=0,revised=0,samePrint=0;const changedPrint=[];
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const a=core.variantFromData(original,lang,level),b=core.variantFromData(d,lang,level);
  const old=await core.validateSmartFeedback(source,'rl-asteroids',lang,level,a);
  const fresh=await core.validateSmartFeedback(preview,'rl-asteroids',lang,level,b);
  assert.deepEqual({...a,questions:[]},{...b,questions:[]});variants++;
  for(const [i,q]of b.questions.entries()){
   const prev=a.questions[i];assert.equal(q.id,prev.id);
   if(ids.has(q.id)){assert.notDeepEqual(q,prev);revised++;}
   else{assert.deepEqual(q,prev);assert.deepEqual(fresh.questions[q.id],old.questions[q.id]);}
   questions++;
   for(const selection of [null,...q.choices.map((_,j)=>j)]){
    const detail=core.score(b,selection===null?{}:{[q.id]:selection}).details.find(d=>d.id===q.id);
    assert.equal(detail.correct,selection===q.answer);
    if(!detail.correct)assert.ok(core.resolveSmartFeedback(detail,fresh,b)?.tip);
    states++;
   }
  }
  assert.equal(core.score(b,Object.fromEntries(b.questions.map(q=>[q.id,q.answer]))).correct,b.questions.length);
  for(const mode of ['practice','test'])for(const format of ['text','all']){
   const same=JSON.stringify(print.printable(a,mode,format))===JSON.stringify(print.printable(b,mode,format));
   assert.equal(same,!(level==='C2'&&format==='all'));
   if(same)samePrint++;else changedPrint.push([lang,level,mode,format].join('/'));
  }
 }
 assert.deepEqual({variants,questions,states,revised,samePrint},{variants:24,questions:360,states:1689,revised:23,samePrint:88});
 assert.equal(sha(preview),'b2f1e441f0fab4d55909b1ebf606f56dc2ba3a6ae5040ad3656b46826c087bd1');
 assert.equal(applied,preview,'live candidate must equal the exact reviewed preview');
 assert.equal(JSON.parse(read('version.json')).contentHashes['rl-asteroids'],sha(applied));
 for(const p of ['self-check/session/attempt-core.js','self-check/session/session-ui.js','self-check/reading/reading.js','self-check/reading/reading-core.js','self-check/reading/reading-annotations.js','self-check/reading/reading-practice-annotations.js','scripts/smart-feedback-practice-runtime.js','self-check/reading/print-core.js','self-check/reading/print-page.js']){
  assert.equal(read(p),execFileSync('git',['show','e9aeeec712d26793af6fbd70285b6228e2dee5e2:language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000}).toString('utf8'),p);
 }
 // B02 is a narrowly authorized stylesheet/cache change, not a weakened content or runtime gate.
 const basePrint=p=>execFileSync('git',['show','e9aeeec712d26793af6fbd70285b6228e2dee5e2:language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000}).toString('utf8');
 const cssAnchor=" /* Dense but readable EN C1/C2 text-only sheets. Retain 11pt Georgia and",cssInsertion=" /* RA04F B02: recover space for the longer revised German C2 worksheet.\n    Keep the 11pt reading, 10.5pt exercises, line heights, 20pt answer spaces,\n    and three full reflection rules. Apply only to DE C2 full worksheets. */\n html[lang=\"de\"] .paper[data-level=\"C2\"][data-format=\"all\"] .exercise-question{margin-bottom:8pt}\n html[lang=\"de\"] .paper[data-level=\"C2\"][data-format=\"all\"] .exercise-options li{margin:2pt 0}\n html[lang=\"de\"] .paper[data-level=\"C2\"][data-format=\"all\"] .exercise-group{margin-bottom:12px}\n";
 const baseCss=basePrint('self-check/reading/print-page.css');
 assert.equal(baseCss.split(cssAnchor).length,2);
 assert.equal(read('self-check/reading/print-page.css'),baseCss.replace(cssAnchor,()=>cssInsertion+cssAnchor));
 const baseHtml=basePrint('self-check/reading/print-page.html');
 assert.equal(baseHtml.split('href="print-page.css?v=ra04e-lines-1"').length,2);
 assert.equal(read('self-check/reading/print-page.html'),baseHtml.replace('href="print-page.css?v=ra04e-lines-1"','href="print-page.css?v=ra04f-de-c2-1"'));
 console.log(JSON.stringify({status:'PASS: exact reviewed content applied; assessment runtime unchanged; only scoped DE C2 print spacing and CSS cache key changed',variants,questions,states,revised,samePrint,changedPrint,tally:proposal.tally,fingerprints,previewSHA256:sha(preview)},null,2));
})().catch(err=>{console.error(err);process.exitCode=1});
