'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..'),artifact=path.resolve(process.argv[2]||'missing-artifact'),C=require('../../../language-skills-hub/scripts/certify-cq-r7-integration.cjs');
const main='03520f1e8abd241b25eab46bf69af0972bb86edd',base='ce8502627c762878dffd4c7b027a80e6e232fcb4',branch='cq/v0.12.0-r8-release-candidate',game='language-skills-hub/konverzace/christmas-quest/index.html',version='language-skills-hub/version.json',publisher='tools/build-lsh-pages-preview.cjs';
const old='63fb85a001f90259aa1a92027edde512f42950dc969c1645a96cf8a5667cfd00',next='e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e',read=p=>fs.readFileSync(path.join(root,p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}).trim();
const at=(p)=>cp.execFileSync('git',['show',base+':'+p],{cwd:root,maxBuffer:40*1024*1024});
a.equal(process.env.GITHUB_REF,'refs/heads/'+branch);a.equal(git('rev-parse','HEAD'),process.env.GITHUB_SHA);a.equal(git('rev-parse','origin/main'),main);git('merge-base','--is-ancestor',base,'HEAD');a.equal(git('diff','--name-only'),'');
const report=JSON.parse(fs.readFileSync(path.join(artifact,'build-report.json'),'utf8'));
a.equal(report.baseSha,old);a.equal(report.candidateSha,next);a.equal(report.childSha,'0c87abb7414ab63a8b2c8d3bedfe99ef0fcbd6db9eae6cd45fabf54e72dd183f');a.equal(report.exactReverse,true);
const forward=fs.readFileSync(path.join(artifact,'candidate.html')),rollback=fs.readFileSync(path.join(artifact,'rollback.html')),child=fs.readFileSync(path.join(artifact,'child.html'));
a.equal(sha(forward),next);a.equal(blob(forward),'b81841075bda2e083fcb81aec5558a5a2be40e77');a.equal(sha(rollback),'e9918df82bc75cbcb1d54acbc49fb0df1c401b8619835b1cf72bdc6e6e56d850');a.equal(sha(child),report.childSha);a.equal(sha(at(game)),old);
const oldV=at(version).toString('utf8');a.equal(sha(oldV),'76ee7b5cc5dba4b4751212e6ab4cc958748515e7a421a82d88ccc8693c5c2b13');a.equal(oldV.split(old).length,2);const newV=Buffer.from(oldV.replace(old,next));a.equal(sha(newV),'98bfb8eb23ab635bb4d8102a575d3a2e4e4f1c5eb9ff23e4a7d0264587dc6042');a.equal(blob(newV),'49627fe8f60a41f7215d9fc9da183f95be6e8528');
a.equal(sha(read(publisher)),'8e0e9ae7ff27481dd6d40fd7479ae11601e76f0a71f14efde651a2859e73b318');a.equal(blob(read(publisher)),'e8ce368d1514d99f200da032e054a63242a0c5a2');
for(const p of ['language-skills-hub/data/cards.json','language-skills-hub/data/catalog-i18n.json','language-skills-hub/data/teacher-changelog.json'])a.deepEqual(read(p),at(p),p+' unchanged from R7-B');
const changed=[];
for(const [p,b] of [[game,forward],[version,newV]]){const live=read(p);if(!live.equals(b)){a.deepEqual(live,at(p));fs.writeFileSync(path.join(root,p),b);changed.push(p)}}
a.equal(C.assertCurrentPayloads(),next);
a.deepEqual(git('diff','--name-only').split('\n').filter(Boolean).sort(),changed.sort());
if(changed.length){a.deepEqual(changed,[game,version].sort());git('add','--',...changed);a.deepEqual(git('diff','--cached','--name-only').split('\n').sort(),changed);cp.execFileSync('git',['-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-m','CQ-R8: materialize exact certified feedback fix (NO DEPLOY)'],{cwd:root,stdio:'inherit'})}
console.log('R8_RELEASE_STAGED '+JSON.stringify({head:git('rev-parse','HEAD'),main,base,sha256:next,blob:blob(forward),changed}));
