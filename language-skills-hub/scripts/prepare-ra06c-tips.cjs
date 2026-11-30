#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),read=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=b=>createHash('sha256').update(b).digest('hex');
const core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const baseHash='5318a3e83a8cf0b05eba3cf7e1db492b59850ad4a780ec6a2e95925b457fa235',baseCommit='50be3ab9b8eb44f0ece6b6ea19a53c378e9d818a';
const sourcePath='cteni/asteroids/index.html',versionPath='version.json';
const copy=x=>JSON.parse(JSON.stringify(x));
const key=e=>[e.lang,e.level,e.id,e.field].join('/');
const norm=s=>(s??'').toLowerCase().replace(/[^\p{L}\p{N}_]+/gu,' ').trim();
function grams(s,n){const w=norm(s).split(' ').filter(Boolean),out=new Set();for(let i=0;i+n<=w.length;i++)out.add(w.slice(i,i+n).join(' '));return out;}
const hits=(a,b)=>[...a].filter(x=>b.has(x));
function collect(data,bank){
 const rows=[],L1=[],L2=[];
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=data[lang][level],fbank=bank.variants[lang+'/'+level].questions;
  for(const q of v.questions){
   const f=fbank[q.id],visible={...Object.fromEntries(Object.entries(f.distractors).map(([k,x])=>['D'+k+'.tip',x.tip])),'unanswered.tip':f.unanswered.tip};
   if(v.gap&&q.kind!=='gap'){
    const g=grams(v.gap.sentence,4);
    const fields={q:q.q,explanation:q.explanation??'',correctWhy:f.correctWhy,...Object.fromEntries(q.choices.map((x,i)=>['choice'+i,x])),...Object.fromEntries(Object.entries(f.distractors).map(([k,x])=>['D'+k+'.whyWrong',x.whyWrong])),...visible};
    for(const [field,t] of Object.entries(fields)){const found=hits(g,grams(t,4));if(found.length)L1.push({lang,level,id:q.id,field,found});}
   }
   const correct=q.choices[q.answer],others=q.choices.filter((_,i)=>i!==q.answer),otherGrams=new Set(others.flatMap(o=>[...grams(o,3)])),unique=new Set([...grams(correct,3)].filter(x=>!otherGrams.has(x)));
   for(const [field,t] of Object.entries(visible)){
    rows.push({lang,level,id:q.id,field,tip:t});
    const found=hits(unique,grams(t,3)),quotes=[...t.matchAll(/[„"“«]([^"“”»]{3,80})[“"”»]/gu)].map(m=>norm(m[1])).filter(x=>x&&norm(correct).includes(x)&&!others.some(o=>norm(o).includes(x)));
    if(found.length||quotes.length)L2.push({lang,level,id:q.id,field,found,quotes});
   }
  }
 }
 return {rows,L1,L2};
}
(async()=>{
 const baseline=read(sourcePath),version=read(versionPath),parsed=JSON.parse(version);
 assert.equal(sha(baseline),baseHash,'RA06AB input must be the exact previously certified candidate');
 assert.equal(parsed.contentHashes['rl-asteroids'],baseHash,'baseline version pin');
 const data=core.parseReadingData(baseline),oldBank=core.parseSmartFeedback(baseline),bank=copy(oldBank),oldTips=collect(data,oldBank);
 assert.equal(oldTips.rows.length,1329);
 const files=['TIPS_A1_B1.json','TIPS_B2.json','TIPS_C1.json','TIPS_C2.json'],decisions=new Map(),edits=new Map(),perLevel={};
 for(const file of files){
  const p=JSON.parse(read('docs/ra06c/'+file));
  assert.equal(p.schema,'LSH_RA06C_TIP_REVIEW_V1');assert.equal(p.baseCommit,baseCommit);assert.equal(p.baseCandidateSHA256,baseHash);
  assert.equal(p.decisions.length,p.scope.reviewed);assert.equal(p.edits.length,p.scope.edits);
  assert.deepEqual(p.edits,p.decisions.filter(e=>e.disposition==='REVISE'));
  for(const e of p.decisions){
   assert.ok(p.scope.levels.includes(e.level));assert.ok(!decisions.has(key(e)),'duplicate review '+key(e));
   assert.ok(['RETAIN_DESK_REVIEW','REVISE'].includes(e.disposition));assert.ok(e.reason);
   decisions.set(key(e),e);const stats=perLevel[e.level]??={reviewed:0,edited:0};stats.reviewed++;
   if(e.disposition==='REVISE'){assert.ok(typeof e.after==='string'&&e.after.trim()===e.after&&e.after.length>0&&e.after.length<=350&&e.after!==e.before);edits.set(key(e),e);stats.edited++;}
   else assert.equal(e.after,undefined);
  }
 }
 assert.equal(decisions.size,1329);assert.equal(edits.size,184);
 assert.deepEqual(perLevel,{A1:{reviewed:108,edited:23},A2:{reviewed:108,edited:8},B1:{reviewed:144,edited:29},B2:{reviewed:291,edited:29},C1:{reviewed:339,edited:66},C2:{reviewed:339,edited:29}});
 for(const row of oldTips.rows){
  const e=decisions.get(key(row));assert.ok(e,'missing desk review '+key(row));assert.equal(row.tip,e.before,'stale review '+key(row));
  if(!edits.has(key(row)))continue;
  const f=bank.variants[row.lang+'/'+row.level].questions[row.id];
  if(row.field==='unanswered.tip')f.unanswered.tip=e.after;
  else{const match=row.field.match(/^D(\d+)\.tip$/);assert.ok(match);f.distractors[match[1]].tip=e.after;}
 }
 const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">',at=baseline.indexOf(marker)+marker.length,end=baseline.indexOf('</script>',at);
 assert.ok(at>=marker.length&&end>at);
 const candidate=baseline.slice(0,at)+JSON.stringify(bank).replace(/</g,'\\u003c')+baseline.slice(end);
 const parsedBank=core.parseSmartFeedback(candidate),parsedData=core.parseReadingData(candidate);
 assert.deepEqual(parsedData,data);assert.deepEqual(parsedBank,bank);
 let variants=0,questions=0,states=0,samePrint=0,changedTipStates=0;
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=core.variantFromData(data,lang,level),next=core.variantFromData(parsedData,lang,level),prev=await core.validateSmartFeedback(baseline,'rl-asteroids',lang,level,v),fresh=await core.validateSmartFeedback(candidate,'rl-asteroids',lang,level,next);
  assert.deepEqual(v,next);variants++;
  for(const q of v.questions){
   questions++;const f=copy(fresh.questions[q.id]),old=prev.questions[q.id];f.unanswered.tip=old.unanswered.tip;
   for(const k of Object.keys(f.distractors))f.distractors[k].tip=old.distractors[k].tip;
   assert.deepEqual(f,old,'only visible tips may change '+q.id);
   for(const selection of [null,...q.choices.map((_,j)=>j)]){
    const choices=selection===null?{}:{[q.id]:selection},a=core.score(v,choices),z=core.score(next,choices);assert.deepEqual(z,a);states++;
    const detail=z.details.find(x=>x.id===q.id),prior=core.resolveSmartFeedback(detail,prev,v),current=core.resolveSmartFeedback(detail,fresh,next);
    if(detail.correct){assert.equal(current,null);continue;}
    const field=selection===null?'unanswered.tip':'D'+selection+'.tip',e=edits.get(key({lang,level,id:q.id,field}));
    assert.ok(prior&&current);assert.equal(current.tip,e?e.after:prior.tip,'incorrect resolved tip '+q.id+' '+field);assert.deepEqual({...current,tip:prior.tip},prior);if(e)changedTipStates++;
   }
  }
  for(const mode of ['practice','test'])for(const format of ['text','all']){assert.deepEqual(print.printable(v,mode,format),print.printable(next,mode,format));samePrint++;}
 }
 assert.deepEqual({variants,questions,states,samePrint,changedTipStates},{variants:24,questions:360,states:1689,samePrint:96,changedTipStates:184});
 const check=collect(parsedData,parsedBank);assert.equal(check.rows.length,1329);assert.deepEqual(check.L1,[]);assert.deepEqual(check.L2,[]);
 for(const row of check.rows){const e=decisions.get(key(row));assert.equal(row.tip,e.disposition==='REVISE'?e.after:e.before);}
 const badBank=copy(bank),q=data.en.C2.questions.find(x=>x.id==='en-c2-gist-2');badBank.variants['en/C2'].questions[q.id].unanswered.tip=q.choices[q.answer];assert.ok(collect(data,badBank).L2.some(x=>x.id===q.id),'negative exact-key test');
 const badData=copy(data),nonGap=badData.en.C1.questions.find(x=>x.kind!=='gap');nonGap.q+=' '+badData.en.C1.gap.sentence;assert.ok(collect(badData,bank).L1.some(x=>x.id===nonGap.id),'negative gap test');
 const candidateHash=sha(candidate),newVersion=version.replace(baseHash,candidateHash);
 assert.equal(JSON.parse(newVersion).contentHashes['rl-asteroids'],candidateHash);
 const report={status:'PASS: RA06C exact tip-only candidate model, not release',baseCommit,baseSHA256:baseHash,candidateSHA256:candidateHash,variants,questions,states,reviewedTips:decisions.size,editedTips:edits.size,retainedTips:decisions.size-edits.size,perLevel,changedTipStates,samePrint,L1:check.L1,L2:check.L2,manualTipReview:'AUTHOR_DESK_REVIEW_COMPLETE; INDEPENDENT_REVIEW_NOT_CLAIMED',pdf:'ALL_96_PROJECTIONS_UNCHANGED_RELATIVE_TO_RA06AB; RA06AB_PDFS_NOT_REBUILT',browser:'NOT_RUN_BY_THIS_SCRIPT',publication:'PROHIBITED'};
 const out=process.env.RA06C_EVIDENCE_DIR||path.join(repo,'ra06c-evidence');fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'REPORT.json'),JSON.stringify(report,null,2)+'\n');
 fs.writeFileSync(path.join(out,'index.html'),candidate);
 fs.writeFileSync(path.join(out,'version.json'),newVersion);
 if(process.argv.includes('--write')){fs.writeFileSync(path.join(root,sourcePath),candidate);fs.writeFileSync(path.join(root,versionPath),newVersion);assert.equal(sha(read(sourcePath)),candidateHash);}
 console.log(JSON.stringify(report,null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
