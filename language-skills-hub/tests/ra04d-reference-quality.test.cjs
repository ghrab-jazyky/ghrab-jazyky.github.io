'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {test}=require('node:test'),{execFileSync}=require('node:child_process'),{createHash,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const proposal=JSON.parse(read('docs/ra04b-c2/PROPOSAL.json')),source=execFileSync('git',['show','518e6946d1fed1289ae278447c00fea1b0983e4f:language-skills-hub/cteni/asteroids/index.html'],{cwd:repo,maxBuffer:16000000}).toString('utf8');
const base='f4c94eaf1f4b1acb69846bea14528a087a5ab6ef';
const old=p=>execFileSync('git',['show',base+':language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000}).toString('utf8');
const original=old('cteni/asteroids/index.html'),sha=s=>createHash('sha256').update(s).digest('hex');
test('RA04D exact reviewed 8 items, unchanged 352 and all 24 reading texts',async()=>{
 assert.equal(sha(original),proposal.baseSourceSHA256);
 assert.equal(JSON.parse(execFileSync('git',['show','518e6946d1fed1289ae278447c00fea1b0983e4f:language-skills-hub/version.json'],{cwd:repo,encoding:'utf8'})).contentHashes['rl-asteroids'],sha(source));
 const before=core.parseReadingData(original),after=core.parseReadingData(source);
 const edits=new Map(proposal.edits.map(e=>[e.id,e]));
 let variants=0,questions=0,states=0,changed=0,samePrint=0;const changedPrint=[];
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const a=core.variantFromData(before,lang,level),b=core.variantFromData(after,lang,level);
  const oldBank=await core.validateSmartFeedback(original,'rl-asteroids',lang,level,a);
  const newBank=await core.validateSmartFeedback(source,'rl-asteroids',lang,level,b);
  assert.deepEqual({...a,questions:[]},{...b,questions:[]});
  variants++;
  for(const [i,q]of b.questions.entries()){
   const prev=a.questions[i],edit=edits.get(q.id);
   assert.equal(q.id,prev.id);assert.equal(q.answer,prev.answer);
   if(edit){assert.deepEqual(prev,edit.before.question);assert.deepEqual(q,edit.after.question);assert.deepEqual(newBank.questions[q.id],edit.after.feedback);changed++;}
   else{assert.deepEqual(q,prev);assert.deepEqual(newBank.questions[q.id],oldBank.questions[q.id]);}
   questions++;
   for(const selection of [null,...q.choices.map((_,j)=>j)]){
    const detail=core.score(b,selection===null?{}:{[q.id]:selection}).details.find(d=>d.id===q.id);
    assert.equal(detail.correct,selection===q.answer);
    if(!detail.correct)assert.ok(core.resolveSmartFeedback(detail,newBank,b)?.tip);
    states++;
   }
  }
  if(level==='C2')assert.equal(newBank.sourceFingerprint,proposal.fingerprints[lang].after);
  for(const mode of ['practice','test'])for(const format of ['text','all']){
   const same=JSON.stringify(print.printable(a,mode,format))===JSON.stringify(print.printable(b,mode,format));
   assert.equal(same,!(level==='C2'&&format==='all'));
   if(same)samePrint++;else changedPrint.push([lang,level,mode,format].join('/'));
  }
 }
 assert.deepEqual({variants,questions,states,changed,samePrint},{variants:24,questions:360,states:1689,changed:8,samePrint:88});
 assert.deepEqual(changedPrint,proposal.impact.pdfChanged);
});
test('RA04D TEST session, scoring, exports and guard stay exactly at RA04B baseline',()=>{
 for(const p of ['self-check/session/attempt-core.js','self-check/session/session-ui.js','self-check/reading/reading.js','self-check/reading/reading-core.js','self-check/reading/reading-annotations.js','self-check/reading/index.html','self-check/reading/print-core.js'])
  {
   const integration=require('../scripts/certify-ra09-integration.cjs');
   if(['self-check/reading/reading-annotations.js','self-check/reading/reading.js','self-check/reading/reading-core.js','self-check/reading/index.html'].includes(p)){
    assert.equal(integration.at('518e6946d1fed1289ae278447c00fea1b0983e4f',p),old(p),'historical RA04D bytes '+p);
    integration.assertCertified(p);
   }else assert.equal(read(p),old(p),p);
  }
 assert.equal(read('scripts/smart-feedback-practice-runtime.js').match(/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/g),null);
});
