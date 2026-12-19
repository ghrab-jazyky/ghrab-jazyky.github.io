'use strict';
const astRelease=require('../../tools/asteroids-practice-release.cjs');
const CQLOG=require('./cq-r9-changelog.cjs');
const CQ9=require('./cq-r9-exact-successor.cjs');
// ET8 release: immutable runtime identity, all historical mission payloads,
// exact changelog prefix and manifest, without replaying the certified games.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'../..'),rel='language-skills-hub/konverzace/christmas-quest/index.html';
const BASE='4f2b25863632216e1d215bc09f71753429146e4f',PIN='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142';
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=s=>crypto.createHash('sha256').update(s).digest('hex'),blob=s=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const old=cp.execFileSync('git',['show',BASE+':'+rel],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}),html=CQ9.historicalGame();
const runtime=h=>h.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1];
test('ET8 actual release bytes and exact historical payloads',()=>{
 a.equal(sha(html),PIN);a.equal(blob(html),'55824cfbb6c39f189961b456a6500bb94c0a44ab');
 const oldRt=runtime(old),newRt=runtime(html),payloads=t=>Object.fromEntries([...t.matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],sha(m[2])]));
 const previous=payloads(oldRt),next=payloads(newRt);
 a.deepEqual(Object.keys(previous).sort(),['CQ_AU_DOCUMENT','CQ_CO_DOCUMENT','CQ_JP_DOCUMENT']);
 for(const [k,v] of Object.entries(previous))a.equal(next[k],v,k);
 a.equal(next.CQ_ET_DOCUMENT,'174af7d47cb8277872ee77aa805541d7a75cfa5cd7fe8baf50a499d31e35808d');
 const manifest=CQ9.historicalVersion();const integration=require('../scripts/certify-ra09-integration.cjs');
 a.equal(blob(integration.at(integration.MAIN,'version.json')),'d611bbb7b720941b9a9adef20299b0f33a424152','immutable ET8 release manifest');
 // Preserve the complete historical ET8/RA09 manifest proof, then require
 // the exact independently certified RA10 one-hash successor.
 const ra09=integration.combinedVersion();
 a.equal(integration.at('11459aa5e6c89abfe9831fed795ffd74d8f3fc14','version.json'),ra09,'immutable combined RA09 manifest');
 a.equal(ra09.split(integration.AST).length,2);
 const expected=ra09.replace(integration.AST,'a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1');
 a.equal(integration.at('d57dca203c0c70a5b6bbc9dfe1ffac0eda28e451','version.json'),expected,'immutable E1 manifest');
 a.equal(manifest,expected,'only the certified Asteroids hash may change');
 a.equal(sha(read('language-skills-hub/cteni/asteroids/index.html')),astRelease.practice);
 a.equal(JSON.parse(manifest).contentHashes['cl-christmas-quest'],PIN);
 a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);
 CQ9.assertLive();
});
test('ET8 proposed changelog, exact previous 13 announcements',()=>{
 const published=JSON.parse(read('language-skills-hub/data/teacher-changelog.json')),draft=JSON.parse(read('language-skills-hub/docs/christmas-quest-et7-changelog-draft.json'));
 const {valid}=require('../assets/whats-new-data.js');a.equal(valid(published),true);
 CQLOG.acceptPublished(published,[14,15,16]);a.equal(published.contentRevision,published.latestAnnouncementSequence-4);
 const throughET={...published,latestAnnouncementSequence:14,contentRevision:10,releases:published.releases.filter(r=>r.sequence<=14)};
 a.equal(blob(JSON.stringify(throughET,null,2)+'\n'),'3fbbc174a92b7905f6216874397950027a13852d','immutable exact ET8 changelog');
 const previous={...throughET,latestAnnouncementSequence:13,contentRevision:9,releases:throughET.releases.slice(1)};
 a.equal(blob(JSON.stringify(previous,null,2)+'\n'),'75f3565dffb7f2976d8d896d59bde21c33f8490d');
 a.equal(typeof draft.publishedAt,'string');a.ok(draft.publishedAt<=new Date().toISOString().slice(0,10));
 a.deepEqual(throughET.releases[0],{id:'lsh-'+draft.publishedAt+'-'+draft.idSuffix,sequence:draft.sequence,publishedAt:draft.publishedAt,title:draft.title,changes:draft.changes});
 a.match(draft.changes[0].description,/nelze ji sdílet se studenty/);
});
