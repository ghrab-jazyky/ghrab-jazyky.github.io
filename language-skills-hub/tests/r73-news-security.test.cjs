#!/usr/bin/env node
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),topic='ll-how-to-choose-your-news';
const core=require('../self-check/listening/listening-core.js'),attempt=require('../self-check/session/attempt-core.js');
const pdf=require('../self-check/results/pdf-report.js');
const policy=JSON.parse(read('data/test-mode-policy.json'));
const version=JSON.parse(read('version.json'));
const data=core.extractJson(read('poslech/how-to-choose-your-news/index.html'),'DATA');
const session=read('self-check/session/session-ui.js'),student=read('self-check/listening/listening-student.js');
// Stages B/B2 update attempt-core, PDF and the one shared gesture/student engine;
// PR #135 deliberately changes ONLY triangle3 timing and its diagram in the
// shared engine, after deterministic + browser regression review. Keep its
// exact reviewed blob pin; never disable integrity checks.
test('E4 security contract uses the same LSH runtime, with no security fork',()=>{
 // RA-02 supersedes only the three shared runtime pins below, after R30
 // 45/45 contract and 54/54 browser cases (including 12/12 new deadline
 // regressions) passed on 78ae6bc399b48219f922b5d97e9138ce0d2eb066.
 // Previous blobs remain available in the certified base 4d8cc333e02c65bcd83d6a5304d6d389eeccf608.
 // Exact byte checks remain mandatory for every file, including the new runtime.
 const pinned={
  'self-check/listening/listening-student.js':'fa9b56eceeb37525ba7f8eee72c4ed90d0f565bf',
  'self-check/session/attempt-core.js':'6731cea52af8311a5905f1ab863b4bd0224a5087',
  'self-check/session/tab-guard.js':'cb753d0e440eafa06d077fecbbb627afd3f600bf',
   'self-check/session/session-ui.js':'297accfde41ad746203ae4c8009b545ef3331054',
  // F4.2-certified additive local logo preparation and offline download;
  // old 460908927f4e23b4eeb1c653cb2aa4990bbbff19 preserved in git history.
  // All security/event normalization, existing generate/download semantics,
  // and all other E4 runtime blob pins remain protected.
  'self-check/results/pdf-report.js':'2ca55784edbf97d70269ee7e53b77474f1e18665',
   'self-check/session/unlock-gestures.js':'95d405160a3d0811bd1c9f00c7cea6abdbd37f17',
  'self-check/results/export-core.js':'ed51c90758aa2ca3036f54fa96e7fae6c02b585e',
  'data/test-mode-policy.json':'cfd8ce76d8314bcdedc1397dc95ab4fbc7759871'
 };
 for(const [file,expected] of Object.entries(pinned)){
  const b=fs.readFileSync(path.join(root,file));
  const actual=crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex');
  assert.equal(actual,expected,file+' changed outside E4/RA-02 reviewed scope');
 }
 assert.equal(typeof pdf.prepareLocalLogo,'function');
 assert.equal(typeof pdf.downloadLocal,'function');
 assert.equal(typeof pdf.download,'function');
 assert.equal(version.gradedTestsEnabled,false);
 assert.equal(version.officialGradesEnabled,false);
 assert.equal(policy.tamperProofResultsGuaranteed,false);
 assert.equal(policy.clientAnswerKeySecrecyGuaranteed,false);
 const html=read('self-check/listening/student.html');
 for(const f of ['attempt-core.js','tab-guard.js','session-ui.js'])
  assert.ok(html.includes(f),f);
 assert.doesNotMatch(html,/<iframe\b|<video\b|<audio\b|type=["']password/i);
 assert.match(read('self-check/session/unlock-gestures.js'),/const order=\['tl','tr','bl','br'\]/);
  assert.ok(html.includes('unlock-gestures.js'),'Listening student must load the shared unlock engine');
 assert.match(session,/if\(restricted\(\)\)\{lockReason\('restricted-viewport'\);return;\}/);
 assert.match(session,/addEventListener\('beforeprint'/);
 assert.match(session,/lock\('concurrent-tab'\)/);
 assert.match(session,/root\.screen\.width>=720&&d\.w<root\.screen\.width\*0\.70/);
 assert.match(student,/const mistakes=report\.reviewed\.filter\(task=>!task\.correct\)/);
 assert.match(student,/window\.LSHPdfReport\.download/);
 assert.match(student,/exportCore\.downloadDetailed/);
});
test('E4 all NEWS TEST variants score 17 objectives, never exposing correct answers before submit',()=>{
 const catalog=JSON.parse(read('data/cards.json'));
 const entry=catalog.entries.find(e=>e.id===topic);
 assert.ok(entry&&entry.skill==='poslech');
 const keys=require('../self-check/practice-answers/teacher-key.js');
 for(const level of core.LEVELS){
  const v=core.variant(data,level);
  const inputs={gist:v.gist.map(q=>q.correct),detail:v.detail.map(q=>q.correct),
    matching:v.matching.items.map(q=>q.correct),sequence:[],cloze:[]};
  const full=core.assessAuto(v,inputs,topic,level);
  assert.equal(full.objectiveMax,17);
  assert.equal(full.objectiveCorrect,17);
  inputs.gist[0]=(inputs.gist[0]+1)%v.gist[0].options.length;
  const oneWrong=core.assessAuto(v,inputs,topic,level);
  assert.equal(oneWrong.objectiveCorrect,16);
  assert.equal(oneWrong.reviewed.filter(q=>!q.correct).length,1);
  assert.ok(keys.validate(keys.buildListeningTest(v,entry,'en',level,core.cloze(v,topic,level))));
  assert.ok(keys.validate(keys.buildListening(keys.newsPracticeVariant(data,level,v),entry,'en',level)));
 }
});
test('E4 timed NEWS attempt preserves incident chronology, answers and a nonverified report',()=>{
 const saved=new Map(),storage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
 let clock=1794710000000;
 const cfg={skill:'listening',topic,lang:'en',level:'B2',attempt:'r73-unit-abc',limitMinutes:5,now:()=>clock,storage};
 const a=attempt.open(cfg);
 a.start();a.saveAnswers({gist:[0]});clock+=10000;a.interrupt('restricted-viewport');
 assert.equal(a.status().phase,'interrupted');
 assert.throws(()=>a.saveAnswers({gist:[1]}),/not editable/);
 clock+=15000;a.resume();clock+=10000;a.interrupt('hidden');clock+=10000;a.resume();a.finish();
 const restored=attempt.open(cfg).status();
 assert.equal(restored.phase,'submitted');
 assert.deepEqual(restored.answers,{gist:[0]});
 const security=pdf.securityFromAttempt({...restored,tabMonitoringAvailable:true});
 assert.deepEqual(security.events.map(e=>e.kind),
  ['restricted-viewport','teacher-resume','hidden','teacher-resume']);
 assert.equal(security.monitored,true);
});