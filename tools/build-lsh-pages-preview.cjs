#!/usr/bin/env node
'use strict';
// Build ONLY the tracked public runtime. The repository is public; this is
// a publication boundary, NOT confidentiality or access control.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const cqIntro=require('./cq-intro-release.cjs');
const crisis=require('./lsh-crisis-release.cjs');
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
 if(/(^|\/)[^/]*protection[^/]*(\/|$)/i.test(p))return false;
 if(p.startsWith('language-skills-hub/konverzace/krizove-situace/')&&p!==crisis.files.card)return false;
 if(/(^|\/)city-quest-f[01](\/|$)/.test(p))return false;
 if(p.startsWith('language-skills-hub/konverzace/christmas-quest/')&&!cqIntro.publicPaths.includes(p))return false;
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
 ...cqIntro.publicPaths.map(p=>[p,true]),
 ['language-skills-hub/konverzace/christmas-quest/other.mp4',false],
 ['language-skills-hub/konverzace/christmas-quest/original.html',false],
 [crisis.files.card,true],
 ['language-skills-hub/konverzace/krizove-situace/protection/index.html',false],
 ['language-skills-hub/konverzace/krizove-situace-protection/index.html',false],
 ['language-skills-hub/printouts/rl-asteroids/en/A1/test-all.pdf',true],
 ['zkusebni/index.html',true]];
for(const [p,answer] of checked)assert.equal(allowed(p),answer,p);
if(fs.existsSync(path.dirname(output)))throw Error('release-preview already exists; remove explicitly before rebuilding');
const src='language-skills-hub/',cards=json(src+'data/cards.json'),manifest=json(src+'version.json');
assert.equal(cards.entries.length,37);
assert.equal(Object.keys(manifest.contentHashes).length,37);
const asteroids=src+'cteni/asteroids/index.html',ast=read(asteroids);
const astBlob=crypto.createHash('sha1').update('blob '+ast.length+'\0').update(ast).digest('hex');
// RA06C exact content, materialized and PDF-certified at RA08; candidate
// RA09 runtime pinned independently from mutable working-tree metadata.
// The explicit owner-approved main SHA workflow gate remains mandatory.
const historicalRA08='0a7e3a53a57dfc511f946db1eac8b71ab1f3a53a';
const historicalRA09='11459aa5e6c89abfe9831fed795ffd74d8f3fc14';
const approvedAuditCommit='d57dca203c0c70a5b6bbc9dfe1ffac0eda28e451';
const approvedAuditBlob='604d012923e51362ac21a3b058de267b51640cec';
const approvedAuditSHA256='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
// Exact F10 runtime independently certified by CI 46624732212; previous checkpoint remains in Git.
const referenceRuntimeCommit='fcff2f3d92a9bdb1bdb48952d0516013a9fb5499';
// Practice-only revision. Keep RA10 as the certified PDF source.
const practiceCommit=execFileSync('git',['log','-1','--format=%H','--',asteroids],{cwd:root,encoding:'utf8'}).trim();
const practiceHash='96207030659b4b4edc676bbbcd9a3e6ff1fa586d8eb655a386f3dd3867888c3f';
assert.equal(astBlob,'18e90e752c7bc84da01019665d5df6376a203f73','RA09 candidate card bytes changed; re-audit before publication');
assert.equal(sha(ast),practiceHash,'Asteroids practice SHA256 mismatch');
assert.equal(manifest.contentHashes['rl-asteroids'],practiceHash,'Asteroids catalog hash mismatch');
assert.doesNotMatch(ast.toString('utf8'),/open-task|openAnswer|openQuestion|openHead|openNote/);
assert.equal(execFileSync('git',['rev-parse',approvedAuditCommit+':'+asteroids],{cwd:root,encoding:'utf8'}).trim(),approvedAuditBlob);
const pinnedBytes=(commit,p)=>execFileSync('git',['show',commit+':'+p],{cwd:root,maxBuffer:16000000});
assert.equal(sha(pinnedBytes(historicalRA08,asteroids)),'f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264','RA08 immutable source proof');
assert.deepEqual(pinnedBytes(historicalRA09,asteroids),pinnedBytes(historicalRA08,asteroids),'RA09 retained RA08 card proof');
assert.equal(sha(pinnedBytes(approvedAuditCommit,asteroids)),approvedAuditSHA256,'RA10 immutable certified source proof');
const referenceInputs=[
 'data/cards.json','cteni/asteroids/index.html','assets/school-logo.png',
 'self-check/reading/reading-core.js','self-check/reading/print-core.js',
 'self-check/reading/print-page.html','self-check/reading/print-page.js',
 'self-check/reading/print-page.css','scripts/build-reading-print-pdfs.cjs'
];
const {feedbackFiles}=require('./asteroids-practice-release.cjs');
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
for(const p of referenceRuntime){
 if(p==='cteni/asteroids/index.html'){
  assert.deepEqual(pinnedBytes(referenceRuntimeCommit,src+p),pinnedBytes(historicalRA09,src+p),'RA09 runtime-era historical card');
  assert.deepEqual(read(src+p),pinnedBytes(practiceCommit,src+p),'Exact Asteroids practice revision');
 }else if(Object.hasOwn(feedbackFiles,p)){
  assert.equal(sha(read(src+p)),feedbackFiles[p],(p==='self-check/reading/reading-core.js'?'RA09 reference runtime pin mismatch: ':'Practice feedback release mismatch: ')+p);
 }else{
  const live=p==='data/cards.json'?crisis.historicalCards(read(src+p)):read(src+p);
  const historical=sha(pinnedBytes(referenceRuntimeCommit,src+p));
  const publicPin={'assets/hub.js':cqIntro.publicRelease.hub,'index.html':cqIntro.publicRelease.catalog}[p];
  assert.ok([historical,publicPin].includes(sha(live)),'RA09 reference runtime pin mismatch: '+p);
 }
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
 // Reading links in the catalog may use a separate locked practice copy.
 if(c.skill==='cteni'&&c.lockSource){
  assert.equal(c.lockSource,'r11/variant-copies/'+c.id+'.html');
  const mirror=src+c.lockSource;
  assert.ok(tracked.includes(mirror)&&allowed(mirror),'Unpublished reading mirror: '+c.id);
  assert.equal(sha(read(mirror)),actual,'Stale reading mirror: '+c.id);
 }
 return {id:c.id,path:p,sha256:actual};
});
// Keep the published R9 game independently pinned while certifying the intro successor.
assert.equal(sha(pinnedBytes(cqIntro.historicalCommit,cqIntro.files.game)),cqIntro.historicalGameSha256,'CQ R9 historical runtime');
for(const [kind,p] of Object.entries(cqIntro.files)){
 assert.ok(tracked.includes(p),'Untracked CQ release file: '+p);
 assert.equal(sha(read(p)),cqIntro.currentSha256[kind],'CQ intro exact '+kind+' mismatch');
}
assert.equal(manifest.contentHashes['cl-christmas-quest'],cqIntro.currentSha256.game,'CQ manifest mismatch');
for(const p of Object.values(crisis.files))assert.ok(tracked.includes(p),'Untracked CL-CRISIS release file: '+p);
assert.equal(crisis.assertLive(),true,'Exact CL-CRISIS successor of the certified CL clash release');
const pdfManifestPath=src+'printouts/rl-asteroids/manifest-all.json',pdfManifest=json(pdfManifestPath);
const oldManifest=pinnedBytes(historicalRA08,pdfManifestPath);
assert.equal(sha(oldManifest),'279e8df67101815f6bea1147ada7a11f88082a1df4b1defa24a55ac6ec21091c','RA08 immutable PDF manifest');
const priorPdf=JSON.parse(oldManifest.toString('utf8'));
assert.equal(pdfManifest.files.length,96);
function inputDigest(commit, useProfiledCore=false){
 const h=crypto.createHash('sha256');
 for(const filename of referenceInputs){
  const raw=useProfiledCore&&filename==='self-check/reading/reading-core.js'?read(src+filename):pinnedBytes(commit,src+filename);
  const bytes=commit===practiceCommit&&filename==='data/cards.json'?crisis.historicalCards(raw):raw;
  h.update(filename+'\0'+bytes.length+'\0');h.update(bytes);
 }
 return h.digest('hex');
}
const historicalPdfSource=inputDigest(referenceRuntimeCommit);
assert.equal(historicalPdfSource,'ac0eb6d233f2f9ce19f1ea633e2d95df6a6b74a0a9bf5c65d8c8eb9268e875af','F10 exact CI-certified PDF input digest');
const ra09Manifest=pinnedBytes(historicalRA09,pdfManifestPath);
assert.deepEqual(JSON.parse(ra09Manifest),{...priorPdf,sourceSha256:historicalPdfSource},'historical RA09 exact PDF provenance');
assert.equal(sha(ra09Manifest),'afb08e79e497759b9473e61d78b344fdb2f88a5e3d787076e030e27b7efcef6e','F10 exact CI-certified manifest digest');
const expectedPdfSource=inputDigest(approvedAuditCommit);
assert.equal(expectedPdfSource,'24b9b6e24ed9747cb4ce6fdd2e693564b41c2b45d470ae71bc2f5fb23520850f','RA10 exact D2 certified PDF input digest');
const certifiedManifest=pinnedBytes(approvedAuditCommit,pdfManifestPath);
assert.equal(sha(certifiedManifest),'5d1d3914fe3787d250c2c7cb35e21534d55dc550c25c240347d862e563cebeae','RA10 exact D2 certified manifest digest');
// Only the interactive footer changed. Prove the PDF data and all 96 records are identical.
const dataLine=b=>b.toString('utf8').match(/^const DATA=.*$/m)[0];
assert.equal(dataLine(ast),dataLine(pinnedBytes(approvedAuditCommit,asteroids)));
const originalPractice=pinnedBytes(practiceCommit,pdfManifestPath);
assert.equal(sha(originalPractice),'a736ef0b14b9bb794c47b6ed4d76f8ba8889c86b8fe092f969e3c85a052d7f48','Original practice manifest');
assert.deepEqual(JSON.parse(originalPractice),{...JSON.parse(certifiedManifest),sourceSha256:inputDigest(practiceCommit)});
// The registered reading profiles changed. All 96 certified PDF records must still match.
const practiceDigest=inputDigest(practiceCommit,true);
assert.deepEqual(pdfManifest,{...JSON.parse(certifiedManifest),sourceSha256:practiceDigest},'RA09 PDF provenance or certified record mismatch');
assert.equal(sha(read(pdfManifestPath)),'0eece9f6ee32d81e0ba7768ee0a598298d906d3ff030cc9198618bc08181a76d','Practice manifest exact bytes');
const oldRecords=new Map(JSON.parse(ra09Manifest).files.map(f=>[f.path,f]));
assert.equal(oldRecords.size,96);
let changedPDFs=0,retainedPDFs=0;
for(const f of pdfManifest.files){
 const prev=oldRecords.get(f.path);assert.ok(prev,'unexpected PDF path '+f.path);oldRecords.delete(f.path);
 if(f.path.endsWith('-text.pdf')){assert.deepEqual(f,prev,'unchanged text-only PDF');retainedPDFs++;}
 else {assert.ok(f.path.endsWith('-all.pdf'));assert.notEqual(f.sha256,prev.sha256);changedPDFs++;}
}
assert.deepEqual([changedPDFs,retainedPDFs,oldRecords.size],[48,48,0]);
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
 asteroids:{sourceCommit:practiceCommit,cardRevision:'practice-without-reflection',pdfSourceCommit:approvedAuditCommit,auditRunId:46708097800,assetSaveRunId:46708877679,historicalRA08AuditRunId:46591699319,referenceCertificationRunId:46624732212,referenceRuntimeCommit,approvedSourceSha256:approvedAuditSHA256,gitBlob:astBlob,sha256:sha(ast),pdfSourceSha256:pdfManifest.sourceSha256,historicalF42:{sourceCommit:historicalCommit,gitBlob:'15b58830bdf6b4e774527bcd15c456beb9cb71d3',sha256:sha(historical),baselineApprovedCommit:'88b8a7c212faef3178ecc44539477c2f2d757f2b',baselineGitBlob:'d0ddfe9aae769eff948ee7cf52092139678b64d3',baselineSHA256:sha(baselineAst)}},cardChecks,pdfs:pdfManifest.files.length,
 included:include.length,excluded:exclude.length,excludedPaths:exclude,files:include.map(p=>({path:p,sha256:sha(read(p))}))};
fs.mkdirSync(evidence,{recursive:true});fs.writeFileSync(path.join(evidence,'publication-manifest.json'),JSON.stringify(report,null,2)+'\n');
console.log('PASS '+cardChecks.length+'/37 card hashes, '+report.pdfs+'/96 PDF hashes, '+include.length+' allowlisted files, '+exclude.length+' excluded source files.');
