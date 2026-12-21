'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const core=require('../self-check/reading/reading-core.js');
const release=require('../../tools/asteroids-practice-release.cjs');
const {sha}=require('../scripts/certify-ra09-integration.cjs');
const topic='rl-can-mistakes',profile=core.referenceProfile(topic);
const html=fs.readFileSync(path.join(__dirname,'../cteni/can-mistakes/index.html'),'utf8');
const data=core.parseReadingData(html);

test('Can Mistakes preserves the original questions, keys, passages, glossary and answer namespace',()=>{
 const source=html.match(/^const (?:DATA|GLOSSARY)=.*\n/gm);
 assert.equal(source.length,2);
 assert.equal(sha(source.join('')),'0fb6e2669eaa522a0eb28a6e0c860aa6fda5c8ebad46b46ca5448d9f92af068d');
 assert.equal(sha(html),release.mistakes);
 assert.equal(require('../version.json').contentHashes[topic],release.mistakes);
 assert.match(html,/memoryKey='reading-lab-answers:'\+TOPIC_ID\+':v4\.3'/);
 assert.doesNotMatch(html,/open-task|openAnswer|openQuestion|openHead|openNote|asteroids/i);
 assert.throws(()=>core.parseSmartFeedback(html,core.referenceProfile('rl-asteroids')));
});

test('Can Mistakes covers every response including skipped questions in all 24 variants',async()=>{
 let variants=0,questions=0,wrong=0;
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=core.variantFromData(data,lang,level);
  const bank=await core.validateSmartFeedback(html,topic,lang,level,v,profile);
  variants++;
  for(const item of core.score(v,{}).details){
   const f=core.resolveSmartFeedback(item,bank,v);
   assert.equal(f.status,'unanswered');
   assert.ok(f.tip&&f.correctWhy&&f.evidence.length);
   questions++;
  }
  for(let i=0;i<Math.max(...v.questions.map(q=>q.choices.length));i++){
   const choices=Object.fromEntries(v.questions.filter(q=>q.choices.length>i).map(q=>[q.id,i]));
   for(const item of core.score(v,choices).details.filter(x=>x.answered)){
    const f=core.resolveSmartFeedback(item,bank,v);
    if(item.correct){assert.equal(f,null);continue}
    assert.equal(f.status,'wrong');
    assert.ok(f.whyWrong&&f.tip);
    assert.equal(core.resolveSmartFeedback({...item,prompt:'mismatch'},bank,v),null);
    wrong++;
   }
  }
 }
 assert.deepEqual([variants,questions,wrong],[24,360,960]);
});
