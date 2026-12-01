'use strict';
// Exact certified R3 -> R4. Only explicit text/data modifications; no deployment.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const {build:buildR3,ROOT,REL}=require('../cq-r3/R3_build_candidate.cjs');
const D=require('./R4_text.cjs');
const R3_SHA='c166bde8d7a61c6e28c6a6c4b28762bb50dfc11f21a1c454d26d65535d28bbff',CHILD_SHA='8761ce6eec33f1718b5c163ca8ebce88fa2e2b9392754f31f146a8b4d6c69b35';
const hash=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc),token=v=>"'sha256-"+hash(v,'base64')+"'";
const script=/<script>([\s\S]*?)<\/script>/,runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/;
function once(s,from,to){a.equal(s.split(from).length,2,'R4 unique anchor '+from.slice(0,100));return s.replace(from,()=>to)}
function patcher(s){const original=s,edits=[];return {edit(from,to,label){s=once(s,from,to);edits.push({from,to,label})},get value(){return s},proof(){let v=s;for(const e of edits.slice().reverse())v=once(v,e.to,e.from);a.equal(v,original);return edits.map(e=>({label:e.label,oldBytes:Buffer.byteLength(e.from),newBytes:Buffer.byteLength(e.to)}))}}}
const languages=['en','es','de','fr'],bandLevel={low:0,mid:2,high:4};
function transformChild(original){
 a.equal(hash(original),CHILD_SHA,'certified R3 child');
 const before=original.match(script)[1],p=patcher(before);
 const match=before.match(/^const ET4_BANK=(\{[^\n]*\}),ET4_UI=(\{[^\n]*\});$/m);
 a.ok(match,'language bank anchor');
 const bank=JSON.parse(match[1]),ui=JSON.parse(match[2]),oldBank=JSON.parse(match[1]),oldUI=JSON.parse(match[2]);
 a.equal(JSON.stringify(bank),match[1]);a.equal(JSON.stringify(ui),match[2]);
 let facts=0,pairs=0,labels=0;
 for(const lang of languages){
  a.deepEqual(Object.keys(bank.variants[lang]),D.levels);
  for(const [idx,level] of D.levels.entries()){
   const v=bank.variants[lang][level];a.ok(v.culture[0].includes('Genna'));
   v.culture[0]=D.facts[lang][idx];facts++;
   if(D.pairBank[lang]?.[level]){v.pair=D.pairBank[lang][level];pairs++}
  }
 }
 const b2=bank.variants.de.B2.clues[0];
 a.match(b2,/weist dir den Ausgang/);bank.variants.de.B2.clues[0]=once(b2,'weist dir den Ausgang','weist dir den Weg nach draußen');
 for(const [lang,entries] of Object.entries(D.ui)){
  for(const [key,value] of Object.entries(entries)){
   if(!['CHAPTER 08','Christmas Quest · Ethiopia'].includes(key))a.ok(Object.hasOwn(ui[lang],key),lang+' '+key);
   ui[lang][key]=value;labels++;
  }
 }
 bank.sources.push(...D.sources);
 // Structural proof: restore only the explicitly changed data fields.
 const recovered=JSON.parse(JSON.stringify(bank));recovered.sources=oldBank.sources;
 for(const lang of languages)for(const level of D.levels){
  recovered.variants[lang][level].culture[0]=oldBank.variants[lang][level].culture[0];
  if(D.pairBank[lang]?.[level])recovered.variants[lang][level].pair=oldBank.variants[lang][level].pair;
 }
 recovered.variants.de.B2.clues[0]=oldBank.variants.de.B2.clues[0];a.deepEqual(recovered,oldBank);
 const recoveredUI=JSON.parse(JSON.stringify(ui));
 for(const [lang,entries] of Object.entries(D.ui))for(const key of Object.keys(entries))if(Object.hasOwn(oldUI[lang],key))recoveredUI[lang][key]=oldUI[lang][key];else delete recoveredUI[lang][key];
 a.deepEqual(recoveredUI,oldUI);
 p.edit(match[0],'const ET4_BANK='+JSON.stringify(bank)+',ET4_UI='+JSON.stringify(ui)+';','localized culture, role terminology, UI and sources');
 for(const [lang,[old,next]] of Object.entries(D.pairEdits))p.edit(old,next,'R2 shared pair language '+lang);
 p.edit("+'Christmas Quest · Ethiopia'+'</p>'","+T4('Christmas Quest · Ethiopia')+'</p>'",'arrival footer');
 p.edit("earned?w(8):'Christmas Quest · Ethiopia'","earned?w(8):T4('Christmas Quest · Ethiopia')",'localized footer');
 p.edit("T4('The Lost Calendar')+' — ET4'","T4('The Lost Calendar')+' — v0.12.0'","child title");
 const cfg=before.match(/^const LEVELS=(.*);$/m),oldLevels=JSON.parse(cfg[1]),nextLevels=JSON.parse(cfg[1]);
 nextLevels[0].culture=D.facts.en[2];const proofLevels=JSON.parse(JSON.stringify(nextLevels));proofLevels[0].culture=oldLevels[0].culture;a.deepEqual(proofLevels,oldLevels,'map/mechanics unchanged');
 p.edit(cfg[0],'const LEVELS='+JSON.stringify(nextLevels)+';','legacy culture metadata only');
 const newScript=p.value,changes=p.proof();new vm.Script(newScript,{filename:'R4-child.js'});
 let child=once(original,before,newScript);child=once(child,token(before),token(newScript));
 child=once(child,'<title>Christmas Quest · The Lost Calendar ET2.0</title>','<title>Christmas Quest · The Lost Calendar v0.12.0</title>');
 return {child,oldScript:before,newScript,bank,ui,changes,facts,pairs,labels};
}
function transformJournal(oldRT){
 const m=oldRT.match(/window\.CQ_CONTENT\.registerJournal\("ET",(\{[^\n]*\})\);/);
 a.ok(m,'ET journal anchor');const previous=JSON.parse(m[1]),journal=JSON.parse(m[1]);
 a.deepEqual(Object.keys(journal),languages);
 let facts=0,vocab=0;
 for(const lang of languages){
  const j=journal[lang];a.equal(j.vocab.length,6);
  for(const [band,idx] of Object.entries(bandLevel)){j.bands[band].etFact0=D.facts[lang][idx];facts++}
  j.sources+='; '+D.sources[0].url;
  if(D.vocab[lang]){j.vocab[5]=D.vocab[lang];vocab++}
 }
 const recovered=JSON.parse(JSON.stringify(journal));
 for(const lang of languages){for(const band of Object.keys(bandLevel))recovered[lang].bands[band].etFact0=previous[lang].bands[band].etFact0;recovered[lang].sources=previous[lang].sources;recovered[lang].vocab[5]=previous[lang].vocab[5]}
 a.deepEqual(recovered,previous);
 return {old:m[0],next:'window.CQ_CONTENT.registerJournal("ET",'+JSON.stringify(journal)+');',journal,facts,vocab};
}
function buildText(bytes){
 const r3=buildR3(bytes);a.equal(hash(r3.html),R3_SHA,'exact certified R3 required');
 const before=r3.html,oldRT=before.match(runtime)[1],payload=oldRT.match(/window.CQ_ET_DOCUMENT="([^"]+)";/)[1];
 a.equal(Buffer.from(payload,'base64').toString('utf8'),r3.child);
 const t=transformChild(r3.child),j=transformJournal(oldRT),p=patcher(oldRT);
 p.edit(payload,Buffer.from(t.child,'utf8').toString('base64'),'ET child');
 p.edit(j.old,j.next,'ET journal and vocabulary');
 for(const [lang,[from,to]] of Object.entries(D.pairEdits))p.edit(from,to,'shared core pair wording '+lang);
 const rt=p.value,parentChanges=p.proof();new vm.Script(rt,{filename:'R4-parent.js'});
 const h=patcher(before);
 h.edit(oldRT,rt,'parent runtime');h.edit(token(oldRT),token(rt),'parent CSP');h.edit(token(t.oldScript),token(t.newScript),'child CSP');
 h.edit('LSH · CQ-E4.CO.6 / 0.8.1 · REVIEW','LSH · Christmas Quest · v0.12.0 · DEV','shell version footer');
 const html=h.value;h.proof();
 const p0=html.match(policy)[1],cp=t.child.match(policy)[1];
 for(const item of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(p0.includes(token(item[1])),'parent inline CSP');
 for(const item of t.child.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){a.ok(p0.includes(token(item[1])),'inherited CSP');a.ok(cp.includes(token(item[1])),'child CSP')}
 for(const q of [p0,cp]){a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/)}
 const payloads=s=>Object.fromEntries([...s.matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],hash(m[2])]));
 const old=payloads(oldRT),now=payloads(rt);
 for(const k of Object.keys(old))if(k!=='CQ_ET_DOCUMENT')a.equal(now[k],old[k],k+' unchanged');
 a.equal(t.child.match(/<style>([\s\S]*?)<\/style>/)[1],r3.child.match(/<style>([\s\S]*?)<\/style>/)[1],'R3 styles unchanged');
 a.match(rt,/f\.setAttribute\('sandbox','allow-scripts'\);f\.setAttribute\('allow','fullscreen \*'\);f\.setAttribute\('allowfullscreen',''\)/);
 a.match(html,/data-cq-access="locked"/);
 return {html,child:t.child,bank:t.bank,ui:t.ui,journal:j.journal,report:{scope:'CQ-R4 language-only candidate, no deployment',r3Sha:R3_SHA,candidateSha:hash(html),childSha:hash(t.child),culturalTexts:t.facts,passportFacts:j.facts,vocab:j.vocab,legacyPairs:t.pairs,uiLabels:t.labels,sharedPairLabels:Object.keys(D.pairEdits).length,oldPayloads:old,newPayloads:now,childChanges:t.changes,parentChanges}};
}
// R4-B02 modifies only the parent stylesheet and its existing CSP hash.
// Keep the exact previously tested R4 text candidate and child unchanged.
const TEXT_SHA='6161d1413cedc177c0a0bcc41915a21ef311e0c55d7eff5257b4661419c7d461';
const TEXT_CHILD_SHA='efdc05e0bc60cf78fbce85f26da3df623abfaa11a95dcf3470ddfb951ba6b77c';
const BASE_STYLE_SHA='ce3c9a44e0e02dc1326dbb24762376662508b2efa656cacac6bec1971f8e12bf';
function build(bytes){
 const t=buildText(bytes),baseline=t.html;
 a.equal(hash(baseline),TEXT_SHA,'exact tested R4 text candidate');
 a.equal(hash(t.child),TEXT_CHILD_SHA,'unchanged R4 Ethiopia child');
 const style=/<style>([\s\S]*?)<\/style>/,oldCSS=baseline.match(style)[1];
 a.equal(hash(oldCSS),BASE_STYLE_SHA,'exact parent stylesheet');
 const delta=fs.readFileSync(path.join(__dirname,'R4_passport.css'),'utf8'),newCSS=oldCSS+'\n'+delta;
 const h=patcher(baseline);h.edit(oldCSS,newCSS,'R4-B02 bounded parent passport/vocabulary layout');h.edit(token(oldCSS),token(newCSS),'exact parent stylesheet CSP hash');
 const html=h.value,layoutChanges=h.proof();
 a.equal(html.match(runtime)[1],baseline.match(runtime)[1],'byte-identical parent runtime');
 a.equal(html.match(style)[1],newCSS);
 const p=html.match(policy)[1];
 for(const item of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(p.includes(token(item[1])),'parent inline CSP');
 for(const item of t.child.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(p.includes(token(item[1])),'inherited CSP');
 a.match(p,/connect-src 'none'/);a.doesNotMatch(p,/unsafe-inline|unsafe-eval/);
 a.match(html,/data-cq-access="locked"/);
 return {...t,html,baseline,report:{...t.report,scope:'CQ-R4 language and parent passport layout candidate; no deployment',textBaseSha:TEXT_SHA,candidateSha:hash(html),parentRuntimeSha:hash(html.match(runtime)[1]),oldParentStyleSha:BASE_STYLE_SHA,newParentStyleSha:hash(newCSS),layoutChanges}};
}
if(require.main===module){
 const input=fs.readFileSync(path.join(ROOT,REL));const result=build(input),out=path.join(ROOT,'cq-r4-evidence');
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'candidate.html'),result.html);fs.writeFileSync(path.join(out,'child.html'),result.child);fs.writeFileSync(path.join(out,'build-report.json'),JSON.stringify(result.report,null,2));console.log('R4_BUILD '+JSON.stringify(result.report));
}
module.exports={build,buildText,R3_SHA,TEXT_SHA,ROOT,REL};
