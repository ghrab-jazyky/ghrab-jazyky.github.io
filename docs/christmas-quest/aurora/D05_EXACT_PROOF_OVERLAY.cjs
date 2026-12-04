'use strict';
// D05.1: exact successor proof; transport-only overlay. No runtime edits.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),input=fs.realpathSync(process.argv[3]);
const base='179bdf42321ac4a79f405990508a25f3d0356c96';
const helper='language-skills-hub/tests/cq-r9-exact-successor.cjs',tests='language-skills-hub/tests/cq-r9-exact-successor.test.cjs';
const pins={[helper]:'d0cfe20ff750d2d00b148942359edeeda2175f51',[tests]:'9984f6eff43175c805f653749b8681623ab96312'};
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const blob=x=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(x)+'\0').update(x).digest('hex');
const git=args=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
a.equal(git(['rev-parse','HEAD']).trim(),base);
const verified=p=>{const s=git(['show',base+':'+p]);a.equal(blob(s),pins[p],p);return s;};
const installer=path.join(input,'APPLY_D05.cjs');
let apply=fs.readFileSync(installer,'utf8');
a.equal(sha(apply),'ff1f0cb30bd3d2020c965f70fe586ad21086a7ae84f89b59ef37ba8392652b31','Exact uploaded installer');
const once=(s,x,y)=>{a.equal(s.split(x).length,2,'Unique overlay anchor');return s.replace(x,()=>y)};
const proof=String.raw`
const D05_GAME='77f79e867330b69f8ddf6a91b109476c9d576fdeb5e8744b79599db4575e1c7f';
const D07_GAME='b2d4c627fa4a399b348844ee4e4fc0a6a403da7043d382382e51cb32d6355a43';
const D07_COMMIT='179bdf42321ac4a79f405990508a25f3d0356c96';
const D05_IDS=['auroraS02','auroraS05','auroraS06','auroraS07','auroraA2','auroraA3'];
const childDigests=h=>Object.fromEntries(Object.entries(payloads(h)).map(([k,v])=>[k,sha(v)]));
function assertD05Children(html,previous){
 // Independently observed exact game SHA, not a mutable release/catalog pin.
 a.equal(sha(html),D05_GAME,'exact independent D05 runtime SHA');
 const baseline=cp.execFileSync('git',['show',D07_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 a.equal(sha(baseline),D07_GAME,'immutable D07 runtime');
 a.deepEqual(childDigests(baseline),childDigests(previous),'D07 retains all R9 children');
 const before=payloads(baseline),after=payloads(html),keys=['CQ_AU_DOCUMENT','CQ_CO_DOCUMENT','CQ_ET_DOCUMENT','CQ_JP_DOCUMENT'];
 a.deepEqual(Object.keys(after).sort(),keys);
 a.deepEqual(Object.keys(before).sort(),keys);
 const normalize=(doc,parentPolicy,key)=>{
  const scripts=[...doc.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const styles=[...doc.matchAll(/<style>([\s\S]*?)<\/style>/g)];
  a.equal(scripts.length,1,key+' one script');
  a.equal(styles.length,1,key+' one style');
  const csp=policy(doc);
  a.match(csp,/default-src 'none'/);
  a.match(csp,/connect-src 'none'/);
  a.doesNotMatch(csp,/unsafe-inline|unsafe-eval/);
  const st=token(scripts[0][1]),ct=token(styles[0][1]);
  a.ok(csp.includes(st)&&parentPolicy.includes(st),key+' exact script CSP');
  a.ok(csp.includes(ct)&&parentPolicy.includes(ct),key+' exact style CSP');
  a.equal(doc.split(st).length,2,key+' unique script CSP token');
  return sha(doc.replace(st,"'sha256-D05-SCRIPT'").replace(scripts[0][0],()=>'<script>D05_SCRIPT</script>'));
 };
 a.match(policy(html),/connect-src 'none'/);
 a.doesNotMatch(policy(html),/unsafe-inline|unsafe-eval/);
 for(const key of keys){
  const old=Buffer.from(before[key],'base64').toString('utf8'),now=Buffer.from(after[key],'base64').toString('utf8');
  a.notEqual(sha(now),sha(old),key+' intended audio script change');
  a.equal(normalize(now,policy(html),key),normalize(old,policy(baseline),key),key+' no HTML/CSS/assets/CSP drift outside script hash');
 }
 a.match(html,/data-cq-access="locked"/);
 a.match(html,/lsh:temporary-test-lock:developer:v1/);
 a.match(html,/lsh\.cq\.progress\.v3/);
 return true;
}
`;
let h=verified(helper);
h=once(h,'function assertLive(){',proof+'\nfunction assertLive(){');
h=once(h,' if(sha(html)===FORWARD)return assertPair(html,v);'," const d05=D05_IDS.some(k=>Object.hasOwn(intro.files,k)||Object.hasOwn(intro.sha256,k));\n if(sha(html)===FORWARD){a.ok(!d05,'D05 cannot downgrade to R9');return assertPair(html,v);}");
h=once(h," a.deepEqual(payloads(html),payloads(previous),'all destination documents byte-identical');", " if(d05){for(const id of D05_IDS){a.ok(Object.hasOwn(intro.files,id)&&Object.hasOwn(intro.sha256,id),'complete D05 media pins '+id)}assertD05Children(html,previous);}\n else {a.notEqual(sha(html),D05_GAME,'D05 requires exact media pins');a.deepEqual(childDigests(html),childDigests(previous),'all destination documents byte-identical');}");
h=once(h,'currentVersion,assertPair,assertLive};','currentVersion,assertPair,assertLive,assertD05Children};');
const t=verified(tests)+String.raw`
test('D05 exact successor keeps all historical proofs and rejects coordinated runtime repin',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const html=read(game);
 a.equal(C.assertD05Children(html,previous),true);
 a.throws(()=>C.assertD05Children(html+'\n<!-- unapproved -->',previous),/exact independent D05 runtime SHA/);
 a.throws(()=>C.assertD05Children(previous,previous),/exact independent D05 runtime SHA/);
 // Independent hash must also reject the restoration of a single old child.
 const p=C.runtime(previous).match(/window\.CQ_AU_DOCUMENT="([^"]+)";/)[1];
 const drift=html.replace(/window\.CQ_AU_DOCUMENT="[^"]+";/,()=> 'window.CQ_AU_DOCUMENT="'+p+'";');
 a.throws(()=>C.assertD05Children(drift,previous),/exact independent D05 runtime SHA/);
});
`;
fs.writeFileSync(path.join(input,'D05_EXACT_HELPER.cjs'),h);
fs.writeFileSync(path.join(input,'D05_EXACT_TEST.cjs'),t);
apply=once(apply,'const PINS={','const PINS={\n'+Object.entries(pins).map(([p,v])=>JSON.stringify(p)+':'+JSON.stringify(v)+',').join('\n'));
apply=once(apply,' return plan;', ' set('+JSON.stringify(helper)+',fs.readFileSync(path.join(pack,"D05_EXACT_HELPER.cjs")));\n set('+JSON.stringify(tests)+',fs.readFileSync(path.join(pack,"D05_EXACT_TEST.cjs")));\n return plan;');
fs.writeFileSync(installer,apply);
console.log('D05.1 overlay PASS: 2 exact historical-proof source files only; original runtime/media plan unchanged.');
