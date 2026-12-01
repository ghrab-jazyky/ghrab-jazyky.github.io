'use strict';
// Exact R8-F01 successor of RA09/R7. Historical verifier and reference pins unchanged.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process');
const historical=require('./certify-ra09-integration.cjs');
const ROOT=path.resolve(__dirname,'../..'),MAIN='03520f1e8abd241b25eab46bf69af0972bb86edd',R7='e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e',ET8='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142';
const R7_BLOB='b81841075bda2e083fcb81aec5558a5a2be40e77',CATALOG_BLOB='9b439f16bfca804780dfb2bbe421bfc4ba1f5561',game='konverzace/christmas-quest/index.html';
const tuple={
  "language-skills-hub/konverzace/christmas-quest/index.html": [
    "55824cfbb6c39f189961b456a6500bb94c0a44ab",
    "b81841075bda2e083fcb81aec5558a5a2be40e77",
    "e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e",
    "overlay/language-skills-hub/konverzace/christmas-quest/index.html"
  ],
  "language-skills-hub/data/cards.json": [
    "7e221ad3f89848ae0e26945e5ab55191ac9b6d9d",
    "9b439f16bfca804780dfb2bbe421bfc4ba1f5561",
    "228d549c96a519f322aabb8ea233a2a45a27f7da3ce9faf93ccf8cc41965f8d4",
    "overlay/language-skills-hub/data/cards.json"
  ],
  "language-skills-hub/data/catalog-i18n.json": [
    "1f9a7efcb949f90d7ce21c520abf564cc2462208",
    "31a594495d48666e630b9c6e6d6cd90cf0c0ca97",
    "207aa2446197a8e3c1e1cbedfaf9ee588707cd1fdf4a56c8c1a83e78192e5ff4",
    "overlay/language-skills-hub/data/catalog-i18n.json"
  ],
  "language-skills-hub/version.json": [
    "cbe584a0cd8a01c678e26eded67d7d4fdc3b1d1f",
    "49627fe8f60a41f7215d9fc9da183f95be6e8528",
    "98bfb8eb23ab635bb4d8102a575d3a2e4e4f1c5eb9ff23e4a7d0264587dc6042",
    "overlay/language-skills-hub/version.json"
  ],
  "tools/build-lsh-pages-preview.cjs": [
    "63dcf0e5c6d9c72fad305d04abfc6cb499b70012",
    "e8ce368d1514d99f200da032e054a63242a0c5a2",
    "8e0e9ae7ff27481dd6d40fd7479ae11601e76f0a71f14efde651a2859e73b318",
    "proposed-tools/build-lsh-pages-preview.cjs"
  ]
};
const read=p=>fs.readFileSync(path.join(ROOT,p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const at=(ref,p)=>cp.execFileSync('git',['show',ref+':'+p],{cwd:ROOT,maxBuffer:40*1024*1024});
function reverseSummary(actual,prior){
 const x=JSON.parse(actual),y=JSON.parse(prior),nx=x.entries.find(e=>e.id==='cl-christmas-quest'),ny=y.entries.find(e=>e.id===nx?.id);
 a.ok(nx&&ny);a.notEqual(nx.summary,ny.summary);
 const n=JSON.stringify(nx.summary);a.equal(actual.split(n).length,2);
 const reversed=actual.replace(n,()=>JSON.stringify(ny.summary));
 a.equal(reversed,prior,'only one CQ catalog summary changed');
 nx.summary=ny.summary;a.deepEqual(x,y);return reversed;
}
function assertCurrentVersion(){
 const current=sha(read('language-skills-hub/'+game));
 if(current===ET8){historical.assertCombinedVersion();return ET8}
 a.equal(current,R7,'unknown CQ runtime cannot inherit RA09 certificate');
 for(const [p,[before,after,digest]] of Object.entries(tuple)){
  const b=read(p);a.equal(sha(b),digest,p+' exact successor SHA');a.equal(blob(b),after,p+' exact successor blob');
  a.equal(blob(at(MAIN,p)),before,p+' immutable baseline');
 }
 const version=read('language-skills-hub/version.json').toString('utf8'),prior=historical.combinedVersion();
 a.equal(version.split(R7).length,2);
 a.equal(version.replace(R7,ET8),prior,'original exact RA09 integrated version after reversing only CQ hash');
 a.equal(prior,at(MAIN,'language-skills-hub/version.json').toString('utf8'));
 reverseSummary(read('language-skills-hub/data/cards.json').toString('utf8'),at(MAIN,'language-skills-hub/data/cards.json').toString('utf8'));
 return R7;
}
function catalogForHistoricalComparison(){
 const current=assertCurrentVersion(),catalog=read('language-skills-hub/data/cards.json').toString('utf8');
 return current===R7?reverseSummary(catalog,at(MAIN,'language-skills-hub/data/cards.json').toString('utf8')):catalog;
}
function assertCurrentPayloads(){
 const current=assertCurrentVersion(),html=read('language-skills-hub/'+game).toString('utf8');
 const rt=html.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1];
 if(current===R7){
  const payloads=Object.fromEntries([...rt.matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],sha(m[2])]));
  a.deepEqual(payloads,{CQ_CO_DOCUMENT:'c39c3166ccf9a89e8dbb37cce2178e23a6f72387174078dcc74e573e02704524',CQ_JP_DOCUMENT:'25bab273b9eedf8e44b39dbba2120f09c2b823a34535240899f5987d12c212c6',CQ_AU_DOCUMENT:'e25a9729dc5cc6691db0d823fbd6c18dd91d088b10d34e984c9b61c9bf63d024',CQ_ET_DOCUMENT:'9d0028501630ef52727b9944ef79249e5f1b9d1948020b035206f3dfcfba31dc'});
  const child=Buffer.from(rt.match(/window\.CQ_ET_DOCUMENT="([^"]+)";/)[1],'base64');
  a.equal(sha(child),'0c87abb7414ab63a8b2c8d3bedfe99ef0fcbd6db9eae6cd45fabf54e72dd183f');
  const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  for(const s of [html,child.toString('utf8')])for(const m of s.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){
   const h="'sha256-"+crypto.createHash('sha256').update(m[1]).digest('base64')+"'";a.ok(policy.includes(h),'CSP pin missing');
  }
  a.match(policy,/connect-src 'none'/);a.doesNotMatch(policy,/unsafe-inline|unsafe-eval/);
  a.match(html,/data-cq-access="locked"/);a.match(rt,/KEY='lsh\.cq\.progress\.v3'/);
 }
 return current;
}
module.exports={ROOT,MAIN,R7,ET8,R7_BLOB,CATALOG_BLOB,tuple,assertCurrentVersion,catalogForHistoricalComparison,assertCurrentPayloads};
