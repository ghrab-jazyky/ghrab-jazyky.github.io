#!/usr/bin/env node
'use strict';
// RA04E build-time guard: compare fresh output with the last historical corpus,
// preserve every unchanged PDF byte, and permit exactly 48 changed worksheet assets.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {pdfContentSha256}=require('./pdf-content-sha256.cjs');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),prefix='printouts/rl-asteroids/';
const baseline='44531e1e98f957dd9ba11e4dee7d92acca14b968',manifestFile=path.join(root,prefix,'manifest-all.json');
const oldFile=p=>execFileSync('git',['show',baseline+':language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000});
const sha=b=>createHash('sha256').update(b).digest('hex');
const prior=JSON.parse(oldFile(prefix+'manifest-all.json').toString('utf8')),next=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
assert.equal(prior.files.length,96);assert.equal(next.files.length,96);
const byPath=new Map(prior.files.map(x=>[x.path,x]));assert.equal(byPath.size,96);
assert.deepEqual(next.files.map(x=>x.path).sort(),[...byPath.keys()].sort());
const preserve=[],changed=[];
for(const record of next.files){
 const p=record.path,oldRecord=byPath.get(p),old=oldFile(p),now=fs.readFileSync(path.join(root,p));
 assert.equal(old.length,oldRecord.bytes,p);assert.equal(sha(old),oldRecord.sha256,p);
 assert.equal(now.length,record.bytes,p);assert.equal(sha(now),record.sha256,p);
 const same=pdfContentSha256(old)===pdfContentSha256(now);
 if(/^printouts\/rl-asteroids\/(en|es|de|fr)\/(A1|A2|B1|B2|C1|C2)\/(practice|test)-all\.pdf$/.test(p)){
  assert.equal(same,false,p+' should be corrected');changed.push(p);
 }else{
  assert.equal(same,true,p+' unexpected render change');preserve.push({p,old,record,oldRecord});
 }
}
assert.equal(changed.length,48);assert.equal(preserve.length,48);
for(const {p,old,record,oldRecord} of preserve){
 fs.writeFileSync(path.join(root,p),old);record.bytes=oldRecord.bytes;record.sha256=oldRecord.sha256;
}
fs.writeFileSync(manifestFile,JSON.stringify(next,null,2)+'\n');
console.log('PASS: 48 corrected worksheets; 48 text PDFs retained byte-for-byte; exact regenerated manifest');
