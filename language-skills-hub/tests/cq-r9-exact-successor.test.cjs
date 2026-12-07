'use strict';
const CQLOG=require('./cq-r9-changelog.cjs');
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),C=require('./cq-r9-exact-successor.cjs');
const root=path.resolve(__dirname,'../..'),game='language-skills-hub/konverzace/christmas-quest/index.html',version='language-skills-hub/version.json',read=p=>fs.readFileSync(path.join(root,p),'utf8');
const at=p=>cp.execFileSync('git',['show',C.BASE+':'+p],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
test('CQ R9: exact forward pair, unchanged historical payloads and protected current main',()=>{
 a.equal(C.assertLive(),true);a.equal(CQLOG.assertLive(),true);
 for(const p of ['language-skills-hub/cteni/asteroids/index.html','language-skills-hub/printouts/rl-asteroids/manifest-all.json','language-skills-hub/data/cards.json','language-skills-hub/data/catalog-i18n.json','language-skills-hub/assets/hub.js','language-skills-hub/assets/temporary-test-lock.js','language-skills-hub/sw.js'])a.equal(read(p),at(p),p);
});
test('CQ R9: fail closed on historical, altered, coordinated repin and stale or unrelated manifest changes',()=>{
 const h=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}),v=C.successorVersion(C.historicalVersion()),bad=h+'\n<!-- modified -->';
 a.throws(()=>C.assertPair(C.historicalGame(),C.historicalVersion()),/exact certified CQ runtime SHA/);
 a.throws(()=>C.assertPair(bad,v),/exact certified CQ runtime SHA/);
 a.throws(()=>C.assertPair(bad,v.replace(C.FORWARD,C.sha(bad))),/exact certified CQ runtime SHA/);
 a.throws(()=>C.assertPair(h,C.historicalVersion()),/exact single CQ manifest change/);
 a.throws(()=>C.assertPair(h,v.replace('a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1','0'.repeat(64))),/exact single CQ manifest change/);
});

test('D05 exact successor keeps all historical proofs and rejects coordinated runtime repin',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const html=C.d05Game();
 a.equal(C.assertD05Children(html,previous),true);
 a.throws(()=>C.assertD05Children(html+'\n<!-- unapproved -->',previous),/exact independent D05 runtime SHA/);
 a.throws(()=>C.assertD05Children(previous,previous),/exact independent D05 runtime SHA/);
 // Independent hash must also reject the restoration of a single old child.
 const p=C.runtime(previous).match(/window\.CQ_AU_DOCUMENT="([^"]+)";/)[1];
 const drift=html.replace(/window\.CQ_AU_DOCUMENT="[^"]+";/,()=> 'window.CQ_AU_DOCUMENT="'+p+'";');
 a.throws(()=>C.assertD05Children(drift,previous),/exact independent D05 runtime SHA/);
});

test('D11 pilot exact successor keeps all D05 children and rejects repin or downgrade',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const html=C.d11Game();
 a.equal(C.assertPilot(html,previous),true);
 a.throws(()=>C.assertPilot(html+'\n<!-- unapproved -->',previous),/exact independent D11 Island pilot SHA/);
 a.throws(()=>C.assertPilot(C.d05Game(),previous),/exact independent D11 Island pilot SHA/);
 const p=C.runtime(previous).match(/window\.CQ_AU_DOCUMENT="([^"]+)";/)[1];
 const drift=html.replace(/window\.CQ_AU_DOCUMENT="[^"]+";/,()=> 'window.CQ_AU_DOCUMENT="'+p+'";');
 a.throws(()=>C.assertPilot(drift,previous),/exact independent D11 Island pilot SHA/);
});

test('D15 exact remediation preserves D11 proof and rejects altered or downgraded runtime',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const html=C.d15Game();
 a.equal(C.assertD15(html,previous),true);
 a.throws(()=>C.assertD15(html+'\n<!-- unapproved -->',previous),/exact independent D15 remediation runtime SHA/);
 a.throws(()=>C.assertD15(C.d11Game(),previous),/exact independent D15 remediation runtime SHA/);
 const p=C.runtime(previous).match(/window\.CQ_AU_DOCUMENT="([^"]+)";/)[1];
 const drift=html.replace(/window\.CQ_AU_DOCUMENT="[^"]+";/,()=> 'window.CQ_AU_DOCUMENT="'+p+'";');
 a.throws(()=>C.assertD15(drift,previous),/exact independent D15 remediation runtime SHA/);
});

test('D16 shared vocabulary adds only the canonical scripts and preserves exact D15',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const html=C.d16Game();
 a.equal(C.assertD16Vocabulary(html,previous),true);
 a.throws(()=>C.assertD16Vocabulary(C.d15Game(),previous),/exact independent D16/);
 a.throws(()=>C.assertD16Vocabulary(html.replace('cqSharedVocabulary','cqUnverifiedVocabulary'),previous),/exact independent D16/);
});

test('D17 atlas has an exact pin and preserves the D16 game proof',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const html=C.d17Game();
 a.equal(C.assertD17Atlas(html,previous),true);
 a.throws(()=>C.assertD17Atlas(C.d16Game(),previous),/exact independent D17/);
 a.throws(()=>C.assertD17Atlas(html.replace('atlasNextPath','unverifiedPath'),previous),/exact independent D17/);
});

test('D18 Mexico changes only scoped styling and carries forward exact D17',()=>{
 const html=C.d18Game(),previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 a.equal(C.assertD18Mexico(html,previous),true);
 a.throws(()=>C.assertD18Mexico(C.d17Game(),previous),/exact independent D18/);
 a.throws(()=>C.assertD18Mexico(html.replace('#ffd388','#ffffff'),previous),/exact independent D18/);
});

test('D19 Spain changes only scoped styling and carries forward exact D18',()=>{
 const html=C.d19Game(),previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 a.equal(C.assertD19Spain(html,previous),true);
 a.throws(()=>C.assertD19Spain(C.d18Game(),previous),/exact independent D19/);
 a.throws(()=>C.assertD19Spain(html.replace('#934638','#ffffff'),previous),/exact independent D19/);
});

test('D20 Philippines changes only its stylesheet and workshop script and carries forward exact D19',()=>{
 const html=C.d20Game(),previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 a.equal(C.assertD20Philippines(html,previous),true);
 a.throws(()=>C.assertD20Philippines(C.d19Game(),previous),/exact independent D20/);
 a.throws(()=>C.assertD20Philippines(html.replace('#ffd289','#ffffff'),previous),/exact independent D20/);
});

test('D21 Colombia changes only the child stylesheet and carries forward exact D20',()=>{
 const html=C.d21Game(),previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 a.equal(C.assertD21Colombia(html,previous),true);
 a.throws(()=>C.assertD21Colombia(C.d20Game(),previous),/exact independent D21/);
 const repinned=html.replace(/CQ_CO_DOCUMENT="([A-Za-z0-9+/=])/,(_,first)=>'CQ_CO_DOCUMENT="'+(first==='A'?'B':'A'));
 a.throws(()=>C.assertD21Colombia(repinned,previous),/exact independent D21/);
});

test('D22 Japan changes only the child stylesheet and carries forward exact D21',()=>{
 const html=C.d22Game(),previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 a.equal(C.assertD22Japan(html,previous),true);
 a.throws(()=>C.assertD22Japan(C.d21Game(),previous),/exact independent D22/);
 const repinned=html.replace(/CQ_JP_DOCUMENT="([A-Za-z0-9+/=])/,(_,first)=>'CQ_JP_DOCUMENT="'+(first==='A'?'B':'A'));
 a.throws(()=>C.assertD22Japan(repinned,previous),/exact independent D22/);
});

test('D23 Australia moves pause and updates its child stylesheet, preserving D22',()=>{
 const html=C.d23Game(),previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 a.equal(C.assertD23Australia(html,previous),true);
 a.throws(()=>C.assertD23Australia(C.d22Game(),previous),/exact independent D23/);
 const repinned=html.replace(/CQ_AU_DOCUMENT="([A-Za-z0-9+/=])/,(_,first)=>'CQ_AU_DOCUMENT="'+(first==='A'?'B':'A'));
 a.throws(()=>C.assertD23Australia(repinned,previous),/exact independent D23/);
});

test('D24 Ethiopia changes only the child stylesheet and carries forward exact D23',()=>{
 const html=C.atD24(game),previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 a.equal(C.assertD24Ethiopia(html,previous),true);
 a.throws(()=>C.assertD24Ethiopia(C.d23Game(),previous),/exact independent D24/);
 const repinned=html.replace(/CQ_ET_DOCUMENT="([A-Za-z0-9+/=])/,(_,first)=>'CQ_ET_DOCUMENT="'+(first==='A'?'B':'A'));
 a.throws(()=>C.assertD24Ethiopia(repinned,previous),/exact independent D24/);
});

test('D25 localizes the player and preserves the exact D24 campaign',()=>{
 const release=require('../../tools/cq-intro-release.cjs');
 const html=cp.execFileSync('git',['show','d1a3c7a07e99b7fb59d1e0a4330da08bc1415354:'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const player=read(release.files.player),previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 a.equal(C.assertD25Intro(html,player,previous),true);
 a.throws(()=>C.assertD25Intro(html,C.atD24(release.files.player),previous),/exact independent D25 player/);
 a.throws(()=>C.assertD25Intro(C.atD24(game),player,previous),/exact independent D25 game/);
});

test('D27 retains the exact D26 canvas focus fix and historical D25 proof',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const player=read('language-skills-hub/konverzace/christmas-quest/intro-v1.2.html');
 const html=C.atD27(game);
 a.equal(C.assertD26Focus(html,player,previous),true);
 a.throws(()=>C.assertD26Focus(html+'<!-- coordinated repin -->',player,previous),/exact independent D26 game SHA/);
});
