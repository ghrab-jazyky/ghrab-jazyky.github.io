'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const core=require('../self-check/reading/reading-core.js');
const release=require('../../tools/asteroids-practice-release.cjs');
const {sha}=require('../scripts/certify-ra09-integration.cjs');
const cards=[
 {slug:'instant-messages',name:'Instant Messages',version:'2',pin:release.instant,wrongCount:1008,
  sourceHash:'0a4f0714a13aebec23f3b4215aaef2edffe531bc8374cb1cd19b0db7602c73c6'},
 {slug:'email-friend',name:'An Email from a Friend',version:'2',pin:release.email,wrongCount:969,
  sourceHash:'4243594e4b86dbc00901705363f306e8ac831fa52183f87dc645cb6400f8e1fb'},
 {slug:'can-mistakes',name:'Can Mistakes',version:'4.3',pin:release.mistakes,wrongCount:960,
  sourceHash:'0fb6e2669eaa522a0eb28a6e0c860aa6fda5c8ebad46b46ca5448d9f92af068d'},
 {slug:'plastic-ocean',name:'Plastic in Our World',version:'2',pin:release.plastic,wrongCount:1038,
  sourceHash:'e098bc6d9cb01e9ba45ec72412f9165d626d9c532c5b17aae2f162b633de03ab'}
];
for(const {slug,name,version,pin,wrongCount,sourceHash} of cards){
 const topic='rl-'+slug,profile=core.referenceProfile(topic);
 const html=fs.readFileSync(path.join(__dirname,'../cteni',slug,'index.html'),'utf8');
 const data=core.parseReadingData(html);

 test(name+' preserves the original questions, keys, passages, glossary and answer namespace',()=>{
  const source=html.match(/^const (?:DATA|GLOSSARY)=.*\n/gm);
  assert.equal(source.length,2);
  assert.equal(sha(source.join('')),sourceHash);
  assert.equal(sha(html),pin);
  assert.equal(require('../version.json').contentHashes[topic],pin);
  assert.ok(html.includes("memoryKey='reading-lab-answers:'+TOPIC_ID+':v"+version+"'"));
  assert.doesNotMatch(html.replace(source[1],""),/open-task|openAnswer|openQuestion|openHead|openNote|asteroids/i);
  for(const other of ['rl-asteroids',...cards.map(card=>'rl-'+card.slug)]){
   if(other!==topic)assert.throws(()=>core.parseSmartFeedback(html,core.referenceProfile(other)));
  }
 });

 test(name+' covers every response including skipped questions in all 24 variants',async()=>{
  let variants=0,questions=0,wrong=0;
  for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
   const v=core.variantFromData(data,lang,level);
   const bank=await core.validateSmartFeedback(html,topic,lang,level,v,profile);
   variants++;
   for(const q of v.questions){
    const f=bank.questions[q.id],answer=q.choices[q.answer].toLowerCase().replace(/\.$/,'');
    const hints=[f.unanswered,...Object.values(f.distractors)];
    for(const {tip} of hints){
     if(q.kind==='gap')assert.ok(!tip.includes(v.gap.sentence),q.id);
     if(answer.length>4)assert.ok(!tip.toLowerCase().includes(answer),q.id+' reveals answer');
    }
   }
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
     assert.ok(!f.whyWrong.includes(f.correctWhy),item.id);
     assert.equal(core.resolveSmartFeedback({...item,prompt:'mismatch'},bank,v),null);
     wrong++;
    }
   }
  }
  assert.deepEqual([variants,questions,wrong],[24,360,wrongCount]);
 });
}
