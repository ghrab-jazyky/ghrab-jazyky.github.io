'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),R=require('./R9B_core.cjs');
const dir=process.env.CQ_R9_ARTIFACT||path.resolve(__dirname,'../../../cq-r9a-build');
const child=fs.readFileSync(path.join(dir,'child.html'),'utf8');
a.equal(crypto.createHash('sha256').update(child).digest('hex'),'8df2024eed6e0f46e646d68c2f4c8ebc5790fde11975c9c1c01ee73aee45dd46');
const script=child.match(/<script>([\s\S]*?)<\/script>/)[1],box={};vm.runInNewContext(script.slice(script.indexOf('/* CQ-R2.1:'),script.indexOf('(function game(){')),box);const old=box.CQ_ET_R2;
const order=(seed,r)=>Array.from(old.orderFor(seed,r));
test('exact old seeded order, unique route, minimal constraints and indispensable partner information',()=>{
 let cases=0,relations=0;const distributions={};
 for(let seed=1;seed<=256;seed++)for(let r=0;r<3;r++)for(const level of R.levels){
  const seq=order(seed,r),t=R.create(seed,r,seq,'en',level,'pair');
  a.deepEqual(R.solve(t.facts,r),[seq]);
  a.ok(t.facts.length>=2);a.ok(t.roles.a.length&&t.roles.b.length);
  for(let j=0;j<t.facts.length;j++)a.ok(R.solve(t.facts.filter((_,k)=>k!==j),r).length>1,'every constraint necessary');
  if(level!=='C2'){
   for(const role of ['a','b'])a.ok(R.solve(t.roles[role].map(n=>t.records[n.id-1].fact),r).length>1,'each private role is underdetermined alone');
  }else{
   a.equal(t.roles.a.length,t.records.length);a.equal(t.roles.b.length,t.records.length);
   for(const record of t.records){a.equal(R.matches(record.opposite,seq),false);for(const route of R.permutations(R.rooms[r]))a.notEqual(R.matches(record.fact,route),R.matches(record.opposite,route),'C2 branches exact logical complements; rule alone gives no solution restriction')}
  }
  if(['B2','C1','C2'].includes(level))a.ok(t.facts.some(f=>['gap','apart'].includes(f.kind)));
  for(const f of t.facts){a.equal(R.matches(f,seq),true);(distributions[level]??={})[f.kind]=((distributions[level]??={})[f.kind]||0)+1;relations++}
  cases++;
 }
 console.log('R9B_CONSTRAINTS '+JSON.stringify({cases,relations,distributions}));a.equal(cases,4608);
});
test('all four languages and six levels: whole-plan gate, distractor truth, role view, deterministic review',()=>{
 let cases=0,questions=0,wrongRoutes=0,wrongAnswers=0;
 for(let seed=1;seed<=32;seed++)for(let r=0;r<3;r++)for(const l of R.langs)for(const level of R.levels)for(const mode of R.modes){
  const seq=order(seed,r),t=R.create(seed,r,seq,l,level,mode),t2=R.create(seed,r,seq,l,level,mode,1);
  a.deepEqual(t.facts,t2.facts);a.deepEqual(t.notes,t2.notes);a.deepEqual(t.sequence,seq);
  a.ok(t.notes.every(n=>n.text.length>5&&!/undefined|null/.test(n.text)));
  if(l==='de')a.ok(t.notes.every(n=>!n.text.includes('Instrument, das läutet')));
  const answers=Object.fromEntries(t.questions.map(q=>[q.id,q.answer]));
  for(const q of t.questions){a.equal(q.options.length,3);a.equal(new Set(q.options.map(o=>o.text)).size,3);a.deepEqual(q.alternatives.map(f=>R.matches(f,seq)),q.options.map(o=>o.id===q.answer));questions++;
   const wrong=q.options.find(o=>o.id!==q.answer).id;a.equal(R.evaluate(t,seq,{...answers,[q.id]:wrong}),'review');wrongAnswers++;
  }
  a.equal(R.evaluate(t,seq,answers),'accepted');
  const wrong=[...seq];[wrong[0],wrong[1]]=[wrong[1],wrong[0]];a.equal(R.evaluate(t,wrong,answers),'review');wrongRoutes++;
  a.equal(R.evaluate(t,[],answers),'incomplete');a.equal(R.evaluate(t,seq,{}),'incomplete');a.equal(R.evaluate(t,seq.map(()=>seq[0]),answers),'incomplete');
  for(const role of ['a','b','plan','solo']){
   const view=R.publicView(t,role),text=JSON.stringify(view);a.ok(!text.includes('"answer"')&&!text.includes('"sequence"')&&!text.includes('"alternatives"')&&!text.includes('"fact"'));
   if(role==='plan'||(mode==='pair'&&role==='solo'))a.deepEqual(view.notes,[]);
  }
  cases++;
 }
 console.log('R9B_LANGUAGE_GATE '+JSON.stringify({cases,questions,wrongRoutes,wrongAnswers}));a.equal(cases,4608);
});
test('no fixed first/last mention route at B1+; text-based optimistic shortcut benchmark, not student outcomes',()=>{
 const stats={};
 // Scan actual localized wording (both explicit and descriptive noun phrases).
 // No answer key or graph is used by these simple baselines.
 for(let seed=1;seed<=128;seed++)for(let r=0;r<3;r++)for(const l of R.langs)for(const level of ['B1','B2','C1','C2']){
  const seq=order(seed,r),t=R.create(seed,r,seq,l,level,'solo'),text=t.notes.map(n=>n.text).join(' ').toLocaleLowerCase(),items=[];
  for(const key of t.fragments){
   const words=[R.word(l,key),R.word(l,key,true),R.word(l,key,false,1),R.word(l,key,true,1)].map(s=>s.toLocaleLowerCase());
   const hits=words.flatMap(w=>{const out=[];let p=-1;while((p=text.indexOf(w,p+1))>=0)out.push(p);return out});
   if(hits.length)items.push({key,first:Math.min(...hits),last:Math.max(...hits)});
  }
  const h=[['first','first',1],['reverseFirst','first',-1],['last','last',1],['reverseLast','last',-1]];
  const key=l+'/'+level,st=stats[key]??={total:0,first:0,reverseFirst:0,last:0,reverseLast:0,implicitSymbols:0};st.total++;
  // Unique solution can deliberately leave one fragment unmentioned; grant
  // the shortcut bot the OPTIMAL insertion of that fragment (upper bound).
  a.ok(items.length>=seq.length-1,'more than one unmentioned fragment: lexical recognition or logic defect');
  if(items.length!==seq.length)st.implicitSymbols++;
  const mentioned=seq.filter(k=>items.some(x=>x.key===k));
  for(const [name,field,direction] of h){const guess=[...items].sort((a,b)=>direction*(a[field]-b[field])).map(x=>x.key);if(guess.every((x,j)=>x===mentioned[j]))st[name]++}
 }
 console.log('R9B_HEURISTICS '+JSON.stringify(stats));
 for(const [k,v] of Object.entries(stats)){
  for(const mode of ['first','reverseFirst','last','reverseLast'])a.ok(v[mode]/v.total<0.6,k+' shortcut '+mode+' '+v[mode]+'/'+v.total);
 }
 fs.mkdirSync(path.resolve(__dirname,'../../../cq-r9b-evidence'),{recursive:true});fs.writeFileSync(path.resolve(__dirname,'../../../cq-r9b-evidence/heuristics.json'),JSON.stringify(stats,null,2)+'\n');
});
