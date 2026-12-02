'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..'),E=require('./R9E_RELEASE_EVIDENCE.json'),P=require('./PINS.json'),C=require('../../../language-skills-hub/tests/cq-r9-exact-successor.cjs');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}).trim();
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),j=p=>JSON.parse(read(p));
const current=git('rev-parse','HEAD');a.equal(git('rev-parse','origin/main'),E.baseline);
git('merge-base','--is-ancestor',E.staticHead,current);
const delta=git('diff','--name-only',E.staticHead,current).split('\n').filter(Boolean).sort();
const expected=['.github/workflows/cq-r9e.yml','.github/workflows/cq-r9e-b01.yml','.github/workflows/cq-r9e-release-proof.yml','docs/christmas-quest/cq-r9e/R9E_RELEASE_EVIDENCE.json','docs/christmas-quest/cq-r9e/R9E_RELEASE_HANDOFF.md','docs/christmas-quest/cq-r9e/R9E_release_proof.cjs'].sort();
a.deepEqual(delta,expected,'only archive/verification/documentation changes after green static head');
const fromBrowser=git('diff','--name-only',E.materialized,E.staticHead).split('\n').filter(Boolean);
a.ok(fromBrowser.every(p=>p.startsWith('language-skills-hub/tests/')||p==='.github/workflows/cq-r9e-b01.yml'||p==='docs/christmas-quest/cq-r9e/R9E_B01_SCOPE.md'));
a.equal(C.assertLive(),true);
a.equal(j('docs/christmas-quest/cq-r9d/teacher-changelog-draft.json').publishedAt,null);
a.equal(j('language-skills-hub/data/teacher-changelog.json').latestAnnouncementSequence,16);
a.equal(read('language-skills-hub/data/teacher-changelog.json'),cp.execFileSync('git',['show',E.baseline+':language-skills-hub/data/teacher-changelog.json'],{cwd:root,encoding:'utf8'}));
a.equal(E.approvedPublicationDate,null);
const dir='cq-r9e-proof-input';
a.equal(read(dir+'/static/cq-r9e-b01-evidence/HEAD.txt').trim(),E.staticHead);
const log=read(dir+'/static/cq-r9e-b01-evidence/results.log');a.match(log,/tests 501/);a.match(log,/pass 501/);a.match(log,/fail 0/);a.match(log,/skipped 0/);
const pub=j(dir+'/static/release-preview/evidence/publication-manifest.json');a.equal(pub.sha,E.staticHead);a.equal(pub.cardChecks.length,36);a.equal(pub.pdfs,96);a.equal(pub.asteroids.sha256,P.asteroids);a.equal(pub.cardChecks.find(x=>x.id==='cl-christmas-quest').sha256,P.forward);
const orig=j(dir+'/original/CQ_R9E_TREE.json');a.equal(orig.head,E.materialized);a.equal(orig.forward,P.forward);a.equal(orig.rollback,P.rollback);a.equal(orig.publisherNegativeTests,3);
const keys=new Set();let informed=0,blind=0,accepted=0,rooms=0,rollback=0;
for(const item of E.didactic.results){
 const v=j(dir+'/didactic/cq-r9e-didactic-'+item.name+'/'+item.name+'/results.json');
 a.equal(v.sha,P.forward);a.equal(v.engine+'-'+v.lang,item.name);a.equal(v.failure,undefined);a.equal(v.cases.length,6);
 for(const k of ['errors','csp','external','workers'])a.deepEqual(v[k],[]);
 let b=0;
 for(const c of v.cases){
  const key=[v.lang,c.level,c.mode].join('/');a.ok(!keys.has(key));keys.add(key);
  a.equal(c.informed.accepted,true);informed++;a.equal(c.blind.length,2);
  a.deepEqual(c.blind.map(x=>x.strategy).sort(),['mention-order','ui-order']);
  blind+=2;b+=c.blind.filter(x=>x.accepted).length;rooms+=Number(c.informed.fullRoom);rollback+=Number(c.informed.rollbackChecked);
 }
 a.equal(b,item.blind);accepted+=b;
}
a.deepEqual({informed,blind,accepted,rooms,rollback,variants:keys.size},{informed:48,blind:96,accepted:3,rooms:2,rollback:8,variants:48});
async function api(rel){const r=await fetch('https://api.github.com/repos/'+process.env.GITHUB_REPOSITORY+'/'+rel,{headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});a.ok(r.ok,rel+' '+r.status);return r.json()}
async function run(){
 for(const x of [E.initial,E.staticRetest,E.redundant]){const r=await api('actions/runs/'+x.run);a.equal(r.status,'completed');a.equal(r.head_sha,x.head);a.equal(r.conclusion,x.overall||x.conclusion)}
 const jj=await api('actions/runs/'+E.initial.run+'/jobs?per_page=100');
 const jobs=Object.fromEntries(jj.jobs.map(x=>[x.name,x.conclusion]));
 a.equal(jobs.stage,'success');a.equal(jobs.gate,'success');a.equal(jobs.static,'failure');a.equal(jobs.certify,'skipped');
 for(const item of E.didactic.results){const [engine,lang]=item.name.split('-');a.equal(jobs['didactic ('+engine+', '+lang+')'],'success')}
 const s=await api('actions/runs/'+E.staticRetest.run+'/jobs');a.equal(s.jobs.length,1);a.equal(s.jobs[0].conclusion,'success');
 for(const x of [...E.didactic.results,{id:E.publisher.sourceArtifact,digest:E.publisher.digest},{id:E.staticRetest.artifact,digest:E.staticRetest.digest}]){
  const v=await api('actions/artifacts/'+x.id);a.equal(v.expired,false);a.equal(v.digest,x.digest);a.equal(v.workflow_run.id,x.id===E.staticRetest.artifact?E.staticRetest.run:E.initial.run);
 }
 const result={status:'TECHNICAL PASS, RELEASE HOLD',head:current,base:E.baseline,forward:P.forward,static:501,cardHashes:36,pdfHashes:96,gate:'PASS',browserConfigurations:8,variants:48,blindAccepted:3,blindAttempts:96,informed:48,fullRooms:2,rollback:8,ownerDate:null,independentReview:'OPEN',deployment:'NOT AUTHORIZED BY THIS WORKFLOW',studentRelease:false};
 fs.mkdirSync(path.join(root,'cq-r9e-final-proof'),{recursive:true});fs.writeFileSync(path.join(root,'cq-r9e-final-proof','CERTIFICATE.json'),JSON.stringify(result,null,2)+'\n');console.log('R9E_RELEASE_PROOF '+JSON.stringify(result));
}
run().catch(e=>{console.error(e);process.exitCode=1});
