'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),a=require('node:assert/strict'),crypto=require('node:crypto');
const {test}=require('node:test'),{coreSlice,OLD_CORE,OLD_CHILD,BEFORE}=require('./R9C1_build.cjs');
const root=path.resolve(__dirname,'../../..'),dir=path.join(root,'cq-r9c1-build'),before=path.join(root,'cq-r9b-b01-build');
const hash=v=>crypto.createHash('sha256').update(v).digest('hex');
const oldDoc=fs.readFileSync(path.join(before,'child.html'),'utf8'),newDoc=fs.readFileSync(path.join(dir,'child.html'),'utf8');
a.equal(hash(oldDoc),OLD_CHILD);
const oldScript=oldDoc.match(/<script>([\s\S]*?)<\/script>/)[1],newScript=newDoc.match(/<script>([\s\S]*?)<\/script>/)[1],oldCore=coreSlice(oldScript),newCore=coreSlice(newScript);
a.equal(hash(oldCore),OLD_CORE);
function load(code,key){const x={};vm.runInNewContext(code,x);return x[key]}
const old=load(oldCore,'CQ_ET_R9'),next=load(newCore,'CQ_ET_R9');
const R=load(oldScript.slice(oldScript.indexOf('/* CQ-R2.1:'),oldScript.indexOf('/* CQ-R9-B1:')),'CQ_ET_R2');
const plain=v=>JSON.parse(JSON.stringify(v));
test('exact language-only changes preserve all task facts, accepted routes, answers, option order and retries',()=>{
 let cases=0,questions=0,notes=0;
 for(let seed=1;seed<=32;seed++)for(let r=0;r<3;r++)for(const lang of old.langs)for(const level of old.levels)for(const mode of old.modes)for(const revision of [0,1]){
  const seq=Array.from(R.orderFor(seed,r)),b=old.create(seed,r,seq,lang,level,mode,revision),t=next.create(seed,r,seq,lang,level,mode,revision);
  for(const k of ['sequence','fragments','facts','records'])a.deepEqual(plain(t[k]),plain(b[k]),k);
  a.deepEqual(plain(t.questions.map(q=>({id:q.id,answer:q.answer,alternatives:q.alternatives}))),plain(b.questions.map(q=>({id:q.id,answer:q.answer,alternatives:q.alternatives}))));
  a.deepEqual(plain(t.notes.map(n=>n.id)),plain(b.notes.map(n=>n.id)));for(const role of ['a','b'])a.deepEqual(plain(t.roles[role].map(n=>n.id)),plain(b.roles[role].map(n=>n.id)));
  const ans=Object.fromEntries(t.questions.map(q=>[q.id,q.answer]));a.equal(next.evaluate(t,seq,ans),'accepted');a.equal(next.evaluate(t,[],ans),'incomplete');
  const wrong=[...seq];[wrong[0],wrong[1]]=[wrong[1],wrong[0]];a.equal(next.evaluate(t,wrong,ans),'review');
  for(const q of t.questions){a.equal(new Set(q.options.map(o=>o.text)).size,3);a.equal(next.evaluate(t,seq,{...ans,[q.id]:q.options.find(o=>o.id!==q.answer).id}),'review');questions++}
  for(const n of t.notes){a.doesNotMatch(n.text,/undefined|null|pointed night light|luz nocturna de puntas|spitze Licht am Nachthimmel|spitzen Licht am Nachthimmel|lumière étoilée aux pointes|Instrument, das läutet/);notes++}
  if(level==='A1'||level==='A2'){a.notEqual(t.ui.question(1),b.ui.question(1));a.ok(t.ui.solo.length<b.ui.solo.length)}
  cases++;
 }
 console.log('R9C1_PARITY '+JSON.stringify({cases,questions,notes}));a.equal(cases,9216);
});
test('exact source fixes present and actual child retains heading, named scroll region, mode labels',()=>{
 a.match(newDoc,/<h1 id="area">/);a.match(newDoc,/id="r9Dossier" tabindex="0" role="region" aria-label="Mission dossier"/);
 a.doesNotMatch(newScript,/class="et4-compass"/);a.doesNotMatch(newScript,/Rejoins l'arche|La lumière s'estompe\./);
 a.match(newScript,/La lumière s’estompe\./);a.match(newScript,/PAREJA/);a.match(newScript,/PAIR:'PAAR'/);a.match(newScript,/PAIR:'DUO'/);
 const parent=fs.readFileSync(path.join(dir,'candidate.html'),'utf8');
 a.match(parent,/<header class="top"><a class="skip" href="#main"/);
 a.doesNotMatch(parent,/El pasaporte del viajero|Le passeport du voyageur/);
});
