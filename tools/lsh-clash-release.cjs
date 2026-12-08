'use strict';

// Exact, additive successor of the previously certified CQ intro manifest.
// No CQ runtime, media, teacher changelog or Asteroids pin is changed.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const baselineCommit='cd6f34c6289bd816902d7606d265ab8ee3d6e74b';
const files=Object.freeze({
 card:'language-skills-hub/konverzace/muzi-a-zeny/index.html',
 version:'language-skills-hub/version.json'
});
const prior=Object.freeze({
 card:'81c57a77f01b14c750394a32518c79d1f73facd3a602434cfdba7f3a5f8ae438',
 version:'36e63cab3d3e5cf7ce32301f816ae0e4a297afa5e05e17da9c76c44ead03611a'
});
const sha256=Object.freeze({
 card:'f3713033d185beb9f8292dc47d239bac3fff86c885a9b052b0ab16a4840dca36',
 version:'f8e45705e7f8699fd6f4776244c5fa6d4686c21e26274deae764a7bc0131b5ca'
});
const oldCsp='sha256-8P4XsC7jfh7CAbrtpy5b6LWBxruCYFb0Vd7yb7Cj1hw=',newCsp='sha256-wiM7e4qtDCFLVb86iJwWlhHnFgRBzmkdAHY/cTL33Rk=';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const at=p=>cp.execFileSync('git',['show',baselineCommit+':'+p],{cwd:root,encoding:'utf8',maxBuffer:4000000});
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function once(src,before,after){
 a.equal(src.split(before).length,2,'CL clash: unique source token');
 return src.replace(before,after);
}
function cspHash(html){
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 a.equal(scripts.length,1,'CL clash: exactly one inline script');
 return 'sha256-'+crypto.createHash('sha256').update(scripts[0][1],'utf8').digest('base64');
}
function expectedCard(old){
 a.equal(sha(old),prior.card,'CL clash: immutable card baseline');
 a.equal(cspHash(old),oldCsp);
 const next=once(once(once(old,'"clash":"střetávat se"','"clash":"být v rozporu; rozcházet se"'),'"clashes":"střetává se"','"clashes":"je v rozporu; rozchází se"'),oldCsp,newCsp);
 a.equal(cspHash(next),newCsp);
 a.equal(sha(next),sha256.card,'CL clash: exact certified card');
 return next;
}
function successorVersion(old){
 a.equal(sha(old),prior.version,'CL clash: immutable CQ intro manifest');
 a.equal(JSON.parse(old).contentHashes['cl-muzi-a-zeny'],prior.card);
 const next=once(old,prior.card,sha256.card);
 a.equal(JSON.parse(next).contentHashes['cl-muzi-a-zeny'],sha256.card);
 a.equal(sha(next),sha256.version,'CL clash: exact one-hash manifest successor');
 return next;
}
function baselinePair(){return {card:at(files.card),version:at(files.version)};}
function assertPair(card,version,baseline){
 a.equal(sha(card),sha256.card,'CL clash: exact card SHA');
 a.equal(sha(version),sha256.version,'CL clash: exact manifest SHA');
 a.equal(card,expectedCard(baseline.card),'CL clash: exact two glossary edits and CSP digest');
 a.equal(version,successorVersion(baseline.version),'CL clash: exact manifest successor');
 return true;
}
function assertLive(){return assertPair(read(files.card),read(files.version),baselinePair());}

// D30 and the published glossary each change one distinct catalogue hash.
const d30ManifestSha='f42746afc2239b7fa56134e1211baf6857d43b1d69deeb32281f22035de38275';
const combinedVersionSha='0d5c157eac71c2aa463b22e7fb8d63f7b9f4662ea324e053b284e7a424521191';
function d30Version(cqVersion){
 a.equal(sha(cqVersion),d30ManifestSha,'immutable D30 manifest');
 const merged=once(cqVersion,prior.card,sha256.card);
 a.equal(sha(merged),combinedVersionSha,'exact D30 and CL clash manifest');
 return merged;
}
function assertD30Live(cqVersion){
 const baseline=baselinePair();
 a.equal(read(files.card),expectedCard(baseline.card),'CL clash: exact certified card');
 a.equal(read(files.version),d30Version(cqVersion),'exact D30 and CL clash manifest bytes');
 return true;
}
const islandAutoOriginalVersionSha='2d09ad49fd5ffb5a8e3f797af22c54042b5fd94008082d432fc191282acf3561';
const islandAutoVersionSha='675a9dc6881d426cb59ee463bdd0a82f2352fdb36d5d91b3fd0f04bfbdb85a6e';
function islandAutoVersion(cqVersion){
 const result=once(d30Version(cqVersion),'c4bd3e4165752badf94f334b5564769a0323e26415336691fa24d8ea28027cc7','ce9d23f41907e857d3a26980026be7ed0237260f81186b2e723779f7b6c56f8b');
 a.equal(sha(result),islandAutoOriginalVersionSha,'exact original Island Auto and CL clash manifest');
 const warmup=once(result,'ce9d23f41907e857d3a26980026be7ed0237260f81186b2e723779f7b6c56f8b','a512146278da593d33dd2e2ecacbb372f1122c04f271eff05ea577776bc2b6b3');
 a.equal(sha(warmup),islandAutoVersionSha,'exact Island Auto warm-up and CL clash manifest');
 return warmup;
}
function assertIslandAutoLive(cqVersion){
 a.equal(read(files.card),expectedCard(at(files.card)),'CL clash: exact certified card');
 a.equal(read(files.version),islandAutoVersion(cqVersion),'exact Island Auto and CL clash manifest bytes');
 return true;
}
module.exports={islandAutoVersion,assertIslandAutoLive,islandAutoVersionSha,d30Version,assertD30Live,combinedVersionSha,files,prior,sha256,baselineCommit,baselinePair,expectedCard,successorVersion,assertPair,assertLive};
