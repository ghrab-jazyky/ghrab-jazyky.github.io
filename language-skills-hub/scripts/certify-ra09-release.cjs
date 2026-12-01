'use strict';
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const repo=path.resolve(__dirname,'../..'),base='019e132857be454a6b51892ab7d4a882920c8483';
const git=(...args)=>execFileSync('git',args,{cwd:repo,maxBuffer:40*1024*1024}).toString('utf8');
const tree=ref=>new Map(git('ls-tree','-r','-z',ref).split('\0').filter(Boolean).map(r=>{const t=r.indexOf('\t');return [r.slice(t+1),r.slice(0,t)];}));
git('merge-base','--is-ancestor',base,'HEAD');
a.equal(git('diff','--name-only','HEAD'),'','dirty tracked worktree');
const old=tree(base),next=tree('HEAD'),expected=new Set(["language-skills-hub/data/teacher-changelog.json","language-skills-hub/docs/ra05-teacher-changelog-draft.json","language-skills-hub/tests/teacher-changelog-stage-f.test.cjs","language-skills-hub/tests/teacher-changelog-stage-f.browser.test.cjs","language-skills-hub/tests/christmas-quest-au6-changelog.test.cjs","language-skills-hub/tests/christmas-quest-jp5b-changelog.test.cjs","language-skills-hub/tests/christmas-quest-et8-release.test.cjs","language-skills-hub/tests/ra09-release-changelog.test.cjs","language-skills-hub/docs/RA09-RELEASE-APPROVAL.md","language-skills-hub/scripts/certify-ra09-release.cjs",".github/workflows/lsh-ra09-release-preflight.yml","language-skills-hub/tests/ra09-certified-editorial.cjs","language-skills-hub/tests/ra09-certified-editorial.test.cjs","language-skills-hub/tests/ra06ab-content.browser.test.cjs","language-skills-hub/tests/ra06a-content.browser.test.cjs","language-skills-hub/tests/ra04f-c2-depth.browser.test.cjs","language-skills-hub/tests/smart-feedback-asteroids-f1.browser.test.cjs","language-skills-hub/tests/ra06c-tips.browser.test.cjs","language-skills-hub/tests/ra07-runtime.browser.test.cjs","language-skills-hub/tests/ra09-catalog-capabilities.browser.test.cjs"]);
const changed=[];
for(const p of new Set([...old.keys(),...next.keys()]))if(old.get(p)!==next.get(p)){a.ok(expected.delete(p),'Unexpected drift: '+p);a.ok(next.has(p),'Unexpected deletion: '+p);changed.push(p);}
a.equal(expected.size,0,'Missing approved release changes');
const report={status:'PASS: release-only metadata and QA; application runtime and all game/PDF bytes unchanged',baseline:base,head:git('rev-parse','HEAD').trim(),changed,unchangedPaths:next.size-changed.length};
fs.mkdirSync(path.join(repo,'ra09-release-evidence'),{recursive:true});fs.writeFileSync(path.join(repo,'ra09-release-evidence','TREE.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
