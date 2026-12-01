#!/usr/bin/env node
'use strict';
// Review-only compiler. Never edit tracked runtime, source, manifest or PDF.
// Each independently reasoned edit is anchored to the immutable RA09 source.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),lint=require('./ra10-semantic-audit.cjs'),core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=b=>createHash('sha256').update(b).digest('hex'),clone=x=>JSON.parse(JSON.stringify(x));
const sourcePath='cteni/asteroids/index.html',marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">';
const ledgerDir='docs/ra10c';
function reconstruct(source,data,bank){
 assert.equal(source.split(marker).length,2);
 const start=source.indexOf(marker)+marker.length,end=source.indexOf('</script>',start);
 assert.ok(end>start);
 const re=/\bconst DATA=(\{[^\n]+\});/g;
 assert.equal([...source.matchAll(re)].length,1);
 return (source.slice(0,start)+JSON.stringify(bank).replace(/</g,'\\u003c')+source.slice(end)).replace(re,()=> 'const DATA='+JSON.stringify(data)+';');
}
async function compile(){
 const source=lint.historical(),current=read(sourcePath);
 assert.equal(sha(current),lint.BASE_SHA,'review-only source must be unchanged');
 assert.equal(source,current);
 const version=JSON.parse(read('version.json'));
 assert.equal(version.contentHashes['rl-asteroids'],lint.BASE_SHA);
 const oldData=core.parseReadingData(source),oldBank=core.parseSmartFeedback(source),data=clone(oldData),bank=clone(oldBank),changed=new Map(),ledgerSummaries=[];
 const files=fs.readdirSync(path.join(root,ledgerDir)).filter(f=>/^PROPOSAL_[A-Z0-9_]+\.json$/.test(f)).sort();
 assert.ok(files.length,'No reviewed editorial proposals');
 for(const file of files){
  const l=JSON.parse(read(ledgerDir+'/'+file));
  assert.equal(l.schema,'LSH_RA10C_EDITORIAL_LEDGER_V1');assert.equal(l.status,'REVIEW_CANDIDATE_NOT_APPLIED');
  assert.equal(l.baseCommit,lint.BASE);assert.equal(l.baseSourceSHA256,lint.BASE_SHA);
  assert.ok(Array.isArray(l.edits)&&l.edits.length>0);
  ledgerSummaries.push({file,scope:l.scope,edits:l.edits.length});
  for(const e of l.edits){
   assert.ok(!changed.has(e.id),'Duplicate reviewed item '+e.id);changed.set(e.id,e);
   assert.ok(core.LANGUAGES.includes(e.lang)&&core.LEVELS.includes(e.level));
   assert.ok(typeof e.reason==='string'&&e.reason.trim().length>=20);
   assert.equal(e.review,'DESK_REVIEWED_SEMANTIC_PARAPHRASE');
   const v=data[e.lang][e.level],f=bank.variants[e.lang+'/'+e.level].questions,i=v.questions.findIndex(q=>q.id===e.id);
   assert.ok(i>=0,e.id);assert.deepEqual(v.questions[i],e.before.question,e.id+' exact before question');
   assert.deepEqual(f[e.id],e.before.feedback,e.id+' exact before feedback');
   const a=e.before.question,b=e.after.question;
   assert.deepEqual({...a,choices:[],q:''},{...b,choices:[],q:''},e.id+' metadata, evidence, scoring and explanations unchanged');
   assert.equal(a.choices.length,b.choices.length);assert.equal(a.answer,b.answer);
   assert.ok(b.choices.every(x=>typeof x==='string'&&x.trim()===x&&x.length>0));
   assert.equal(new Set(b.choices).size,b.choices.length);
   if(a.kind==='gap')assert.equal(b.choices[b.answer],a.choices[a.answer],e.id+' preserve exact omitted sentence');
   assert.notDeepEqual(a,b,e.id+' actual change');
   // A later ledger may contain explicit reviewed feedback updates. No implicit
   // regeneration or alteration of any feedback is permitted.
   assert.equal(e.after.feedback.correctIndex,b.answer);
   v.questions[i]=clone(b);f[e.id]=clone(e.after.feedback);
  }
 }
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=core.variantFromData(data,lang,level);
  bank.variants[lang+'/'+level].sourceFingerprint=await core.smartFeedbackFingerprint('rl-asteroids',lang,level,v);
 }
 const candidate=reconstruct(source,data,bank);
 const report=await lint.evaluate(candidate,source);
 assert.deepEqual(report.failures,[],'independent semantic regressions in candidate');
 const applied=core.parseReadingData(candidate),appliedBank=core.parseSmartFeedback(candidate),variantsChanged=[],changedPrint=[],unchangedPrint=[];
 let variants=0,questions=0,states=0,feedbackChanged=0,actualChanges=0;
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const key=lang+'/'+level,a=core.variantFromData(oldData,lang,level),b=core.variantFromData(applied,lang,level);
  const old=await core.validateSmartFeedback(source,'rl-asteroids',lang,level,a),fresh=await core.validateSmartFeedback(candidate,'rl-asteroids',lang,level,b);
  assert.deepEqual({...a,questions:[]},{...b,questions:[]},key+' exact source text/gap/metadata');
  variants++;let touched=false;
  for(const [i,q]of b.questions.entries()){
   const prev=a.questions[i],edit=changed.get(q.id);
   assert.equal(q.id,prev.id);assert.equal(q.answer,prev.answer);
   if(edit){assert.deepEqual(q,edit.after.question);assert.deepEqual(fresh.questions[q.id],edit.after.feedback);actualChanges++;touched=true;}
   else{assert.deepEqual(q,prev);assert.deepEqual(fresh.questions[q.id],old.questions[q.id]);}
   if(JSON.stringify(old.questions[q.id])!==JSON.stringify(fresh.questions[q.id]))feedbackChanged++;
   for(const selection of [null,...q.choices.map((_,j)=>j)]){
    const answers=selection===null?{}:{[q.id]:selection};
    const before=core.score(a,answers),after=core.score(b,answers);
    const bd=before.details.find(x=>x.id===q.id),ad=after.details.find(x=>x.id===q.id);
    assert.equal(after.correct,before.correct,q.id+' score');
    assert.equal(ad.correct,bd.correct);assert.equal(ad.correct,selection===q.answer);
    if(!ad.correct)assert.ok(core.resolveSmartFeedback(ad,fresh,b)?.tip,q.id+' valid feedback for every wrong/blank state');
    states++;
   }
   questions++;
  }
  if(touched)variantsChanged.push(key);
  for(const mode of ['practice','test'])for(const format of ['text','all']){
   const same=JSON.stringify(print.printable(a,mode,format))===JSON.stringify(print.printable(b,mode,format));
   const p=[lang,level,mode,format].join('/');
   assert.equal(same,!(touched&&format==='all'),p+' exact print projection scope');
   (same?unchangedPrint:changedPrint).push(p);
  }
 }
 assert.equal(actualChanges,changed.size);assert.deepEqual({variants,questions,states},{variants:24,questions:360,states:1689});
 assert.equal(unchangedPrint.filter(p=>p.endsWith('/text')).length,48);
 version.contentHashes['rl-asteroids']=sha(candidate);
 const out=path.resolve(process.argv[2]||'ra10c-editorial-evidence');
 assert.notEqual(out,root);assert.ok(!out.startsWith(root+path.sep),'evidence must be outside application directory');
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'CANDIDATE_ASTEROIDS.html'),candidate);
 fs.writeFileSync(path.join(out,'CANDIDATE_VERSION.json'),JSON.stringify(version,null,2)+'\n');
 fs.writeFileSync(path.join(out,'SEMANTIC_REPORT.json'),JSON.stringify(report,null,2)+'\n');
 const summary={status:'REVIEW_ONLY_NO_DEPLOY',sourceSHA256:sha(source),candidateSHA256:sha(candidate),ledgers:ledgerSummaries,variants,questions,states,actualChanges,feedbackChanged,variantsChanged,changedPrint,unchangedPrint:unchangedPrint.length,semanticStatus:report.status,referenceReady:report.referenceReady,semanticFailures:report.failures.length,remainingDebt:report.debt.length,quoteDebt:report.debt.filter(x=>x.code==='STEM_QUOTE_NOT_VERBATIM'),rankDebtByLanguage:Object.fromEntries(['en','es','de','fr','ALL'].map(l=>[l,report.debt.filter(x=>x.code==='LENGTH_RANK_DEBT'&&x.group.startsWith(l+'/')).length]))};
 fs.writeFileSync(path.join(out,'SUMMARY.json'),JSON.stringify(summary,null,2)+'\n');
 // C4 exit: zero rank and quotation debt across all languages and pooled strata.
 // Automated cleanliness is necessary, not sufficient, for release acceptance.
 assert.equal(summary.rankDebtByLanguage.en,0,'English rank strata not yet clean');
 assert.equal(summary.rankDebtByLanguage.es,0,'Spanish rank strata not yet clean');
 assert.equal(summary.rankDebtByLanguage.de,0,'German rank strata not yet clean');
 assert.equal(summary.rankDebtByLanguage.fr,0,'French rank strata not yet clean');
 assert.equal(summary.rankDebtByLanguage.ALL,0,'Pooled rank strata not yet clean');
 assert.equal(summary.remainingDebt,0,'All editorial debt must be closed');
 assert.equal(summary.referenceReady,true,'Strict semantic reference readiness required');
 assert.equal(summary.semanticStatus,'PASS_CLEAN','Strict clean semantic status required');
 assert.deepEqual(summary.quoteDebt,[],'known citation discrepancies remain');
 console.log(JSON.stringify(summary,null,2));
}
if(require.main===module)compile().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={compile,reconstruct};
