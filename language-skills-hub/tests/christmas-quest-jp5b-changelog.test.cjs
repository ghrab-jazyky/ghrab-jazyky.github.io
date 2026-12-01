'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const published=read('data/teacher-changelog.json'),draft=read('docs/christmas-quest-jp5b-changelog-draft.json');
const {valid}=require('../assets/whats-new-data.js');
const BASE_BLOB='b74708c2593b91c03edae09ce848f04529177fb6';
const blob=o=>{const b=Buffer.from(JSON.stringify(o,null,2)+'\n');return crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
function historical(data){
 assert.ok([10,11,12,13,14,15,16].includes(data.latestAnnouncementSequence),'unexpected release sequence');
 const h={...data,latestAnnouncementSequence:10,contentRevision:6,releases:data.releases.filter(r=>r.sequence<=10)};
 assert.equal(blob(h),BASE_BLOB,'exact previous 10 releases and metadata must be preserved');
 return h;
}
function project(h,date){
 assert.equal(typeof date,'string','explicit date is mandatory');
 assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
 assert.ok(date>=h.releases[0].publishedAt,'new date must not precede the previous release');
 const release={id:'lsh-'+date+'-'+draft.idSuffix,sequence:draft.sequence,publishedAt:date,title:draft.title,changes:draft.changes};
 const next={...h,latestAnnouncementSequence:draft.sequence,contentRevision:draft.contentRevision,releases:[release,...h.releases]};
 assert.equal(valid(next),true,'projection must pass exact production schema');
 assert.equal(blob(historical(next)),BASE_BLOB);
 return next;
}
test('JP5b draft: exact old history and fail-closed publication date',()=>{
 assert.equal(valid(published),true);
 assert.equal(draft.idSuffix,'christmas-quest-japan-preview');
 assert.equal(draft.sequence,11);assert.equal(draft.contentRevision,7);
 assert.equal(draft.changes.length,1);assert.match(draft.changes[0].description,/nelze ji sdílet se studenty/);
 const h=historical(published);
 if(draft.publishedAt===null){
  assert.equal(published.latestAnnouncementSequence,10,'undated draft must not enter public history');
  assert.equal(published.contentRevision,6);
  assert.throws(()=>project(h,null),/explicit date/);
 }else{
  assert.ok(draft.publishedAt<=new Date().toISOString().slice(0,10),'no future publication');
  const jp5b={...published,latestAnnouncementSequence:11,contentRevision:7,releases:published.releases.filter(r=>r.sequence<=11)};
  assert.deepEqual(jp5b,project(h,draft.publishedAt),'exact public history through sequence 11 must equal explicitly dated draft projection');
  assert.equal(blob(jp5b),'8d74bf8e87dd1cf7aef0d8c365c52b997a75dbdd','approved Japan publication remains byte-identical');
 }
});
test('JP5b draft: dry-run append and historical integrity (synthetic test date, not a release date)',()=>{
 const h=historical(published);
 const sampleDate=h.releases[0].publishedAt;
 const projected=project(h,sampleDate);
 assert.equal(projected.latestAnnouncementSequence,11);
 assert.equal(projected.contentRevision,7);
 assert.equal(projected.releases.length,11);
 assert.deepEqual(projected.releases.slice(1),h.releases);
 assert.equal(blob(historical(projected)),BASE_BLOB);
 const body=projected.releases[0].changes.map(c=>[c.title,c.description,c.teacherBenefit].join(' ')).join('\n');
 assert.doesNotMatch(body,/<|>|https?:|github|CI\/CD|SHA|commit|recovery|odemykac|serverový klíč|správné odpovědi|interní QA/i);
 assert.throws(()=>project(h,'2026-02-30'));
});
