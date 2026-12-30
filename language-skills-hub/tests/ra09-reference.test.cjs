'use strict';
const astRelease=require('../../tools/asteroids-practice-release.cjs');
const CQ9=require('./cq-r9-exact-successor.cjs');
const crisis=require('../../tools/lsh-crisis-release.cjs');
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const {expected}=require('../scripts/smart-feedback-practice-bundle.cjs');
const base='0a7e3a53a57dfc511f946db1eac8b71ab1f3a53a',sha=b=>createHash('sha256').update(b).digest('hex');
const old=p=>execFileSync('git',['show',base+':language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000}).toString('utf8');
const oldModule={exports:{}};new Function('module','exports',old('self-check/reading/reading-core.js'))(oldModule,oldModule.exports);
const before=oldModule.exports,html=old('cteni/asteroids/index.html'),data=core.parseReadingData(html);
test('RA09 registered scope, existing keys, no automatic onboarding',()=>{
 const p=core.referenceProfile('rl-asteroids');
 assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.variantKeys)&&Object.isFrozen(p.languages));
 assert.equal(p.markerId,'lsh-smart-feedback-asteroids-v1');
 assert.equal(p.annotationStoragePrefix,'lsh-reading-practice-annotations-v1:rl-asteroids:');
 assert.equal(core.practiceReferenceProfile('asteroids-planetary-defence'),p);
 const catalog=JSON.parse(read('data/cards.json'));
 for(const entry of catalog.entries){
  assert.equal(!!core.referenceProfileForCatalog(entry),['rl-asteroids','rl-can-mistakes','rl-plastic-ocean','rl-email-friend','rl-instant-messages'].includes(entry.id));
 }
 const entry=core.readingEntry(catalog,'rl-asteroids');
 for(const patch of [{languages:['en']},{levels:['B2']},{skill:'poslech'},{languages:['en','en','de','fr']}])
  assert.equal(core.referenceProfileForCatalog({...entry,...patch}),null);
 assert.equal(core.referenceProfile('rl-unknown'),null);
 assert.equal(core.practiceReferenceProfile('instant-messages'),core.referenceProfile('rl-instant-messages'));
 assert.equal(read('self-check/reading/reading-practice-annotations.js'),expected());
 assert.doesNotMatch(read('scripts/smart-feedback-practice-runtime.js'),/rl-asteroids|lsh-smart-feedback-asteroids/);
 assert.doesNotMatch(read('scripts/reading-practice-annotations-runtime.js'),/rl-asteroids|asteroids-planetary-defence/);
 assert.doesNotMatch(read('scripts/smart-feedback-practice-bundle.cjs'),/rl-asteroids|asteroids-planetary-defence/);
});
test('RA09 nonregistered two-variant synthetic profile: isolation and negative cases',async()=>{
 const config={topicId:'rl-ra09-canary',practiceTopicId:'ra09-canary',languages:['en','es'],levels:['B1']};
 const profile=core.createReferenceProfile(config),asteroids=core.referenceProfile('rl-asteroids');
 assert.notEqual(profile.annotationStoragePrefix,asteroids.annotationStoragePrefix);
 assert.deepEqual(profile.variantKeys,['en/B1','es/B1']);
 assert.equal(core.referenceProfile(config.topicId),null);assert.equal(core.practiceReferenceProfile(config.practiceTopicId),null);
 for(const x of [{topicId:'../rl-bad'},{practiceTopicId:'bad/slug'},{languages:['en','en']},{levels:['C3']},{languages:[]},{practiceTopicId:null}])assert.throws(()=>core.createReferenceProfile({...config,...x}));
 const variants={},sourceVariants={};
 for(const lang of config.languages){
  const v={title:'Synthetic topic',paragraphs:['A neutral canary paragraph gives supporting evidence.'],tabs:[{id:'gist',title:'Reading'}],questions:[{id:lang+'-canary-one',tab:'gist',kind:'mc',q:'What is described?',choices:['A canary fixture','An unrelated object'],answer:0}]};
  sourceVariants[lang]=v;variants[lang+'/B1']={sourceFingerprint:await core.smartFeedbackFingerprint(config.topicId,lang,'B1',v),questions:{[v.questions[0].id]:{correctIndex:0,correctWhy:'Text podporuje tento výklad.',evidence:[{p:0,text:v.paragraphs[0]}],distractors:{'1':{whyWrong:'Text tuto možnost nepodporuje.',tip:'Porovnej možnost s odstavcem.'}},unanswered:{tip:'Znovu přečti text.'}}}};
 }
 const bank={schemaVersion:1,topicId:config.topicId,feedbackLanguage:'cs',variants},source=b=>'<script type="application/json" id="'+profile.markerId+'">'+JSON.stringify(b).replace(/</g,'\\u003c')+'</script>';
 const v=sourceVariants.en;
 for(const lang of config.languages)assert.deepEqual(await core.validateSmartFeedback(source(bank),config.topicId,lang,'B1',sourceVariants[lang],profile),variants[lang+'/B1']);
 await assert.rejects(core.validateSmartFeedback(source(bank),config.topicId,'en','B1',v));
 await assert.rejects(core.validateSmartFeedback(source(bank),'rl-asteroids','en','B1',v,profile));
 await assert.rejects(core.validateSmartFeedback(source(bank),config.topicId,'fr','B1',v,profile));
 await assert.rejects(core.validateSmartFeedback(source(bank),config.topicId,'en','B2',v,profile));
 await assert.rejects(core.validateSmartFeedback(source({...bank,topicId:'rl-asteroids'}),config.topicId,'en','B1',v,profile));
 await assert.rejects(core.validateSmartFeedback(source({...bank,variants:{'en/B1':variants['en/B1']}}),config.topicId,'en','B1',v,profile));
 await assert.rejects(core.validateSmartFeedback(source({...bank,variants:{...variants,'fr/B1':variants['en/B1']}}),config.topicId,'en','B1',v,profile));
 await assert.rejects(core.validateSmartFeedback(source(bank),config.topicId,'en','B1',{...v,title:'Changed'},profile));
 await assert.rejects(core.validateSmartFeedback(source(bank).replace(profile.markerId,asteroids.markerId),config.topicId,'en','B1',v,profile));
 assert.throws(()=>core.parseSmartFeedback(source(bank)+source(bank),profile));
 assert.throws(()=>core.parseSmartFeedback(source(bank),{...profile}));
});
test('RA09 exact RA08 content, 24 variants, 360 questions and 1689 states; all 96 print models unchanged',async()=>{
 assert.equal(sha(html),'f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264');
 assert.equal(html,old('cteni/asteroids/index.html'));const integration=require('../scripts/certify-ra09-integration.cjs');
 assert.equal(integration.at(integration.AUDIT,'version.json'),old('version.json'),'historical RA09 version parity');
 assert.equal(integration.at('11459aa5e6c89abfe9831fed795ffd74d8f3fc14','version.json'),integration.combinedVersion(),'immutable RA09 combined version');
 const nextVersion=integration.combinedVersion().replace('f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264','a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1');
 assert.equal(CQ9.historicalVersion(),nextVersion,'immutable RA10 one-hash successor');
 assert.equal(read('version.json'),CQ9.liveVersion(CQ9.successorVersion(nextVersion)),'exact live successor after the immutable RA10 and CQ R9 releases');
 CQ9.assertLive();
 assert.deepEqual(core.parseSmartFeedback(html),before.parseSmartFeedback(html));
 let variants=0,questions=0,states=0,prints=0;
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const v=core.variantFromData(data,lang,level),b=before.variantFromData(data,lang,level);
  assert.deepEqual(v,b);variants++;
  const fresh=await core.validateSmartFeedback(html,'rl-asteroids',lang,level,v),prior=await before.validateSmartFeedback(html,'rl-asteroids',lang,level,b);
  assert.deepEqual(fresh,prior);
  for(const q of v.questions){
   questions++;for(const selection of [null,...q.choices.map((_,i)=>i)]){
    const choices=selection===null?{}:{[q.id]:selection},s=core.score(v,choices),p=before.score(b,choices);
    assert.deepEqual(s,p);const d=s.details.find(x=>x.id===q.id);
    assert.deepEqual(core.resolveSmartFeedback(d,fresh,v),before.resolveSmartFeedback(d,prior,b));states++;
   }
  }
  for(const mode of print.MODES)for(const format of print.FORMATS){assert.deepEqual(print.printable(v,mode,format),print.printable(b,mode,format));prints++;}
 }
 assert.deepEqual({variants,questions,states,prints},{variants:24,questions:360,states:1689,prints:96});
 for(const p of ['self-check/session/attempt-core.js','self-check/session/session-ui.js','self-check/session/unlock-gestures.js','self-check/reading/print-core.js','self-check/reading/print-page.css','data/cards.json','assets/hub.css'])assert.equal(p==='data/cards.json'?crisis.historicalCards(read(p)).toString('utf8'):read(p),old(p),p);
 // The original annotation engine remains byte-identical before the touch extension.
 const annotationPath='self-check/reading/reading-annotations.js';
 const annotations=read(annotationPath);
 assert.equal(annotations.split('\n/* Asteroids touch navigation')[0],old(annotationPath));
 assert.equal(sha(annotations),astRelease.feedbackFiles[annotationPath]);
 // Preserve the original F10 first-slice byte proof at the immutable certified revision.
 for(const p of ['self-check/reading/print-page.js','assets/hub.js'])assert.equal(execFileSync('git',['show','bf5553a17ad3c9a54005e331a44aad886dc218d8:language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000}).toString('utf8'),old(p),p);
 console.log('PASS exact 24/360/1689/96 parity');
});

test('RA10 exact 94 reviewed changes, 1689 scoring/feedback states, 48 changed print models',async()=>{
 const actual=read('cteni/asteroids/index.html'),sha256=astRelease.practice;
 assert.equal(sha(actual),sha256);
 const edits=new Map(require('./ra09-certified-editorial.cjs').expectedEdits('RA10').map(e=>[e.id,e]));
 const next=core.parseReadingData(actual),bank=core.parseSmartFeedback(actual);
 let variants=0,questions=0,states=0,changed=0,samePrint=0,changedPrint=0;
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const a=core.variantFromData(data,lang,level),b=core.variantFromData(next,lang,level);
  assert.deepEqual({...a,questions:[]},{...b,questions:[]});variants++;
  const prior=await core.validateSmartFeedback(html,'rl-asteroids',lang,level,a);
  const fresh=await core.validateSmartFeedback(actual,'rl-asteroids',lang,level,b);
  assert.deepEqual(fresh.questions,prior.questions);assert.equal(fresh.sourceFingerprint,await core.smartFeedbackFingerprint('rl-asteroids',lang,level,b));
  for(const [i,q]of b.questions.entries()){
   const prev=a.questions[i],e=edits.get(q.id);assert.equal(q.id,prev.id);assert.equal(q.answer,prev.answer);
   if(e){assert.deepEqual(prev,e.before.question);assert.deepEqual(q,e.after.question);changed++;}
   else assert.deepEqual(q,prev);
   questions++;
   for(const selection of [null,...q.choices.map((_,j)=>j)]){
    const answers=selection===null?{}:{[q.id]:selection},s=core.score(b,answers),p=before.score(a,answers);
    assert.equal(s.correct,p.correct);
    const d=s.details.find(x=>x.id===q.id),pd=p.details.find(x=>x.id===q.id);
    assert.equal(d.correct,pd.correct);assert.equal(d.correct,selection===q.answer);
    const f=core.resolveSmartFeedback(d,fresh,b),oldf=before.resolveSmartFeedback(pd,prior,a);
    if(d.correct)assert.equal(f,oldf);else{
     for(const k of ['status','correctWhy','whyWrong','tip','evidence'])assert.deepEqual(f[k],oldf[k],q.id+' '+k);
    }states++;
   }
  }
  for(const mode of print.MODES)for(const format of print.FORMATS){
   const same=JSON.stringify(print.printable(a,mode,format))===JSON.stringify(print.printable(b,mode,format));
   assert.equal(same,format==='text');if(same)samePrint++;else changedPrint++;
  }
 }
 assert.deepEqual({variants,questions,states,changed,samePrint,changedPrint},{variants:24,questions:360,states:1689,changed:94,samePrint:48,changedPrint:48});
});
