#!/usr/bin/env node
'use strict';
// RA10-D: apply the exact C5 candidate only in the CI workspace; reconcile
// all 96 regenerated PDFs and retain the unchanged 48 originals byte-for-byte.
// No network or publication operation; stage only the verified assets.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {pdfContentSha256}=require('./pdf-content-sha256.cjs');
const core=require('../self-check/reading/reading-core.js'),print=require('../self-check/reading/print-core.js');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),prefix='printouts/rl-asteroids/';
const baseline='11459aa5e6c89abfe9831fed795ffd74d8f3fc14';
const oldSHA='f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264';
const newSHA='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
const card='cteni/asteroids/index.html',version='version.json',manifest=prefix+'manifest-all.json';
const evidence=path.join(repo,'ra10d-evidence'),stage=path.join(repo,'ra10d-output','language-skills-hub');
const mode=process.argv[2];assert.ok(['--apply','--reconcile','--stage'].includes(mode),'choose one operation');
const oldFile=p=>execFileSync('git',['show',baseline+':language-skills-hub/'+p],{cwd:repo,maxBuffer:16000000});
const read=p=>fs.readFileSync(path.join(root,p)),write=(p,b)=>fs.writeFileSync(path.join(root,p),b);
const sha=b=>createHash('sha256').update(b).digest('hex'),parse=b=>JSON.parse(b.toString('utf8'));
const getEvidence=p=>fs.readFileSync(path.join(evidence,p)),summary=parse(getEvidence('SUMMARY.json'));
assert.equal(summary.sourceSHA256,oldSHA);assert.equal(summary.candidateSHA256,newSHA);
assert.equal(summary.semanticStatus,'PASS_CLEAN');assert.equal(summary.referenceReady,true);
assert.equal(summary.semanticFailures,0);assert.equal(summary.remainingDebt,0);assert.deepEqual(summary.quoteDebt,[]);
assert.deepEqual([summary.variants,summary.questions,summary.states,summary.actualChanges,summary.feedbackChanged],[24,360,1689,94,0]);
const approved=getEvidence('CANDIDATE_ASTEROIDS.html'),approvedVersion=getEvidence('CANDIDATE_VERSION.json');
assert.equal(sha(approved),newSHA);assert.equal(sha(oldFile(card)),oldSHA);
const oldVersion=parse(oldFile(version)),expectedVersion=structuredClone(oldVersion);
assert.equal(oldVersion.contentHashes['rl-asteroids'],oldSHA);
expectedVersion.contentHashes['rl-asteroids']=newSHA;
assert.deepEqual(parse(approvedVersion),expectedVersion,'only Asteroids content hash may change');
// Explicitly prove every non-data byte of HTML is unchanged.
function runtime(source){
 const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">';
 assert.equal(source.split(marker).length,2);
 const start=source.indexOf(marker)+marker.length,end=source.indexOf('</script>',start);
 assert.ok(end>start);
 const re=/\bconst DATA=(\{[^\n]+\});/g;
 const stripped=source.slice(0,start)+'__BANK__'+source.slice(end);
 assert.equal([...stripped.matchAll(re)].length,1);
 return stripped.replace(re,'const DATA=__DATA__;');
}
assert.equal(runtime(approved.toString('utf8')),runtime(oldFile(card).toString('utf8')),'runtime exact parity');
const before=core.parseReadingData(oldFile(card).toString('utf8')),after=core.parseReadingData(approved.toString('utf8'));
const expected=[],changed=[],changedProjections=[];
for(const lang of core.LANGUAGES)for(const level of core.LEVELS)for(const m of print.MODES)for(const f of print.FORMATS){
 const p=prefix+lang+'/'+level+'/'+m+'-'+f+'.pdf';expected.push(p);
 const a=core.variantFromData(before,lang,level),b=core.variantFromData(after,lang,level);
 const differs=JSON.stringify(print.printable(a,m,f))!==JSON.stringify(print.printable(b,m,f));
 assert.equal(differs,f==='all',p+' exact print projection scope');
 if(differs){changed.push(p);changedProjections.push([lang,level,m,f].join('/'));}
}
assert.equal(expected.length,96);assert.equal(changed.length,48);
assert.deepEqual(summary.changedPrint.slice().sort(),changedProjections.slice().sort());
assert.equal(summary.unchangedPrint,48);
const changedSet=new Set(changed),generated=[card,version,manifest,...changed].sort();
const prior=parse(oldFile(manifest)),oldRecords=new Map(prior.files.map(x=>[x.path,x]));
assert.equal(prior.files.length,96);assert.equal(oldRecords.size,96);
assert.deepEqual([...oldRecords.keys()].sort(),expected.slice().sort());
function validateBytes(b,r,p){assert.equal(b.length,r.bytes,p+' byte size');assert.equal(sha(b),r.sha256,p+' SHA256');}
if(mode==='--apply'){
 assert.deepEqual(read(card),oldFile(card),'immutable original card');
 assert.deepEqual(read(version),oldFile(version),'immutable original version');
 assert.deepEqual(read(manifest),oldFile(manifest),'immutable original PDF manifest');
 for(const p of expected)validateBytes(read(p),oldRecords.get(p),p);
 write(card,approved);write(version,approvedVersion);
 console.log('PASS: exact C5 content materialized in isolated workspace; unchanged runtime');
 process.exit(0);
}
assert.deepEqual(read(card),approved,'exact C5 candidate card');
assert.deepEqual(read(version),approvedVersion,'exact C5 candidate version');
const next=parse(read(manifest));assert.equal(next.schema,prior.schema);assert.equal(next.topic,prior.topic);
assert.equal(next.generator,prior.generator,'pin identical PDF generator versions');
assert.notEqual(next.sourceSha256,prior.sourceSha256,'new content source provenance');
assert.equal(next.files.length,96);assert.deepEqual(next.files.map(x=>x.path).sort(),expected.slice().sort());
const inputs=['data/cards.json',card,'assets/school-logo.png','self-check/reading/reading-core.js','self-check/reading/print-core.js','self-check/reading/print-page.html','self-check/reading/print-page.js','self-check/reading/print-page.css','scripts/build-reading-print-pdfs.cjs'];
const digest=createHash('sha256');for(const p of inputs){const bytes=read(p);digest.update(p+'\0'+bytes.length+'\0');digest.update(bytes);}
assert.equal(next.sourceSha256,digest.digest('hex'),'current nine-input provenance');
// C6 differs from C5 in one DE/C2 item. Reuse 46 already visually
// accepted worksheet bytes, compare all regenerated outputs canonically,
// and preserve all 48 original RA09 text-only PDFs.
const c5root=path.join(repo,'ra10d-c5-assets','language-skills-hub');
const c5read=p=>fs.readFileSync(path.join(c5root,p));
const c5ManifestBytes=c5read(manifest);
assert.equal(sha(c5ManifestBytes),'34309887655d4d2f38be832c18d2d30e89fd20708474883de40dc294f81ee174','immutable C5 manifest');
const c5=parse(c5ManifestBytes);
assert.equal(c5.sourceSha256,'4a78e6d2b73be25e6b53e35a212fb4ccb5aee7a2501142b4e6f5e17828158463');
assert.equal(c5.generator,next.generator);
assert.equal(sha(c5read(card)),'884debf3b1558f7f7576905b15e3612c5bbbee62131a4dac3feb7b2215181132');
assert.equal(parse(c5read(version)).contentHashes['rl-asteroids'],sha(c5read(card)));
assert.equal(c5.files.length,96);assert.deepEqual(c5.files.map(x=>x.path).sort(),expected.slice().sort());
const c5by=new Map(c5.files.map(x=>[x.path,x]));
const targetSet=new Set([prefix+'de/C2/practice-all.pdf',prefix+'de/C2/test-all.pdf']);
if(mode==='--reconcile'){
 const rows=[];
 for(const record of next.files){
  const p=record.path,prev=oldRecords.get(p),old=oldFile(p),now=read(p);
  validateBytes(old,prev,p+' old');validateBytes(now,record,p+' regenerated');
  const a=pdfContentSha256(old),b=pdfContentSha256(now),changed=changedSet.has(p);
  assert.equal(a!==b,changed,p+' canonical rendered PDF change scope');
  const c5record=c5by.get(p),target=targetSet.has(p);
  const c5bytes=changed?c5read(p):old;
  validateBytes(c5bytes,c5record,p+' certified C5');
  const c5canonical=pdfContentSha256(c5bytes);
  assert.equal(c5canonical!==b,target,p+' exact C6 successor canonical scope');
  if(!changed){write(p,old);Object.assign(record,prev);}
  else if(!target){write(p,c5bytes);Object.assign(record,c5record);}
  rows.push({path:p,changed,changedSinceC5:target,oldSHA256:prev.sha256,c5SHA256:c5record.sha256,sha256:record.sha256,bytes:record.bytes,oldCanonicalSHA256:a,c5CanonicalSHA256:c5canonical,newCanonicalSHA256:b});
 }
 write(manifest,JSON.stringify(next,null,2)+'\n');
 const report={schema:'LSH_RA10D_PDF_PARITY_V1',status:'PASS: candidate corpus, visual and release acceptance separate',baseline,cardSHA256:newSHA,pdfInputSHA256:next.sourceSha256,manifestSHA256:sha(read(manifest)),generator:next.generator,regenerated:changed.length,retained:48,changedSinceC5:2,retainedC5Worksheets:46,retainedTotalSinceC5:94,files:rows};
 fs.writeFileSync(path.join(evidence,'PARITY.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({...report,files:undefined},null,2));
}else{
 const report=parse(getEvidence('PARITY.json'));
 assert.equal(report.schema,'LSH_RA10D_PDF_PARITY_V1');
 assert.equal(report.cardSHA256,newSHA);assert.equal(report.manifestSHA256,sha(read(manifest)));
 assert.deepEqual([report.regenerated,report.retained],[48,48]);
 assert.equal(report.files.length,96);assert.deepEqual(report.files.map(x=>x.path).sort(),expected.slice().sort());
 const byPath=new Map(report.files.map(x=>[x.path,x]));
 for(const r of next.files){
  const p=r.path,row=byPath.get(p);validateBytes(read(p),r,p);
  assert.equal(r.sha256,row.sha256);assert.equal(row.changed,changedSet.has(p));
  assert.equal(row.changedSinceC5,targetSet.has(p));
  if(!changedSet.has(p))assert.deepEqual(read(p),oldFile(p),p+' original bytes retained');
  else if(!targetSet.has(p))assert.deepEqual(read(p),c5read(p),p+' exact accepted C5 worksheet retained');
 }
 const expectedDiff=generated.map(p=>'language-skills-hub/'+p);
 const actualDiff=execFileSync('git',['diff','--name-only','HEAD'],{cwd:repo,encoding:'utf8'}).trim().split('\n').filter(Boolean).sort();
 assert.deepEqual(actualDiff,expectedDiff.slice().sort(),'exact tracked candidate asset inventory');
 assert.ok(!fs.existsSync(stage),'stage must not already exist');
 for(const p of generated){const to=path.join(stage,p);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(path.join(root,p),to);}
 console.log('PASS: staged exactly '+generated.length+' verified paths (48 worksheets + card, version, manifest); NO DEPLOY');
}
