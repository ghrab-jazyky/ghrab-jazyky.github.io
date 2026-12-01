#!/usr/bin/env node
'use strict';
// Build ONLY the tracked public runtime. The repository is public; this is
// a publication boundary, NOT confidentiality or access control.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'release-preview','site'),evidence=path.join(root,'release-preview','evidence');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=p=>fs.readFileSync(path.join(root,p));
const json=p=>JSON.parse(read(p).toString('utf8'));
const tracked=execFileSync('git',['ls-files','-z'],{cwd:root,maxBuffer:20*1024*1024}).toString('utf8').split('\0').filter(Boolean);
const roots=new Set(['index.html','404.html','robots.txt','SHA256SUMS.txt','language-skills-hub/index.html','language-skills-hub/version.json','language-skills-hub/sw.js','language-skills-hub/manifest.webmanifest']);
const prefixes=['assets/','cteni/','konverzace/','poslech/','slovnicek/','stazeno/','k/','data/',
 'language-skills-hub/assets/','language-skills-hub/cteni/','language-skills-hub/konverzace/',
 'language-skills-hub/poslech/','language-skills-hub/slovnicek/','language-skills-hub/self-check/',
 'language-skills-hub/data/','language-skills-hub/printouts/rl-asteroids/','language-skills-hub/r11/variant-copies/',
 // Existing public trial runtime is retained for URL compatibility. Its
 // authoring notes/tests are excluded. Removing legacy URLs needs separate approval.
 'zkusebni/assets/','zkusebni/cteni/','zkusebni/konverzace/','zkusebni/poslech/','zkusebni/slovnicek/',
 'zkusebni/k/','zkusebni/stazeno/','zkusebni/icons/','zkusebni/data/','zkusebni/vyber/',
 'zkusebni/nahledy/','zkusebni/reference/','zkusebni/revize/'];
for(const p of ['zkusebni/index.html','zkusebni/404.html','zkusebni/manifest.webmanifest','zkusebni/offline.html','zkusebni/sw.js'])roots.add(p);
const assetExtension=/\.(html|css|js|json|webmanifest|svg|png|jpe?g|webp|gif|ico|pdf|woff2?|ttf|mp3|ogg|wav|mp4|webm)$/i;
const forbiddenPart=/(^|\/)(?:\.git(?:hub)?|docs|tests|authoring|scripts|qa|node_modules|release-preview)(\/|$)/i;
function allowed(p){
 if(p.includes('\\')||p.startsWith('/')||p.split('/').some(x=>!x||x==='.'||x==='..')||forbiddenPart.test(p))return false;
 if(/(^|\/)city-quest-f[01](\/|$)/.test(p))return false;
 if(p.startsWith('language-skills-hub/konverzace/christmas-quest/')&&p!=='language-skills-hub/konverzace/christmas-quest/index.html')return false;
 if(roots.has(p))return true;
 return prefixes.some(prefix=>p.startsWith(prefix))&&assetExtension.test(p);
}
const checked=[
 ['docs/city-quest/stage3-oracy-fr.json',false],
 ['language-skills-hub/docs/private.md',false],
 ['language-skills-hub/authoring/plural/content.json',false],
 ['language-skills-hub/tests/smoke.js',false],
 ['language-skills-hub/scripts/test.js',false],
 ['zkusebni/docs/internal.json',false],
 ['language-skills-hub/konverzace/city-quest-f0/index.html',false],
 ['Language_Skills_Hub_E1_ZKUSEBNI_2026-11-04/zkusebni/index.html',false],
 ['language-skills-hub/konverzace/city-quest-f2/index.html',true],
 ['language-skills-hub/konverzace/christmas-quest/index.html',true],
 ['language-skills-hub/konverzace/christmas-quest/original.html',false],
 ['language-skills-hub/printouts/rl-asteroids/en/A1/test-all.pdf',true],
 ['zkusebni/index.html',true]];
for(const [p,answer] of checked)assert.equal(allowed(p),answer,p);
if(fs.existsSync(path.dirname(output)))throw Error('release-preview already exists; remove explicitly before rebuilding');
const src='language-skills-hub/',cards=json(src+'data/cards.json'),manifest=json(src+'version.json');
assert.equal(cards.entries.length,36);
assert.equal(Object.keys(manifest.contentHashes).length,36);
const asteroids=src+'cteni/asteroids/index.html',ast=read(asteroids);
const astBlob=crypto.createHash('sha1').update('blob '+ast.length+'\0').update(ast).digest('hex');
// RA06C exact content, materialized and PDF-certified at RA08; candidate
// RA09 runtime pinned independently from mutable working-tree metadata.
// The explicit owner-approved main SHA workflow gate remains mandatory.
const approvedAuditCommit='0a7e3a53a57dfc511f946db1eac8b71ab1f3a53a';
const approvedAuditBlob='73c90a1d2553c2d58e6a4be16a61083a1ce88f71';
const approvedAuditSHA256='f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264';
// Exact F10 runtime independently certified by CI 46624732212; previous checkpoint remains in Git.
const referenceRuntimeCommit='fcff2f3d92a9bdb1bdb48952d0516013a9fb5499';
assert.equal(astBlob,approvedAuditBlob,'RA09 candidate card bytes changed; re-audit before publication');
assert.equal(sha(ast),approvedAuditSHA256,'RA09 candidate card SHA256 mismatch');
assert.equal(manifest.contentHashes['rl-asteroids'],approvedAuditSHA256,'RA09 catalog hash mismatch');
const pinnedBytes=(commit,p)=>execFileSync('git',['show',commit+':'+p],{cwd:root,maxBuffer:16000000});
assert.equal(sha(pinnedBytes(approvedAuditCommit,asteroids)),approvedAuditSHA256,'RA08 immutable source proof');
const referenceInputs=[
 'data/cards.json','cteni/asteroids/index.html','assets/school-logo.png',
 'self-check/reading/reading-core.js','self-check/reading/print-core.js',
 'self-check/reading/print-page.html','self-check/reading/print-page.js',
 'self-check/reading/print-page.css','scripts/build-reading-print-pdfs.cjs'
];
const referenceRuntime=[...new Set([...referenceInputs,
 'index.html','assets/hub.js','assets/hub.css',
 'self-check/reading/index.html','self-check/reading/reading.js','self-check/reading/reading.css',
 'self-check/reading/reading-annotations.js','self-check/reading/reading-practice-annotations.js',
 'self-check/session/attempt-core.js','self-check/session/session-ui.js','self-check/session/unlock-gestures.js',
 'self-check/session/tab-guard.js','self-check/results/pdf-report.js','self-check/results/grade-core.js','self-check/results/export-core.js',
 'scripts/reading-practice-annotations-runtime.js','scripts/smart-feedback-practice-runtime.js',
 'scripts/smart-feedback-practice-bundle.cjs',
 'scripts/reading-catalog-capabilities.cjs','scripts/reading-catalog-capabilities-bundle.cjs',
 'self-check/reading/teacher.html','self-check/reading/reading-teacher.js','self-check/session/teacher-ux.js'])];
// R7: exact two-release tuples only. The RA09 PDF inputs remain pinned to
// their historical bytes; this narrow metadata delta is NOT a PDF source edit.
const cqPath=src+'konverzace/christmas-quest/index.html',cqSHA=sha(read(cqPath));
const et8SHA='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142';
const r7SHA='e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e';
assert.ok([et8SHA,r7SHA].includes(cqSHA),'CQ exact certified runtime required');
assert.equal(manifest.contentHashes['cl-christmas-quest'],cqSHA,'CQ runtime/manifest mismatch');
const isR7=cqSHA===r7SHA;
const cqCatalogSHA='228d549c96a519f322aabb8ea233a2a45a27f7da3ce9faf93ccf8cc41965f8d4';
const cqI18nSHA='207aa2446197a8e3c1e1cbedfaf9ee588707cd1fdf4a56c8c1a83e78192e5ff4';
const cqVersionSHA='98bfb8eb23ab635bb4d8102a575d3a2e4e4f1c5eb9ff23e4a7d0264587dc6042';
for(const p of referenceRuntime){
 const expected=pinnedBytes(referenceRuntimeCommit,src+p),actual=read(src+p);
 if(p==='data/cards.json'&&isR7){
  assert.equal(sha(actual),cqCatalogSHA,'CQ-R7 exact catalog bytes');
  const before=JSON.parse(expected),after=JSON.parse(actual),entry=after.entries.find(e=>e.id==='cl-christmas-quest'),oldEntry=before.entries.find(e=>e.id===entry?.id);
  assert.ok(entry&&oldEntry);assert.notEqual(entry.summary,oldEntry.summary);
  const oldText=JSON.stringify(oldEntry.summary),newText=JSON.stringify(entry.summary);
  assert.equal(actual.toString('utf8').split(newText).length,2,'CQ-R7 unique summary delta');
  assert.equal(actual.toString('utf8').replace(newText,()=>oldText),expected.toString('utf8'),'RA09 catalog byte identity after reversing only CQ summary');
  entry.summary=oldEntry.summary;assert.deepEqual(after,before,'no other RA09 catalog change');
 }else assert.equal(sha(actual),sha(expected),'RA09 reference runtime pin mismatch: '+p);
}
if(isR7){
 assert.equal(sha(read(src+'data/catalog-i18n.json')),cqI18nSHA,'CQ-R7 exact localized catalog');
 assert.equal(sha(read(src+'version.json')),cqVersionSHA,'CQ-R7 exact integrated manifest');
 const baseline='03520f1e8abd241b25eab46bf69af0972bb86edd';
 const oldI18n=pinnedBytes(baseline,src+'data/catalog-i18n.json').toString('utf8'),newI18n=read(src+'data/catalog-i18n.json').toString('utf8');
 const oldI=JSON.parse(oldI18n),newI=JSON.parse(newI18n),oldCQ=oldI.entries['cl-christmas-quest'],newCQ=newI.entries['cl-christmas-quest'];let reversed=newI18n;
 assert.deepEqual(Object.keys(newCQ).sort(),['cs','de','en','es','fr']);
 for(const [lang,e] of Object.entries(newCQ)){
  const text=JSON.stringify(e.summary);assert.equal(reversed.split(text).length,2);
  reversed=reversed.replace(text,()=>JSON.stringify(oldCQ[lang].summary));e.summary=oldCQ[lang].summary;
 }
 assert.equal(reversed,oldI18n,'only five CQ summary translations changed');assert.deepEqual(newI,oldI);
 const originalVersion=pinnedBytes(baseline,src+'version.json').toString('utf8'),candidateVersion=read(src+'version.json').toString('utf8');
 assert.equal(candidateVersion.split(r7SHA).length,2);assert.equal(candidateVersion.replace(r7SHA,et8SHA),originalVersion,'only CQ runtime hash changed');
}
// F3/F4.2 was a historical additive-bank revision, not the current approved
// content. Retain its exact proof on the immutable pre-audit commit.
const historicalCommit='4d8cc333e02c65bcd83d6a5304d6d389eeccf608';
const historical=execFileSync('git',['show',historicalCommit+':'+asteroids],{cwd:root,maxBuffer:6000000});
assert.equal(sha(historical),'6776eb422a143ed03a442abb057aa9e39d8175fdcbe9b01d4e126076630a8bc1','Historical F4.2 SHA256 mismatch');
assert.equal(crypto.createHash('sha1').update('blob '+historical.length+'\0').update(historical).digest('hex'),'15b58830bdf6b4e774527bcd15c456beb9cb71d3','Historical F4.2 blob mismatch');
const sfMarker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">';
const astText=ast.toString('utf8');
assert.equal(astText.split(sfMarker).length,2,'Exactly one Smart Feedback block required');
const sfStart=astText.indexOf(sfMarker),sfEnd=astText.indexOf('</script>\n',sfStart);
assert.ok(sfEnd>sfStart,'Unterminated Smart Feedback block');
const historicalText=historical.toString('utf8');
assert.equal(historicalText.split(sfMarker).length,2,'Historical Smart Feedback marker mismatch');
const oldStart=historicalText.indexOf(sfMarker),oldEnd=historicalText.indexOf('</script>\n',oldStart);
assert.ok(oldEnd>oldStart,'Unterminated historical Smart Feedback block');
const sourceEdits=require('../language-skills-hub/scripts/smart-feedback-f42-source-edits.cjs');
const approvedSource=historicalText.slice(0,oldStart)+historicalText.slice(oldEnd+'</script>\n'.length);
const baselineAst=Buffer.from(sourceEdits.revertSource(approvedSource),'utf8');
assert.equal(sha(baselineAst),'59167c05eb80b492300b368fc0a1f45f19c1af6631d4a19c560dae98e0d45bac','R12 approved original source changed outside the additive bank');
assert.equal(crypto.createHash('sha1').update('blob '+baselineAst.length+'\0').update(baselineAst).digest('hex'),'d0ddfe9aae769eff948ee7cf52092139678b64d3','R12 baseline blob mismatch');
const readingCore=require('../language-skills-hub/self-check/reading/reading-core.js');
const sfBank=readingCore.parseSmartFeedback(astText);
assert.equal(Object.keys(sfBank.variants).length,24,'Incomplete Smart Feedback bank');
const cardChecks=cards.entries.map(c=>{
 const p=src+c.relative;assert.ok(allowed(p),'Catalog entry outside allowlist '+c.id);
 const actual=sha(read(p));assert.equal(actual,manifest.contentHashes[c.id],c.id+' SHA256');
 return {id:c.id,path:p,sha256:actual};
});
const pdfManifestPath=src+'printouts/rl-asteroids/manifest-all.json',pdfManifest=json(pdfManifestPath);
const oldManifest=pinnedBytes(approvedAuditCommit,pdfManifestPath);
assert.equal(sha(oldManifest),'279e8df67101815f6bea1147ada7a11f88082a1df4b1defa24a55ac6ec21091c','RA08 immutable PDF manifest');
const priorPdf=JSON.parse(oldManifest.toString('utf8'));
assert.equal(pdfManifest.files.length,96);
const pdfInputDigest=crypto.createHash('sha256');
for(const filename of referenceInputs){
 const bytes=pinnedBytes(referenceRuntimeCommit,src+filename);
 pdfInputDigest.update(filename+'\0'+bytes.length+'\0');pdfInputDigest.update(bytes);
}
const expectedPdfSource=pdfInputDigest.digest('hex');
assert.equal(expectedPdfSource,'ac0eb6d233f2f9ce19f1ea633e2d95df6a6b74a0a9bf5c65d8c8eb9268e875af','F10 exact CI-certified PDF input digest');
assert.deepEqual(pdfManifest,{...priorPdf,sourceSha256:expectedPdfSource},'RA09 PDF provenance or certified record mismatch; exact regeneration required');
assert.equal(sha(read(pdfManifestPath)),sha(Buffer.from(JSON.stringify({...priorPdf,sourceSha256:expectedPdfSource},null,2)+'\n','utf8')),'RA09 manifest exact bytes');
assert.equal(sha(read(pdfManifestPath)),'afb08e79e497759b9473e61d78b344fdb2f88a5e3d787076e030e27b7efcef6e','F10 exact CI-certified manifest digest');
for(const f of pdfManifest.files){const p=src+f.path,b=read(p);assert.ok(allowed(p));assert.equal(b.length,f.bytes,p+' bytes');assert.equal(sha(b),f.sha256,p+' hash');}
const include=tracked.filter(allowed),exclude=tracked.filter(p=>!allowed(p));
assert.ok(include.length>0);
for(const f of include){
 const from=path.join(root,f),to=path.join(output,f);
 assert.ok(fs.lstatSync(from).isFile(),'Not regular file '+f);
 // Reject symlinks in any ancestor and keep the copy byte-for-byte.
 let parent=path.dirname(from);while(parent!==root){assert.ok(!fs.lstatSync(parent).isSymbolicLink());parent=path.dirname(parent);}
 fs.mkdirSync(path.dirname(to),{recursive:true});
 fs.copyFileSync(from,to);
}
for(const c of cardChecks)assert.equal(sha(fs.readFileSync(path.join(output,c.path))),c.sha256);
for(const f of pdfManifest.files)assert.equal(sha(fs.readFileSync(path.join(output,src+f.path))),f.sha256);
assert.ok(!fs.existsSync(path.join(output,'docs')));
assert.ok(!fs.existsSync(path.join(output,src+'tests')));
assert.ok(!fs.existsSync(path.join(output,src+'authoring')));
assert.ok(!fs.existsSync(path.join(output,src+'docs')));
for(const f of ['index.html','404.html',src+'index.html',src+'manifest.webmanifest',src+'sw.js','zkusebni/index.html'])assert.ok(fs.existsSync(path.join(output,f)),f);
fs.writeFileSync(path.join(output,'.nojekyll'),'');
const report={schema:'lsh-pages-allowlist-v1',sha:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
 christmasQuest:{sha256:cqSHA,release:isR7?'CQ-R8-F01':'ET8',catalogSha256:sha(read(src+'data/cards.json')),r6Certification:isR7?46704699256:null,r8Build:isR7?46711475976:null,r8Certification:isR7?46711476249:null},
 asteroids:{sourceCommit:approvedAuditCommit,cardRevision:'RA06C-RA08-RA09',auditRunId:46591699319,referenceCertificationRunId:46624732212,referenceRuntimeCommit,approvedSourceSha256:approvedAuditSHA256,gitBlob:astBlob,sha256:sha(ast),pdfSourceSha256:pdfManifest.sourceSha256,historicalF42:{sourceCommit:historicalCommit,gitBlob:'15b58830bdf6b4e774527bcd15c456beb9cb71d3',sha256:sha(historical),baselineApprovedCommit:'88b8a7c212faef3178ecc44539477c2f2d757f2b',baselineGitBlob:'d0ddfe9aae769eff948ee7cf52092139678b64d3',baselineSHA256:sha(baselineAst)}},cardChecks,pdfs:pdfManifest.files.length,
 included:include.length,excluded:exclude.length,excludedPaths:exclude,files:include.map(p=>({path:p,sha256:sha(read(p))}))};
fs.mkdirSync(evidence,{recursive:true});fs.writeFileSync(path.join(evidence,'publication-manifest.json'),JSON.stringify(report,null,2)+'\n');
console.log('PASS 36/36 card hashes, '+report.pdfs+'/96 PDF hashes, '+include.length+' allowlisted files, '+exclude.length+' excluded source files.');
