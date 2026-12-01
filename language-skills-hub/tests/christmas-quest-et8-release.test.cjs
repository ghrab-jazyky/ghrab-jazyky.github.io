'use strict';
// ET8 release: immutable runtime identity, all historical mission payloads,
// exact changelog prefix and manifest, without replaying the certified games.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'../..'),rel='language-skills-hub/konverzace/christmas-quest/index.html';
const BASE='4f2b25863632216e1d215bc09f71753429146e4f',PIN='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142';
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=s=>crypto.createHash('sha256').update(s).digest('hex'),blob=s=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const old=cp.execFileSync('git',['show',BASE+':'+rel],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}),live=read(rel),html=cp.execFileSync('git',['show','91755b87dce440be79019958785f25b7bb58a6ee:'+rel],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
const runtime=h=>h.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1];
test('ET8 immutable release bytes and exact historical payloads',()=>{
 a.equal(sha(html),PIN);a.equal(blob(html),'55824cfbb6c39f189961b456a6500bb94c0a44ab');
 const oldRt=runtime(old),newRt=runtime(html),payloads=t=>Object.fromEntries([...t.matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],sha(m[2])]));
 const previous=payloads(oldRt),next=payloads(newRt);
 a.deepEqual(Object.keys(previous).sort(),['CQ_AU_DOCUMENT','CQ_CO_DOCUMENT','CQ_JP_DOCUMENT']);
 for(const [k,v] of Object.entries(previous))a.equal(next[k],v,k);
 a.equal(next.CQ_ET_DOCUMENT,'174af7d47cb8277872ee77aa805541d7a75cfa5cd7fe8baf50a499d31e35808d');
 const manifest=read('language-skills-hub/version.json');const integration=require('../scripts/certify-ra09-integration.cjs');
 a.equal(blob(integration.at(integration.MAIN,'version.json')),'d611bbb7b720941b9a9adef20299b0f33a424152','immutable ET8 release manifest');
 const successor=require('../scripts/certify-cq-r7-integration.cjs');
 const current=successor.assertCurrentPayloads();a.equal(sha(live),current);a.equal(JSON.parse(manifest).contentHashes['cl-christmas-quest'],current);
 a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);
});
test('ET8 proposed changelog, exact previous 13 announcements',()=>{
 const published=JSON.parse(read('language-skills-hub/data/teacher-changelog.json')),draft=JSON.parse(read('language-skills-hub/docs/christmas-quest-et7-changelog-draft.json'));
 const {valid}=require('../assets/whats-new-data.js');a.equal(valid(published),true);
 a.ok([14,15].includes(published.latestAnnouncementSequence));a.equal(published.contentRevision,published.latestAnnouncementSequence-4);
 const throughET={...published,latestAnnouncementSequence:14,contentRevision:10,releases:published.releases.filter(r=>r.sequence<=14)};
 a.equal(blob(JSON.stringify(throughET,null,2)+'\n'),'3fbbc174a92b7905f6216874397950027a13852d','immutable exact ET8 changelog');
 const previous={...throughET,latestAnnouncementSequence:13,contentRevision:9,releases:throughET.releases.slice(1)};
 a.equal(blob(JSON.stringify(previous,null,2)+'\n'),'75f3565dffb7f2976d8d896d59bde21c33f8490d');
 a.equal(typeof draft.publishedAt,'string');a.ok(draft.publishedAt<=new Date().toISOString().slice(0,10));
 a.deepEqual(throughET.releases[0],{id:'lsh-'+draft.publishedAt+'-'+draft.idSuffix,sequence:draft.sequence,publishedAt:draft.publishedAt,title:draft.title,changes:draft.changes});
 a.match(draft.changes[0].description,/nelze ji sdílet se studenty/);
});
