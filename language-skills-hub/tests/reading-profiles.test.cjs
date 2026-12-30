'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const core=require('../self-check/reading/reading-core.js');
const grade=require('../self-check/results/grade-core.js');
const config=require('../scripts/reading-profiles.json');
const {compile,outputs,verifyContent}=require('../scripts/reading-profiles.cjs');
const {readingCatalogRegistry}=require('../scripts/reading-catalog-capabilities.cjs');
const release=require('../../tools/asteroids-practice-release.cjs');
const {sha}=require('../scripts/certify-ra09-integration.cjs');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');

test('Reading profiles match both offline registries and only approved topics have feedback',async()=>{
 for(const [file,expected] of Object.entries(outputs()))assert.ok(read(file)===expected,file);
 const {active}=compile();
 assert.deepEqual(active.map(p=>p.topicId),['rl-asteroids','rl-can-mistakes','rl-plastic-ocean','rl-email-friend','rl-instant-messages']);
 for(const row of config){
  const profile=core.referenceProfile(row.topicId);
  assert.equal(core.practiceReferenceProfile(row.practiceTopicId),profile);
  assert.equal(!!profile,row.mode==='reference');
  assert.equal(!!readingCatalogRegistry.forTopic(row.topicId),!!row.catalog);
 }
 await verifyContent();
});

test('Reject missing, duplicate, misrouted or unprepared cards before generating assets',t=>{
 const invalid=(change,re)=>{const copy=structuredClone(config);change(copy);assert.throws(()=>compile(copy),re)};
 invalid(rows=>rows.pop(),/explicit mode/);
 invalid(rows=>rows.push(rows[0]),/duplicate/);
 invalid(rows=>rows[0].practiceTopicId='wrong-topic',/mismatch/);
 invalid(rows=>rows[4].practiceTopicId='an-email-from-a-friend',/duplicate/);
 invalid(rows=>rows[1].mode='auto',/Unsupported/);
 const original=fs.readFileSync;
 const target=path.resolve(__dirname,'../cteni/instant-messages/index.html');
 t.mock.method(fs,'readFileSync',(file,...args)=>{
  const data=original(file,...args);
  return file===target?data.replaceAll('reading-practice-annotations.js',''):data;
 });
 assert.throws(()=>compile(config),/Missing practice bridge: rl-instant-messages/);
});

test('Asteroids reference v1: source, 24 variants, 360 questions, 1689 answer states and grade boundaries',()=>{
 const html=read('cteni/asteroids/index.html');
 assert.equal(sha(html),release.practice);
 assert.equal(sha(read('printouts/rl-asteroids/manifest-all.json')),release.pdfManifest);
 for(const [file,digest] of Object.entries(release.feedbackFiles))assert.equal(sha(read(file)),digest,file);
 const p=core.referenceProfile('rl-asteroids'),data=core.parseReadingData(html);
 let questions=0,states=0,results=0;
 for(const lang of p.languages)for(const level of p.levels){
  const v=core.variantFromData(data,lang,level),n=v.questions.length;
  questions+=n;
  for(const q of v.questions)states+=q.choices.length+1;
  for(let i=0;i<=n;i++){
   const answers=Object.fromEntries(v.questions.slice(0,i).map(q=>[q.id,q.answer]));
   const report=core.score(v,answers);
   assert.equal(report.points,i);
   assert.equal(report.unanswered,n-i);
   const rounded=Math.floor(100*i/n+0.5);
   assert.equal(grade.proposal(i,n).grade,1+[88,74,59,44].filter(min=>rounded<min).length);
   results++;
  }
 }
 assert.deepEqual([p.variantKeys.length,questions,states,results],[24,360,1689,384]);
});
