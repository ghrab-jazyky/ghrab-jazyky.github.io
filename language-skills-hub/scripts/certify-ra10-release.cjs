'use strict';
// Exact release-only delta on the fully green RA10 integration checkpoint.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const repo=path.resolve(__dirname,'../..'),base='d1c76ed9a4ebe347863a2580689f710da6645d3d',main='03520f1e8abd241b25eab46bf69af0972bb86edd';
const git=(...args)=>execFileSync('git',args,{cwd:repo,maxBuffer:40*1024*1024}).toString('utf8');
const tree=r=>new Map(git('ls-tree','-r','-z',r).split('\0').filter(Boolean).map(row=>{const t=row.indexOf('\t');return [row.slice(t+1),row.slice(0,t)]}));
git('merge-base','--is-ancestor',base,'HEAD');git('merge-base','--is-ancestor',main,'HEAD');
a.equal(git('diff','--name-only','HEAD'),'','dirty tracked worktree');
const old=tree(base),next=tree('HEAD'),expected=new Set([".github/workflows/lsh-ra10-release-preflight.yml","language-skills-hub/data/teacher-changelog.json","language-skills-hub/docs/RA10-RELEASE-APPROVAL.md","language-skills-hub/docs/ra10-teacher-changelog-draft.json","language-skills-hub/scripts/certify-ra10-release.cjs","language-skills-hub/tests/christmas-quest-au6-changelog.test.cjs","language-skills-hub/tests/christmas-quest-et8-release.test.cjs","language-skills-hub/tests/christmas-quest-jp5b-changelog.test.cjs","language-skills-hub/tests/ra09-release-changelog.test.cjs","language-skills-hub/tests/ra10-release-changelog.test.cjs","language-skills-hub/tests/teacher-changelog-stage-f.browser.test.cjs","language-skills-hub/tests/teacher-changelog-stage-f.test.cjs"]),changed=[];
for(const p of new Set([...old.keys(),...next.keys()]))if(old.get(p)!==next.get(p)){a.ok(expected.delete(p),'Unexpected drift '+p);a.ok(next.has(p),'Unexpected deletion '+p);changed.push(p);}
a.equal(expected.size,0,'Missing release-only paths');
const r={status:'PASS: exact release-only metadata and QA; all certified app/PDF bytes unchanged',baseline:base,main,head:git('rev-parse','HEAD').trim(),changed,unchangedPaths:next.size-changed.length};
fs.mkdirSync(path.join(repo,'ra10-release-evidence'),{recursive:true});fs.writeFileSync(path.join(repo,'ra10-release-evidence','TREE.json'),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));
