'use strict';
const {test,before}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const lint=require('../scripts/ra10-semantic-audit.cjs'),core=require('../self-check/reading/reading-core.js');
const source=fs.readFileSync(path.join(__dirname,'../cteni/asteroids/index.html'),'utf8');
const sha=s=>createHash('sha256').update(s).digest('hex');
const clone=x=>JSON.parse(JSON.stringify(x));
let baseline,parsed,baseReport;
before(async()=>{baseline=lint.historical();parsed=await lint.validated(baseline);baseReport=await lint.evaluate(baseline,baseline);});
function edit(data,bank,id){
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=data[lang][level],q=v.questions.find(x=>x.id===id);
  if(q)return {v,q,f:bank.variants[lang+'/'+level].questions[id],lang,level};
 }throw Error('Unknown fixture question '+id);
}
// Recompute EVERY affected SF fingerprint and simulated version pin, so the
// existing schema/fingerprint checks genuinely pass before semantic analysis.
async function mutated(fn){
 const d=clone(parsed.data),b=clone(parsed.bank);fn(d,b);
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS)
  b.variants[lang+'/'+level].sourceFingerprint=await core.smartFeedbackFingerprint('rl-asteroids',lang,level,d[lang][level]);
 const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">';
 const at=baseline.indexOf(marker)+marker.length,end=baseline.indexOf('</script>',at);
 assert.ok(at>=marker.length&&end>at);
 const html=(baseline.slice(0,at)+JSON.stringify(b).replace(/</g,'\\u003c')+baseline.slice(end)).replace(/\bconst DATA=(\{[^\n]+\});/,()=> 'const DATA='+JSON.stringify(d)+';');
 const version={contentHashes:{'rl-asteroids':sha(html)}};
 assert.notEqual(sha(html),lint.BASE_SHA);assert.equal(version.contentHashes['rl-asteroids'],sha(html));
 await lint.validated(html); // no stale fingerprint or invalid-bank shortcut
 return lint.evaluate(html,baseline);
}
const has=(r,code,id)=>r.failures.some(f=>f.code===code&&(!id||f.id===id));
test('RA10-B all 24 variants: 360 questions, 324 ranked, 1329 tips, no new semantic failures',async()=>{
 const r=await lint.evaluate(source,baseline);
 assert.deepEqual(r.coverage,{variants:24,questions:360,ranked:324,matching:36,tips:1329,quotes:r.coverage.quotes,gaps:16});
 assert.ok(r.coverage.quotes>=110);assert.deepEqual(r.failures,[]);
 assert.equal(r.referenceReady,r.debt.length===0);
 assert.equal(r.status,r.debt.length?'PASS_NO_REGRESSION_WITH_OPEN_DEBT':'PASS_CLEAN');
 assert.equal(r.rankGroups.length,60);
});
test('historical audited findings remain visible, including every rank and known nonverbatim quote',()=>{
 assert.equal(baseReport.status,'PASS_NO_REGRESSION_WITH_OPEN_DEBT');
 assert.equal(baseReport.referenceReady,false);
 assert.deepEqual(baseReport.debt.filter(f=>f.code==='STEM_QUOTE_NOT_VERBATIM').map(f=>f.id).sort(),['en-c1-inference-3','en-c2-inference-1','fr-c2-tone-3']);
 for(const [level,n,rank] of [['A1',36,2],['A2',36,3],['B1',48,3],['B2',60,3],['C1',72,3],['C2',72,3]]){
  const g=baseReport.rankGroups.find(x=>x.group==='ALL/'+level&&x.metric==='characters');
  assert.equal(g.n,n);assert.equal(g.mass.reduce((a,b)=>a+b,0),n*lint.UNITS);
  assert.ok(g.mass[rank-1]>g.cap,level+' known length debt');
 }
 assert.ok(baseReport.rankGroups.some(x=>x.group==='de/C2'&&x.metric==='characters'&&x.mass[1]>x.cap));
});
test('tied lengths distribute exact mass; rank order invariant to permutation, not option position',()=>{
 const U=lint.UNITS;
 assert.deepEqual(lint.lengthRanks([5,5,5],1),[U/3,U/3,U/3]);
 assert.deepEqual(lint.lengthRanks([10,20,20,30],2),[0,U/2,U/2,0]);
 assert.deepEqual(lint.lengthRanks([20,30,10,20],0),[0,U/2,U/2,0]);
 assert.deepEqual(lint.lengthRanks([3,5,9,10],2),[0,0,U,0]);
 assert.deepEqual(lint.lengthRanks([3,5,9,10],0),[U,0,0,0]);
});
test('literal quote matching preserves diacritics, inflection and negation; handles typography',()=>{
 assert.ok(lint.verbatim('elle ne promet pas l’impossible','ne promet pas l’impossible'));
 assert.equal(lint.verbatim('elle ne promet pas l’impossible','promet l’impossible'),false);
 assert.equal(lint.verbatim('Reste la question des priorités.','Reste la question des priorites.'),false);
 assert.equal(lint.verbatim('sacrifices context for attention','sacrifice context for attention'),false);
 assert.deepEqual(lint.quoteFragments('“one” „zwei“ « trois » "four" ‘five’'),['one','zwei','trois','four','five']);
});
test('coordinated wrong answer key and bank, re-fingerprinted and repinned, still fails',async()=>{
 const r=await mutated((d,b)=>{const {q,f}=edit(d,b,'fr-c2-tone-3'),old=q.answer,next=(old+1)%q.choices.length;
  f.distractors[String(old)]=f.distractors[String(next)];delete f.distractors[String(next)];q.answer=next;f.correctIndex=next;});
 assert.ok(has(r,'KEY_POSITION_CHANGED','fr-c2-tone-3'));
});
test('unique correct option copied to visible tip, re-fingerprinted and repinned, still fails',async()=>{
 const r=await mutated((d,b)=>{const {q,f}=edit(d,b,'en-c1-structure-1');f.unanswered.tip=q.choices[q.answer];});
 assert.ok(has(r,'L2_TIP_REVEAL','en-c1-structure-1'));
});
test('explicit Czech translated answer reveal (RA10 M2), with valid bank, still fails',async()=>{
 const r=await mutated((d,b)=>{const {f}=edit(d,b,'en-c1-structure-1');f.distractors['3'].tip='Správná je věta o prioritách.';});
 assert.ok(has(r,'L2_TIP_REVEAL','en-c1-structure-1'));
});
test('hidden gap sentence injected into another question, valid fingerprints, still fails',async()=>{
 const r=await mutated((d,b)=>{const {v,q}=edit(d,b,'en-c1-inference-3');q.q+=' '+v.gap.sentence;});
 assert.ok(has(r,'L1_GAP_REVEAL','en-c1-inference-3'));
});
test('coordinated diacritic change to text, gap, answers and evidence, valid fingerprints, still fails',async()=>{
 const r=await mutated((d,b)=>{
  const v=d.fr.C1,old=v.gap.sentence,change=old.replace('priorités','priorites');
  assert.notEqual(old,change);
  const replace=x=>typeof x==='string'?x.split(old).join(change):Array.isArray(x)?x.map(replace):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,y])=>[k,replace(y)])):x;
  d.fr.C1=replace(v);b.variants['fr/C1'].questions=replace(b.variants['fr/C1'].questions);
 });
 assert.ok(r.failures.some(f=>f.code==='SOURCE_TEXT_OR_GAP_CHANGED'&&f.variant==='fr/C1'));
});
test('new fabricated stem quotation fails independently of approved pin',async()=>{
 const r=await mutated((d,b)=>{const {q}=edit(d,b,'en-b2-gist-1');q.q+=' “inaccurate invented source quotation”';});
 assert.ok(has(r,'STEM_QUOTE_NOT_VERBATIM','en-b2-gist-1'));
});
test('new length-rank cue regression, including middle ranks, fails despite repinning',async()=>{
 const r=await mutated((d,b)=>{
  for(const q of d.en.B2.questions.filter(x=>x.kind==='mc')){
   const k=q.answer,others=q.choices.map((_,i)=>i).filter(i=>i!==k);
   q.choices[others[0]]='X';
   q.choices[others[1]]='YY';
   q.choices[others[2]]='Z'.repeat(500);
   q.choices[k]='Choice with exactly this intermediate length';
  }
 });
 assert.ok(r.failures.some(f=>f.code==='LENGTH_RANK_REGRESSION'&&f.group==='en/B2/characters/4'&&f.rank===3),r.failures);
});
test('ratchet permits repair and ordinary below-cap redistribution, rejects new excess',()=>{
 const mk=mass=>({findings:[],rankGroups:[{group:'en/C1',metric:'characters',options:4,n:10,cap:lint.reviewCap(10,4),mass,contributors:[[],[],[],[]],rates:[0,0,0,0]}]});
 const U=lint.UNITS,old=mk([U,2*U,6*U,U]);
 assert.deepEqual(lint.compare(mk([2*U,2*U,4*U,2*U]),old).failures,[]);
 assert.equal(lint.compare(mk([2*U,2*U,4*U,2*U]),old).debt.length,0);
 assert.ok(lint.compare(mk([0,U,7*U,2*U]),old).failures.some(f=>f.code==='LENGTH_RANK_REGRESSION'));
 assert.ok(lint.compare(mk([5*U,U,3*U,U]),old).failures.some(f=>f.code==='LENGTH_RANK_REGRESSION'));
});
