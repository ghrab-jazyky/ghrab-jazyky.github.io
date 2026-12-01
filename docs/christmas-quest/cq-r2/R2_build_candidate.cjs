'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const {build:buildR1,ROOT,REL}=require('../cq-r1/R1_build_candidate.cjs');
const {transform}=require('./R2_child_transform.cjs');
const R1_SHA='58c7a661177866cf813c529b0fb8db55bfc085148dbe7de65b79106df48c5ba5';
const ET6_CHILD_SHA='ca4914e9c479e49dc30f439a97dee68f6f010a5ef43422d950e9b72d2e2fcfc6';
const digest=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc);
const token=v=>"'sha256-"+digest(v,'base64')+"'";
const script=/<script>([\s\S]*?)<\/script>/,runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/;
const core=fs.readFileSync(path.join(__dirname,'R2_core.cjs'),'utf8').trimEnd();
const oldRules=fs.readFileSync(path.join(__dirname,'../ethiopia-et5/ET5_rules.cjs'),'utf8').trimEnd();
function once(s,a0,b){a.equal(s.split(a0).length,2,'R2 unique anchor '+a0.slice(0,80));return s.replace(a0,()=>b)}
function build(bytes){
 const r1=buildR1(bytes);a.equal(digest(r1),R1_SHA,'exact certified R1 required');
 const before=r1.toString('utf8'),oldRT=before.match(runtime)[1],payload=oldRT.match(/window.CQ_ET_DOCUMENT="([^"]+)";/)[1];
 const oldChild=Buffer.from(payload,'base64').toString('utf8');a.equal(digest(oldChild),ET6_CHILD_SHA,'exact ET6 child');
 const oldScript=oldChild.match(script)[1],newScript=transform(oldScript,core);
 new vm.Script(newScript,{filename:'R2-child.js'});
 let child=once(oldChild,oldScript,newScript);child=once(child,token(oldScript),token(newScript));
 const newPayload=Buffer.from(child,'utf8').toString('base64');
 const newRules=core+'\nwindow.CQ_ET_RULES=window.CQ_ET_R2.rules;';
 let rt=once(oldRT,oldRules,newRules);rt=once(rt,payload,newPayload);
 new vm.Script(rt,{filename:'R2-parent.js'});
 let html=once(before,oldRT,rt);html=once(html,token(oldRT),token(rt));html=once(html,token(oldScript),token(newScript));
 let back=once(html,rt,oldRT);back=once(back,token(rt),token(oldRT));back=once(back,token(newScript),token(oldScript));a.equal(back,before);
 const p=html.match(policy)[1],cp=child.match(policy)[1];
 for(const item of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(p.includes(token(item[1])),'parent inline CSP');
 for(const item of child.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){a.ok(p.includes(token(item[1])),'inherited CSP');a.ok(cp.includes(token(item[1])),'child CSP')}
 for(const q of [p,cp]){a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/)}
 const payloads=t=>Object.fromEntries([...t.matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],digest(m[2])]));
 const prior=payloads(oldRT),next=payloads(rt);
 for(const k of Object.keys(prior))if(k!=='CQ_ET_DOCUMENT')a.equal(next[k],prior[k],'historical payload identity '+k);
 a.notEqual(next.CQ_ET_DOCUMENT,prior.CQ_ET_DOCUMENT);
 return {html,child,report:{scope:'CQ-R2.2 isolated integrated candidate, no deployment',r1Sha:R1_SHA,candidateSha:digest(html),childSha:digest(child),oldChildSha:ET6_CHILD_SHA,historicalPayloads:prior,newPayloads:next}};
}
if(require.main===module){
 const input=fs.readFileSync(path.join(ROOT,REL));const result=build(input),out=path.join(ROOT,'cq-r2-evidence');
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'candidate.html'),result.html);fs.writeFileSync(path.join(out,'child.html'),result.child);fs.writeFileSync(path.join(out,'build-report.json'),JSON.stringify(result.report,null,2));console.log('R2_BUILD '+JSON.stringify(result.report));
}
module.exports={build,R1_SHA,ROOT,REL};
