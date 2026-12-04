'use strict';
// Preserve exact historical D05.1 proof and add a separate fixed pilot successor.
// expectedSHA is an independently inspected P0-P2 run result fixed by its caller.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),expectedSHA=process.argv[3];
a.match(expectedSHA,/^[a-f0-9]{64}$/);a.notEqual(expectedSHA,'77f79e867330b69f8ddf6a91b109476c9d576fdeb5e8744b79599db4575e1c7f');
const helper='language-skills-hub/tests/cq-r9-exact-successor.cjs',tests='language-skills-hub/tests/cq-r9-exact-successor.test.cjs';
const pins={[helper]:'b9328e34fa643fed86aed91841f59ee651b25c05',[tests]:'6433229d477ccf9619b97f8973c1d94bfc44f224'};
const at=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
for(const [p,hash] of Object.entries(pins))a.equal(cp.execFileSync('git',['hash-object',p],{cwd:root,encoding:'utf8'}).trim(),hash);
a.equal(sha(at('language-skills-hub/konverzace/christmas-quest/index.html')),expectedSHA);
const once=(s,x,y)=>{a.equal(s.split(x).length,2,'Unique pilot exact-proof anchor');return s.replace(x,()=>y)};
let h=at(helper);
const proof=String.raw`
const D11_GAME='@@D11_EXPECTED_SHA@@';
const D05_COMMIT='c73d2835a1965c92ca8a6b9466c14ebd3afe1be2';
function d05Game(){const h=cp.execFileSync('git',['show',D05_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});a.equal(sha(h),D05_GAME,'immutable certified D05 runtime');return h}
function assertPilot(html,previous){
 a.equal(sha(html),D11_GAME,'exact independent D11 Island pilot SHA');
 const baseline=d05Game();assertD05Children(baseline,previous);
 a.deepEqual(childDigests(html),childDigests(baseline),'all four D05 child documents byte-identical');
 const directives=h=>policy(h).replace(/'sha256-[^']+'/g,"'HASH'").replace(/\s+/g,' ').trim();
 // Same policy directives, hash count, ordering and non-hash values; all four
 // sandbox documents are byte-identical. Only the authoring change hashes rotate.
 a.equal(directives(html),directives(baseline),'no CSP directive or hash count change');
 for(const m of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(policy(html).includes(token(m[1])),'exact current CSP inline digest');
 a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);a.match(html,/lsh\.cq\.progress\.v3/);
 return true;
}
`.replace('@@D11_EXPECTED_SHA@@',expectedSHA);
h=once(h,'function assertLive(){',proof+'\nfunction assertLive(){');
h=once(h,'assertD05Children(html,previous);}',"if(sha(html)===D11_GAME)assertPilot(html,previous);else assertD05Children(html,previous);}");
h=once(h,'assertLive,assertD05Children};','assertLive,assertD05Children,assertPilot,d05Game};');
let t=at(tests);
t=once(t,' const html=read(game);\n a.equal(C.assertD05Children(html,previous),true);',' const html=C.d05Game();\n a.equal(C.assertD05Children(html,previous),true);');
t+=String.raw`
test('D11 pilot exact successor keeps all D05 children and rejects repin or downgrade',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const html=read(game);
 a.equal(C.assertPilot(html,previous),true);
 a.throws(()=>C.assertPilot(html+'\n<!-- unapproved -->',previous),/exact independent D11 Island pilot SHA/);
 a.throws(()=>C.assertPilot(C.d05Game(),previous),/exact independent D11 Island pilot SHA/);
 const p=C.runtime(previous).match(/window\.CQ_AU_DOCUMENT="([^"]+)";/)[1];
 const drift=html.replace(/window\.CQ_AU_DOCUMENT="[^"]+";/,()=> 'window.CQ_AU_DOCUMENT="'+p+'";');
 a.throws(()=>C.assertPilot(drift,previous),/exact independent D11 Island pilot SHA/);
});
`;
fs.writeFileSync(path.join(root,helper),h);
fs.writeFileSync(path.join(root,tests),t);
console.log('P3 exact successor proof overlay: original D05 immutable historical proof retained; independently fixed pilot SHA.');
