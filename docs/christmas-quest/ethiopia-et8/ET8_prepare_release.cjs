'use strict';
// ET8 materializes the exact ET6/ET7 candidate in a release-branch checkout.
// Proposed release date is not owner approval. No main update or deployment here.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const {stage,PIN,root,rel}=require('../ethiopia-et7/ET7_release_preflight.cjs');
const BASE='4f2b25863632216e1d215bc09f71753429146e4f',OLD='2a4387c10e0154f33198d5b9f6055eb38353676c9b0dd5b3f18ff4e7126f3848';
const ET_BLOB='55824cfbb6c39f189961b456a6500bb94c0a44ab',MANIFEST='d611bbb7b720941b9a9adef20299b0f33a424152',HISTORY='75f3565dffb7f2976d8d896d59bde21c33f8490d';
const DATE='2026-11-30',draftPath='language-skills-hub/docs/christmas-quest-et7-changelog-draft.json',historyPath='language-skills-hub/data/teacher-changelog.json';
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,x)=>fs.writeFileSync(path.join(root,p),x);
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}).trim();
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const replace=(s,old,next)=>{a.equal(s.split(old).length,2,'unique anchor: '+old.slice(0,100));return s.replace(old,()=>next)};
const edit=(p,ops)=>{let s=read(p);for(const [x,y] of ops)s=replace(s,x,y);write(p,s)};
const tests='language-skills-hub/tests/';
a.equal(git('rev-parse','refs/remotes/origin/main'),BASE,'main moved; reconcile rather than overwrite');
stage();
a.equal(git('hash-object',rel),ET_BLOB);a.equal(git('hash-object','language-skills-hub/version.json'),MANIFEST);
a.equal(git('hash-object',historyPath),HISTORY);
const prior=JSON.parse(read(historyPath)),draft=JSON.parse(read(draftPath));a.equal(draft.publishedAt,null);a.equal(prior.latestAnnouncementSequence,13);a.equal(draft.sequence,14);a.equal(draft.contentRevision,10);
a.ok(DATE>=prior.releases[0].publishedAt&&DATE<=new Date().toISOString().slice(0,10));
draft.publishedAt=DATE;
const next={...prior,latestAnnouncementSequence:14,contentRevision:10,releases:[{id:'lsh-'+DATE+'-'+draft.idSuffix,sequence:14,publishedAt:DATE,title:draft.title,changes:draft.changes},...prior.releases]};
const {valid}=require(path.join(root,'language-skills-hub/assets/whats-new-data.js'));a.equal(valid(next),true);a.deepEqual(next.releases.slice(1),prior.releases);
write(draftPath,JSON.stringify(draft,null,2)+'\n');write(historyPath,JSON.stringify(next,null,2)+'\n');
edit(tests+'christmas-quest-catalog-release.test.cjs',[[OLD,PIN],['yg95MLKqDlXsL/1CH//5m2Egzyt50KVYwoRAZnuO8S8=','A4hSx2eige+JNar6WSg1zAQpNQe2Qfv6PC5P3T96qxE=']]);
edit(tests+'christmas-quest-au5-release.test.cjs',[
 ["const root=process.env.AU5_HTML||path.join(__dirname,'../konverzace/christmas-quest/index.html');\nconst html=fs.readFileSync(root,'utf8'),sha=", "const repo=path.resolve(__dirname,'../..');\n// Historical AU5 proof remains on the immutable certified AU6 source.\nconst html=process.env.AU5_HTML?fs.readFileSync(process.env.AU5_HTML,'utf8'):require('node:child_process').execFileSync('git',['show','"+BASE+":language-skills-hub/konverzace/christmas-quest/index.html'],{cwd:repo,encoding:'utf8',maxBuffer:40*1024*1024}),sha="]
]);
edit(tests+'smart-feedback-asteroids-f6.test.cjs',[
 ['JP5b or AU5 release and corresponding','JP5b, AU5 or ET6 release and corresponding'],
 ["assert.ok([pinJP,pinAU].includes(actualPin),'Unknown Christmas Quest runtime');","const pinET='"+PIN+"';\n assert.ok([pinJP,pinAU,pinET].includes(actualPin),'Unknown Christmas Quest runtime');"],
 ['// Two exact historical pairs; no arbitrary manifest or runtime changes are permitted.','// Three exact certified runtime identities; no arbitrary manifest/runtime changes are permitted.'],
 ["const expected=expectedBlob(p==='version.json'||p===game?selected:release,p);","const expected=p===game&&actualPin===pinET?'"+ET_BLOB+"':expectedBlob(p===game?selected:release,p);"]
]);
edit(tests+'christmas-quest-au6-changelog.test.cjs',[
 ['[12,13].includes(data.latestAnnouncementSequence)','[12,13,14].includes(data.latestAnnouncementSequence)'],
 ["else a.deepEqual(published,project(h,draft.publishedAt),'public history equals approved draft projection');","else {const throughAU={...published,latestAnnouncementSequence:13,contentRevision:9,releases:published.releases.filter(r=>r.sequence<=13)};a.deepEqual(throughAU,project(h,draft.publishedAt),'exact approved AU history');a.equal(blob(throughAU),'"+HISTORY+"','immutable sequence 13 history');}"]
]);
edit(tests+'christmas-quest-jp5b-changelog.test.cjs',[['[10,11,12,13].includes(data.latestAnnouncementSequence)','[10,11,12,13,14].includes(data.latestAnnouncementSequence)']]);
edit(tests+'teacher-changelog-stage-f.test.cjs',[['[12,13].includes(published.latestAnnouncementSequence)','[12,13,14].includes(published.latestAnnouncementSequence)']]);
edit(tests+'christmas-quest-au6-gameplay.e2e.cjs',[
 ["const bytes=fs.readFileSync(path.join(root,rel)),oldBytes=", "const live=fs.readFileSync(path.join(root,rel));\nconst livePin=crypto.createHash('sha256').update(live).digest('hex');\n// Reproduce AU6 only against exact historical AU bytes, not a later campaign.\nconst bytes=livePin==='"+PIN+"'?cp.execFileSync('git',['show','"+BASE+":'+rel],{cwd:root,maxBuffer:40*1024*1024}):live,oldBytes="]
]);
edit('.github/workflows/cq-au6-integration.yml',[
 ['test "$(git hash-object release-preview/site/language-skills-hub/konverzace/christmas-quest/index.html)" = 80d7cefa121a6aff67cf12f29195f3d7e8f7e08f','test "$(git hash-object release-preview/site/language-skills-hub/konverzace/christmas-quest/index.html)" = "$(git hash-object language-skills-hub/konverzace/christmas-quest/index.html)"\n          test "$(git rev-parse '+BASE+':language-skills-hub/konverzace/christmas-quest/index.html)" = 80d7cefa121a6aff67cf12f29195f3d7e8f7e08f'],
 ['          node language-skills-hub/tests/christmas-quest-au6-gameplay.e2e.cjs','          if [ "$(sha256sum language-skills-hub/konverzace/christmas-quest/index.html | cut -d\' \' -f1)" = "'+PIN+'" ]; then\n            node --test language-skills-hub/tests/christmas-quest-et8-release.test.cjs\n          else\n            node language-skills-hub/tests/christmas-quest-au6-gameplay.e2e.cjs\n          fi']
]);
const docs='language-skills-hub/docs/CHRISTMAS-QUEST-DEVELOPER-PREVIEW.md';
let s=read(docs);
s=replace(s,'# Christmas Quest 0.10.0 v Language Skills Hub (kandidát)','# Christmas Quest 0.11.0 v Language Skills Hub (kandidát)');
s=replace(s,'sedm hratelných destinací (IS, MX, ES, PH, CO, JP, AU)','osm hratelných destinací (IS, MX, ES, PH, CO, JP, AU, ET)');
s=replace(s,OLD,PIN);
s+='\n## ET8 — kandidát 0.11.0\nEtiopie je osmá a poslední destinace; tři místnosti, 12 fragmentů, SOLO/PAIR, EN/ES/DE/FR, A1–C2. Ukládají se dokončené místnosti. Po osmi artefaktech je dostupné skutečné finále celé kampaně. Certifikace ET6: CI 46498697748; ET7: CI 46500022556. Při rollbacku na 0.10.0 nejdříve zálohovat postup v lsh.cq.progress.v2; starší verze nezná etiopské checkpointy. Datum 30. 11. 2026 je návrh vydání, nikoli doklad publikace. Vývojářský zámek, zákaz sdílení a schválení přesného main SHA zůstávají povinné.\n';
write(docs,s);
a.equal(hash(read(rel)),PIN);a.equal(git('hash-object',rel),ET_BLOB);a.equal(git('hash-object','language-skills-hub/version.json'),MANIFEST);
console.log('ET8_STAGED '+JSON.stringify({runtime:ET_BLOB,manifest:MANIFEST,history:git('hash-object',historyPath),proposedDate:DATE,priorHistory:HISTORY}));
