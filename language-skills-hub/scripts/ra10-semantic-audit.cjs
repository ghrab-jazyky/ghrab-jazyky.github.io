#!/usr/bin/env node
'use strict';
// Semantic quality gate. This deliberately does not trust or read version.json.
// The immutable RA09 source is used only for the historical text/key contract
// and debt comparison. A new source digest does not bypass the semantic checks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const core=require('../self-check/reading/reading-core.js');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),card='cteni/asteroids/index.html';
const BASE='11459aa5e6c89abfe9831fed795ffd74d8f3fc14';
const BASE_SHA='f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264';
const UNITS=840; // LCM(1..8), so tied ranks have exact integer mass.
const sha=s=>createHash('sha256').update(s).digest('hex');
const normalize=s=>String(s??'').normalize('NFC').replace(/[‘’]/gu,"'").replace(/\s+/gu,' ').trim();
const tokens=s=>normalize(s).toLowerCase().match(/[\p{L}\p{M}\p{N}_]+/gu)||[];
const normalized=s=>tokens(s).join(' ');
const grams=(s,n)=>{const a=tokens(s);return new Set(Array.from({length:Math.max(0,a.length-n+1)},(_,i)=>a.slice(i,i+n).join(' ')));};
const intersection=(a,b)=>[...a].filter(x=>b.has(x)).sort();
const hasTokens=(text,part)=>(' '+normalized(text)+' ').includes(' '+normalized(part)+' ');
function quoteFragments(s){
 // Do not mistake straight apostrophes inside words for quotation marks.
 const re=/“([^”\n]+)”|„([^“”\n]+)[“”]|«([^»\n]+)»|"([^"\n]+)"|‚([^‘’\n]+)[‘’]|‘([^’\n]+)’/gu;
 return [...String(s).matchAll(re)].map(m=>m.slice(1).find(x=>x!==undefined).trim()).filter(Boolean);
}
function verbatim(haystack,needle){
 const a=normalize(haystack),b=normalize(needle);
 if(!b)return false;
 const word=c=>!!c&&/[\p{L}\p{M}\p{N}_]/u.test(c);
 let i=-1;
 while((i=a.indexOf(b,i+1))!==-1){
  if(!(word(b[0])&&word(a[i-1]))&&!(word(b.at(-1))&&word(a[i+b.length])))return true;
 }
 return false;
}
function lengthRanks(lengths,key){
 assert.ok(Array.isArray(lengths)&&lengths.length>=2&&lengths.length<=8&&lengths.every(Number.isSafeInteger));
 assert.ok(Number.isInteger(key)&&key>=0&&key<lengths.length);
 const size=lengths[key],before=lengths.filter(x=>x<size).length,tied=lengths.filter(x=>x===size).length;
 return lengths.map((_,i)=>i>=before&&i<before+tied?UNITS/tied:0);
}
function reviewCap(n,k){return Math.floor(n*(1/k+0.15)+1e-9)*UNITS;}
const lenChars=s=>[...normalize(s)].length;
const lenWords=s=>tokens(s).length;
const important=s=>new Set(tokens(s).filter(w=>[...w].length>3));
const uniqueWinner=(values,key)=>values[key]>Math.max(...values.filter((_,i)=>i!==key));
const idOf=f=>JSON.stringify([f.code,f.id,f.field,f.fragment??null,f.stem??null]);
function audit(data,bank){
 const findings=[],groups=new Map(),rows=[],gapTips=[];
 const coverage={variants:0,questions:0,ranked:0,matching:0,tips:0,quotes:0,gaps:0};
 const emit=(code,id,field,extra={})=>findings.push({code,id,field,...extra});
 function addRank(group,metric,lengths,q){
  const k=lengths.length,key=group+'/'+metric+'/'+k;
  if(!groups.has(key))groups.set(key,{group,metric,options:k,n:0,mass:Array(k).fill(0),contributors:Array.from({length:k},()=>[])});
  const g=groups.get(key),ranks=lengthRanks(lengths,q.answer);g.n++;
  for(let i=0;i<k;i++){g.mass[i]+=ranks[i];if(ranks[i])g.contributors[i].push({id:q.id,mass:ranks[i]});}
 }
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=core.variantFromData(data,lang,level),questions=bank.variants[lang+'/'+level].questions;
  coverage.variants++;
  const hidden=v.gap?.sentence;
  const ggrams=hidden?grams(hidden,Math.min(4,tokens(hidden).length)):null;
  const publicText=v.paragraphs.map((p,i)=>hidden&&i===v.gap.p?p.replace(hidden,'[…]'):p);
  if(hidden){
   const count=v.paragraphs.reduce((n,p)=>n+(p.split(hidden).length-1),0);
   if(count!==1)emit('GAP_OCCURRENCE',lang+'/'+level,'gap.sentence',{count});
   for(const [field,t] of [['open',v.open],['title',v.title],['pre',typeof v.pre==='string'?v.pre:'']]){
    const hits=intersection(ggrams,grams(t,Math.min(4,tokens(hidden).length)));
    if(hits.length)emit('L1_GAP_REVEAL',lang+'/'+level,field,{hits});
   }
  }
  for(const q of v.questions){
   coverage.questions++;const f=questions[q.id],tips={...Object.fromEntries(Object.entries(f.distractors).map(([k,d])=>['D'+k+'.tip',d.tip])),'unanswered.tip':f.unanswered.tip};
   if(q.kind==='gap'){coverage.gaps++;gapTips.push({id:q.id,lang,level,tips});}
   if(q.kind==='match')coverage.matching++;
   else{
    coverage.ranked++;
    const lengths=q.choices.map(lenChars),words=q.choices.map(lenWords);
    for(const group of [lang+'/'+level,'ALL/'+level]){
     addRank(group,'characters',lengths,q);addRank(group,'words',words,q);
    }
    const sets=q.choices.map(important),stem=important(q.q);
    const overlap=sets.map((x,i)=>sets.reduce((n,y,j)=>n+(i===j?0:intersection(x,y).length),0));
    const echoes=sets.map(x=>intersection(x,stem).length);
    rows.push({id:q.id,lang,level,kind:q.kind,tab:q.tab,answer:q.answer,lengths,words,
      characterRankMass:lengthRanks(lengths,q.answer),wordRankMass:lengthRanks(words,q.answer),
      convergence:uniqueWinner(overlap,q.answer),stemEcho:uniqueWinner(echoes,q.answer)});
   }
   if(new Set(q.choices.map(normalized)).size!==q.choices.length)emit('DUPLICATE_OPTIONS',q.id,'choices');
   for(const [i,e] of (q.evidence||[]).entries()){
    if(!Number.isInteger(e.p)||!v.paragraphs[e.p]?.includes(e.text))emit('QUESTION_EVIDENCE',q.id,'evidence/'+i,{fragment:e.text});
   }
   if(!Array.isArray(q.evidence)||q.evidence.length===0)emit('QUESTION_EVIDENCE',q.id,'evidence');
   if(q.target!==undefined&&(!Array.isArray(q.target)||q.target.length!==2||!Number.isInteger(q.target[0])||typeof q.target[1]!=='string'||!v.paragraphs[q.target[0]]?.includes(q.target[1])))emit('QUESTION_TARGET',q.id,'target');
   for(const fragment of quoteFragments(q.q)){
    coverage.quotes++;
    if(!v.paragraphs.some(p=>verbatim(p,fragment)))emit('STEM_QUOTE_NOT_VERBATIM',q.id,'q',{fragment,stem:q.q});
   }
   if(hidden&&q.kind!=='gap'){
    const fields={q:q.q,explanation:q.explanation,correctWhy:f.correctWhy,...tips,
     ...Object.fromEntries(q.choices.map((x,i)=>['choice'+i,x])),
     ...Object.fromEntries(Object.entries(f.distractors).map(([k,x])=>['D'+k+'.whyWrong',x.whyWrong])),
     ...Object.fromEntries((q.evidence||[]).map((x,i)=>['q.evidence/'+i,x.text])),
     ...Object.fromEntries(f.evidence.map((x,i)=>['f.evidence/'+i,x.text]))};
    if(q.target)fields.target=q.target[1];
    for(const [field,t] of Object.entries(fields)){
     const hits=intersection(ggrams,grams(t,Math.min(4,tokens(hidden).length)));
     if(hits.length)emit('L1_GAP_REVEAL',q.id,field,{hits});
    }
   }
   const correct=q.choices[q.answer],others=q.choices.filter((_,i)=>i!==q.answer);
   const n=Math.min(3,tokens(correct).length);
   const othersGrams=new Set(others.flatMap(o=>[...grams(o,n)]));
   const unique=new Set([...grams(correct,n)].filter(x=>!othersGrams.has(x)));
   for(const [field,t] of Object.entries(tips)){
    coverage.tips++;
    const hits=intersection(unique,grams(t,n));
    const quotes=quoteFragments(t).filter(x=>tokens(x).length&&hasTokens(correct,x)&&!others.some(o=>hasTokens(o,x)));
    // A Czech explicit key declaration (including the RA10 M2 translation
    // example) is forbidden in first-step tips, even without lexical overlap.
    const direct=/\bsprávn[áýéou]\s+(?:je|odpověď\s+je|možnost\s+je|věta\s+je)\b|\b(?:the\s+)?correct\s+(?:answer|option)\s+is\b/iu.test(t);
    if(hits.length||quotes.length||direct)emit('L2_TIP_REVEAL',q.id,field,{hits,quotes,direct});
   }
  }
 }
 const rankGroups=[...groups.values()].sort((a,b)=>(a.group+'/'+a.metric+'/'+a.options).localeCompare(b.group+'/'+b.metric+'/'+b.options)).map(g=>{
  const cap=reviewCap(g.n,g.options);
  return {...g,cap,overCap:g.mass.map(x=>Math.max(0,x-cap)),rates:g.mass.map(x=>Number((x/UNITS/g.n*100).toFixed(2)))};
 });
 return {coverage,findings,rankGroups,rows,gapTips};
}
function contract(data,baseline){
 const violations=[];
 const expectedAxes=core.LANGUAGES.slice().sort(),expectedLevels=core.LEVELS.slice().sort();
 if(JSON.stringify(Object.keys(data).sort())!==JSON.stringify(expectedAxes))violations.push({code:'LANGUAGE_AXIS'});
 for(const lang of core.LANGUAGES){
  if(JSON.stringify(Object.keys(data[lang]||{}).sort())!==JSON.stringify(expectedLevels))violations.push({code:'LEVEL_AXIS',lang});
  for(const level of core.LEVELS){
   const v=data[lang][level],b=baseline[lang][level],variant=lang+'/'+level;
   // RA10-C editorial scope: all 24 reading texts and omitted sentences,
   // variant metadata, IDs, key positions, item kind/tab and option count
   // remain immutable. A future intentional change needs its own reviewed
   // contract; updating only a manifest cannot grant that permission.
   const {questions:qs,...metadata}=v,{questions:bqs,...oldMetadata}=b;
   try{assert.deepEqual(metadata,oldMetadata);}catch{violations.push({code:'SOURCE_TEXT_OR_GAP_CHANGED',variant});}
   if(qs.length!==bqs.length)violations.push({code:'QUESTION_COUNT',variant});
   for(const [i,q] of qs.entries()){
    const before=bqs[i];
    if(!before||q.id!==before.id||q.kind!==before.kind||q.tab!==before.tab||q.choices.length!==before.choices.length)
     violations.push({code:'ITEM_CONTRACT_CHANGED',variant,id:q.id});
    if(before&&q.answer!==before.answer)violations.push({code:'KEY_POSITION_CHANGED',variant,id:q.id,before:before.answer,after:q.answer});
   }
  }
 }
 return violations;
}
function compare(current,baseline){
 const failures=[],debt=[];
 // Strict zero leakage / structural findings. Only existing, exact stem quote
 // findings may temporarily remain as debt. Changed wording requires review.
 const known=new Set(baseline.findings.filter(f=>f.code==='STEM_QUOTE_NOT_VERBATIM').map(idOf));
 for(const f of current.findings){
  if(f.code==='STEM_QUOTE_NOT_VERBATIM'&&known.has(idOf(f)))debt.push(f);
  else failures.push(f);
 }
 const prev=new Map(baseline.rankGroups.map(g=>[g.group+'/'+g.metric+'/'+g.options,g]));
 for(const g of current.rankGroups){
  const key=g.group+'/'+g.metric+'/'+g.options,b=prev.get(key);
  if(!b||b.n!==g.n){failures.push({code:'RANK_GROUP_CHANGED',group:key});continue;}
  for(let i=0;i<g.options;i++){
   const mass=g.mass[i],limit=Math.max(g.cap,b.mass[i]);
   if(mass>limit)failures.push({code:'LENGTH_RANK_REGRESSION',group:key,rank:i+1,mass,limit,rate:g.rates[i]});
   if(mass>g.cap)debt.push({code:'LENGTH_RANK_DEBT',group:key,rank:i+1,mass,cap:g.cap,rate:g.rates[i],contributors:g.contributors[i]});
  }
 }
 if(current.rankGroups.length!==baseline.rankGroups.length)failures.push({code:'RANK_GROUP_COUNT'});
 return {failures,debt};
}
async function validated(source){
 const data=core.parseReadingData(source),bank=core.parseSmartFeedback(source);
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=core.variantFromData(data,lang,level);
  await core.validateSmartFeedback(source,'rl-asteroids',lang,level,v);
 }
 return {data,bank};
}
function historical(){
 const source=execFileSync('git',['show',BASE+':language-skills-hub/'+card],{cwd:repo,maxBuffer:16000000}).toString('utf8');
 assert.equal(sha(source),BASE_SHA,'immutable audited baseline integrity');
 return source;
}
async function evaluate(source,baselineSource=historical()){
 const old=await validated(baselineSource),live=await validated(source);
 const baseline=audit(old.data,old.bank),current=audit(live.data,live.bank);
 const comparison=compare(current,baseline);
 const failures=[...contract(live.data,old.data),...comparison.failures];
 return {schema:'LSH_RA10_SEMANTIC_REPORT_V1',baselineCommit:BASE,baselineSourceSHA256:sha(baselineSource),candidateSHA256:sha(source),
  status:failures.length?'FAIL':comparison.debt.length?'PASS_NO_REGRESSION_WITH_OPEN_DEBT':'PASS_CLEAN',
  referenceReady:failures.length===0&&comparison.debt.length===0,failures,debt:comparison.debt,
  coverage:current.coverage,rankUnit:UNITS,reviewThreshold:'rank mass <= floor(n * (1/options + 0.15)); ties shared uniformly; heuristic only',
  rankGroups:current.rankGroups,items:current.rows,gapTips:current.gapTips,baselineCoverage:baseline.coverage};
}
async function main(){
 const args=process.argv.slice(2);
 if(args.some(a=>a!=='--require-clean'&&!a.startsWith('--report=')))throw Error('Use [--require-clean] [--report=path]');
 const report=await evaluate(fs.readFileSync(path.join(root,card),'utf8'));
 const output=args.find(a=>a.startsWith('--report='));
 if(output){const file=path.resolve(output.slice(9));fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');}
 console.log(JSON.stringify({status:report.status,referenceReady:report.referenceReady,coverage:report.coverage,
  failures:report.failures,quoteDebt:report.debt.filter(x=>x.code==='STEM_QUOTE_NOT_VERBATIM'),
  rankDebtGroups:report.debt.filter(x=>x.code==='LENGTH_RANK_DEBT').map(({contributors,...x})=>x),
  pooledCharacterRanks:report.rankGroups.filter(x=>x.group.startsWith('ALL/')&&x.metric==='characters').map(x=>({group:x.group,n:x.n,mass:x.mass,rates:x.rates})),
  note:'Automated linguistic heuristics, not a proof of item validity. Full gap-tip desk review and F01/F02 remain separate.'},null,2));
 if(report.failures.length||(args.includes('--require-clean')&&!report.referenceReady))process.exitCode=1;
}
module.exports={BASE,BASE_SHA,UNITS,lengthRanks,reviewCap,quoteFragments,verbatim,audit,contract,compare,historical,validated,evaluate};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
