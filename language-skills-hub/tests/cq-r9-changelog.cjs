'use strict';
// Preserve exact approved sequence 16 on immutable main. Permit only the
// owner-dated append of the already reviewed R9 draft; no arbitrary sequence 17.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const intro=require('../../tools/cq-intro-release.cjs');
const root=path.resolve(__dirname,'../..'),rel='language-skills-hub/data/teacher-changelog.json';
const BASE='b0b5c6a2b432f4530954a660956e991a4ecf96e5',DRAFT_HEAD='406f9b168f50f849fa3c71c93e600bca62ffce3f',DATE='2026-12-02';
const at=(r,p)=>cp.execFileSync('git',['show',r+':'+p],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),blob=s=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const valid=require('../assets/whats-new-data.js').valid;
function historical(){const raw=at(BASE,rel),h=JSON.parse(raw);a.equal(blob(raw),'f3f869ba12400d896dd43940c8658b8e283cf4c4');a.equal(valid(h),true);a.equal(h.latestAnnouncementSequence,16);a.equal(h.contentRevision,12);a.equal(h.releases.length,16);return raw}
function expected(){
 const h=JSON.parse(historical()),raw=at(DRAFT_HEAD,'docs/christmas-quest/cq-r9d/teacher-changelog-draft.json'),d=JSON.parse(raw);
 a.equal(blob(raw),'243e0517c2641985d0ea60228b17372da5d02736');a.equal(d.publishedAt,null);a.equal(d.sequence,17);a.equal(d.contentRevision,13);
 const owner=JSON.parse(read('docs/christmas-quest/cq-r9e/R9E_OWNER_APPROVAL.json'));
 a.equal(owner.approvedPublicationDate,DATE);a.equal(owner.ownerAuthorizedProduction,true);a.equal(owner.ownerAcceptedAuditLimitation,true);a.equal(owner.scope,'LOCKED_DEVELOPER_PREVIEW_ONLY');a.equal(owner.studentAccessAuthorized,false);a.equal(owner.independentReviewPerformed,false);a.equal(owner.technicalProofHead,DRAFT_HEAD);a.equal(owner.technicalProofRun,46833340534);
 a.ok(DATE>=h.releases[0].publishedAt&&DATE<=new Date().toISOString().slice(0,10));
 const r={id:'lsh-'+DATE+'-'+d.idSuffix,sequence:17,publishedAt:DATE,title:d.title,changes:d.changes};
 const n={...h,latestAnnouncementSequence:17,contentRevision:13,releases:[r,...h.releases]};
 a.equal(valid(n),true);a.deepEqual(n.releases.slice(1),h.releases);
 a.match(r.changes[0].description,/nelze ji sdílet se studenty/);
 return JSON.stringify(n,null,2)+'\n';
}
function assertExact(raw){a.equal(raw,expected(),'exact owner-dated append only');return true}
function assertIntro(raw){
 const previous=at(intro.historicalCommit,rel);
 assertExact(previous);
 a.equal(crypto.createHash('sha256').update(raw).digest('hex'),intro.sha256.changelog,'exact CQ intro announcement');
 const data=JSON.parse(raw),old=JSON.parse(previous);
 a.equal(valid(data),true);
 a.equal(data.latestAnnouncementSequence,old.latestAnnouncementSequence+1);
 a.equal(data.contentRevision,old.contentRevision+1);
 a.deepEqual(data.releases.slice(1),old.releases,'prior announcements preserved');
 return true;
}
function assertCrisis(raw){
 const previous=at('7a41db2b4e24d3b72ba865f5e71ccf1239601e54',rel);
 assertIntro(previous);
 a.equal(crypto.createHash('sha256').update(raw).digest('hex'),intro.currentSha256.changelog,'exact Crisis Situations announcement');
 const data=JSON.parse(raw),old=JSON.parse(previous);
 a.equal(valid(data),true);
 a.equal(data.latestAnnouncementSequence,19);a.equal(data.contentRevision,15);
 a.equal(data.latestAnnouncementSequence,old.latestAnnouncementSequence+1);
 a.equal(data.contentRevision,old.contentRevision+1);
 a.equal(data.releases.length,old.releases.length+1);
 a.equal(data.releases[0].id,'lsh-2026-12-10-crisis-situations');
 a.equal(data.releases[0].changes.length,2);
 a.deepEqual(data.releases.slice(1),old.releases,'all eighteen prior announcements preserved');
 return true;
}
function assertLive(){
 const raw=read(rel);
 const sequence=JSON.parse(raw).latestAnnouncementSequence;
 return sequence===19?assertCrisis(raw):sequence===18?assertIntro(raw):assertExact(raw);
}
function acceptPublished(data,permitted){
 const raw=JSON.stringify(data,null,2)+'\n';
 if(data.latestAnnouncementSequence===19)return assertCrisis(raw);
 if(data.latestAnnouncementSequence===18)return assertIntro(raw);
 if(data.latestAnnouncementSequence===17)return assertExact(raw);
 a.ok(permitted.includes(data.latestAnnouncementSequence),'unexpected release sequence');
}
module.exports={BASE,DATE,historical,expected,assertExact,assertIntro,assertCrisis,assertLive,acceptPublished};
