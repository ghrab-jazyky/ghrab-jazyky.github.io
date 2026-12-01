'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..'),C=require('../../../language-skills-hub/scripts/certify-cq-r7-integration.cjs');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}).trim(),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=p=>fs.readFileSync(path.join(root,p));
const allowed=[
  ".github/workflows/cq-au6-integration.yml",
  ".github/workflows/cq-r7b-release.yml",
  "docs/christmas-quest/cq-r7b/R7B_SCOPE.md",
  "docs/christmas-quest/cq-r7b/R7B_stage.cjs",
  "docs/christmas-quest/cq-r7b/R7B_verify.cjs",
  "language-skills-hub/data/cards.json",
  "language-skills-hub/data/catalog-i18n.json",
  "language-skills-hub/docs/CHRISTMAS-QUEST-DEVELOPER-PREVIEW.md",
  "language-skills-hub/docs/christmas-quest-r7-changelog-draft.json",
  "language-skills-hub/konverzace/christmas-quest/index.html",
  "language-skills-hub/scripts/certify-cq-r7-integration.cjs",
  "language-skills-hub/tests/christmas-quest-au6-gameplay.e2e.cjs",
  "language-skills-hub/tests/christmas-quest-catalog-release.test.cjs",
  "language-skills-hub/tests/christmas-quest-developer-lock.browser.test.cjs",
  "language-skills-hub/tests/christmas-quest-et8-release.test.cjs",
  "language-skills-hub/tests/ra09-reference.test.cjs",
  "language-skills-hub/tests/smart-feedback-asteroids-f6.test.cjs",
  "language-skills-hub/version.json",
  "tools/build-lsh-pages-preview.cjs"
];
a.equal(C.assertCurrentPayloads(),C.R7);
a.equal(git('rev-parse','HEAD'),process.env.CQ_CANDIDATE_SHA,'exact staged head');
git('merge-base','--is-ancestor',C.MAIN,'HEAD');
a.equal(git('diff','--name-only'),'');
const changed=git('diff','--name-only',C.MAIN,'HEAD').split('\n').filter(Boolean).sort();
a.deepEqual(changed,[...new Set(allowed)].sort(),'only reviewed paths may differ from main');
const versions=JSON.parse(read('language-skills-hub/version.json')),cards=JSON.parse(read('language-skills-hub/data/cards.json'));
a.equal(cards.entries.length,36);
for(const e of cards.entries)a.equal(sha(read('language-skills-hub/'+e.relative)),versions.contentHashes[e.id],e.id);
a.equal(sha(read('language-skills-hub/cteni/asteroids/index.html')),'f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264');
a.equal(git('rev-parse','HEAD:language-skills-hub/data/teacher-changelog.json'),'6e7cefa72578bcd447bb0b282be11146075e6dcc');
const draft=JSON.parse(read('language-skills-hub/docs/christmas-quest-r7-changelog-draft.json'));a.equal(draft.publishedAt,null);a.equal(draft.sequence,16);
const report={status:'PASS exact candidate tree NO DEPLOY',head:git('rev-parse','HEAD'),main:C.MAIN,changed,tuple:C.tuple,certification:{r6:46704699256,r7a:46706986629},history:15,publicationDate:null};
fs.mkdirSync(path.join(root,'r7b-evidence'),{recursive:true});fs.writeFileSync(path.join(root,'r7b-evidence','TREE.json'),JSON.stringify(report,null,2)+'\n');console.log('R7B_TREE '+JSON.stringify(report));
