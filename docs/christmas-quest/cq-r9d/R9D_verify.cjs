'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..'),L=require('./EVIDENCE.json'),D=require('./teacher-changelog-draft.json');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}).trim();
const at=(ref,p)=>cp.execFileSync('git',['show',ref+':'+p],{cwd:root,maxBuffer:40*1024*1024});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const B=L.baseline,C=L.candidate;
const dir=path.resolve(process.argv[2]||'missing-c2-artifact'),read=n=>fs.readFileSync(path.join(dir,n));
a.equal(L.status,'HOLD');a.equal(L.productionAuthorized,false);a.equal(L.studentAccessAuthorized,false);a.equal(L.ownerApprovedDate,null);
a.equal(D.publishedAt,null);a.equal(D.sequence,B.sequence+1);a.equal(D.contentRevision,B.revision+1);
a.equal(git('rev-parse','refs/remotes/origin/main'),B.main,'main advanced; rebase preparation and re-check history');
for(const [p,hash] of [['language-skills-hub/version.json',B.manifestBlob],['language-skills-hub/data/teacher-changelog.json',B.changelogBlob],['tools/build-lsh-pages-preview.cjs',B.publisherBlob]])a.equal(git('rev-parse',B.main+':'+p),hash);
const version=JSON.parse(at(B.main,'language-skills-hub/version.json')),history=JSON.parse(at(B.main,'language-skills-hub/data/teacher-changelog.json'));
a.equal(version.contentHashes['rl-asteroids'],B.asteroids);a.equal(version.contentHashes['cl-christmas-quest'],B.existingCQ);a.equal(Object.keys(version.contentHashes).length,36);
a.equal(history.latestAnnouncementSequence,B.sequence);a.equal(history.contentRevision,B.revision);
a.deepEqual(history.releases.map(r=>r.sequence),Array.from({length:16},(_,i)=>16-i));
const box={module:{exports:{}}};vm.runInNewContext(at(B.main,'language-skills-hub/assets/whats-new-data.js').toString('utf8'),box);
const {valid}=box.module.exports;a.equal(valid(history),true);
function project(approvedDate,now){
 a.equal(typeof approvedDate,'string','explicit date required for projection');
 a.match(approvedDate,/^\d{4}-\d{2}-\d{2}$/);
 a.ok(approvedDate>=history.releases[0].publishedAt);a.ok(approvedDate<=now);
 const next={...history,latestAnnouncementSequence:D.sequence,contentRevision:D.contentRevision,releases:[{id:'lsh-'+approvedDate+'-'+D.idSuffix,sequence:D.sequence,publishedAt:approvedDate,title:D.title,changes:D.changes},...history.releases]};
 a.equal(valid(next),true,'exact production reader contract');a.deepEqual(next.releases.slice(1),history.releases);
 return next;
}
// In-memory dry run only; never writes public changelog.
const day=history.releases[0].publishedAt;
const next=project(day,day);
a.equal(next.releases.length,17);
for(const date of [null,'2026-02-30','2026-11-28','9999-12-31','2026-13-01'])a.throws(()=>project(date,day));
a.doesNotMatch(JSON.stringify(D.changes),/<|>|https?:|github|CI\/CD|SHA|commit|recovery|serverový klíč|správné odpovědi|interní QA/i);
a.match(D.changes[0].description,/nelze ji sdílet se studenty/);
a.match(D.changes[0].teacherBenefit,/není známka/);
console.log('PASS strict reader projection; all 16 historical entries preserved; no publication date or write');
const report=JSON.parse(read('build-report.json'));
for(const [name,pin] of [['candidate.html',C.forward],['rollback.html',C.rollback],['child.html',C.child]])a.equal(sha(read(name)),pin);
a.equal(report.c2.exactReverse,true);a.equal(report.c2.candidateSha,C.forward);a.equal(report.c2.rollbackSha,C.rollback);a.equal(report.c2.childSha,C.child);
a.equal(report.c2.variantTexts,24);a.equal(report.c2.journalTexts,12);a.equal(report.c2.noticeLocales,4);
for(const n of ['candidate.html','rollback.html']){
 const h=read(n).toString('utf8');
 a.match(h,/data-cq-access="locked"/);a.match(h,/connect-src 'none'/);
 const m=h.match(/window\.CQ_ET_DOCUMENT="([^"]+)";/);a.equal(sha(Buffer.from(m[1],'base64')),C.child);
}
console.log('PASS exact C2 forward, rollback and ET child identities');
async function api(rel){
 const res=await fetch('https://api.github.com/repos/'+process.env.GITHUB_REPOSITORY+'/'+rel,{headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
 a.equal(res.ok,true,'GitHub evidence lookup '+rel+' '+res.status);return res.json();
}
async function run(){
 for(const e of L.runs){
   const r=await api('actions/runs/'+e.id);a.equal(r.head_sha,e.head);a.equal(r.status,'completed');a.equal(r.conclusion,e.result);
   const j=await api('actions/runs/'+e.id+'/jobs?per_page=100');
   a.equal(j.total_count,e.pass+e.fail);a.equal(j.jobs.filter(x=>x.conclusion==='success').length,e.pass);a.equal(j.jobs.filter(x=>x.conclusion==='failure').length,e.fail);
   console.log('PASS historical evidence '+e.stage+' actual '+e.result+' '+e.pass+' passed '+e.fail+' failed');
 }
 const ar=await api('actions/artifacts/'+C.artifact);
 a.equal(ar.name,C.name);a.equal(ar.digest,C.artifactDigest);a.equal(ar.expired,false);a.equal(ar.workflow_run.id,C.run);a.equal(ar.workflow_run.head_sha,B.cq);
 console.log('PASS artifact provenance and evidence ledger; HOLD / NO DEPLOY');
}
run().catch(e=>{console.error(e);process.exitCode=1});
