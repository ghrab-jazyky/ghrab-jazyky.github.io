'use strict';
// Browser expectations must come from the independently recorded editorial chain,
// not from the very DOM/source that the browser test is supposed to verify.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),core=require('../self-check/reading/reading-core.js');
const RA05='4f2b25863632216e1d215bc09f71753429146e4f',CERTIFIED='1e625be8b6942bae87e08309762ed46f617c89a6';
const file='cteni/asteroids/index.html';
const at=(ref,p)=>execFileSync('git',['show',ref+':language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000}).toString('utf8');
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=s=>createHash('sha256').update(s).digest('hex');
const clone=x=>JSON.parse(JSON.stringify(x));
function ledger(p){const immutable=at(CERTIFIED,p);assert.equal(read(p),immutable,'ledger drift: '+p);return JSON.parse(immutable);}
const RA09='11459aa5e6c89abfe9831fed795ffd74d8f3fc14',RA10='d57dca203c0c70a5b6bbc9dfe1ffac0eda28e451',C6='e78b5f48778e9fb552b2cfde17903fb00a4d1ce7';
const before=at(RA05,file),live=at(RA09,file),successor=at(RA10,file),practice=read(file);
assert.equal(sha(successor),'a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1','exact RA10 source');
assert.equal(sha(practice),'96207030659b4b4edc676bbbcd9a3e6ff1fa586d8eb655a386f3dd3867888c3f','exact practice source');
assert.deepEqual(core.parseReadingData(practice),core.parseReadingData(successor));
assert.deepEqual(core.parseSmartFeedback(practice),core.parseSmartFeedback(successor));
assert.equal(sha(before),'b2f1e441f0fab4d55909b1ebf606f56dc2ba3a6ae5040ad3656b46826c087bd1','RA05 historical source');
assert.equal(sha(live),'f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264','exact certified RA09 source');
const baseData=core.parseReadingData(before),baseBank=core.parseSmartFeedback(before);
const liveData=core.parseReadingData(live),liveBank=core.parseSmartFeedback(live);
const oldById=new Map(),expectedById=new Map();
for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
 const key=lang+'/'+level,v=baseData[lang][level];
 for(const q of v.questions){
  assert.ok(!oldById.has(q.id),q.id);
  const x={lang,level,question:clone(q),feedback:clone(baseBank.variants[key].questions[q.id])};
  oldById.set(q.id,x);expectedById.set(q.id,clone(x));
 }
}
assert.equal(oldById.size,360);
const ra04f=ledger('docs/ra04f-c2/PROPOSAL.json'),ra06a=ledger('docs/ra06a/PROPOSAL.json'),ra06b=ledger('docs/ra06b/PROPOSAL.json');
assert.deepEqual([ra04f.edits.length,ra06a.edits.length,ra06b.edits.length],[23,34,39]);
function pair(x){return {question:x.question,feedback:x.feedback};}
for(const e of ra04f.edits){
 const x=oldById.get(e.id);assert.ok(x,e.id);
 assert.deepEqual(pair(x),e.after,'immutable RA04F proof: '+e.id);
 assert.equal(e.lang,x.lang);assert.equal(e.level,x.level);
}
const successors=new Set();
for(const e of [...ra06a.edits,...ra06b.edits]){
 const x=expectedById.get(e.id);assert.ok(x,e.id);assert.ok(!successors.has(e.id),e.id);successors.add(e.id);
 assert.equal(e.lang,x.lang);assert.equal(e.level,x.level);
 assert.deepEqual(pair(x),e.before,'editorial chain before: '+e.id);
 assert.equal(e.after.question.id,e.id);assert.equal(e.after.question.answer,x.question.answer);
 assert.equal(e.after.feedback.correctIndex,e.after.question.answer);
 x.question=clone(e.after.question);x.feedback=clone(e.after.feedback);
}
assert.equal(successors.size,73);
for(const e of ra04f.edits)assert.ok(successors.has(e.id),'missing successor for '+e.id);
const decisions=new Map();let revised=0;
for(const f of ['TIPS_A1_B1.json','TIPS_B2.json','TIPS_C1.json','TIPS_C2.json']){
 const d=ledger('docs/ra06c/'+f);
 assert.deepEqual(d.edits,d.decisions.filter(e=>e.disposition==='REVISE'));
 for(const e of d.decisions){
  const k=e.id+'/'+e.field,x=expectedById.get(e.id);assert.ok(x,e.id);assert.ok(!decisions.has(k),k);decisions.set(k,e);
  assert.equal(e.lang,x.lang);assert.equal(e.level,x.level);
  const m=/^D(\d+)\.tip$/.exec(e.field);
  assert.ok(m||e.field==='unanswered.tip',k);
  const target=m?x.feedback.distractors[m[1]]:x.feedback.unanswered;
  assert.ok(target,k);assert.equal(target.tip,e.before,'RA06C before '+k);
  if(e.disposition==='REVISE'){assert.equal(typeof e.after,'string');assert.notEqual(e.after,e.before,k);target.tip=e.after;revised++;}
  else assert.equal(e.disposition,'RETAIN_DESK_REVIEW',k);
 }
}
assert.equal(decisions.size,1329);assert.equal(revised,184);
let checked=0,tipStates=0;
for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
 const key=lang+'/'+level,original=baseData[lang][level],actual=liveData[lang][level];
 const {questions:bq,...btext}=original,{questions:aq,...atext}=actual;
 assert.deepEqual(atext,btext,'reading text and metadata '+key);assert.equal(aq.length,bq.length);
 for(let i=0;i<aq.length;i++){
  const q=aq[i],x=expectedById.get(q.id),historical=bq[i];
  assert.ok(x,q.id);assert.equal(q.id,historical.id);assert.equal(q.answer,historical.answer);
  assert.deepEqual(q,x.question,'certified question '+q.id);
  assert.deepEqual(liveBank.variants[key].questions[q.id],x.feedback,'certified feedback '+q.id);
  for(const field of [...Object.keys(x.feedback.distractors).map(k=>'D'+k+'.tip'),'unanswered.tip']){
   assert.ok(decisions.has(q.id+'/'+field),'missing decision '+q.id+'/'+field);tipStates++;
  }
  checked++;
 }
}
assert.equal(checked,360);assert.equal(tipStates,1329);
// The complete historical RA09 ledger was checked above, on immutable bytes.
// Extend the independent expected items only with the four exact C6 ledgers.
const ra10Edits=new Map(),successorData=core.parseReadingData(successor),successorBank=core.parseSmartFeedback(successor);
for(const name of ['PROPOSAL_EN_AND_QUOTES.json','PROPOSAL_ES.json','PROPOSAL_DE.json','PROPOSAL_FR.json']){
 const p='docs/ra10c/'+name,raw=at(C6,p);
 assert.equal(read(p),raw,'RA10 ledger drift '+p);
 const l=JSON.parse(raw);assert.equal(l.baseCommit,RA09);assert.equal(l.baseSourceSHA256,'f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264');
 for(const e of l.edits){
  assert.ok(!ra10Edits.has(e.id),e.id);const x=expectedById.get(e.id);assert.ok(x,e.id);
  assert.equal(e.lang,x.lang);assert.equal(e.level,x.level);assert.deepEqual(pair(x),e.before);
  assert.equal(e.after.question.answer,x.question.answer);assert.deepEqual(e.after.feedback,x.feedback);
  x.question=clone(e.after.question);ra10Edits.set(e.id,e);
 }
}
assert.equal(ra10Edits.size,94);
for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
 const key=lang+'/'+level,a=liveData[lang][level],b=successorData[lang][level];
 assert.deepEqual({...a,questions:[]},{...b,questions:[]});
 assert.equal(a.questions.length,b.questions.length);
 for(const [i,q]of b.questions.entries()){
  assert.equal(q.id,a.questions[i].id);assert.deepEqual(q,expectedById.get(q.id).question);
  assert.deepEqual(successorBank.variants[key].questions[q.id],expectedById.get(q.id).feedback);
 }
}
function expectedEdits(stage){
 const entries={RA04F:ra04f.edits,RA06A:ra06a.edits,RA06AB:[...ra06a.edits,...ra06b.edits],RA10:[...ra10Edits.values()]}[stage];
 assert.ok(entries,'unknown historical stage');
 return entries.map(e=>({...clone(e),after:clone(pair(expectedById.get(e.id)))}));
}
function expectedF1Bank(){
 const original=ledger('docs/smart-feedback-asteroids-f1/en-B2.json').variants['en/B2'];
 assert.deepEqual(original,baseBank.variants['en/B2'],'immutable F1 EN/B2 bank');
 const expected={...clone(original),questions:Object.fromEntries(Object.keys(original.questions).map(id=>[id,clone(expectedById.get(id).feedback)]))};
 assert.deepEqual(expected,liveBank.variants['en/B2'],'certified RA09 successor F1 bank');
 // Only content-dependent fingerprint changes; all questions' feedback is exact.
 const pinned=core.parseSmartFeedback(at(RA10,file)).variants['en/B2'];
 const current={...expected,sourceFingerprint:pinned.sourceFingerprint};
 assert.deepEqual(current,successorBank.variants['en/B2'],'certified RA10 successor F1 bank');
 return current;
}
module.exports={expectedEdits,expectedF1Bank,summary:Object.freeze({questions:checked,editorialChanges:successors.size,tipStates,revised,ra04f:ra04f.edits.length,ra10:ra10Edits.size})};
