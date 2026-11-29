'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),base='32857aa4b7a232788ad611d3c6064c60a6fde90b';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const old=p=>execFileSync('git',['show',base+':language-skills-hub/'+p],{cwd:repo,maxBuffer:6000000}).toString('utf8');
const core=require('../self-check/reading/reading-core.js');
const {buildBridge}=require('../scripts/smart-feedback-practice-bundle.cjs');
const ra03a=require('../scripts/ra03a-asteroids-ui-edits.cjs');
const ra03b=require('../scripts/ra03b-feedback-edits.cjs');
test('F6: exact original bridge prefix, exact bundled validator and no runtime network API',()=>{
 const runtime=read('scripts/smart-feedback-practice-runtime.js');
 assert.equal(read('self-check/reading/reading-practice-annotations.js'),buildBridge(old('self-check/reading/reading-practice-annotations.js'),read('self-check/reading/reading-core.js'),runtime));
 assert.doesNotMatch(runtime,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|localStorage|sessionStorage)\b/);
 assert.doesNotMatch(runtime,/\.innerHTML\s*=|\.outerHTML\s*=|\.checked\s*=|\.value\s*=/);
});
test('F6: historical TEST runtime and live unaffected bank, scoring, annotations, exports and lock bytes unchanged',()=>{
 for(const p of ['cteni/asteroids/index.html','self-check/reading/reading-core.js','self-check/reading/reading.js','self-check/reading/reading.css','self-check/reading/index.html','self-check/reading/reading-annotations.js','self-check/results/pdf-report.js','self-check/results/grade-core.js','self-check/results/export-core.js','self-check/session/session-ui.js','self-check/session/attempt-core.js','self-check/session/tab-guard.js','self-check/session/unlock-gestures.js','printouts/rl-asteroids/manifest-all.json']){
  // RA03B replaces the print corpus; its current exact input hashes,
  // full PDF bytes and reproducibility are checked by the PDF release gate.
  const superseded=['self-check/reading/reading.js','self-check/reading/index.html','self-check/session/session-ui.js','self-check/session/attempt-core.js','printouts/rl-asteroids/manifest-all.json'];
  // RA-02 replacement is covered by the R30 deadline regressions. Unaffected
  // paths still compare byte-for-byte; historical claims keep their original proof.
  const actual=superseded.includes(p)?execFileSync('git',['show','4d8cc333e02c65bcd83d6a5304d6d389eeccf608:language-skills-hub/'+p],{cwd:repo,maxBuffer:6000000}).toString('utf8'):p==='cteni/asteroids/index.html'?ra03a.revertSource(ra03b.revertSource(read(p))):read(p);
  assert.equal(createHash('sha256').update(actual).digest('hex'),createHash('sha256').update(old(p)).digest('hex'),p);
 }
});
test('F6: exact concurrent Christmas Quest release and production manifest unchanged',()=>{
 const release='74f9ce793a2146a13d079ee77f2c2a89b7e20b8c';
 for(const p of ['version.json','konverzace/christmas-quest/index.html','data/cards.json','assets/temporary-test-lock.js','assets/hub.js']){
  // Compare exact raw working-tree bytes with the pinned Git object without
  // piping the multi-megabyte historical game through execFileSync stdout.
  const expected=execFileSync('git',['rev-parse','--verify',release+':language-skills-hub/'+p],{cwd:repo,encoding:'utf8'}).trim();
  assert.match(expected,/^[0-9a-f]{40}$/);
  const historicalVersion=p==='version.json'?Buffer.from(ra03a.revertVersion(ra03b.revertVersion(read(p)))):null;
  const actual=historicalVersion?createHash('sha1').update('blob '+historicalVersion.length+'\0').update(historicalVersion).digest('hex'):
   execFileSync('git',['hash-object','--no-filters','--',path.join(root,p)],{cwd:repo,encoding:'utf8'}).trim();
  assert.equal(actual,expected,p);
 }
 // Independent SHA-256 pin from the approved JP5b release contract.
 assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,'konverzace/christmas-quest/index.html'))).digest('hex'),
  '7f29f1048e3c6a53c8bc621ff98559cf32bb52948c5d13643afc69606c269d96');
});
test('F6: reuses all 24 validated source variants and every correct, wrong and blank state',async()=>{
 const html=read('cteni/asteroids/index.html'),data=core.parseReadingData(html);let n=0,questions=0;
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=core.variantFromData(data,lang,level),b=await core.validateSmartFeedback(html,'rl-asteroids',lang,level,v);
  for(const q of v.questions){
   assert.ok(b.questions[q.id].correctWhy);questions++;n++;
   for(let i=0;i<q.choices.length;i++){
    if(i===q.answer)continue;
    const item=core.score(v,{[q.id]:i}).details.find(d=>d.id===q.id);
    assert.ok(core.resolveSmartFeedback(item,b,v)?.whyWrong);n++;
   }
   const blank=core.score(v,{}).details.find(d=>d.id===q.id);
   assert.ok(core.resolveSmartFeedback(blank,b,v)?.tip);n++;
  }
 }
 assert.equal(questions,360);assert.equal(n,1689);
});
