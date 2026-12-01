#!/usr/bin/env node
'use strict';
// RA09: the shared Reading core changed, but print output must not. Rebuild
// the full corpus and retain every RA08 PDF byte, updating only input digest.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {pdfContentSha256}=require('./pdf-content-sha256.cjs');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),prefix='printouts/rl-asteroids/',manifest=prefix+'manifest-all.json';
const base='0a7e3a53a57dfc511f946db1eac8b71ab1f3a53a',sha=b=>createHash('sha256').update(b).digest('hex');
const prior=p=>execFileSync('git',['show',base+':language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000});
const read=p=>fs.readFileSync(path.join(root,p)),before=JSON.parse(prior(manifest)),next=JSON.parse(read(manifest));
assert.equal(sha(prior(manifest)),'279e8df67101815f6bea1147ada7a11f88082a1df4b1defa24a55ac6ec21091c');
assert.equal(before.files.length,96);assert.equal(next.files.length,96);
assert.equal(before.generator,next.generator);assert.equal(next.schema,before.schema);assert.equal(next.topic,before.topic);
assert.notEqual(next.sourceSha256,before.sourceSha256,'new shared-core source provenance');
const old=new Map(before.files.map(f=>[f.path,f]));assert.equal(old.size,96);
assert.deepEqual(next.files.map(f=>f.path).sort(),[...old.keys()].sort());
for(const f of next.files){
 const p=f.path,prev=old.get(p),a=prior(p),b=read(p);
 assert.equal(sha(a),prev.sha256);assert.equal(a.length,prev.bytes);assert.equal(sha(b),f.sha256);assert.equal(b.length,f.bytes);
 assert.equal(pdfContentSha256(a),pdfContentSha256(b),p+' unexpected PDF render change');
 fs.writeFileSync(path.join(root,p),a);
}
next.files=before.files;fs.writeFileSync(path.join(root,manifest),JSON.stringify(next,null,2)+'\n');
const out=path.join(repo,'ra09-pdf-evidence');fs.mkdirSync(out,{recursive:true});
const report={schema:'LSH_RA09_PDF_PARITY_V1',status:'PASS: all 96 RA08 PDFs retained exactly',baseline:base,pdfInputSHA256:next.sourceSha256,manifestSHA256:sha(read(manifest)),pdfs:96,generator:next.generator};
fs.writeFileSync(path.join(out,'REPORT.json'),JSON.stringify(report,null,2)+'\n');fs.copyFileSync(path.join(root,manifest),path.join(out,'manifest-all.json'));
console.log(JSON.stringify(report,null,2));
