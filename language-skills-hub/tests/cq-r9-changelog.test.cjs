'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),path=require('node:path'),cp=require('node:child_process'),C=require('./cq-r9-changelog.cjs');
const intro=require('../../tools/cq-intro-release.cjs');
const raw=()=>cp.execFileSync('git',['show',intro.historicalCommit+':'+intro.files.changelog],{cwd:path.resolve(__dirname,'../..'),encoding:'utf8'});
test('CQ R9 dated sequence 17: exact append, all sixteen former announcements preserved, locked preview only',()=>{
 a.equal(C.assertLive(),true);
 const h=JSON.parse(C.historical()),n=JSON.parse(raw());
 a.equal(n.latestAnnouncementSequence,17);a.equal(n.contentRevision,13);a.equal(n.releases.length,17);
 a.equal(n.releases[0].publishedAt,C.DATE);a.deepEqual(n.releases.slice(1),h.releases);
 a.equal(n.releases.reduce((s,r)=>s+r.changes.length,0),27);
});
test('CQ R9 dated sequence 17 rejects altered history, incorrect date, unlock claims and unknown changes',()=>{
 const edit=f=>{const x=JSON.parse(raw());f(x);return JSON.stringify(x,null,2)+'\n'};
 for(const v of [C.historical(),edit(x=>x.releases[1].title+=' altered'),edit(x=>x.releases[0].publishedAt='2026-12-01'),edit(x=>x.releases[0].changes[0].description='Karta je dostupná všem studentům.'),edit(x=>x.releases[0].changes[1].title+=' changed'),edit(x=>x.latestAnnouncementSequence=18)])a.throws(()=>C.assertExact(v),/exact owner-dated append only/);
});
