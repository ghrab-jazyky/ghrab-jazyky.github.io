#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),read=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=b=>createHash('sha256').update(b).digest('hex');
const core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const p=JSON.parse(read('docs/ra06a/PROPOSAL.json')),source=read('cteni/asteroids/index.html');
const old=execFileSync('git',['show',p.baseCommit+':language-skills-hub/cteni/asteroids/index.html'],{cwd:repo,maxBuffer:16000000}).toString('utf8');
const copy=x=>JSON.parse(JSON.stringify(x));
const W=s=>new Set(s.toLowerCase().match(/[\p{L}\p{N}_]+/gu)?.filter(w=>[...w].length>3)??[]);
const inter=(a,b)=>[...a].filter(w=>b.has(w)).length;
function metrics(q){
 const a=q.choices,k=q.answer,ls=a.map(s=>[...s].length),ws=a.map(W),over=ws.map((w,i)=>ws.reduce((n,x,j)=>n+(i===j?0:inter(w,x)),0)),stem=ws.map(w=>inter(w,W(q.q)));
 const win=arr=>arr[k]>Math.max(...arr.filter((_,i)=>i!==k));
 return {longest:win(ls),shortest:win(ls.map(n=>-n)),convergent:win(over),stemEcho:win(stem),lengths:ls,overlap:over,rank:1+ls.filter(x=>x<ls[k]).length};
}
const norm=s=>(s??'').toLowerCase().replace(/[^\p{L}\p{N}_]+/gu,' ').trim();
function grams(s,n){const w=norm(s).split(' ').filter(Boolean),out=new Set();for(let i=0;i+n<=w.length;i++)out.add(w.slice(i,i+n).join(' '));return out;}
function hits(a,b){return [...a].filter(x=>b.has(x)).sort();}
function leakage(d,b){
 const L1=[],L2=[],visibleTips=[];
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=d[lang][level],fbank=b.variants[lang+'/'+level].questions;
  for(const q of v.questions){
   const f=fbank[q.id],tips={...Object.fromEntries(Object.entries(f.distractors).map(([k,x])=>['D'+k+'.tip',x.tip])),'unanswered.tip':f.unanswered.tip};
   if(v.gap&&q.kind!=='gap'){
    const g=grams(v.gap.sentence,4);
    const fields={q:q.q,explanation:q.explanation??'',correctWhy:f.correctWhy,...Object.fromEntries(q.choices.map((x,i)=>['choice'+i,x])),...Object.fromEntries(Object.entries(f.distractors).map(([k,x])=>['D'+k+'.whyWrong',x.whyWrong])),...tips};
    for(const [field,t] of Object.entries(fields)){const found=hits(g,grams(t,4));if(found.length)L1.push({lang,level,id:q.id,field,found});}
   }
   const correct=q.choices[q.answer],others=q.choices.filter((_,i)=>i!==q.answer),otherGrams=new Set(others.flatMap(o=>[...grams(o,3)])),unique=new Set([...grams(correct,3)].filter(x=>!otherGrams.has(x)));
   for(const [field,t] of Object.entries(tips)){
    const found=hits(unique,grams(t,3)),quotes=[...t.matchAll(/[„"“«]([^"“”»]{3,80})[“"”»]/gu)].map(m=>norm(m[1])).filter(x=>x&&norm(correct).includes(x)&&!others.some(o=>norm(o).includes(x)));
    if(found.length||quotes.length)L2.push({lang,level,id:q.id,field,found,quotes});
    visibleTips.push({lang,level,id:q.id,kind:q.kind,field,tip:t,correctAnswer:correct,selectedAnswer:field==='unanswered.tip'?'':q.choices[Number(field.match(/^D(\d+)\.tip$/)[1])],manualStatus:'PENDING_FULL_DESK_REVIEW'});
   }
  }
 }
 return {L1,L2,visibleTips};
}
(async()=>{
 assert.equal(p.schema,'LSH_RA06A_EDITORIAL_PROPOSAL_V1');assert.equal(p.status,'APPLIED_ISOLATED_CANDIDATE_NOT_RELEASED');
 assert.equal(sha(old),p.baseSourceSHA256);assert.equal(sha(source),p.candidateSourceSHA256);
 assert.equal(JSON.parse(read('version.json')).contentHashes['rl-asteroids'],sha(source));
 const d0=core.parseReadingData(old),b0=core.parseSmartFeedback(old),d=copy(d0),b=copy(b0),changed=new Set();
 assert.equal(p.edits.length,34);assert.equal(p.edits.filter(e=>e.level==='C2').length,30);
 for(const e of p.edits){
  assert.ok(!changed.has(e.id));changed.add(e.id);
  const v=d[e.lang][e.level],f=b.variants[e.lang+'/'+e.level],i=v.questions.findIndex(q=>q.id===e.id);
  assert.ok(i>=0);assert.deepEqual(v.questions[i],e.before.question);assert.deepEqual(f.questions[e.id],e.before.feedback);
  const q=e.after.question;
  assert.deepEqual({...q,choices:[]},{...e.before.question,choices:[]},e.id+' question metadata, source evidence, key index');
  assert.equal(q.choices.length,e.before.question.choices.length);assert.equal(new Set(q.choices).size,q.choices.length);
  assert.notDeepEqual(q.choices,e.before.question.choices);
  assert.equal(e.after.feedback.correctIndex,q.answer);
  if(q.kind==='gap')assert.equal(q.choices[q.answer],v.gap.sentence);
  v.questions[i]=copy(q);f.questions[e.id]=copy(e.after.feedback);
 }
 for(const key of new Set(p.edits.map(e=>e.lang+'/'+e.level))){
  const [lang,level]=key.split('/'),v=core.variantFromData(d,lang,level);
  const actual=await core.smartFeedbackFingerprint('rl-asteroids',lang,level,v);
  assert.equal(actual,p.fingerprints[key],key+' candidate fingerprint');b.variants[key].sourceFingerprint=actual;
 }
 const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">',at=old.indexOf(marker)+marker.length,end=old.indexOf('</script>',at);
 assert.ok(at>=marker.length&&end>at);
 const reconstructed=(old.slice(0,at)+JSON.stringify(b).replace(/</g,'\\u003c')+old.slice(end)).replace(/\bconst DATA=(\{[^\n]+\});/,()=>'const DATA='+JSON.stringify(d)+';');
 assert.equal(reconstructed,source,'exact source outside data and feedback must not change');
 let variants=0,questions=0,states=0,samePrint=0;const changedPrint=[];
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const a=core.variantFromData(d0,lang,level),v=core.variantFromData(d,lang,level),oldBank=await core.validateSmartFeedback(old,'rl-asteroids',lang,level,a),fresh=await core.validateSmartFeedback(source,'rl-asteroids',lang,level,v);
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
   assert.equal(same,!(['C1','C2'].includes(level)&&format==='all'),[lang,level,mode,format].join('/'));
   if(same)samePrint++;else changedPrint.push([lang,level,mode,format].join('/'));
  }
 }
 assert.deepEqual({variants,questions,states,samePrint},{variants:24,questions:360,states:1689,samePrint:80});
 const prior=new Set(['ra04b-c2','ra04f-c2'].flatMap(dir=>JSON.parse(read('docs/'+dir+'/PROPOSAL.json')).edits.map(e=>e.id)));assert.equal(prior.size,31);
 const groups={},allC2=[];
 for(const lang of core.LANGUAGES)for(const q of d[lang].C2.questions){
  const a=d0[lang].C2.questions.find(x=>x.id===q.id),group=prior.has(q.id)?'RA05_REVISED':'RA05_OTHER',row={id:q.id,lang,priorGroup:group,changed:changed.has(q.id),before:metrics(a),after:metrics(q),disposition:changed.has(q.id)?'REVISED_DESK_REVIEW':'PENDING_INDEPENDENT_DESK_REVIEW'};
  allC2.push(row);const g=groups[group]??={n:0};g.n++;for(const when of ['before','after'])for(const k of ['longest','shortest','convergent','stemEcho'])g[when+k]=(g[when+k]??0)+Number(row[when][k]);
 }
 assert.deepEqual(allC2,p.allC2);
 assert.equal(groups.RA05_REVISED.n,31);assert.equal(groups.RA05_OTHER.n,53);
 const g=groups.RA05_REVISED;
 assert.ok(g.afterlongest/g.n<=.4&&g.aftershortest/g.n<=.4,'Both length extremes require review');
 assert.equal(g.afterconvergent,0);assert.equal(g.afterstemEcho,0);
 for(const k of ['longest','shortest','convergent','stemEcho'])assert.equal(groups.RA05_OTHER['before'+k],groups.RA05_OTHER['after'+k]);
 // Lexical flags are review triggers, not psychometric certification. Also reject
 // known cross-language tip leak explicitly; linguistic review of every tip remains open.
 const leaks=leakage(d,b);assert.equal(leaks.L1.length,0,JSON.stringify(leaks.L1));assert.equal(leaks.L2.length,0,JSON.stringify(leaks.L2));
 const badBank=copy(b),q=d.en.C2.questions.find(x=>x.id==='en-c2-critical-1'),bad=badBank.variants['en/C2'].questions[q.id];bad.unanswered.tip=q.choices[q.answer];
 assert.ok(leakage(d,badBank).L2.some(x=>x.id===q.id),'negative exact-key leak must fail');
 const badData=copy(d),nonGap=badData.en.C1.questions.find(x=>x.kind!=='gap');nonGap.q+=' '+badData.en.C1.gap.sentence;
 assert.ok(leakage(badData,b).L1.some(x=>x.id===nonGap.id),'negative cross-question gap leak must fail');
 assert.ok(!source.includes('Rozliš parametr vesmírného tělesa a otázku priorit.'),'known EN C1 translated key leak still present');
 const report={status:'PASS: exact isolated candidate, not release certification',variants,questions,states,editedQuestions:changed.size,samePrint,changedPrint,groups,visibleTipCount:leaks.visibleTips.length,L1:leaks.L1,L2:leaks.L2,manualTipReview:'OPEN',candidateSHA256:sha(source)};
 const out=process.env.RA06A_EVIDENCE_DIR||path.join(repo,'ra06a-evidence');fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'REPORT.json'),JSON.stringify(report,null,2)+'\n');
 fs.writeFileSync(path.join(out,'C2_REVIEW.json'),JSON.stringify(allC2,null,2)+'\n');
 const columns=['lang','level','id','kind','field','tip','correctAnswer','selectedAnswer','manualStatus'];
 const cell=x=>String(x).replace(/[\t\r\n]/g,' ');
 fs.writeFileSync(path.join(out,'VISIBLE_TIPS_REVIEW.tsv'),columns.join('\t')+'\n'+leaks.visibleTips.map(x=>columns.map(k=>cell(x[k])).join('\t')).join('\n')+'\n');
 console.log(JSON.stringify(report,null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
