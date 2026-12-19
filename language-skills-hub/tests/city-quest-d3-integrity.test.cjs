'use strict';
const astRelease=require('../../tools/asteroids-practice-release.cjs');
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {integrityContent}=require('./reading-content-integrity.cjs');
const sourceEdits=require('../scripts/smart-feedback-f42-source-edits.cjs');
const root=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));
const raw=fs.readFileSync(path.join(root,'cteni/asteroids/index.html'));
// The original D3/F3 proof concerns the exact pre-audit card, not later
// authorized revisions. Keep the old SHA-256, Git blob and reversal proof.
const historical=require('node:child_process').execFileSync('git',['show','4d8cc333e02c65bcd83d6a5304d6d389eeccf608:language-skills-hub/cteni/asteroids/index.html'],{cwd:path.dirname(root),maxBuffer:6000000});
// Keep RA05 as an immutable historical checkpoint, not a mutable live-card pin.
const certifiedBytes=commit=>require('node:child_process').execFileSync('git',['show',commit+':language-skills-hub/cteni/asteroids/index.html'],{cwd:path.dirname(root),maxBuffer:6000000});
const ra05=certifiedBytes('69618bc97c091af6cf803c32c48ff06c38f2869d');
const ra08=certifiedBytes('0a7e3a53a57dfc511f946db1eac8b71ab1f3a53a');
const ra09=certifiedBytes('11459aa5e6c89abfe9831fed795ffd74d8f3fc14'),ra10=certifiedBytes('d57dca203c0c70a5b6bbc9dfe1ffac0eda28e451');
const historicalRA08Approved='f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264';
const currentApproved=astRelease.practice;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const approved='6776eb422a143ed03a442abb057aa9e39d8175fdcbe9b01d4e126076630a8bc1';
const originalApproved='59167c05eb80b492300b368fc0a1f45f19c1af6631d4a19c560dae98e0d45bac';
const originalBlob='d0ddfe9aae769eff948ee7cf52092139678b64d3';
const css='<link rel="stylesheet" href="../../self-check/reading/reading-annotations.css">\n';
test('D3/F3: full candidate bytes, exact R12 bytes after reversing approved six source edits and manifest parity',()=>{
 assert.equal(sha(historical),approved);
 assert.equal(sha(integrityContent('rl-asteroids',historical)),approved);
 assert.equal(sha(integrityContent('rl-asteroids',historical.toString('utf8'))),approved);
 assert.equal(crypto.createHash('sha1').update('blob '+historical.length+'\0').update(historical).digest('hex'),'15b58830bdf6b4e774527bcd15c456beb9cb71d3');
 assert.equal(sha(ra05),'b2f1e441f0fab4d55909b1ebf606f56dc2ba3a6ae5040ad3656b46826c087bd1');
 assert.equal(crypto.createHash('sha1').update('blob '+ra05.length+'\0').update(ra05).digest('hex'),'0940f772f5690f0129badf6c5906d013e3981470');
 assert.equal(sha(ra08),historicalRA08Approved);
 assert.deepEqual(ra09,ra08,'immutable RA09 retained RA08 card');
 assert.equal(crypto.createHash('sha1').update('blob '+ra08.length+'\0').update(ra08).digest('hex'),'73c90a1d2553c2d58e6a4be16a61083a1ce88f71');
 assert.equal(sha(raw),currentApproved);
 assert.equal(sha(ra10),astRelease.certified,'immutable E1 source');
 assert.equal(crypto.createHash('sha1').update('blob '+ra10.length+'\0').update(ra10).digest('hex'),'604d012923e51362ac21a3b058de267b51640cec');
 assert.equal(raw.toString().match(/^const DATA=.*$/m)[0],ra10.toString().match(/^const DATA=.*$/m)[0]);
 assert.equal(sha(integrityContent('rl-asteroids',raw)),currentApproved);
 assert.equal(sha(integrityContent('rl-asteroids',raw.toString('utf8'))),currentApproved);
 assert.equal(manifest.contentHashes['rl-asteroids'],currentApproved);
 const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">';
 const source=historical.toString('utf8');assert.equal(source.split(marker).length,2);
 const start=source.indexOf(marker),end=source.indexOf('</script>\n',start);assert.ok(end>start);
 const approvedSource=source.slice(0,start)+source.slice(end+'</script>\n'.length);
 const baseline=Buffer.from(sourceEdits.revertSource(approvedSource),'utf8');
 assert.equal(sha(baseline),originalApproved);
 assert.equal(crypto.createHash('sha1').update('blob '+baseline.length+'\0').update(baseline).digest('hex'),originalBlob);
});
test('D3: missing, duplicated or changed annotation hooks fail closed',()=>{
 const source=raw.toString('utf8');
 for(const altered of [source.replace(css,''),source.replace(css,css+css),source.replace('reading-practice-annotations.js','unexpected.js')]){
  assert.throws(()=>integrityContent('rl-asteroids',altered));
 }
});
test('D3: arbitrary additional bytes cannot normalize to approved integrity hash',()=>{
 assert.notEqual(sha(integrityContent('rl-asteroids',Buffer.concat([raw,Buffer.from('\n')]))),currentApproved);
 const all=JSON.parse(fs.readFileSync(path.join(root,'data/cards.json'),'utf8')).entries;
 assert.equal(all.length,37);
 for(const e of all){
  const bytes=fs.readFileSync(path.join(root,e.relative));
  assert.equal(sha(integrityContent(e.id,bytes)),sha(bytes),e.id);
  assert.equal(sha(bytes),manifest.contentHashes[e.id],e.id);
 }
});
