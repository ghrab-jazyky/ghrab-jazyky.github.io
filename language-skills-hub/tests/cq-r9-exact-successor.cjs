'use strict';
// Exact successor proof shared by historical tests. Immutable ET8/RA10
// assertions stay on their original bytes; live runtime independently pinned.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const intro=require('../../tools/cq-intro-release.cjs');
const BASE='b0b5c6a2b432f4530954a660956e991a4ecf96e5',OLD='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142',FORWARD='0ff699ed43cef8d93f319c21031b671fcaea91811bbd8f718251fb3a0dc52939',FORWARD_BLOB='7d54215dd2cba8b723969cb33cbf34e169216724',CHILD='6a6768bd697104b0383bfec298162c48d91ab15a288875a3d50a3478a866d248',VERSION='cf85dd3b7998fcef2799fd81a35f241841107995d4fc93c4c1e54341a12d06d8',AST='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
const game='language-skills-hub/konverzace/christmas-quest/index.html',version='language-skills-hub/version.json';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),blob=x=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(x)+'\0').update(x).digest('hex'),token=x=>"'sha256-"+crypto.createHash('sha256').update(x).digest('base64')+"'";
const at=p=>cp.execFileSync('git',['show',BASE+':'+p],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function historicalGame(){const h=at(game);a.equal(sha(h),OLD);a.equal(blob(h),'55824cfbb6c39f189961b456a6500bb94c0a44ab');return h}
function historicalVersion(){const v=at(version);a.equal(blob(v),'eb3ca5954065d6a1ecda6e3ec24f1ba4d0d8f863');return v}
function successorVersion(v){a.equal(v,historicalVersion());a.equal(v.split(OLD).length,2);const n=v.replace(OLD,FORWARD);a.equal(sha(n),VERSION);return n}
function runtime(h){return h.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1]}
function policy(h){return h.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]}
const payloads=h=>Object.fromEntries([...runtime(h).matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],m[2]]));
function assertPair(html,v){
 a.equal(sha(html),FORWARD,'exact certified CQ runtime SHA');a.equal(blob(html),FORWARD_BLOB,'exact certified CQ blob');
 a.equal(v,successorVersion(historicalVersion()),'exact single CQ manifest change');a.equal(sha(v),VERSION);
 const manifest=JSON.parse(v);a.equal(manifest.contentHashes['cl-christmas-quest'],FORWARD);a.equal(manifest.contentHashes['rl-asteroids'],AST);
 const p=payloads(html),old=payloads(historicalGame());
 a.deepEqual(Object.keys(p).sort(),Object.keys(old).sort());
 for(const key of Object.keys(old).filter(k=>k!=='CQ_ET_DOCUMENT'))a.equal(p[key],old[key],key+' immutable legacy payload');
 const child=Buffer.from(p.CQ_ET_DOCUMENT,'base64').toString('utf8');a.equal(sha(child),CHILD);
 for(const [doc,csp] of [[html,policy(html)],[child,policy(child)],[child,policy(html)]]){
  for(const m of doc.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(csp.includes(token(m[1])),'exact CSP inline digest');
  a.match(csp,/connect-src 'none'/);a.doesNotMatch(csp,/unsafe-inline|unsafe-eval/);
 }
 a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);a.match(html,/lsh\.cq\.progress\.v3/);
 return true;
}
function currentVersion(r9Version){
 a.equal(sha(r9Version),VERSION,'immutable R9 manifest');
 return r9Version.replace(FORWARD,D30_GAME);
}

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


const D11_GAME='3aeb84668cb39d51bc45122523d7d93d292bae0ccbb66282e2845f9ce6577a1d';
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


const D15_GAME='0bf320be41bafbc7bc07f0371d1635d983d81b4b2e1573cb0da5a1b611377864';
const D11_COMMIT='bb7d3bd6aa9de1506bde766ca94897316db5f705';
const D27_I01_SHA='c4dc0f3c3614367a8bcd457459da1ede4c5df290d0ddc055bd9eddb9be0759b6';
function d11Game(){const h=cp.execFileSync('git',['show',D11_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});a.equal(sha(h),D11_GAME,'immutable certified D11 runtime');return h}
function assertD15(html,previous){
 a.equal(sha(html),D15_GAME,'exact independent D15 remediation runtime SHA');
 const baseline=d11Game();assertPilot(baseline,previous);
 a.deepEqual(childDigests(html),childDigests(baseline),'all four D11 child documents byte-identical');
 const directives=h=>policy(h).replace(/'sha256-[^']+'/g,"'HASH'").replace(/\s+/g,' ').trim();
 a.equal(directives(html),directives(baseline),'no CSP directive or hash count change');
 for(const m of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(policy(html).includes(token(m[1])),'exact current CSP inline digest');
 a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);a.match(html,/lsh\.cq\.progress\.v3/);
 return true;
}

const D16_GAME='abb3507f1e0363cb0745535d3ee8237ec07cf02fd8cf511932bd65adf6a92da2';
const D15_COMMIT='08bd31f037bac92a7d3d3dfadbde9a9432f3a029';
function d15Game(){
 return cp.execFileSync('git',['show',D15_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD16Vocabulary(html,previous){
 a.equal(sha(html),D16_GAME,'exact independent D16 shared vocabulary runtime SHA');
 const shared=['model.js','store.js'].map(file=>read('language-skills-hub/assets/lsh/v3/'+file)).join('\n');
 const script='<script id="cqSharedVocabulary">'+shared+'</script>';
 const rule='script-src '+token(shared)+' ';
 a.equal(html.split(script).length,2,'canonical model and store embedded once');
 a.equal(policy(html).split(rule).length,2,'exact shared script CSP digest');
 const predecessor=html.replace(script,()=> '').replace(rule,()=> 'script-src ');
 a.equal(predecessor,d15Game(),'only shared vocabulary scripts and their CSP digest differ');
 return assertD15(predecessor,previous);
}

const D17_GAME='657e4a6266a2f8c5078e70378017a5d9800d1965024241d4eb8917b9fa2cb9c1';
const D16_COMMIT='eb88d6daf90e3e0c320d950fa98fd89b4e52e513';
function d16Game(){
 return cp.execFileSync('git',['show',D16_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD17Atlas(html,previous){
 a.equal(sha(html),D17_GAME,'exact independent D17 atlas runtime SHA');
 const baseline=d16Game();assertD16Vocabulary(baseline,previous);
 a.deepEqual(childDigests(html),childDigests(baseline),'destination documents byte-identical');
 const directives=h=>policy(h).replace(/'sha256-[^']+'/g,"'HASH'");
 a.equal(directives(html),directives(baseline),'no CSP directive or hash count change');
 for(const id of ['cqSharedVocabulary','cqDeveloperGate']){
  const script=new RegExp('<script id="'+id+'">([\\s\\S]*?)</script>');
  a.equal(html.match(script)[1],baseline.match(script)[1],id+' byte-identical');
 }
 for(const m of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(policy(html).includes(token(m[1])),'exact current CSP inline digest');
 return true;
}

const D18_GAME='a6177ee9c28310c148f73bd2b9a0fd6ce28f7675497d133635df795ceef2fa2e';
const D17_COMMIT='b2ea24fd7c7dc33a4c577eead75e1904f07521c0';
function d17Game(){
 return cp.execFileSync('git',['show',D17_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD18Mexico(html,previous){
 a.equal(sha(html),D18_GAME,'exact independent D18 Mexico runtime SHA');
 const baseline=d17Game();
 const style=/<style id="cq-mission-css-mx" media="not all">([\s\S]*?)<\/style>/;
 const newer=html.match(style), older=baseline.match(style);
 a.notEqual(newer[1],older[1],'Mexico stylesheet was updated');
 a.equal(policy(html).split(token(newer[1])).length,2,'Mexico CSP digest occurs once');
 const restored=html.replace(style,()=>older[0]).replace(token(newer[1]),()=>token(older[1]));
 a.equal(restored,baseline,'only Mexico stylesheet and its CSP digest differ');
 return assertD17Atlas(restored,previous);
}

const D19_GAME='61d97d02ef18dcb3a3151f351dca8d8ea7cf4aa05474b201221ad121264b2de8';
const D18_COMMIT='e156619020218c87c77d883bd1b97ef5a11d8f45';
function d18Game(){
 return cp.execFileSync('git',['show',D18_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD19Spain(html,previous){
 a.equal(sha(html),D19_GAME,'exact independent D19 Spain runtime SHA');
 const baseline=d18Game();
 const style=/<style id="cq-mission-css-es" media="not all">([\s\S]*?)<\/style>/;
 const newer=html.match(style), older=baseline.match(style);
 a.notEqual(newer[1],older[1],'Spain stylesheet was updated');
 a.equal(policy(html).split(token(newer[1])).length,2,'Spain CSP digest occurs once');
 const restored=html.replace(style,()=>older[0]).replace(token(newer[1]),()=>token(older[1]));
 a.equal(restored,baseline,'only Spain stylesheet and its CSP digest differ');
 return assertD18Mexico(restored,previous);
}

const D20_GAME='5ed8f294ea28fc444e57a2e79708a8c9b659973e4432e2a34c206e30dfe3c1f2';
const D19_COMMIT='ef7980d18999cde788264a07c3faddeadfd40156';
function d19Game(){
 return cp.execFileSync('git',['show',D19_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD20Philippines(html,previous){
 a.equal(sha(html),D20_GAME,'exact independent D20 Philippines runtime SHA');
 const baseline=d19Game();
 const style=/<style id="cq-mission-css-ph" media="not all">([\s\S]*?)<\/style>/;
 const newer=html.match(style), older=baseline.match(style);
 a.notEqual(newer[1],older[1],'Philippines stylesheet was updated');
 a.equal(policy(html).split(token(newer[1])).length,2,'Philippines CSP digest occurs once');
 const runtimePath='language-skills-hub/authoring/christmas-quest/runtime/19-philippines-ui.js';
 const runtimeBefore=cp.execFileSync('git',['show',D19_COMMIT+':'+runtimePath],{cwd:root,encoding:'utf8'}).trim();
 const runtimeAfter=read(runtimePath).trim();
 const script=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g;
 const scriptBefore=[...baseline.matchAll(script)].find(match=>match[1].includes(runtimeBefore));
 const scriptAfter=[...html.matchAll(script)].find(match=>match[1].includes(runtimeAfter));
 a.ok(scriptBefore&&scriptAfter,'both exact workshop scripts are embedded');
 a.equal(scriptAfter[1].replace(runtimeAfter,()=>runtimeBefore),scriptBefore[1],'the rest of the runtime is byte-identical');
 a.equal(policy(html).split(token(scriptAfter[1])).length,2,'workshop runtime CSP digest occurs once');
 const restored=html.replace(style,()=>older[0]).replace(token(newer[1]),()=>token(older[1]))
  .replace(scriptAfter[0],()=>scriptBefore[0]).replace(token(scriptAfter[1]),()=>token(scriptBefore[1]));
 a.equal(restored,baseline,'only Philippines assets and their CSP digests differ');
 return assertD19Spain(restored,previous);
}

const D21_GAME='917ac8932e4ca79295c173c381a138e0d209ae4764195f4c36af88f79773c249';
const D20_COMMIT='ec85eed73867351267ea4b4dfbd94fa0da7eed89';
function d20Game(){
 return cp.execFileSync('git',['show',D20_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD21Colombia(html,previous){
 a.equal(sha(html),D21_GAME,'exact independent D21 Colombia runtime SHA');
 const baseline=d20Game();
 const script=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g;
 const childPattern=/window\.CQ_CO_DOCUMENT="([A-Za-z0-9+/=]+)"/;
 const style=/<style>([\s\S]*?)<\/style>/;
 const findChildRuntime=gameHtml=>[...gameHtml.matchAll(script)].find(match=>childPattern.test(match[1]));
 const priorRuntime=findChildRuntime(baseline), nextRuntime=findChildRuntime(html);
 const priorPacket=priorRuntime[1].match(childPattern)[1], nextPacket=nextRuntime[1].match(childPattern)[1];
 const decode=value=>Buffer.from(value,'base64').toString('utf8');
 const priorChild=decode(priorPacket), nextChild=decode(nextPacket);
 const priorStyle=priorChild.match(style), nextStyle=nextChild.match(style);
 a.notEqual(nextStyle[1],priorStyle[1],'Colombia child stylesheet was updated');
 a.equal(policy(nextChild).split(token(nextStyle[1])).length,2,'Colombia child CSP digest occurs once');
 const restoredChild=nextChild.replace(style,()=>priorStyle[0]).replace(token(nextStyle[1]),()=>token(priorStyle[1]));
 a.equal(restoredChild,priorChild,'only the Colombia child stylesheet and its CSP digest differ');
 a.equal(nextRuntime[1].replace(nextPacket,()=>priorPacket),priorRuntime[1],'rest of the runtime is byte-identical');
 a.equal(policy(html).split(token(nextRuntime[1])).length,2,'outer CSP digest occurs once');
 a.equal(policy(html).split(token(nextStyle[1])).length,2,'outer Colombia style digest occurs once');
 const restored=html.replace(nextRuntime[0],()=>priorRuntime[0]).replace(token(nextRuntime[1]),()=>token(priorRuntime[1]))
  .replace(token(nextStyle[1]),()=>token(priorStyle[1]));
 a.equal(restored,baseline,'only the Colombia packet and its outer CSP digest differ');
 return assertD20Philippines(restored,previous);
}

const D22_GAME='ab91a77b8e1e330b3a4ff7643bbe30049615677574f04be33b5548de303639ce';
const D21_COMMIT='620b88972c20b463915fd05bb4caa1534c5779f2';
function d21Game(){
 return cp.execFileSync('git',['show',D21_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD22Japan(html,previous){
 a.equal(sha(html),D22_GAME,'exact independent D22 Japan runtime SHA');
 const baseline=d21Game();
 const script=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g;
 const childPattern=/window\.CQ_JP_DOCUMENT="([A-Za-z0-9+/=]+)"/;
 const style=/<style>([\s\S]*?)<\/style>/;
 const findChildRuntime=gameHtml=>[...gameHtml.matchAll(script)].find(match=>childPattern.test(match[1]));
 const priorRuntime=findChildRuntime(baseline), nextRuntime=findChildRuntime(html);
 const priorPacket=priorRuntime[1].match(childPattern)[1], nextPacket=nextRuntime[1].match(childPattern)[1];
 const decode=value=>Buffer.from(value,'base64').toString('utf8');
 const priorChild=decode(priorPacket), nextChild=decode(nextPacket);
 const priorStyle=priorChild.match(style), nextStyle=nextChild.match(style);
 a.notEqual(nextStyle[1],priorStyle[1],'Japan child stylesheet was updated');
 a.equal(policy(nextChild).split(token(nextStyle[1])).length,2,'Japan child CSP digest occurs once');
 const restoredChild=nextChild.replace(style,()=>priorStyle[0]).replace(token(nextStyle[1]),()=>token(priorStyle[1]));
 a.equal(restoredChild,priorChild,'only the Japan child stylesheet and its CSP digest differ');
 a.equal(nextRuntime[1].replace(nextPacket,()=>priorPacket),priorRuntime[1],'rest of the runtime is byte-identical');
 a.equal(policy(html).split(token(nextRuntime[1])).length,2,'outer CSP digest occurs once');
 a.equal(policy(html).split(token(nextStyle[1])).length,2,'outer Japan style digest occurs once');
 const restored=html.replace(nextRuntime[0],()=>priorRuntime[0]).replace(token(nextRuntime[1]),()=>token(priorRuntime[1]))
  .replace(token(nextStyle[1]),()=>token(priorStyle[1]));
 a.equal(restored,baseline,'only the Japan packet and its outer CSP digest differ');
 return assertD21Colombia(restored,previous);
}

const D23_GAME='e2f88dba42d8944f07b72174d461a7b1f201fbf0f10fa923bf0c8b3a59bf6ca9';
const D22_COMMIT='be810a7e86e6723c74de534b705b3690545541e7';
function d22Game(){
 return cp.execFileSync('git',['show',D22_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD23Australia(html,previous){
 a.equal(sha(html),D23_GAME,'exact independent D23 Australia runtime SHA');
 const baseline=d22Game();
 const script=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g;
 const childPattern=/window\.CQ_AU_DOCUMENT="([A-Za-z0-9+/=]+)"/;
 const style=/<style>([\s\S]*?)<\/style>/;
 const findChildRuntime=gameHtml=>[...gameHtml.matchAll(script)].find(match=>childPattern.test(match[1]));
 const priorRuntime=findChildRuntime(baseline), nextRuntime=findChildRuntime(html);
 const priorPacket=priorRuntime[1].match(childPattern)[1], nextPacket=nextRuntime[1].match(childPattern)[1];
 const decode=value=>Buffer.from(value,'base64').toString('utf8');
 const priorChild=decode(priorPacket), nextChild=decode(nextPacket);
 const priorStyle=priorChild.match(style), nextStyle=nextChild.match(style);
 a.notEqual(nextStyle[1],priorStyle[1],'Australia child stylesheet was updated');
 a.equal(policy(nextChild).split(token(nextStyle[1])).length,2,'Australia child CSP digest occurs once');
 const pause='<button id="pause" disabled>Pause</button>';
 const controls='<div class="controls">';
 a.equal(nextChild.split(pause).length,2,'pause control has one instance');
 const restoredChild=nextChild.replace(style,()=>priorStyle[0]).replace(token(nextStyle[1]),()=>token(priorStyle[1]))
  .replace(pause,'').replace(controls,()=>controls+pause);
 a.equal(restoredChild,priorChild,'only the Australia CSS, its CSP digest and placement of pause differ');
 a.equal(nextRuntime[1].replace(nextPacket,()=>priorPacket),priorRuntime[1],'rest of the runtime is byte-identical');
 a.equal(policy(html).split(token(nextRuntime[1])).length,2,'outer CSP digest occurs once');
 a.equal(policy(html).split(token(nextStyle[1])).length,2,'outer Australia style digest occurs once');
 const restored=html.replace(nextRuntime[0],()=>priorRuntime[0]).replace(token(nextRuntime[1]),()=>token(priorRuntime[1]))
  .replace(token(nextStyle[1]),()=>token(priorStyle[1]));
 a.equal(restored,baseline,'only the Australia packet and its outer CSP digest differ');
 return assertD22Japan(restored,previous);
}

const D24_GAME='28a5b3b6b1f78bcb474a7c4aadcf1a0c549a55e38ea97f0c91fee62a682b452b';
const D23_COMMIT='b2f7883aa1b4b48dd5edea4666a9dbd6afb20e82';
function d23Game(){
 return cp.execFileSync('git',['show',D23_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD24Ethiopia(html,previous){
 a.equal(sha(html),D24_GAME,'exact independent D24 Ethiopia runtime SHA');
 const baseline=d23Game();
 const script=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g;
 const childPattern=/window\.CQ_ET_DOCUMENT="([A-Za-z0-9+/=]+)"/;
 const style=/<style>([\s\S]*?)<\/style>/;
 const findChildRuntime=gameHtml=>[...gameHtml.matchAll(script)].find(match=>childPattern.test(match[1]));
 const priorRuntime=findChildRuntime(baseline), nextRuntime=findChildRuntime(html);
 const priorPacket=priorRuntime[1].match(childPattern)[1], nextPacket=nextRuntime[1].match(childPattern)[1];
 const decode=value=>Buffer.from(value,'base64').toString('utf8');
 const priorChild=decode(priorPacket), nextChild=decode(nextPacket);
 const priorStyle=priorChild.match(style), nextStyle=nextChild.match(style);
 a.notEqual(nextStyle[1],priorStyle[1],'Ethiopia child stylesheet was updated');
 a.equal(policy(nextChild).split(token(nextStyle[1])).length,2,'Ethiopia child CSP digest occurs once');
 const restoredChild=nextChild.replace(style,()=>priorStyle[0]).replace(token(nextStyle[1]),()=>token(priorStyle[1]));
 a.equal(restoredChild,priorChild,'only the Ethiopia child stylesheet and its CSP digest differ');
 a.equal(nextRuntime[1].replace(nextPacket,()=>priorPacket),priorRuntime[1],'rest of the runtime is byte-identical');
 a.equal(policy(html).split(token(nextRuntime[1])).length,2,'outer CSP digest occurs once');
 a.equal(policy(html).split(token(nextStyle[1])).length,2,'outer Ethiopia style digest occurs once');
 const restored=html.replace(nextRuntime[0],()=>priorRuntime[0]).replace(token(nextRuntime[1]),()=>token(priorRuntime[1]))
  .replace(token(nextStyle[1]),()=>token(priorStyle[1]));
 a.equal(restored,baseline,'only the Ethiopia packet and its outer CSP digest differ');
 return assertD23Australia(restored,previous);
}

const D25_GAME='4a0a77b183e744f7816f71ce6817a44cfdbd9d57b7a6b7d7aa2fec37586526c1',D25_PLAYER='b8dcc4072e0451dd44cb73ab701c8da7092b2086f87b44d9b71c9d659f604a28';
const D24_COMMIT='c5629496b0b62b80445cb901f6e43c3968e46cd7';
function atD24(file){
 return cp.execFileSync('git',['show',D24_COMMIT+':'+file],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function restoreSourceScript(current,prior,source,newSource){
 const tags=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g;
 const oldSource=atD24(source);
 const original=[...prior.matchAll(tags)].find(match=>match[1].includes(oldSource));
 const updated=[...current.matchAll(tags)].find(match=>match[1].includes(newSource));
 a.ok(original&&updated,'both exact localized script fragments are embedded');
 a.equal(updated[1].replace(newSource,()=>oldSource),original[1],'the rest of the script is unchanged');
 a.equal(policy(current).split(token(updated[1])).length,2,'updated CSP digest occurs once');
 return current.replace(updated[0],()=>original[0]).replace(token(updated[1]),()=>token(original[1]));
}
function atD25(file){
 return cp.execFileSync('git',['show','d1a3c7a07e99b7fb59d1e0a4330da08bc1415354:'+file],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD25Intro(html,player,previous){
 a.equal(sha(html),D25_GAME,'exact independent D25 game SHA');
 a.equal(sha(player),D25_PLAYER,'exact independent D25 player SHA');
 const baseline=atD24(game),oldPlayer=atD24(intro.files.player);
 const adapter='language-skills-hub/authoring/christmas-quest/runtime/31-cinematics-and-events.js';
 const restored=restoreSourceScript(html,baseline,adapter,atD25(adapter))
  .replace('name="cq-build" content="0.12.0"','name="cq-build" content="0.11.0"');
 a.equal(restored,baseline,'only the intro adapter, game version metadata and its CSP digest differ');
 const source='language-skills-hub/authoring/christmas-quest/intro/player.js';
 a.equal(restoreSourceScript(player,oldPlayer,source,atD25(source)),oldPlayer,'only the player script and its CSP digest differ');
 return assertD24Ethiopia(restored,previous);
}

const D26_GAME='d6a948beeb710ba63263d69b9e5401ef8154dcf2326a5f9e5e540870f9dc89b4';
function assertD26Focus(html,player,previous){
 a.equal(sha(html),D26_GAME,'exact independent D26 game SHA');
 const packet=/window\.CQ_JP_DOCUMENT="([A-Za-z0-9+/=]+)"/;
 const embedded=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].find(match=>packet.test(match[1]));
 a.ok(embedded,'Japan child script exists');
 const encoded=embedded[1].match(packet)[1];
 const child=Buffer.from(encoded,'base64').toString('utf8');
 const style=child.match(/<style>([\s\S]*?)<\/style>/)[1];
 const focus='#game:focus-visible {\n  outline: 3px solid #ffe2ab;\n  outline-offset: -3px;\n}\n';
 a.equal(style.split(focus).length,2,'one Japan canvas focus rule');
 const priorStyle=style.replace(focus,'');
 const currentStyleToken=token(style), priorStyleToken=token(priorStyle);
 a.equal(policy(child).split(currentStyleToken).length,2,'child style CSP digest occurs once');
 a.equal(policy(html).split(currentStyleToken).length,2,'outer style CSP digest occurs once');
 a.equal(policy(html).split(token(embedded[1])).length,2,'outer script CSP digest occurs once');
 const priorChild=child.replace(style,()=>priorStyle).replace(currentStyleToken,()=>priorStyleToken);
 const priorScript=embedded[1].replace(encoded,()=>Buffer.from(priorChild).toString('base64'));
 const prior=html.replace(embedded[0],()=>embedded[0].replace(embedded[1],()=>priorScript))
  .replace(token(embedded[1]),()=>token(priorScript)).replace(currentStyleToken,()=>priorStyleToken);
 return assertD25Intro(prior,player,previous);
}

const D30_GAME='c4bd3e4165752badf94f334b5564769a0323e26415336691fa24d8ea28027cc7';
const D30_ARRIVAL='c5a1e3b504b46dfc03289355870bcc57c55bbd2fd1eb49395ac95fb1bbddd20f';
function atD27(file){
 return cp.execFileSync('git',['show','02324cbb2e97b30a4bfa249f1e367a2a2b2439fb:'+file],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
}
function assertD30Arrival(html,player,previous){
 a.equal(sha(html),D30_GAME,'exact independent D30 game SHA');
 const baseline=atD27(game), live=runtime(html), prior=runtime(baseline);
 let restored=live;
 for(const fragment of ['30-audio.js','31-cinematics-and-events.js']){
  const path='language-skills-hub/authoring/christmas-quest/runtime/'+fragment;
  const source=read(path);
  a.equal(restored.split(source).length,2,'one exact modified fragment '+path);
  restored=restored.replace(source,()=>atD27(path));
 }
 a.equal(restored,prior,'D30 changes only the two cinematic runtime fragments');
 const cssPath='language-skills-hub/authoring/christmas-quest/styles/main.css',css=read(cssPath),oldCss=atD27(cssPath);
 const restoredHtml=html.replace(live,()=>prior).replace(token(live),()=>token(prior))
  .replace(css,()=>oldCss).replace(token(css),()=>token(oldCss));
 a.equal(restoredHtml,baseline,'D30 also changes the scoped video style and associated CSP hashes');
 return assertD26Focus(baseline,player,previous);
}

const clashRelease=require('../../tools/lsh-clash-release.cjs');
const AUTO_GAME='a512146278da593d33dd2e2ecacbb372f1122c04f271eff05ea577776bc2b6b3';
function liveVersion(r9Version){return clashRelease.islandAutoVersion(currentVersion(r9Version));}
function assertIslandAuto(html,player,previous){
 const source='language-skills-hub/authoring/christmas-quest/runtime/14a-cinematic-presentation.js';
 const historical=file=>cp.execFileSync('git',['show','e826e2e69bed597f2a22f4971047d115f185882d:'+file],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const baseline=historical(game),live=runtime(html),currentSource=read(source);
 a.equal(live.split(currentSource).length,2,'one exact modified Auto fragment');
 a.equal(policy(html).split(token(live)).length,2,'live game CSP digest occurs once');
 const restored=html.replace(live,()=>live.replace(currentSource,()=>historical(source))).replace(token(live),()=>token(runtime(baseline)));
 a.equal(restored,baseline,'only the Island presentation controller and CSP digest differ');
 return assertD30Arrival(restored,player,previous);
}
function assertLive(){
 const html=read(game),v=read(version);
 const d05=D05_IDS.some(k=>Object.hasOwn(intro.files,k)||Object.hasOwn(intro.sha256,k));
 const d15=Object.hasOwn(intro.files,'auroraI01')||Object.hasOwn(intro.sha256,'auroraI01');
 if(d15){
  a.ok(d05,'D27 requires D05 media pins');
  a.equal(intro.files.auroraI01,'language-skills-hub/konverzace/christmas-quest/audio/I01_zvonek.mp3');
  a.equal(intro.sha256.auroraI01,D27_I01_SHA);
  a.equal(sha(fs.readFileSync(path.join(root,intro.files.auroraI01))),D27_I01_SHA);
  a.ok(intro.publicPaths.includes(intro.files.auroraI01));
  a.equal(sha(html),AUTO_GAME,'Island Auto cannot downgrade or repin the runtime');
  const removed='language-skills-hub/konverzace/christmas-quest/atlas-jingle-v1.mp3';
  const arrival=intro.files.atlasArrival;
  a.ok(!intro.publicPaths.includes(removed)&&!fs.existsSync(path.join(root,removed)),'the stand-alone jingle is absent');
  a.equal(arrival,'language-skills-hub/konverzace/christmas-quest/atlas-arrival-v1.mp4');
  a.ok(intro.publicPaths.includes(arrival));
  a.equal(intro.sha256.atlasArrival,D30_ARRIVAL);
  a.equal(sha(fs.readFileSync(path.join(root,arrival))),D30_ARRIVAL);
  const webm=intro.files.atlasArrivalWebm;
  a.equal(webm,arrival.replace(/mp4$/,'webm'));
  a.ok(intro.publicPaths.includes(webm));
  a.equal(intro.sha256.atlasArrivalWebm,'e7743badf07b6cd5dfa70afb9438b13883fac3f5a7a6018cf525deed8310b68c');
  a.equal(sha(fs.readFileSync(path.join(root,webm))),intro.sha256.atlasArrivalWebm);
  a.doesNotMatch(html,/atlas-jingle-v1\.mp3/);
 }else{
  a.ok(![D25_GAME,D26_GAME,D30_GAME,AUTO_GAME].includes(sha(html)),'D25/D26 require exact I01 media pins');
 }
 if(sha(html)===FORWARD){a.ok(!d05,'D05 cannot downgrade to R9');return assertPair(html,v);}
 const pinned=(p)=>cp.execFileSync('git',['show',intro.historicalCommit+':'+p],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const previous=pinned(game),previousVersion=pinned(version);
 assertPair(previous,previousVersion);
 a.equal(sha(html),intro.sha256.game,'exact CQ intro successor');
 a.equal(v,liveVersion(previousVersion),'exact Island Auto plus CL clash');
 clashRelease.assertIslandAutoLive(currentVersion(previousVersion));
 if(d05){for(const id of D05_IDS){a.ok(Object.hasOwn(intro.files,id)&&Object.hasOwn(intro.sha256,id),'complete D05 media pins '+id)}if(d15)assertIslandAuto(html,read(intro.files.player),previous);else if(sha(html)===D11_GAME)assertPilot(html,previous);else assertD05Children(html,previous);}
 else {a.notEqual(sha(html),D05_GAME,'D05 requires exact media pins');a.deepEqual(childDigests(html),childDigests(previous),'all destination documents byte-identical');}
 for(const m of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(policy(html).includes(token(m[1])),'exact current CSP inline digest');
 return true;
}
module.exports={liveVersion,BASE,OLD,FORWARD,FORWARD_BLOB,CHILD,VERSION,sha,blob,token,runtime,policy,historicalGame,historicalVersion,successorVersion,currentVersion,assertPair,assertLive,assertD05Children,assertPilot,d05Game,assertD15,d11Game,d15Game,assertD16Vocabulary,d16Game,assertD17Atlas,d17Game,assertD18Mexico,d18Game,assertD19Spain,d19Game,assertD20Philippines,d20Game,assertD21Colombia,d21Game,assertD22Japan,d22Game,assertD23Australia,d23Game,assertD24Ethiopia,atD24,assertD25Intro,assertD26Focus,atD27};
