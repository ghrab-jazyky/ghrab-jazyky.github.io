'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const C=require('../../../language-skills-hub/scripts/certify-cq-r7-integration.cjs'),root=C.ROOT,base='ce8502627c762878dffd4c7b027a80e6e232fcb4',main='03520f1e8abd241b25eab46bf69af0972bb86edd',git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}).trim(),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=p=>fs.readFileSync(path.join(root,p));
const allowed=[
  ".github/workflows/cq-au6-integration.yml",
  ".github/workflows/cq-r8-release.yml",
  "docs/christmas-quest/cq-r8-release/R8_RELEASE_SCOPE.md",
  "docs/christmas-quest/cq-r8-release/R8_release_stage.cjs",
  "docs/christmas-quest/cq-r8-release/R8_release_verify.cjs",
  "language-skills-hub/docs/CHRISTMAS-QUEST-DEVELOPER-PREVIEW.md",
  "language-skills-hub/konverzace/christmas-quest/index.html",
  "language-skills-hub/scripts/certify-cq-r7-integration.cjs",
  "language-skills-hub/tests/christmas-quest-au6-gameplay.e2e.cjs",
  "language-skills-hub/tests/christmas-quest-catalog-release.test.cjs",
  "language-skills-hub/version.json",
  "tools/build-lsh-pages-preview.cjs"
];
a.equal(git('rev-parse','HEAD'),process.env.CQ_CANDIDATE_SHA);git('merge-base','--is-ancestor',base,'HEAD');git('merge-base','--is-ancestor',main,'HEAD');a.equal(git('diff','--name-only'),'');a.equal(C.assertCurrentPayloads(),C.R7);
const changed=git('diff','--name-only',base,'HEAD').split('\n').filter(Boolean).sort();a.deepEqual(changed,allowed,'exact reviewed delta from certified R7-B');
const v=JSON.parse(read('language-skills-hub/version.json')),cards=JSON.parse(read('language-skills-hub/data/cards.json'));a.equal(cards.entries.length,36);
for(const e of cards.entries)a.equal(sha(read('language-skills-hub/'+e.relative)),v.contentHashes[e.id],e.id);
a.equal(sha(read('language-skills-hub/cteni/asteroids/index.html')),'f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264');
a.equal(git('rev-parse','HEAD:language-skills-hub/data/teacher-changelog.json'),'6e7cefa72578bcd447bb0b282be11146075e6dcc');
const draft=JSON.parse(read('language-skills-hub/docs/christmas-quest-r7-changelog-draft.json'));a.equal(draft.publishedAt,null);a.equal(draft.sequence,16);
const report={status:'PASS exact R8 successor NO DEPLOY',head:git('rev-parse','HEAD'),main,base,changed,tuple:C.tuple,certification:{r6:46704699256,r7a:46706986629,r7b:46709535766,r8build:46711475976,r8browser:46711476249},history:15,publicationDate:null};
fs.mkdirSync(path.join(root,'r8-release-evidence'),{recursive:true});fs.writeFileSync(path.join(root,'r8-release-evidence','TREE.json'),JSON.stringify(report,null,2)+'\n');console.log('R8_RELEASE_TREE '+JSON.stringify(report));
