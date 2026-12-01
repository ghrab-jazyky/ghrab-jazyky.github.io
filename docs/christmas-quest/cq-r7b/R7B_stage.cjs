'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..'),main='03520f1e8abd241b25eab46bf69af0972bb86edd',r7a='0bba7356f569c5f3573f699db7acc51a696bf541',branch='cq/v0.12.0-r7-release-candidate';
const tuple={
  "language-skills-hub/konverzace/christmas-quest/index.html": [
    "55824cfbb6c39f189961b456a6500bb94c0a44ab",
    "aa6974102484641c3e72e250dced44f0cb8b2080",
    "63fb85a001f90259aa1a92027edde512f42950dc969c1645a96cf8a5667cfd00",
    "overlay/language-skills-hub/konverzace/christmas-quest/index.html"
  ],
  "language-skills-hub/data/cards.json": [
    "7e221ad3f89848ae0e26945e5ab55191ac9b6d9d",
    "9b439f16bfca804780dfb2bbe421bfc4ba1f5561",
    "228d549c96a519f322aabb8ea233a2a45a27f7da3ce9faf93ccf8cc41965f8d4",
    "overlay/language-skills-hub/data/cards.json"
  ],
  "language-skills-hub/data/catalog-i18n.json": [
    "1f9a7efcb949f90d7ce21c520abf564cc2462208",
    "31a594495d48666e630b9c6e6d6cd90cf0c0ca97",
    "207aa2446197a8e3c1e1cbedfaf9ee588707cd1fdf4a56c8c1a83e78192e5ff4",
    "overlay/language-skills-hub/data/catalog-i18n.json"
  ],
  "language-skills-hub/version.json": [
    "cbe584a0cd8a01c678e26eded67d7d4fdc3b1d1f",
    "f366ef8d982015cd3f3352b8893546bf37d7ca71",
    "76ee7b5cc5dba4b4751212e6ab4cc958748515e7a421a82d88ccc8693c5c2b13",
    "overlay/language-skills-hub/version.json"
  ],
  "tools/build-lsh-pages-preview.cjs": [
    "63dcf0e5c6d9c72fad305d04abfc6cb499b70012",
    "f1fe798487c4c4c00e4d3da5459904e95c7f5d1a",
    "a7e6bd92c4ec0b585997a7ae0531dd07406494d186a93b593c7e3709385c0569",
    "proposed-tools/build-lsh-pages-preview.cjs"
  ]
};
const artifact=path.resolve(process.argv[2]||'missing-artifact'),git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}).trim(),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
a.equal(process.env.GITHUB_REF,'refs/heads/'+branch);
a.equal(git('rev-parse','HEAD'),process.env.GITHUB_SHA);
a.equal(git('rev-parse','origin/main'),main);
git('merge-base','--is-ancestor',main,'HEAD');
a.equal(git('diff','--name-only'),'');
const report=JSON.parse(fs.readFileSync(path.join(artifact,'overlay-report.json'),'utf8'));
a.equal(report.main,main);a.equal(report.source,r7a);a.equal(report.forward,'63fb85a001f90259aa1a92027edde512f42950dc969c1645a96cf8a5667cfd00');a.equal(report.certificationRuns.browser,46704699256);
const publisher=JSON.parse(fs.readFileSync(path.join(artifact,'publisher-patch-report.json'),'utf8'));a.equal(publisher.afterBlob,tuple['tools/build-lsh-pages-preview.cjs'][1]);a.equal(publisher.negative.length,5);a.ok(publisher.negative.every(x=>x.result==='PASS: rejected'));
const publication=JSON.parse(fs.readFileSync(path.join(artifact,'publication-manifest.json'),'utf8'));
a.equal(publication.christmasQuest.sha256,'63fb85a001f90259aa1a92027edde512f42950dc969c1645a96cf8a5667cfd00');a.equal(publication.cardChecks.length,36);a.equal(publication.pdfs,96);
const changed=[];
for(const [p,[before,after,digest,source]] of Object.entries(tuple)){
 const live=fs.readFileSync(path.join(root,p)),b=fs.readFileSync(path.join(artifact,source));
 a.equal(blob(b),after,p);a.equal(hash(b),digest,p);
 a.ok([before,after].includes(blob(live)),'unreviewed current '+p);
 if(blob(live)===before){fs.writeFileSync(path.join(root,p),b);changed.push(p)}
}
a.equal(blob(fs.readFileSync(path.join(root,'language-skills-hub/data/teacher-changelog.json'))),'6e7cefa72578bcd447bb0b282be11146075e6dcc');
a.deepEqual(git('diff','--name-only').split('\n').filter(Boolean).sort(),changed.sort());
if(changed.length){
 a.equal(changed.length,Object.keys(tuple).length,'partial staged tuple not permitted');
 cp.execFileSync('git',['add','--',...changed],{cwd:root,stdio:'inherit'});
 a.deepEqual(git('diff','--cached','--name-only').split('\n').sort(),Object.keys(tuple).sort());
 a.ok(!changed.some(p=>p.startsWith('.github/')));
 cp.execFileSync('git',['-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-m','CQ-R7-B: materialize exact certified runtime/catalog/publisher tuple (NO DEPLOY)'],{cwd:root,stdio:'inherit'});
}
console.log('R7B_STAGED '+JSON.stringify({head:git('rev-parse','HEAD'),main,tuple,changed}));
