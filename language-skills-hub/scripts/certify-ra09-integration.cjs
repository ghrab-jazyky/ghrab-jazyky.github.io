'use strict';
// Exact three-way release integration; no deploy authority.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),prefix='language-skills-hub/';
const BASE='4f2b25863632216e1d215bc09f71753429146e4f',MAIN='91755b87dce440be79019958785f25b7bb58a6ee',AUDIT='1e625be8b6942bae87e08309762ed46f617c89a6';
const OLD_AST='b2f1e441f0fab4d55909b1ebf606f56dc2ba3a6ae5040ad3656b46826c087bd1',AST='f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264',OLD_CQ='2a4387c10e0154f33198d5b9f6055eb38353676c9b0dd5b3f18ff4e7126f3848',CQ='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142';
const git=(...args)=>execFileSync('git',args,{cwd:repo,maxBuffer:40*1024*1024});
const at=(ref,p)=>git('show',ref+':'+prefix+p).toString('utf8');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const sha=b=>createHash('sha256').update(b).digest('hex');
function combinedVersion(){
 const b=JSON.parse(at(BASE,'version.json')),m=JSON.parse(at(MAIN,'version.json')),a=JSON.parse(at(AUDIT,'version.json'));
 const normalize=v=>({...v,contentHashes:{...v.contentHashes,'rl-asteroids':OLD_AST,'cl-christmas-quest':OLD_CQ}});
 assert.deepEqual(normalize(m),b);assert.deepEqual(normalize(a),b);
 assert.equal(m.contentHashes['rl-asteroids'],OLD_AST);assert.equal(m.contentHashes['cl-christmas-quest'],CQ);
 assert.equal(a.contentHashes['rl-asteroids'],AST);assert.equal(a.contentHashes['cl-christmas-quest'],OLD_CQ);
 const raw=at(MAIN,'version.json');assert.equal(raw.split(OLD_AST).length,2);
 return raw.replace(OLD_AST,AST);
}
function assertCombinedVersion(){assert.equal(read('version.json'),combinedVersion(),'exact two independently certified card hashes and no other version drift');}
function historicalBridge(prefix){
 const historical={exports:{}};
 const generator=at(BASE,'scripts/smart-feedback-practice-bundle.cjs');
 new Function('require','module','exports','__dirname',generator)(require,historical,historical.exports,__dirname);
 return historical.exports.buildBridge(prefix,at(BASE,'self-check/reading/reading-core.js'),at(BASE,'scripts/smart-feedback-practice-runtime.js'));
}
function assertCertified(p){
 const {feedbackFiles}=require('../../tools/asteroids-practice-release.cjs');
 if(Object.hasOwn(feedbackFiles,p)){
  assert.equal(at('fe29bd84b352605fab219995f75f4d7ff14db721',p),at(AUDIT,p),'original RA09 feedback: '+p);
  assert.equal(sha(read(p)),feedbackFiles[p],'practice feedback revision: '+p);
 }else assert.equal(read(p),at(AUDIT,p),'live RA09 certified bytes: '+p);
}
function tree(ref){return new Map(git('ls-tree','-r','-z',ref).toString('utf8').split('\0').filter(Boolean).map(row=>{const tab=row.indexOf('\t');return [row.slice(tab+1),row.slice(0,tab)]}));}
function verifyTree(){
 git('merge-base','--is-ancestor',MAIN,'HEAD');git('merge-base','--is-ancestor',AUDIT,'HEAD');
 assert.equal(git('diff','--name-only','HEAD').toString('utf8'),'','dirty tracked worktree');
 const b=tree(BASE),m=tree(MAIN),a=tree(AUDIT),h=tree('HEAD');
 const exceptions=new Set([
  prefix+'version.json',prefix+'tests/smart-feedback-asteroids-f6.test.cjs',prefix+'tests/smart-feedback-asteroids-f1.test.cjs',
  prefix+'tests/ra04d-reference-quality.test.cjs',prefix+'tests/ra09-reference.test.cjs',prefix+'tests/christmas-quest-et8-release.test.cjs',
  prefix+'scripts/certify-ra09-integration.cjs',prefix+'docs/RA09-INTEGRATED-RELEASE-CANDIDATE.md',
  '.github/workflows/lsh-ra09-final-integration.yml'
 ]);
 let mainOnly=0,auditOnly=0,overlap=0,checked=0;
 for(const p of new Set([...b.keys(),...m.keys(),...a.keys(),...h.keys()])){
  const old=b.get(p),mv=m.get(p),av=a.get(p),mc=mv!==old,ac=av!==old;
  if(mc&&ac){overlap++;assert.equal(p,prefix+'version.json','unexpected conflict');}
  else if(mc)mainOnly++;else if(ac)auditOnly++;
  if(exceptions.has(p)){assert.ok(h.has(p),'missing explicitly reviewed file '+p);continue;}
  assert.equal(h.get(p),ac?av:mv,'unapproved integration tree drift '+p);checked++;
 }
 assert.deepEqual({mainOnly,auditOnly,overlap},{mainOnly:30,auditOnly:73,overlap:1});
 assertCombinedVersion();
 const version=JSON.parse(read('version.json')),catalog=JSON.parse(read('data/cards.json'));
 assert.equal(catalog.entries.length,36);assert.equal(Object.keys(version.contentHashes).length,36);
 for(const e of catalog.entries)assert.equal(sha(fs.readFileSync(path.join(root,e.relative))),version.contentHashes[e.id],e.id);
 assert.equal(sha(read('cteni/asteroids/index.html')),AST);assert.equal(sha(read('konverzace/christmas-quest/index.html')),CQ);
 assert.equal(read('data/teacher-changelog.json'),at(MAIN,'data/teacher-changelog.json'));
 assert.equal(read('assets/temporary-test-lock.js'),at(MAIN,'assets/temporary-test-lock.js'));
 assert.equal(read('sw.js'),at(MAIN,'sw.js'));
 const pm='printouts/rl-asteroids/manifest-all.json';assertCertified(pm);
 const manifest=JSON.parse(read(pm));assert.equal(manifest.files.length,96);
 for(const f of manifest.files){const raw=fs.readFileSync(path.join(root,f.path));assert.equal(raw.length,f.bytes,f.path);assert.equal(sha(raw),f.sha256,f.path);}
 const report={status:'PASS: exact integrated tree; no deployment',main:MAIN,audit:AUDIT,head:git('rev-parse','HEAD').toString('utf8').trim(),mainOnly,auditOnly,overlap,exactPaths:checked,reviewedExceptions:[...exceptions],cards:36,pdfs:96,asteroids:AST,christmasQuest:CQ};
 fs.mkdirSync(path.join(repo,'ra09-integration-evidence'),{recursive:true});fs.writeFileSync(path.join(repo,'ra09-integration-evidence','TREE.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
}
if(require.main===module)verifyTree();
module.exports={BASE,MAIN,AUDIT,OLD_AST,AST,OLD_CQ,CQ,at,read,sha,combinedVersion,assertCombinedVersion,historicalBridge,assertCertified};
