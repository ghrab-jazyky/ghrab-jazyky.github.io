'use strict';
const CQLOG=require('./cq-r9-changelog.cjs');
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const published=read('data/teacher-changelog.json'),draft=read('docs/christmas-quest-au5-changelog-draft.json'),{valid}=require('../assets/whats-new-data.js');
const PIN='f393ae6adeca27e83bad66316f4e1c7f31b38574';
const blob=o=>{const b=Buffer.from(JSON.stringify(o,null,2)+'\n');return crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
function historical(data){
 a.equal(valid(data),true);CQLOG.acceptHistoricalOr17(data,[12,13,14,15,16]);a.equal(data.contentRevision,data.latestAnnouncementSequence-4);
 const h={...data,latestAnnouncementSequence:12,contentRevision:8,releases:data.releases.filter(r=>r.sequence<=12)};
 a.deepEqual(h.releases.map(r=>r.sequence),Array.from({length:12},(_,i)=>12-i));
 a.equal(blob(h),PIN,'exact F6 and all eleven previous announcements');
 return h;
}
function project(h,date){
 a.equal(typeof date,'string','explicit owner-approved publication date required');
 a.match(date,/^\d{4}-\d{2}-\d{2}$/);
 a.ok(date>=h.releases[0].publishedAt,'new date must not precede the previous release');
 a.ok(date<=new Date().toISOString().slice(0,10),'future date is forbidden');
 const release={id:'lsh-'+date+'-'+draft.idSuffix,sequence:13,publishedAt:date,title:draft.title,changes:draft.changes};
 const next={...h,latestAnnouncementSequence:13,contentRevision:9,releases:[release,...h.releases]};
 a.equal(valid(next),true,'strict production schema');
 a.equal(blob(historical(next)),PIN);
 return next;
}
test('AU6 preserves exact F6/Japan history and fail-closed dated release',()=>{
 a.equal(draft.idSuffix,'christmas-quest-australia-preview');
 a.equal(draft.sequence,13);a.equal(draft.contentRevision,9);a.equal(draft.changes.length,1);
 a.match(draft.changes[0].description,/nelze ji sdílet se studenty/);
 const h=historical(published);
 if(draft.publishedAt===null){a.equal(blob(published),PIN);a.equal(published.latestAnnouncementSequence,12);a.throws(()=>project(h,null),/explicit owner-approved/);}
 else {const throughAU={...published,latestAnnouncementSequence:13,contentRevision:9,releases:published.releases.filter(r=>r.sequence<=13)};a.deepEqual(throughAU,project(h,draft.publishedAt),'exact approved AU history');a.equal(blob(throughAU),'75f3565dffb7f2976d8d896d59bde21c33f8490d','immutable sequence 13 history');}
});
test('AU6 dry-run only: append sequence 13 and reject malformed, future and historical dates',()=>{
 const h=historical(published),next=project(h,h.releases[0].publishedAt);
 a.deepEqual(next.releases.slice(1),h.releases);a.equal(next.releases.length,13);
 for(const date of [null,'2026-02-30','2026-11-28','9999-12-31','2026-13-01'])a.throws(()=>project(h,date));
 const body=draft.changes.map(c=>[c.title,c.description,c.teacherBenefit].join(' ')).join('\n');
 a.doesNotMatch(body,/<|>|https?:|github|CI\/CD|SHA|commit|recovery|odemykac|serverový klíč|správné odpovědi|interní QA/i);
 const corrupt=JSON.parse(JSON.stringify(next));corrupt.releases[1].title+=' altered';a.throws(()=>historical(corrupt),/exact F6/);
});
