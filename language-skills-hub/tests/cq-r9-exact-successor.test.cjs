'use strict';
const CQLOG=require('./cq-r9-changelog.cjs');
const crisis=require('../../tools/lsh-crisis-release.cjs');
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),C=require('./cq-r9-exact-successor.cjs');
const root=path.resolve(__dirname,'../..'),game='language-skills-hub/konverzace/christmas-quest/index.html',version='language-skills-hub/version.json',read=p=>fs.readFileSync(path.join(root,p),'utf8');
const at=p=>cp.execFileSync('git',['show',C.BASE+':'+p],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
test('CQ R9: exact forward pair, unchanged historical payloads and protected current main',()=>{
 a.equal(C.assertLive(),true);a.equal(CQLOG.assertLive(),true);
 for(const p of ['language-skills-hub/cteni/asteroids/index.html','language-skills-hub/printouts/rl-asteroids/manifest-all.json','language-skills-hub/data/cards.json','language-skills-hub/data/catalog-i18n.json','language-skills-hub/assets/hub.js','language-skills-hub/assets/temporary-test-lock.js','language-skills-hub/sw.js']){
  if(p==='language-skills-hub/assets/temporary-test-lock.js'){
   // Preserve the certified historical bytes; only the explicitly requested lab-maintenance successor is allowed.
   const historical=cp.execFileSync('git',['show','9c777efbf95d0b2b546e69a7647d915108206ef0:'+p],{cwd:root,encoding:'utf8'});
   a.equal(historical,at(p),p+' historical proof');
   a.equal(C.blob(historical),'1b4be064320c96e797a3e76edcb2421b6ffdb1b5');
   a.equal(C.blob(read(p)),'1c5440c02c98866e24a126c5cb23068724a097c7',p+' exact maintenance successor');
   a.equal(read(p),cp.execFileSync('git',['show','0077c141e01466b5799a510c81f4a9a6c142a125:'+p],{cwd:root,encoding:'utf8'}),p+' successor bytes');
  }else if(p==='language-skills-hub/cteni/asteroids/index.html'){
   const pins=require('../../tools/asteroids-practice-release.cjs');
   a.equal(C.sha(at(p)),pins.certified);
   a.equal(C.sha(read(p)),pins.practice);
  }else if(p==='language-skills-hub/printouts/rl-asteroids/manifest-all.json'){
   a.equal(C.sha(read(p)),require('../../tools/asteroids-practice-release.cjs').pdfManifest);
   a.deepEqual(JSON.parse(read(p)).files,JSON.parse(at(p)).files);
  }else if(p===crisis.files.cards)a.equal(crisis.historicalCards(read(p)).toString('utf8'),at(p),p);
  else if(p===crisis.files.i18n)a.equal(crisis.historicalI18n(read(p)).toString('utf8'),at(p),p);
  else if(p==='language-skills-hub/assets/hub.js'){
   const publicPin=require('../../tools/cq-intro-release.cjs').publicRelease.hub;
   a.ok([C.sha(at(p)),publicPin].includes(C.sha(read(p))),p+' exact historical or public catalog');
  }else a.equal(read(p),at(p),p);
 }
});
test('CQ R9: fail closed on historical, altered, coordinated repin and stale or unrelated manifest changes',()=>{
 const h=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}),v=C.successorVersion(C.historicalVersion()),bad=h+'\n<!-- modified -->';
 a.throws(()=>C.assertPair(C.historicalGame(),C.historicalVersion()),/exact certified CQ runtime SHA/);
 a.throws(()=>C.assertPair(bad,v),/exact certified CQ runtime SHA/);
 a.throws(()=>C.assertPair(bad,v.replace(C.FORWARD,C.sha(bad))),/exact certified CQ runtime SHA/);
 a.throws(()=>C.assertPair(h,C.historicalVersion()),/exact single CQ manifest change/);
 a.throws(()=>C.assertPair(h,v.replace('a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1','0'.repeat(64))),/exact single CQ manifest change/);
});
