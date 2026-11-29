'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),base='32857aa4b7a232788ad611d3c6064c60a6fde90b';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const old=p=>execFileSync('git',['show',base+':language-skills-hub/'+p],{cwd:repo,maxBuffer:6000000}).toString('utf8');
const core=require('../self-check/reading/reading-core.js');
const {buildBridge}=require('../scripts/smart-feedback-practice-bundle.cjs');
test('F6: exact original bridge prefix, exact bundled validator and no runtime network API',()=>{
 const runtime=read('scripts/smart-feedback-practice-runtime.js');
 assert.equal(read('self-check/reading/reading-practice-annotations.js'),buildBridge(old('self-check/reading/reading-practice-annotations.js'),read('self-check/reading/reading-core.js'),runtime));
 assert.doesNotMatch(runtime,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|localStorage|sessionStorage)\b/);
 assert.doesNotMatch(runtime,/\.innerHTML\s*=|\.outerHTML\s*=|\.checked\s*=|\.value\s*=/);
});
test('F6: certified TEST runtime, bank, scoring, annotations, exports and lock bytes unchanged',()=>{
 for(const p of ['cteni/asteroids/index.html','self-check/reading/reading-core.js','self-check/reading/reading.js','self-check/reading/reading.css','self-check/reading/index.html','self-check/reading/reading-annotations.js','self-check/results/pdf-report.js','self-check/results/grade-core.js','self-check/results/export-core.js','self-check/session/session-ui.js','self-check/session/attempt-core.js','self-check/session/tab-guard.js','self-check/session/unlock-gestures.js','printouts/rl-asteroids/manifest-all.json']){
  assert.equal(createHash('sha256').update(read(p)).digest('hex'),createHash('sha256').update(old(p)).digest('hex'),p);
 }
});
test('F6: exact Christmas Quest JP5b or AU5 release and corresponding production manifest; other runtime bytes unchanged',()=>{
 const release='74f9ce793a2146a13d079ee77f2c2a89b7e20b8c';
 const candidate='33ffc221ad1e1d3b662ec322ab43440d538af415';
 const game='konverzace/christmas-quest/index.html';
 const pinJP='7f29f1048e3c6a53c8bc621ff98559cf32bb52948c5d13643afc69606c269d96';
 const pinAU='2a4387c10e0154f33198d5b9f6055eb38353676c9b0dd5b3f18ff4e7126f3848';
 const actualPin=createHash('sha256').update(fs.readFileSync(path.join(root,game))).digest('hex');
 assert.ok([pinJP,pinAU].includes(actualPin),'Unknown Christmas Quest runtime');
 // Two exact historical pairs; no arbitrary manifest or runtime changes are permitted.
 const selected=actualPin===pinJP?release:candidate;
 const expectedBlob=(ref,p)=>execFileSync('git',['rev-parse','--verify',ref+':language-skills-hub/'+p],{cwd:repo,encoding:'utf8'}).trim();
 for(const p of ['version.json',game,'data/cards.json','assets/temporary-test-lock.js','assets/hub.js']){
  const expected=expectedBlob(p==='version.json'||p===game?selected:release,p);
  assert.match(expected,/^[0-9a-f]{40}$/);
  const actual=execFileSync('git',['hash-object','--no-filters','--',path.join(root,p)],{cwd:repo,encoding:'utf8'}).trim();
  assert.equal(actual,expected,p);
 }
 const manifest=JSON.parse(read('version.json'));
 assert.equal(manifest.contentHashes['cl-christmas-quest'],actualPin,'runtime/manifest pair');
 // The AU5 manifest is permitted only as the one-hash extension of JP5b.
 const original=JSON.parse(execFileSync('git',['show',release+':language-skills-hub/version.json'],{cwd:repo,encoding:'utf8'}));
 assert.deepEqual({...manifest,contentHashes:{...manifest.contentHashes,'cl-christmas-quest':pinJP}},original,'all other manifest fields unchanged');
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
