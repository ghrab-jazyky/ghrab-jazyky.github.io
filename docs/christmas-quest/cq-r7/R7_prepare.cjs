'use strict';
// Reproducible, read-only release overlay. Never publish or commit to main.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const {build,ROOT,REL}=require('../cq-r6/R6_build_candidate.cjs'),D=require('../cq-r4/R4_text.cjs');
const MAIN='03520f1e8abd241b25eab46bf69af0972bb86edd',R6='a5c8ed8782d999e0c91c48d6d316de9a8b1c5f8d',OLD='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142',FORWARD='63fb85a001f90259aa1a92027edde512f42950dc969c1645a96cf8a5667cfd00',FALLBACK='a69b31257dec5732be6ac769c5978a7a365b3a1e0e35f7173716e3ec17f99a4b';
const BASE_FILES={
 [REL]:'55824cfbb6c39f189961b456a6500bb94c0a44ab',
 'language-skills-hub/version.json':'cbe584a0cd8a01c678e26eded67d7d4fdc3b1d1f',
 'language-skills-hub/data/cards.json':'7e221ad3f89848ae0e26945e5ab55191ac9b6d9d',
 'language-skills-hub/data/catalog-i18n.json':'1f9a7efcb949f90d7ce21c520abf564cc2462208',
 'language-skills-hub/data/teacher-changelog.json':'6e7cefa72578bcd447bb0b282be11146075e6dcc',
 'language-skills-hub/tests/christmas-quest-catalog-release.test.cjs':'990e524a066591b8972cc2e079f8f62684b8ff3a',
 'language-skills-hub/tests/christmas-quest-developer-lock.browser.test.cjs':'365d0dad6d4d76373f7787f28db15785726e701e',
 'tools/build-lsh-pages-preview.cjs':'63dcf0e5c6d9c72fad305d04abfc6cb499b70012'
};
const target=path.resolve(process.argv[2]||'missing-integration-checkout'),out=path.join(ROOT,'cq-r7-evidence');
const git=(cwd,...args)=>cp.execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:60*1024*1024}).trim();
const read=(cwd,p)=>fs.readFileSync(path.join(cwd,p),'utf8'),write=(cwd,p,s)=>{const f=path.join(cwd,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)};
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),blob=s=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const replace=(s,old,next)=>{a.equal(s.split(old).length,2,'unique overlay anchor: '+old.slice(0,120));return s.replace(old,()=>next)};
a.notEqual(target,ROOT,'never overlay source checkout');
a.equal(git(target,'rev-parse','HEAD'),MAIN,'pinned integration base');
a.equal(git(target,'status','--porcelain'),'','clean integration checkout required');
git(ROOT,'merge-base','--is-ancestor',R6,'HEAD');
for(const [p,h] of Object.entries(BASE_FILES))a.equal(blob(read(target,p)),h,'immutable integration base '+p);
const t=build(fs.readFileSync(path.join(ROOT,REL)));
a.equal(sha(t.html),FORWARD);a.equal(sha(t.rollback),FALLBACK);
a.equal(sha(read(target,REL)),OLD);
const cards='language-skills-hub/data/cards.json',catalog='language-skills-hub/data/catalog-i18n.json',version='language-skills-hub/version.json',history='language-skills-hub/data/teacher-changelog.json',id='cl-christmas-quest';
const c0=read(target,cards),i0=read(target,catalog),v0=read(target,version);
const c=JSON.parse(c0),i=JSON.parse(i0),v=JSON.parse(v0),oldCard=c.entries.find(x=>x.id===id),oldI=i.entries[id];
a.equal(oldCard.summary,oldI.cs.summary);a.equal(v.contentHashes[id],OLD);
a.equal(v.contentHashes['rl-asteroids'],'f96ed850073aae1b4ed6381b987bb90b27a3a5cc3274205fffb65086df282264');
let nextC=replace(c0,JSON.stringify(oldCard.summary),JSON.stringify(D.summaries.cs)),nextI=i0;
for(const [lang,summary] of Object.entries(D.summaries))nextI=replace(nextI,JSON.stringify(oldI[lang].summary),JSON.stringify(summary));
const nextV=replace(v0,OLD,FORWARD);
oldCard.summary=D.summaries.cs;for(const [lang,summary] of Object.entries(D.summaries))oldI[lang].summary=summary;v.contentHashes[id]=FORWARD;
a.deepEqual(JSON.parse(nextC),c);a.deepEqual(JSON.parse(nextI),i);a.deepEqual(JSON.parse(nextV),v);
const modified={[REL]:t.html,[cards]:nextC,[catalog]:nextI,[version]:nextV};
for(const [p,content] of Object.entries(modified)){write(target,p,content);write(out,'overlay/'+p,content)}
a.deepEqual(git(target,'diff','--name-only').split('\n').sort(),Object.keys(modified).sort());
a.equal(blob(read(target,history)),BASE_FILES[history],'teacher history not published');
const oldHistory=JSON.parse(read(target,history)),draft=JSON.parse(read(__dirname,'R7_changelog_draft.json'));
a.equal(draft.publishedAt,null);a.equal(draft.sequence,oldHistory.latestAnnouncementSequence+1);a.equal(draft.contentRevision,oldHistory.contentRevision+1);
const notes={...oldHistory,latestAnnouncementSequence:draft.sequence,contentRevision:draft.contentRevision,releases:[{id:'lsh-2026-12-01-'+draft.idSuffix,sequence:draft.sequence,publishedAt:'2026-12-01',title:draft.title,changes:draft.changes},...oldHistory.releases]};
// Synthetic date validates schema only. Never materialize notes without owner approval.
a.equal(require(path.join(target,'language-skills-hub/assets/whats-new-data.js')).valid(notes),true);
a.deepEqual(notes.releases.slice(1),oldHistory.releases);
const tests={'R7_catalog.test.cjs':'language-skills-hub/tests/christmas-quest-r7-catalog.test.cjs','R7_developer_lock.browser.test.cjs':'language-skills-hub/tests/christmas-quest-r7-developer-lock.browser.test.cjs'};
for(const [from,to] of Object.entries(tests)){const s=read(__dirname,from);write(target,to,s);write(out,'overlay/'+to,s)}
write(out,'private/compatible-rollback.html',t.rollback);
write(out,'private/changelog-draft.json',JSON.stringify(draft,null,2)+'\n');
const pinned=[];
for(const needle of [OLD,'55824cfbb6c39f189961b456a6500bb94c0a44ab','A4hSx2eige+JNar6WSg1zAQpNQe2Qfv6PC5P3T96qxE=','lsh.cq.progress.v2']){
 try{pinned.push({needle,paths:git(target,'grep','-l','-F',needle,'--','.github/workflows','language-skills-hub/tests','language-skills-hub/scripts','tools').split('\n').filter(Boolean)})}catch(e){if(e.status!==1)throw e;pinned.push({needle,paths:[]})}
}
const report={scope:'R7-A read-only integration preflight; NOT publication or full PR certificate',main:MAIN,source:git(ROOT,'rev-parse','HEAD'),certifiedR6:R6,certificationRuns:{build:46704699528,browser:46704699256},forward:FORWARD,fallback:FALLBACK,modified:Object.entries(modified).map(([p,s])=>({path:p,baseBlob:BASE_FILES[p],blob:blob(s),sha256:sha(s)})),history:BASE_FILES[history],changelogDraft:{sequence:draft.sequence,contentRevision:draft.contentRevision,publishedAt:null},historicalPins:pinned};
write(out,'overlay-report.json',JSON.stringify(report,null,2)+'\n');console.log('R7_OVERLAY '+JSON.stringify(report));
// Use a precisely reviewed reversible publisher delta, not a bypass.
// Only this tool changes outside the four public files. Exercise negative
// mutations before the positive preview; any successful mutation is fatal.
const publisher='tools/build-lsh-pages-preview.cjs',publisherBefore=read(target,publisher);
const publisherNext=require('./R7_publisher_patch.cjs').patchPublisher(publisherBefore);
write(target,publisher,publisherNext);write(out,'proposed-tools/build-lsh-pages-preview.cjs',publisherNext);
const expectedTracked=[...Object.keys(modified),publisher].sort();
a.deepEqual(git(target,'diff','--name-only').split('\n').sort(),expectedTracked);
const negative=[];
function reject(name,p,mutated,expected){
 const prior=read(target,p);a.notEqual(mutated,prior);
 try{
  write(target,p,mutated);
  const result=cp.spawnSync(process.execPath,[publisher],{cwd:target,encoding:'utf8',maxBuffer:8000000});
  a.notEqual(result.status,0,name+' must fail');
  a.ok((result.stderr||'').includes(expected),name+' rejected at unexpected point: '+(result.stderr||'').slice(0,1500));
  a.ok(!fs.existsSync(path.join(target,'release-preview')),'reject before any public output');
  negative.push({name,expected,result:'PASS: rejected'});console.log('R7_NEGATIVE '+JSON.stringify(negative.at(-1)));
 }finally{write(target,p,prior)}
}
const other=JSON.parse(nextC);other.entries.find(e=>e.id==='rl-asteroids').summary+=' unauthorized';
reject('other card metadata',cards,JSON.stringify(other,null,2)+'\n','CQ-R7 exact catalog bytes');
reject('localized metadata',catalog,nextI.replace(D.summaries.en,D.summaries.en+' unauthorized'),'CQ-R7 exact localized catalog');
reject('non-CQ manifest field',version,nextV.replace('"topicCount": 36','"topicCount": 37'),'CQ-R7 exact integrated manifest');
reject('altered CQ runtime',REL,t.html+'\n<!-- unapproved -->','CQ exact certified runtime required');
reject('wrong runtime/manifest pair',version,v0,'CQ runtime/manifest mismatch');
write(out,'negative-publication-tests.json',JSON.stringify(negative,null,2)+'\n');
write(out,'publisher-patch-report.json',JSON.stringify({beforeBlob:blob(publisherBefore),afterBlob:blob(publisherNext),afterSHA:sha(publisherNext),negative},null,2)+'\n');
cp.execFileSync(process.execPath,[publisher],{cwd:target,stdio:'inherit'});
const publication=JSON.parse(read(target,'release-preview/evidence/publication-manifest.json'));
a.equal(publication.sha,MAIN,'base checkout identity, not release authorization');
a.equal(publication.cardChecks.length,36);a.equal(publication.pdfs,96);
for(const [p,s] of Object.entries(modified)){
 a.equal(sha(read(target,'release-preview/site/'+p)),sha(s));
 a.equal(publication.files.find(x=>x.path===p).sha256,sha(s));
}
a.equal(publication.cardChecks.find(x=>x.id===id).sha256,FORWARD);
a.equal(publication.cardChecks.find(x=>x.id==='rl-asteroids').sha256,v.contentHashes['rl-asteroids']);
a.ok(!publication.files.some(x=>/rollback|cq-r7|cq-r6|R7_/i.test(x.path)),'no CQ source/fallback in public output');
write(out,'publication-manifest.json',JSON.stringify(publication,null,2)+'\n');
a.deepEqual(git(target,'diff','--name-only').split('\n').sort(),expectedTracked);
a.equal(publication.christmasQuest.release,'CQ-R7');a.equal(publication.christmasQuest.sha256,FORWARD);
console.log('R7_PUBLICATION_PREVIEW PASS: 36 cards, 96 PDFs, exact four public files plus reviewed publisher delta; five negative tests; no deployment');
