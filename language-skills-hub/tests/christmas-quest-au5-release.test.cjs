'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const repo=path.resolve(__dirname,'../..');
// Historical AU5 proof remains on the immutable certified AU6 source.
const html=process.env.AU5_HTML?fs.readFileSync(process.env.AU5_HTML,'utf8'):require('node:child_process').execFileSync('git',['show','4f2b25863632216e1d215bc09f71753429146e4f:language-skills-hub/konverzace/christmas-quest/index.html'],{cwd:repo,encoding:'utf8',maxBuffer:40*1024*1024}),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),hash=x=>crypto.createHash('sha256').update(x).digest('base64');
const rt=html.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1];
const child=Buffer.from(rt.match(/window\.CQ_AU_DOCUMENT="([^"]+)";/)[1],'base64').toString('utf8');
const ruleSource=rt.match(/\/\* AU5: round-boundary campaign adapter\.[\s\S]*?\}\)\(typeof window==='undefined'\?globalThis:window\);/)[0];
const sandbox={};vm.runInNewContext(ruleSource,sandbox);const R=sandbox.CQ_AU_RULES;
const newCp=()=>R.initial(123),step=(c,x)=>R.reduce(c,x),make=(round,props={})=>({type:'finishRound',round,stats:{score:[600,1500,2500][round],hits:[6,8,10][round],shots:[6,8,10][round],quizCorrect:0,powerUsed:0,emptyBoard:false,...props},lang:'en',level:'B1',mode:'solo'}),copy=x=>JSON.parse(JSON.stringify(x));
test('AU5 source identity and all CSP script/style hashes',()=>{
 a.equal(sha(html),'2a4387c10e0154f33198d5b9f6055eb38353676c9b0dd5b3f18ff4e7126f3848');a.equal(sha(child),'142bcd26632942a64376d025f34c11364900deccfee0b49f7ad1680c4d4f460a');
 const p=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1],q=child.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
 for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))a.ok(p.includes('sha256-'+hash(m[1])));for(const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g))a.ok(p.includes('sha256-'+hash(m[1])));
 for(const m of child.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){a.ok(p.includes('sha256-'+hash(m[1])));a.ok(q.includes('sha256-'+hash(m[1])))}
 for(const s of [p,q]){a.match(s,/connect-src 'none'/);a.doesNotMatch(s,/unsafe-inline|unsafe-eval/)}a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);a.match(rt,/f\.setAttribute\('sandbox','allow-scripts'\)/);
});
test('AU4 complete question bank and approved game parameters retained',()=>{
 const bank=JSON.parse(child.match(/const BANKS=(\{[^\n]+\});/)[1]);a.equal(Object.keys(bank).length,4);let count=0;for(const langs of Object.values(bank)){a.equal(Object.keys(langs).length,6);for(const variant of Object.values(langs)){a.equal(variant.length,3);for(const round of variant){a.equal(round.length,4);count+=round.length;for(const q of round){a.equal(q.a.length,4);a.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4);a.ok(q.why)}}}}a.equal(count,288);a.match(child,/rows:6,goal:6,limit:4,colors:4/);a.match(child,/rows:7,goal:8,limit:4,colors:5/);a.match(child,/rows:8,goal:10,limit:3,colors:6/);a.match(child,/function syncQuiz\(\)\{if\(!charged/);
});
test('AU5 rules: wrong order, duplicate, malformed and unstarted rejected; artifact once at third round',()=>{
 let c=newCp();a.equal(R.hasProgress(c),false);a.equal(step(c,make(0)).result,'stale');a.equal(step(c,{type:'start',round:1}).result,'stale');c=step(c,{type:'start',round:0}).checkpoint;a.equal(R.hasProgress(c),true);
 for(const x of [{hits:5},{hits:7},{score:-1},{shots:5},{quizCorrect:5},{powerUsed:1},{emptyBoard:'true'},{score:100001},{hits:0}])a.equal(step(c,make(0,x)).result,'stale',JSON.stringify(x));
 const bad=make(0);bad.lang='cs';a.equal(step(c,bad).result,'stale');const early=make(0,{hits:3,shots:3,emptyBoard:true});a.equal(step(c,early).result,'ok');
 for(let r=0;r<3;r++){const s=step(c,make(r));a.equal(s.result,'ok');c=s.checkpoint;a.equal(R.isComplete(c),r===2);a.equal(step(c,make(r)).result,'stale');a.deepEqual(copy(R.sanitize(copy(c),false,123)),copy(c))}a.equal(c.rounds.length,3);a.equal(R.artifactId,'au-summer-lantern');const corrupted=copy(c);corrupted.rounds[1].stats.hits=0;a.equal(R.sanitize(corrupted,false,123).rounds.length,1);
});
