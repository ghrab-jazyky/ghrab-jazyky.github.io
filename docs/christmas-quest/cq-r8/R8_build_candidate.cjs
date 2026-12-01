'use strict';
// Exact CQ-R8-F01 feedback-only change. Both protected R6 variants share it.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const {build:prior,ROOT,REL}=require('../cq-r6/R6_build_candidate.cjs');
const BEFORE='63fb85a001f90259aa1a92027edde512f42950dc969c1645a96cf8a5667cfd00',AFTER='e9828d143b57fe2f5069d513a21a566b53250d83a6313199636e99e60dbec31e',OLD_CHILD='efdc05e0bc60cf78fbce85f26da3df623abfaa11a95dcf3470ddfb951ba6b77c',NEW_CHILD='0c87abb7414ab63a8b2c8d3bedfe99ef0fcbd6db9eae6cd45fabf54e72dd183f',OLD_FALLBACK='a69b31257dec5732be6ac769c5978a7a365b3a1e0e35f7173716e3ec17f99a4b',NEW_FALLBACK='e9918df82bc75cbcb1d54acbc49fb0df1c401b8619835b1cf72bdc6e6e56d850';
const hash=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc),token=v=>"'sha256-"+hash(v,'base64')+"'";
const script=/<script>([\s\S]*?)<\/script>/,runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/,payload=/window\.CQ_ET_DOCUMENT="([^"]+)";/;
function once(s,from,to){a.equal(s.split(from).length,2,'R8 unique anchor '+from.slice(0,100));return s.replace(from,()=>to)}
function editFire(s){
 const m=s.match(/^function fire\(\)\{[^\n]*\}/m);a.ok(m);
 let n=once(m[0],'let n=0;','let n=0,opened=0;');
 n=once(n,"g[q.y][q.x]='.';","g[q.y][q.x]='.';opened++;");
 n=once(n,"say(n?n+' mist '+(n===1?'seal':'seals')+' dispelled.':'Light fades.')","say(opened?opened+' mist '+(opened===1?'seal':'seals')+' dispelled.':'Light fades.')");
 a.equal(once(once(once(n,"say(opened?opened+' mist '+(opened===1?'seal':'seals')+' dispelled.':'Light fades.')","say(n?n+' mist '+(n===1?'seal':'seals')+' dispelled.':'Light fades.')"),"g[q.y][q.x]='.';opened++;","g[q.y][q.x]='.';"),'let n=0,opened=0;','let n=0;'),m[0]);
 return {old:m[0],next:n};
}
function transform(html,expected,nextPin){
 a.equal(hash(html),expected);
 const rt=html.match(runtime)[1],b64=rt.match(payload)[1],child=Buffer.from(b64,'base64').toString('utf8');
 a.equal(hash(child),OLD_CHILD);
 const oldScript=child.match(script)[1],fire=editFire(oldScript),newScript=once(oldScript,fire.old,fire.next);
 new vm.Script(newScript,{filename:'R8-child.js'});
 const nextChild=once(once(child,oldScript,newScript),token(oldScript),token(newScript));
 a.equal(hash(nextChild),NEW_CHILD);
 a.equal(once(once(nextChild,token(newScript),token(oldScript)),newScript,oldScript),child);
 const b64Next=Buffer.from(nextChild,'utf8').toString('base64'),nextRt=once(rt,b64,b64Next);
 new vm.Script(nextRt,{filename:'R8-parent.js'});
 const next=once(once(once(html,rt,nextRt),token(rt),token(nextRt)),token(oldScript),token(newScript));
 a.equal(once(once(once(next,token(newScript),token(oldScript)),token(nextRt),token(rt)),nextRt,rt),html,'reverse only ET child and exact CSP hashes');
 a.equal(hash(next),nextPin);
 for(const [doc,q] of [[next,next.match(policy)[1]],[nextChild,nextChild.match(policy)[1]],[nextChild,next.match(policy)[1]]]){
  for(const s of doc.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(s[1])),'exact inline hash');
  a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/);
 }
 a.match(next,/data-cq-access="locked"/);
 return {html:next,child:nextChild,oldChild:child,report:{baseSha:expected,candidateSha:nextPin,oldChildSha:OLD_CHILD,childSha:NEW_CHILD,runtimeCsp:token(nextRt),childCsp:token(newScript),exactReverse:true}};
}
function build(bytes){
 const t=prior(bytes),f=transform(t.html,BEFORE,AFTER),r=transform(t.rollback,OLD_FALLBACK,NEW_FALLBACK);
 a.equal(f.child,r.child);
 return {...f,rollback:r.html,report:{scope:'CQ-R8-F01 feedback only; no deploy',...f.report,rollback:r.report}};
}
if(require.main===module){
 const t=build(fs.readFileSync(path.join(ROOT,REL))),out=path.join(ROOT,'cq-r8-f01-evidence');
 fs.mkdirSync(out,{recursive:true});
 for(const [name,v] of [['candidate.html',t.html],['rollback.html',t.rollback],['child.html',t.child],['build-report.json',JSON.stringify(t.report,null,2)]])fs.writeFileSync(path.join(out,name),v);
 console.log('R8_BUILD '+JSON.stringify(t.report));
}
module.exports={build,transform,editFire,ROOT,REL,BEFORE,AFTER,OLD_FALLBACK,NEW_FALLBACK};
