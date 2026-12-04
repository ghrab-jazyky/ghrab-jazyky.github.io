'use strict';
// Preserve D05 and D11 immutable historical proofs; independent R1 hash from
// initial actual build 47332740827, not calculated from the candidate itself.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),helper='language-skills-hub/tests/cq-r9-exact-successor.cjs',tests='language-skills-hub/tests/cq-r9-exact-successor.test.cjs';
const expected='04e359428eebbd34957f16ea9bff3cc32ce921aefc8b5330e62071df8a40fa09';
const at=p=>fs.readFileSync(path.join(root,p),'utf8'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
for(const [p,h] of Object.entries({[helper]:'f9f03dc37fffc70d12eff2d63305feae9cc0d7f1',[tests]:'426c007bf3650f67057ebfe12ea19ffb78ad574e'}))a.equal(cp.execFileSync('git',['hash-object',p],{cwd:root,encoding:'utf8'}).trim(),h);
a.equal(sha(at('language-skills-hub/konverzace/christmas-quest/index.html')),expected);
const once=(s,x,y)=>{a.equal(s.split(x).length,2,'Unique R1 proof anchor');return s.replace(x,()=>y)};
let h=at(helper);
const proof=String.raw`
const R1_GAME='04e359428eebbd34957f16ea9bff3cc32ce921aefc8b5330e62071df8a40fa09';
const D11_COMMIT='bb7d3bd6aa9de1506bde766ca94897316db5f705';
function d11Game(){const h=cp.execFileSync('git',['show',D11_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});a.equal(sha(h),D11_GAME,'immutable certified D11 runtime');return h}
function assertR1(html,previous){
 a.equal(sha(html),R1_GAME,'exact independent R1 visual remediation SHA');
 const baseline=d11Game();assertPilot(baseline,previous);
 a.deepEqual(childDigests(html),childDigests(baseline),'all four D11 child documents byte-identical');
 const directives=h=>policy(h).replace(/'sha256-[^']+'/g,"'HASH'").replace(/\s+/g,' ').trim();
 a.equal(directives(html),directives(baseline),'no CSP directive or hash count change');
 for(const m of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(policy(html).includes(token(m[1])),'exact current CSP inline digest');
 a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);a.match(html,/lsh\.cq\.progress\.v3/);
 return true;
}
`;
h=once(h,'function assertLive(){',proof+'\nfunction assertLive(){');
h=once(h,'if(sha(html)===D11_GAME)assertPilot(html,previous);else assertD05Children(html,previous);','if(sha(html)===R1_GAME)assertR1(html,previous);else if(sha(html)===D11_GAME)assertPilot(html,previous);else assertD05Children(html,previous);');
h=once(h,'assertPilot,d05Game};','assertPilot,d05Game,assertR1,d11Game};');
let t=at(tests);
t=once(t,' const html=read(game);\n a.equal(C.assertPilot(html,previous),true);',' const html=C.d11Game();\n a.equal(C.assertPilot(html,previous),true);');
t+=String.raw`
test('R1 exact successor preserves D11 historical proof and rejects altered or downgraded runtime',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const html=read(game);
 a.equal(C.assertR1(html,previous),true);
 a.throws(()=>C.assertR1(html+'\n<!-- unapproved -->',previous),/exact independent R1 visual remediation SHA/);
 a.throws(()=>C.assertR1(C.d11Game(),previous),/exact independent R1 visual remediation SHA/);
 const p=C.runtime(previous).match(/window\.CQ_AU_DOCUMENT="([^"]+)";/)[1];
 const drift=html.replace(/window\.CQ_AU_DOCUMENT="[^"]+";/,()=> 'window.CQ_AU_DOCUMENT="'+p+'";');
 a.throws(()=>C.assertR1(drift,previous),/exact independent R1 visual remediation SHA/);
});
`;
fs.writeFileSync(path.join(root,helper),h);
fs.writeFileSync(path.join(root,tests),t);
console.log('R1 immutable historical D11 proof and new independently pinned exact candidate proof.');
