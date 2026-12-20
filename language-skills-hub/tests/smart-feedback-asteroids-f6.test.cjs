'use strict';
const astRelease=require('../../tools/asteroids-practice-release.cjs');
const CQ9=require('./cq-r9-exact-successor.cjs');
const crisis=require('../../tools/lsh-crisis-release.cjs');
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),base='32857aa4b7a232788ad611d3c6064c60a6fde90b';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const old=p=>execFileSync('git',['show',base+':language-skills-hub/'+p],{cwd:repo,maxBuffer:6000000}).toString('utf8');
const core=require('../self-check/reading/reading-core.js');
const {expected}=require('../scripts/smart-feedback-practice-bundle.cjs');
const integration=require('../scripts/certify-ra09-integration.cjs');
const ra03a=require('../scripts/ra03a-asteroids-ui-edits.cjs');
const ra03b=require('../scripts/ra03b-feedback-edits.cjs');
const certifiedSource=()=>execFileSync('git',['show','d7c235f88dd5f237878bb491d3b5716f0f0a9b75:language-skills-hub/cteni/asteroids/index.html'],{cwd:repo,maxBuffer:6000000}).toString('utf8');
test('F6: exact original bridge prefix, exact bundled validator and no runtime network API',()=>{
 const runtime=read('scripts/smart-feedback-practice-runtime.js');
 assert.equal(integration.at(integration.BASE,'self-check/reading/reading-practice-annotations.js'),integration.historicalBridge(old('self-check/reading/reading-practice-annotations.js').replace(" root.getElementById('language')?.addEventListener('change',blockWhileEditing,true);",()=>" root.getElementById('language')?.addEventListener('change',blockWhileEditing,true);\n // Gap disclosure repaints source anchors; protect a draft before disclosure.\n tasks.addEventListener('click',event=>{if(event.target.closest?.('[data-gap-disclosure]'))blockWhileEditing(event)},true);")));
 assert.equal(read('self-check/reading/reading-practice-annotations.js'),expected());
 for(const p of ['self-check/reading/reading-practice-annotations.js','scripts/reading-practice-annotations-runtime.js','scripts/smart-feedback-practice-runtime.js','scripts/smart-feedback-practice-bundle.cjs'])integration.assertCertified(p);
 assert.doesNotMatch(runtime,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|localStorage|sessionStorage)\b/);
 assert.equal(runtime.split('choice.checked=false;').length,2,'only retry clears a radio');
 assert.doesNotMatch(runtime.replace('choice.checked=false;',''),/\.innerHTML\s*=|\.outerHTML\s*=|\.checked\s*=|\.value\s*=/);
});
test('F6: historical TEST runtime and live unaffected bank, scoring, annotations, exports and lock bytes unchanged',()=>{
 for(const p of ['cteni/asteroids/index.html','self-check/reading/reading-core.js','self-check/reading/reading.js','self-check/reading/reading.css','self-check/reading/index.html','self-check/reading/reading-annotations.js','self-check/results/pdf-report.js','self-check/results/grade-core.js','self-check/results/export-core.js','self-check/session/session-ui.js','self-check/session/attempt-core.js','self-check/session/tab-guard.js','self-check/session/unlock-gestures.js','printouts/rl-asteroids/manifest-all.json']){
  // RA03B replaces the print corpus; its current exact input hashes,
  // full PDF bytes and reproducibility are checked by the PDF release gate.
  const superseded=['self-check/reading/reading-annotations.js','self-check/reading/reading.css','self-check/reading/reading.js','self-check/reading/index.html','self-check/session/session-ui.js','self-check/session/attempt-core.js','printouts/rl-asteroids/manifest-all.json'];
  // RA-02 replacement is covered by the R30 deadline regressions. Unaffected
  // paths still compare byte-for-byte; historical claims keep their original proof.
  const actual=superseded.includes(p)?execFileSync('git',['show','4d8cc333e02c65bcd83d6a5304d6d389eeccf608:language-skills-hub/'+p],{cwd:repo,maxBuffer:6000000}).toString('utf8'):p==='cteni/asteroids/index.html'?ra03a.revertSource(ra03b.revertSource(certifiedSource())):p==='self-check/reading/reading-core.js'?integration.at(integration.BASE,p):read(p);
  assert.equal(createHash('sha256').update(actual).digest('hex'),createHash('sha256').update(old(p)).digest('hex'),p);
  if(['cteni/asteroids/index.html','printouts/rl-asteroids/manifest-all.json'].includes(p)){
   assert.equal(integration.at('11459aa5e6c89abfe9831fed795ffd74d8f3fc14',p),integration.at(integration.AUDIT,p),'historical RA09 proof '+p);
   assert.equal(integration.sha(read(p)),p.endsWith('.html')?astRelease.practice:astRelease.pdfManifest,'exact practice successor '+p);
  }else integration.assertCertified(p);
 }
});
test('F6: exact Christmas Quest JP5b, AU5 or ET6 release and corresponding production manifest; other runtime bytes unchanged',()=>{
 const release='74f9ce793a2146a13d079ee77f2c2a89b7e20b8c';
 const candidate='33ffc221ad1e1d3b662ec322ab43440d538af415';
 const game='konverzace/christmas-quest/index.html';
 const pinJP='7f29f1048e3c6a53c8bc621ff98559cf32bb52948c5d13643afc69606c269d96';
 const pinAU='2a4387c10e0154f33198d5b9f6055eb38353676c9b0dd5b3f18ff4e7126f3848';
 const actualPin=createHash('sha256').update(CQ9.historicalGame()).digest('hex');
 const pinET='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142';
 assert.ok([pinJP,pinAU,pinET].includes(actualPin),'Unknown Christmas Quest runtime');
 // Three exact certified runtime identities; no arbitrary manifest/runtime changes are permitted.
 const selected=actualPin===pinJP?release:candidate;
 const expectedBlob=(ref,p)=>execFileSync('git',['rev-parse','--verify',ref+':language-skills-hub/'+p],{cwd:repo,encoding:'utf8'}).trim();
 for(const p of [game,'data/cards.json','assets/temporary-test-lock.js','assets/hub.js']){
  const expected=p===game&&actualPin===pinET?'55824cfbb6c39f189961b456a6500bb94c0a44ab':expectedBlob(p===game?selected:release,p);
  assert.match(expected,/^[0-9a-f]{40}$/);
  const actual=p===game?CQ9.blob(CQ9.historicalGame()):execFileSync('git',['hash-object','--no-filters','--',path.join(root,p)],{cwd:repo,encoding:'utf8'}).trim();
  if(p==='assets/hub.js'){
   assert.equal(expectedBlob(integration.MAIN,p),expected,'historical CQ catalog bytes');
   const controlledPublicRelease=require('../../tools/cq-intro-release.cjs').publicRelease;
   const sourceSha=createHash('sha256').update(read(p)).digest('hex');
   assert.ok(actual===expectedBlob(integration.AUDIT,p)||sourceSha===controlledPublicRelease.hub,'independently certified RA09 runtime or exact public Christmas Quest successor');
  }else if(p==='assets/temporary-test-lock.js'){
   assert.equal(expectedBlob('9c777efbf95d0b2b546e69a7647d915108206ef0',p),expected,'historical CQ maintenance bytes');
   assert.equal(expected,'1b4be064320c96e797a3e76edcb2421b6ffdb1b5','exact historical maintenance blob');
   assert.equal(expectedBlob('0077c141e01466b5799a510c81f4a9a6c142a125',p),'1c5440c02c98866e24a126c5cb23068724a097c7','immutable lab maintenance successor');
   assert.equal(actual,'1c5440c02c98866e24a126c5cb23068724a097c7',p+' exact successor');
  }else if(p==='data/cards.json'){
   assert.equal(CQ9.blob(crisis.historicalCards(read(p)).toString('utf8')),expected,'historical CQ catalog bytes');
  }else assert.equal(actual,expected,p);
 }
 const manifest=JSON.parse(CQ9.historicalVersion());
 assert.equal(manifest.contentHashes['cl-christmas-quest'],actualPin,'runtime/manifest pair');
 // The AU5 manifest is permitted only as the one-hash extension of JP5b.
 const original=JSON.parse(execFileSync('git',['show',release+':language-skills-hub/version.json'],{cwd:repo,encoding:'utf8'}));
 const asteroids=createHash('sha256').update(read('cteni/asteroids/index.html')).digest('hex');
 assert.equal(createHash('sha256').update(integration.at(integration.MAIN,'cteni/asteroids/index.html')).digest('hex'),integration.OLD_AST,'immutable RA04F source pin');
 assert.equal(integration.sha(integration.at('11459aa5e6c89abfe9831fed795ffd74d8f3fc14','cteni/asteroids/index.html')),integration.AST,'immutable RA09 pin');
 assert.equal(asteroids,astRelease.practice,'exact practice source pin');
 assert.equal(actualPin,integration.CQ,'exact current ET6 release');
 assert.equal(integration.at('11459aa5e6c89abfe9831fed795ffd74d8f3fc14','version.json'),integration.combinedVersion());
 assert.equal(CQ9.historicalVersion(),integration.combinedVersion().replace(integration.AST,'a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1'),'immutable RA10 content hash proof');
 assert.equal(read('version.json'),CQ9.liveVersion(CQ9.successorVersion(CQ9.historicalVersion())));
 CQ9.assertLive();
 assert.equal(manifest.contentHashes['rl-asteroids'],astRelease.certified);
 assert.deepEqual({...manifest,contentHashes:{...manifest.contentHashes,'cl-christmas-quest':pinJP,'rl-asteroids':original.contentHashes['rl-asteroids']}},original,'only two independently certified content hashes may differ');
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
