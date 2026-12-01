'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p));
const {valid}=require('../assets/whats-new-data.js');
const before=cp.execFileSync('git',['show','019e132857be454a6b51892ab7d4a882920c8483:language-skills-hub/data/teacher-changelog.json'],{cwd:repo,encoding:'utf8'});
const blob=s=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
test('RA09 release 15: exact previous fourteen teacher announcements, strict schema and approved new draft',()=>{
 const old=JSON.parse(before),live=json('data/teacher-changelog.json'),d=json('docs/ra05-teacher-changelog-draft.json');
 a.equal(blob(before),'3fbbc174a92b7905f6216874397950027a13852d');a.ok(valid(old));a.ok(valid(live));
 a.equal(d.status,'OWNER_APPROVED_CANDIDATE_NOT_DEPLOYED');a.equal(d.publishedAt,'2026-12-01');a.equal(d.sequence,15);a.equal(d.contentRevision,11);
 a.equal(live.latestAnnouncementSequence,15);a.equal(live.contentRevision,11);a.equal(live.releases.length,15);a.equal(live.releases[0].changes.length,4);
 a.deepEqual(live.releases[0],{id:'lsh-'+d.publishedAt+'-'+d.idSuffix,sequence:d.sequence,publishedAt:d.publishedAt,title:d.title,changes:d.changes});
 a.equal(read('data/teacher-changelog.json'),JSON.stringify({...old,latestAnnouncementSequence:15,contentRevision:11,releases:[live.releases[0],...old.releases]},null,2)+'\n');
 a.equal(live.releases.reduce((n,r)=>n+r.changes.length,0),22);
 a.match(live.releases[0].changes[0].description,/73 úloh/);a.match(live.releases[0].changes[0].description,/184 nápověd/);
 a.match(live.releases[0].changes[3].description,/96 PDF/);a.match(live.releases[0].changes[3].description,/C1 pět a C2 šest/);
 a.ok(live.releases[0].publishedAt<=new Date().toISOString().slice(0,10));
});
