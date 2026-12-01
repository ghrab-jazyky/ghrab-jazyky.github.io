#!/usr/bin/env node
'use strict';
// RA08: reconcile exact reviewed corpus, retain 80 PDFs byte-for-byte, and
// stage/restore only the exact generated candidate assets. No publication.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {pdfContentSha256}=require('./pdf-content-sha256.cjs');
const core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),prefix='printouts/rl-asteroids/';
const baseline='4f2b25863632216e1d215bc09f71753429146e4f',card='cteni/asteroids/index.html',version='version.json',manifest=prefix+'manifest-all.json';
const approved='f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264';
const oldFile=p=>execFileSync('git',['show',baseline+':language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000});
const read=p=>fs.readFileSync(path.join(root,p)),sha=b=>createHash('sha256').update(b).digest('hex');
const from=b=>JSON.parse(b.toString('utf8')),copy=(from,to)=>{fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);};
const expected=[],changed=[];
for(const lang of core.LANGUAGES)for(const level of core.LEVELS)for(const mode of print.MODES)for(const format of print.FORMATS){
 const p=prefix+lang+'/'+level+'/'+mode+'-'+format+'.pdf';expected.push(p);
 if(['C1','C2'].includes(level)&&format==='all')changed.push(p);
}
assert.equal(expected.length,96);assert.equal(changed.length,16);
const changedSet=new Set(changed),generated=[card,version,manifest,...changed].sort(),stage=path.join(repo,'ra08-output','language-skills-hub');
const mode=process.argv[2];assert.ok(['--reconcile','--stage','--restore','--check'].includes(mode),'choose one operation');
if(mode==='--restore'){
 const walk=(dir,rel='')=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
  const p=path.posix.join(rel,e.name);
  if(e.isDirectory())return walk(path.join(dir,e.name),p);
  assert.ok(e.isFile()&&!e.isSymbolicLink(),'unexpected staged entry '+p);return [p];
 });
 assert.deepEqual(walk(stage).sort(),generated,'staged file inventory');
 for(const p of generated)copy(path.join(stage,p),path.join(root,p));
}
assert.equal(sha(read(card)),approved,'exact certified RA06C candidate');
assert.equal(from(read(version)).contentHashes['rl-asteroids'],approved,'version pin');
assert.equal(sha(oldFile(card)),'b2f1e441f0fab4d55909b1ebf606f56dc2ba3a6ae5040ad3656b46826c087bd1','RA05 baseline card');
const before=core.parseReadingData(oldFile(card).toString('utf8')),after=core.parseReadingData(read(card).toString('utf8'));
let projectionChanges=0;
for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
 const a=core.variantFromData(before,lang,level),b=core.variantFromData(after,lang,level);
 for(const mode of print.MODES)for(const format of print.FORMATS){
  const p=prefix+lang+'/'+level+'/'+mode+'-'+format+'.pdf',same=JSON.stringify(print.printable(a,mode,format))===JSON.stringify(print.printable(b,mode,format));
  assert.equal(!same,changedSet.has(p),p+' projection');if(!same)projectionChanges++;
 }
}
assert.equal(projectionChanges,16);
const prior=from(oldFile(manifest)),next=from(read(manifest));
assert.equal(prior.sourceSha256,'961bef4d736eeda1f2b0030bd7059383b4429ec76fbae484fa458bbb5eebbf2c');
assert.equal(prior.schema,'RL_PDF_PRINT_ASSET_V1');assert.equal(next.schema,prior.schema);assert.equal(next.topic,'rl-asteroids');
assert.equal(next.generator,prior.generator,'pin generator versions');
const inputs=['data/cards.json',card,'assets/school-logo.png','self-check/reading/reading-core.js','self-check/reading/print-core.js','self-check/reading/print-page.html','self-check/reading/print-page.js','self-check/reading/print-page.css','scripts/build-reading-print-pdfs.cjs'];
const digest=createHash('sha256');for(const p of inputs){const bytes=read(p);digest.update(p+'\0'+bytes.length+'\0');digest.update(bytes);}
assert.equal(next.sourceSha256,digest.digest('hex'),'current nine-input provenance');
for(const m of [prior,next])assert.deepEqual(m.files.map(x=>x.path).sort(),expected.slice().sort());
const byPath=new Map(prior.files.map(x=>[x.path,x]));
const rows=[];
for(const record of next.files){
 const p=record.path,prev=byPath.get(p),old=oldFile(p),now=read(p);
 assert.equal(sha(old),prev.sha256,p+' prior hash');assert.equal(old.length,prev.bytes,p+' prior bytes');
 assert.equal(sha(now),record.sha256,p+' current hash');assert.equal(now.length,record.bytes,p+' current bytes');
 const same=pdfContentSha256(old)===pdfContentSha256(now);
 assert.equal(same,!changedSet.has(p),p+' canonical renderer parity');
 if(!changedSet.has(p)){
  if(mode==='--reconcile'){fs.writeFileSync(path.join(root,p),old);record.sha256=prev.sha256;record.bytes=prev.bytes;}
  else assert.deepEqual(now,old,p+' must retain exact original bytes');
 }
 rows.push({path:p,changed:changedSet.has(p),oldSHA256:prev.sha256,sha256:record.sha256,bytes:record.bytes,canonicalRenderSHA256:pdfContentSha256(now)});
}
if(mode==='--reconcile')fs.writeFileSync(path.join(root,manifest),JSON.stringify(next,null,2)+'\n');
const report={schema:'LSH_RA08_PDF_PARITY_V1',status:'PASS: candidate corpus, not release acceptance',baseline,cardSHA256:approved,pdfInputSHA256:next.sourceSha256,generator:next.generator,projectionChanges,regenerated:changed.length,retained:expected.length-changed.length,files:rows};
const evidence=path.join(repo,'ra08-evidence');fs.mkdirSync(evidence,{recursive:true});
fs.writeFileSync(path.join(evidence,'PARITY.json'),JSON.stringify(report,null,2)+'\n');
if(mode==='--stage'){
 assert.ok(!fs.existsSync(stage),'stage must not already exist');
 for(const p of generated)copy(path.join(root,p),path.join(stage,p));
}
console.log(JSON.stringify({status:report.status,regenerated:report.regenerated,retained:report.retained,pdfInputSHA256:report.pdfInputSHA256,manifestSHA256:sha(read(manifest)),cardGitBlob:execFileSync('git',['hash-object',path.join(root,card)],{encoding:'utf8'}).trim()},null,2));
