#!/usr/bin/env node
'use strict';
// RA10-E1: restore exact D2 certified, digitally reviewed assets. Never deploy.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),base='11459aa5e6c89abfe9831fed795ffd74d8f3fc14';
const d2='eec3c821da7393af7f95601cf7bdd8ada1188b25',branch='fix/lsh-ra10-d-materialization';
const input=path.resolve(process.argv[2]||'ra10e-certified-assets','language-skills-hub');
const card='cteni/asteroids/index.html',version='version.json',prefix='printouts/rl-asteroids/',manifest=prefix+'manifest-all.json';
const sha=b=>createHash('sha256').update(b).digest('hex'),parse=b=>JSON.parse(b.toString('utf8'));
const git=(...args)=>execFileSync('git',args,{cwd:repo,maxBuffer:40*1024*1024});
const old=p=>git('show',base+':language-skills-hub/'+p);
const current=p=>fs.readFileSync(path.join(root,p)),fresh=p=>fs.readFileSync(path.join(input,p));
a.equal(process.env.GITHUB_REF_NAME,branch,'isolated branch only');
a.equal(process.env.GITHUB_REF,'refs/heads/'+branch);
a.equal(git('rev-parse','HEAD').toString().trim(),process.env.GITHUB_SHA);
git('merge-base','--is-ancestor',d2,'HEAD');
a.equal(git('diff','--name-only','HEAD').toString(),'','dirty tracked worktree');
const expectedHash='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1',manifestHash='5d1d3914fe3787d250c2c7cb35e21534d55dc550c25c240347d862e563cebeae';
a.equal(sha(fresh(card)),expectedHash);
a.equal(sha(fresh(version)),'047e5db6a7886ca1c6d64c94308e7b583ad354c3fce2d7b926cca26ecabf316b');
a.equal(sha(fresh(manifest)),manifestHash);
const baselineVersion=parse(old(version));baselineVersion.contentHashes['rl-asteroids']=expectedHash;
a.deepEqual(parse(fresh(version)),baselineVersion,'only one content hash changes');
const before=parse(old(manifest)),next=parse(fresh(manifest));
a.equal(next.sourceSha256,'24b9b6e24ed9747cb4ce6fdd2e693564b41c2b45d470ae71bc2f5fb23520850f');
a.equal(next.schema,before.schema);a.equal(next.topic,before.topic);a.equal(next.generator,before.generator);
const byPath=new Map(next.files.map(x=>[x.path,x])),oldByPath=new Map(before.files.map(x=>[x.path,x]));
const expected=[],changed=[];
for(const lang of ['en','es','de','fr'])for(const level of ['A1','A2','B1','B2','C1','C2'])for(const mode of ['practice','test'])for(const format of ['all','text']){
 const p=prefix+lang+'/'+level+'/'+mode+'-'+format+'.pdf';expected.push(p);if(format==='all')changed.push(p);
}
a.equal(next.files.length,96);a.equal(before.files.length,96);
a.deepEqual([...byPath.keys()].sort(),expected.slice().sort());
a.deepEqual([...oldByPath.keys()].sort(),expected.slice().sort());
const targets=[card,version,manifest,...changed].sort(),changedSet=new Set(changed);
function walk(dir,rel=''){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
 const p=path.posix.join(rel,e.name);if(e.isDirectory())return walk(path.join(dir,e.name),p);
 a.ok(e.isFile()&&!e.isSymbolicLink(),'invalid staged path '+p);return [p];
});}
a.deepEqual(walk(input).sort(),targets,'exact 51-file staged inventory');
const verify=(bytes,row,p)=>{a.equal(bytes.length,row.bytes,p+' size');a.equal(sha(bytes),row.sha256,p+' hash');};
for(const p of expected){
 const b=old(p),prev=oldByPath.get(p),n=byPath.get(p);
 verify(b,prev,p+' old');
 a.deepEqual(current(p),b,p+' before materialization');
 if(changedSet.has(p)){verify(fresh(p),n,p+' staged');a.notEqual(n.sha256,prev.sha256,p+' must change');}
 else a.deepEqual(n,prev,p+' text-only PDF exact record');
}
for(const p of [card,version,manifest])a.deepEqual(current(p),old(p),p+' exact baseline');
const inputs=['data/cards.json',card,'assets/school-logo.png','self-check/reading/reading-core.js','self-check/reading/print-core.js','self-check/reading/print-page.html','self-check/reading/print-page.js','self-check/reading/print-page.css','scripts/build-reading-print-pdfs.cjs'];
const digest=createHash('sha256');for(const p of inputs){const bytes=p===card?fresh(p):current(p);digest.update(p+'\0'+bytes.length+'\0');digest.update(bytes);}
a.equal(next.sourceSha256,digest.digest('hex'),'current nine-input source provenance');
for(const p of targets)fs.copyFileSync(path.join(input,p),path.join(root,p));
const actual=git('diff','--name-only','HEAD').toString().trim().split('\n').filter(Boolean).sort();
a.deepEqual(actual,targets.map(p=>'language-skills-hub/'+p).sort(),'only 51 approved paths');
for(const p of targets)a.deepEqual(current(p),fresh(p),'installed '+p);
fs.writeFileSync(path.join(repo,'ra10e-expected-paths.txt'),actual.join('\n')+'\n');
console.log(JSON.stringify({status:'PASS: exact D2 materialized asset identity',cardSHA256:expectedHash,manifestSHA256:manifestHash,changed:51,pdfs:96,changedPDFs:48,unchangedPDFs:48},null,2));
