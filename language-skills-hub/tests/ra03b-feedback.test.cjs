'use strict';
const astRelease=require('../../tools/asteroids-practice-release.cjs');
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),ra=require('../scripts/ra03b-feedback-edits.cjs'),core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const history=p=>require('node:child_process').execFileSync('git',['show','d7c235f88dd5f237878bb491d3b5716f0f0a9b75:language-skills-hub/'+p],{cwd:path.dirname(root),maxBuffer:6000000}).toString('utf8');
const source=history('cteni/asteroids/index.html'),prior=ra.revertSource(source),live=read('cteni/asteroids/index.html');
const data=core.parseReadingData(source);
test('RA03B exact three feedback changes and live source hash, no other source changes',()=>{
 assert.equal(ra.applySource(prior),source);
 assert.throws(()=>ra.revertSource(source+'\n'));
 assert.equal(ra.CHANGES.length,3);
 assert.equal(JSON.parse(history('version.json')).contentHashes['rl-asteroids'],ra.AFTER);
 assert.equal(createHash('sha256').update(source).digest('hex'),ra.AFTER);
 assert.deepEqual(data,core.parseReadingData(prior));
 assert.deepEqual(core.parseSmartFeedback(source),ra.changeBank(core.parseSmartFeedback(prior)));
});
// The original fingerprint belongs to the immutable historical revision,
// while live fingerprints are independently recomputed for the C6 content.
test('RA03B target-language clues occur verbatim and resolve from valid banks',async()=>{
 const liveData=core.parseReadingData(live),oldData=core.parseReadingData(source);
 const expected=require('./ra09-certified-editorial.cjs');
 assert.equal(expected.summary.ra10,94);
 assert.equal(createHash('sha256').update(live).digest('hex'),astRelease.practice);
 for(const e of ra.CHANGES){
  for(const [html,data,historical] of [[source,oldData,true],[live,liveData,false]]){
   const v=core.variantFromData(data,e.lang,'B2'),q=v.questions.find(q=>q.id===e.id);
   assert.ok(q);assert.notEqual(q.answer,Number(e.index));
   for(const clue of e.textClues){assert.ok(v.paragraphs[0].includes(clue),clue);assert.ok(e.tip.includes(clue));}
   assert.ok(q.choices[Number(e.index)].includes(e.choiceClue));assert.ok(e.tip.includes(e.choiceClue));
   const bank=await core.validateSmartFeedback(html,'rl-asteroids',e.lang,'B2',v);
   const item=core.score(v,{[e.id]:Number(e.index)}).details.find(x=>x.id===e.id);
   assert.equal(core.resolveSmartFeedback(item,bank,v).tip,e.tip);
   if(historical)assert.equal(bank.sourceFingerprint,core.parseSmartFeedback(prior).variants[e.lang+'/B2'].sourceFingerprint);
   else assert.equal(bank.sourceFingerprint,await core.smartFeedbackFingerprint('rl-asteroids',e.lang,'B2',v));
  }
 }
});
test('RA03B print model: exactly 16 companion text changes, 80 other projections unchanged',()=>{
 const oldCode=require('node:child_process').execFileSync('git',['show','cee927a7db1141799624016fbca55bc02e935a99:language-skills-hub/self-check/reading/print-core.js'],{cwd:path.dirname(root),encoding:'utf8'});
 const moduleShim={exports:{}};new (require('node:vm').Script)('(function(module,exports){'+oldCode+'\n})').runInThisContext()(moduleShim,moduleShim.exports);
 let changed=0,unchanged=0,gaps=0;
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=core.variantFromData(data,lang,level);
  for(const mode of ['practice','test'])for(const format of ['text','all']){
   const before=moduleShim.exports.printable(v,mode,format),after=print.printable(v,mode,format);
   if(v.gap&&mode==='practice'&&format==='text'){assert.notDeepEqual(after,before);changed++;}
   else{assert.deepEqual(after,before);unchanged++;}
   if(v.gap){assert.ok(after.paragraphs[v.gap.p].includes('[…]'));assert.ok(!after.paragraphs.join('\n').includes(v.gap.sentence));gaps++;}
  }
 }
 assert.deepEqual({changed,unchanged,gaps},{changed:16,unchanged:80,gaps:64});
});
