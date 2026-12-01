'use strict';
/* ET7: exact ET6-certified candidate staged into checkout, never commits or deploys. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict'),cp=require('node:child_process');
const root=path.resolve(__dirname,'../../..'),rel='language-skills-hub/konverzace/christmas-quest/index.html',manifest='language-skills-hub/version.json',changelog='language-skills-hub/data/teacher-changelog.json';
const src=path.join(__dirname,'../ethiopia-et5'),{build,BASE_SHA}=require(path.join(src,'ET5_candidate_build.cjs'));
const PIN='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),write=(f,v)=>fs.writeFileSync(path.join(root,f),v);
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:30*1024*1024});
function stage(){
 const base=read(rel),version=read(manifest),history=read(changelog);
 a.equal(sha(base),BASE_SHA);
 const candidate=build(base,fs.readFileSync(path.join(src,'ET4_1_CERTIFIED_SOURCE.html'),'utf8'),fs.readFileSync(path.join(src,'ET5_rules.cjs'),'utf8'));
 a.equal(candidate.report.sha256,PIN,'exact ET6 certified candidate');
 const old=JSON.parse(version);a.equal(old.contentHashes['cl-christmas-quest'],BASE_SHA);
 const nextVersion=version.replace(BASE_SHA,PIN);a.equal(version.split(BASE_SHA).length,2);
 const next=JSON.parse(nextVersion);a.deepEqual({...next,contentHashes:{...next.contentHashes,'cl-christmas-quest':BASE_SHA}},old);
 const published=JSON.parse(history),draft=JSON.parse(read('language-skills-hub/docs/christmas-quest-et7-changelog-draft.json'));
 a.equal(draft.publishedAt,null,'date owner-controlled');a.equal(draft.sequence,published.latestAnnouncementSequence+1);a.equal(draft.contentRevision,published.contentRevision+1);
 const {valid}=require(path.join(root,'language-skills-hub/assets/whats-new-data.js'));a.equal(valid(published),true);
 a.match(draft.changes[0].description,/nelze ji sdílet se studenty/);
 const sample={...published,latestAnnouncementSequence:draft.sequence,contentRevision:draft.contentRevision,releases:[{id:'lsh-'+published.releases[0].publishedAt+'-'+draft.idSuffix,sequence:draft.sequence,publishedAt:published.releases[0].publishedAt,title:draft.title,changes:draft.changes},...published.releases]};
 a.equal(valid(sample),true,'dry-run strict schema only, not a publication date');
 a.deepEqual(sample.releases.slice(1),published.releases);
 const runtime=candidate.html.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1];
 const compact=runtime.replace(/[A-Za-z0-9+/=]{400,}/g,'[EMBEDDED ASSET]');
 for(const needle of ['renderFinal','finalesSeen','finale','finishJourney']){
  let at=0,n=0;while((at=compact.indexOf(needle,at))!==-1&&n++<12){console.log('ET7_FINALE_SOURCE '+JSON.stringify({needle,source:compact.slice(Math.max(0,at-120),at+1000)}));at+=needle.length}
 }
 const oldPins=git('grep','-l','-F',BASE_SHA,'--','*.cjs','*.js','*.json','*.md','*.yml').trim().split('\n');
 console.log('ET7_HISTORICAL_PIN_FILES '+JSON.stringify(oldPins));
 const refs=git('grep','-l','-F','yg95MLKqDlXsL/1CH//5m2Egzyt50KVYwoRAZnuO8S8=','--','*.cjs','*.js','*.json','*.md','*.yml').trim().split('\n');
 console.log('ET7_RUNTIME_PIN_FILES '+JSON.stringify(refs));
 write(rel,candidate.html);write(manifest,nextVersion);
 a.equal(read(changelog),history,'public changelog not changed');
 console.log('ET7_STAGE '+JSON.stringify({sha256:PIN,childSha:candidate.report.childSha,gatedRuntimeHash:crypto.createHash('sha256').update(runtime).digest('base64'),blob:git('hash-object',rel).trim(),manifestBlob:git('hash-object',manifest).trim(),history:published.releases.length,draftSequence:draft.sequence}));
}
if(require.main===module)stage();
module.exports={stage,PIN,root,rel};
