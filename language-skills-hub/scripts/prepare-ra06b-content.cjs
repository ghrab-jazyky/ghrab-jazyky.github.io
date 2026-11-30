#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),read=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=b=>createHash('sha256').update(b).digest('hex');
const core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const p=JSON.parse(read('docs/ra06b/PROPOSAL.json'));
const sourcePath='cteni/asteroids/index.html',versionPath='version.json';
const old=execFileSync('git',['show',p.baseCommit+':language-skills-hub/'+sourcePath],{cwd:repo,maxBuffer:16000000}).toString('utf8');
const copy=x=>JSON.parse(JSON.stringify(x));
const norm=s=>(s??'').toLowerCase().replace(/[^\p{L}\p{N}_]+/gu,' ').trim();
function grams(s,n){const w=norm(s).split(' ').filter(Boolean),out=new Set();for(let i=0;i+n<=w.length;i++)out.add(w.slice(i,i+n).join(' '));return out;}
const hits=(a,b)=>[...a].filter(x=>b.has(x));
function leakage(data,bank){
 const L1=[],L2=[],visibleTips=[];let tips=0;
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=data[lang][level],fbank=bank.variants[lang+'/'+level].questions;
  for(const q of v.questions){
   const f=fbank[q.id],visible={...Object.fromEntries(Object.entries(f.distractors).map(([k,x])=>['D'+k+'.tip',x.tip])),'unanswered.tip':f.unanswered.tip};
   tips+=Object.keys(visible).length;
   if(v.gap&&q.kind!=='gap'){
    const g=grams(v.gap.sentence,4);
    const fields={q:q.q,explanation:q.explanation??'',correctWhy:f.correctWhy,...Object.fromEntries(q.choices.map((x,i)=>['choice'+i,x])),...Object.fromEntries(Object.entries(f.distractors).map(([k,x])=>['D'+k+'.whyWrong',x.whyWrong])),...visible};
    for(const [field,t] of Object.entries(fields)){const found=hits(g,grams(t,4));if(found.length)L1.push({lang,level,id:q.id,field,found});}
   }
   const correct=q.choices[q.answer],others=q.choices.filter((_,i)=>i!==q.answer),otherGrams=new Set(others.flatMap(o=>[...grams(o,3)])),unique=new Set([...grams(correct,3)].filter(x=>!otherGrams.has(x)));
   for(const [field,t] of Object.entries(visible)){
    visibleTips.push({lang,level,id:q.id,kind:q.kind,field,tip:t,correctAnswer:correct,selectedAnswer:field==='unanswered.tip'?'':q.choices[Number(field.match(/^D(\d+)\.tip$/)[1])]});
    const found=hits(unique,grams(t,3)),quotes=[...t.matchAll(/[„"“«]([^"“”»]{3,80})[“"”»]/gu)].map(m=>norm(m[1])).filter(x=>x&&norm(correct).includes(x)&&!others.some(o=>norm(o).includes(x)));
    if(found.length||quotes.length)L2.push({lang,level,id:q.id,field,found,quotes});
   }
  }
 }
 return {L1,L2,tips,visibleTips};
}
(async()=>{
 assert.equal(p.schema,'LSH_RA06B_DESK_REVIEW_V1');assert.equal(p.edits.length,39);assert.equal(p.review.length,54);assert.equal(new Set(p.review.map(x=>x.id)).size,54);assert.equal(p.review.filter(x=>x.disposition==='REVISE_BATCH_1').length,16);assert.equal(p.review.filter(x=>x.disposition==='REVISE_BATCH_2').length,23);assert.equal(p.review.filter(x=>x.disposition.startsWith('RETAIN_')).length,15);assert.equal(sha(old),p.baseSourceSHA256);
 const d0=core.parseReadingData(old),b0=core.parseSmartFeedback(old),d=copy(d0),b=copy(b0),changed=new Set();
 const targetIds=new Set(p.review.filter(x=>['REVISE_BATCH_1','REVISE_BATCH_2'].includes(x.disposition)).map(x=>x.id));assert.equal(targetIds.size,39);
 for(const e of p.edits){
  assert.equal(e.level,'C2');assert.ok(targetIds.has(e.id));assert.ok(!changed.has(e.id));changed.add(e.id);
  const v=d[e.lang][e.level],f=b.variants[e.lang+'/'+e.level],i=v.questions.findIndex(q=>q.id===e.id);
  assert.ok(i>=0);assert.deepEqual(v.questions[i],e.before.question);assert.deepEqual(f.questions[e.id],e.before.feedback);
  const q=e.after.question;
  const metadata=x=>({...x,choices:[],explanation:'',...(e.id==='en-c2-structure-3'?{evidence:[]}: {})});
  assert.deepEqual(metadata(q),metadata(e.before.question),e.id+' question metadata and key index');
  if(e.id==='en-c2-structure-3'){
   assert.deepEqual(q.evidence,e.after.feedback.evidence);
   assert.ok(q.evidence.some(x=>x.text.includes('however')));
   assert.ok(q.evidence.every(x=>v.paragraphs[x.p].includes(x.text)));
  }else assert.deepEqual(q.evidence,e.before.question.evidence);
  assert.equal(q.choices.length,e.before.question.choices.length);assert.equal(new Set(q.choices).size,q.choices.length);
  assert.notDeepEqual(q.choices,e.before.question.choices);
  assert.equal(e.after.feedback.correctIndex,q.answer);
  if(e.id!=='en-c2-structure-3')assert.deepEqual(e.after.feedback.evidence,e.before.feedback.evidence);
  assert.notEqual(q.kind,'gap');
  v.questions[i]=copy(q);f.questions[e.id]=copy(e.after.feedback);
 }
 const fingerprints={};
 for(const lang of core.LANGUAGES){const key=lang+'/C2',actual=await core.smartFeedbackFingerprint('rl-asteroids',lang,'C2',core.variantFromData(d,lang,'C2'));b.variants[key].sourceFingerprint=actual;fingerprints[key]=actual;}
 const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">',at=old.indexOf(marker)+marker.length,end=old.indexOf('</script>',at);
 assert.ok(at>=marker.length&&end>at);
 const candidate=(old.slice(0,at)+JSON.stringify(b).replace(/</g,'\\u003c')+old.slice(end)).replace(/\bconst DATA=(\{[^\n]+\});/,()=>'const DATA='+JSON.stringify(d)+';');
 assert.deepEqual(core.parseReadingData(candidate),d);assert.deepEqual(core.parseSmartFeedback(candidate),b);
 let variants=0,questions=0,states=0,samePrint=0;const changedPrint=[];
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const a=core.variantFromData(d0,lang,level),v=core.variantFromData(d,lang,level),oldBank=await core.validateSmartFeedback(old,'rl-asteroids',lang,level,a),fresh=await core.validateSmartFeedback(candidate,'rl-asteroids',lang,level,v);
  assert.deepEqual({...a,questions:[]},{...v,questions:[]});variants++;
  for(const [i,q] of v.questions.entries()){
   assert.equal(q.answer,a.questions[i].answer);assert.equal(q.id,a.questions[i].id);questions++;
   if(!changed.has(q.id)){assert.deepEqual(q,a.questions[i]);assert.deepEqual(fresh.questions[q.id],oldBank.questions[q.id]);}
   for(const selection of [null,...q.choices.map((_,j)=>j)]){
    const detail=core.score(v,selection===null?{}:{[q.id]:selection}).details.find(x=>x.id===q.id);
    assert.equal(detail.correct,selection===q.answer);
    if(!detail.correct)assert.ok(core.resolveSmartFeedback(detail,fresh,v)?.tip);states++;
   }
  }
  assert.equal(core.score(v,Object.fromEntries(v.questions.map(q=>[q.id,q.answer]))).correct,v.questions.length);
  for(const mode of ['practice','test'])for(const format of ['text','all']){
   const same=JSON.stringify(print.printable(a,mode,format))===JSON.stringify(print.printable(v,mode,format));
   assert.equal(same,!(level==='C2'&&format==='all'),[lang,level,mode,format].join('/'));
   if(same)samePrint++;else changedPrint.push([lang,level,mode,format].join('/'));
  }
 }
 assert.deepEqual({variants,questions,states,samePrint},{variants:24,questions:360,states:1689,samePrint:88});
 const leaks=leakage(d,b);assert.equal(leaks.L1.length,0,JSON.stringify(leaks.L1));assert.equal(leaks.L2.length,0,JSON.stringify(leaks.L2));assert.equal(leaks.tips,1329);
 const badBank=copy(b),q=d.en.C2.questions.find(x=>x.id==='en-c2-gist-2');badBank.variants['en/C2'].questions[q.id].unanswered.tip=q.choices[q.answer];assert.ok(leakage(d,badBank).L2.some(x=>x.id===q.id),'negative exact-key test');
 const badData=copy(d),nonGap=badData.en.C1.questions.find(x=>x.kind!=='gap');nonGap.q+=' '+badData.en.C1.gap.sentence;assert.ok(leakage(badData,b).L1.some(x=>x.id===nonGap.id),'negative gap test');
 const candidateHash=sha(candidate),version=read(versionPath),parsed=JSON.parse(version),current=read(sourcePath);
 assert.ok(current===old||current===candidate,'unexpected local source');
 assert.ok([p.baseSourceSHA256,candidateHash].includes(parsed.contentHashes['rl-asteroids']),'unexpected version pin');
 const newVersion=version.replace(parsed.contentHashes['rl-asteroids'],candidateHash);
 const report={status:'PASS: generated candidate model (not release)',baseCommit:p.baseCommit,baseSHA256:p.baseSourceSHA256,candidateSHA256:candidateHash,fingerprints,variants,questions,states,editedQuestions:changed.size,samePrint,changedPrint,visibleTips:leaks.tips,L1:leaks.L1,L2:leaks.L2,manualTipReview:'OPEN',remainingC2:'54/54 residual desk decisions: 39 revised, 15 retained; independent/native review not claimed',browser:'NOT_RUN_BY_THIS_SCRIPT',pdf:'NOT_REBUILT',publication:'PROHIBITED'};
 const out=process.env.RA06B_EVIDENCE_DIR||path.join(repo,'ra06b-evidence');fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'REPORT.json'),JSON.stringify(report,null,2)+'\n');
 const columns=['lang','level','id','kind','field','tip','correctAnswer','selectedAnswer'];
 const cell=x=>String(x).replace(/[\t\r\n]/g,' ');
 fs.writeFileSync(path.join(out,'VISIBLE_TIPS_REVIEW.tsv'),columns.join('\t')+'\n'+leaks.visibleTips.map(x=>columns.map(k=>cell(x[k])).join('\t')).join('\n')+'\n');
 fs.writeFileSync(path.join(out,'index.html'),candidate);
 fs.writeFileSync(path.join(out,'version.json'),newVersion);
 if(process.argv.includes('--write')){
  fs.writeFileSync(path.join(root,sourcePath),candidate);fs.writeFileSync(path.join(root,versionPath),newVersion);
  assert.equal(sha(read(sourcePath)),candidateHash);assert.equal(JSON.parse(read(versionPath)).contentHashes['rl-asteroids'],candidateHash);
 }
 console.log(JSON.stringify(report,null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
