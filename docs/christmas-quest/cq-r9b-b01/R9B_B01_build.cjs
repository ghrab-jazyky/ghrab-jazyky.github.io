'use strict';
// Exact R9-B2 B01 CSS-only delta from immutable successful build artifact.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const BEFORE='59974cf2d36c499494974b619ff1ce1e13e1096b783e7632c45988121cb5b2f2',FALLBACK='aeb93db3b37305b61bc938dadab68f21dd008c090d23446c27092eb8c7c38f26',OLD_CHILD='e01c8c202dacb5b1c86eee54f2e39725d9dd09c3d4a94674d87d63728c02095e',AFTER='acd5e7ecb0ffab3a679c82232036b1fb118bd4fef42c09b131cf7308976fa297',NEW_FALLBACK='d5fd3cf41291304ee558ca632a2be0cfeba056a94a52b2fe6d09891b38de326c',NEW_CHILD='4462323842a8d89a332d46bd9c45da3c11b9903ac4944058f05df40d16302ea4',CORE='2c1d006615a8bd8224223d5fee3ea389e517a5eda78b05a146d6086b929792ff';
const hash=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc),token=v=>"'sha256-"+hash(v,'base64')+"'";
const script=/<script>([\s\S]*?)<\/script>/,style=/<style>([\s\S]*?)<\/style>/,runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/,payload=/window\.CQ_ET_DOCUMENT="([^"]+)";/;
function once(s,from,to){a.equal(s.split(from).length,2,'B01 unique anchor '+from.slice(0,100));return s.replace(from,()=>to)}
function transform(html,expected,nextPin){
 a.equal(hash(html),expected);const oldRt=html.match(runtime)[1],b64=oldRt.match(payload)[1],child=Buffer.from(b64,'base64').toString('utf8');a.equal(hash(child),OLD_CHILD);
 const oldCss=child.match(style)[1],newCss=oldCss+'\n'+fs.readFileSync(path.join(__dirname,'R9B_B01_layout.css'),'utf8').trimEnd()+'\n';
 const nextChild=once(once(child,oldCss,newCss),token(oldCss),token(newCss));
 a.equal(once(once(nextChild,token(newCss),token(oldCss)),newCss,oldCss),child,'exact reverse CSS and hash only');a.equal(hash(nextChild),NEW_CHILD);
 a.equal(nextChild.match(script)[1],child.match(script)[1],'all child JavaScript exactly unchanged');
 const nextB64=Buffer.from(nextChild,'utf8').toString('base64'),rt=once(oldRt,b64,nextB64);new vm.Script(rt);new vm.Script(nextChild.match(script)[1]);
 const result=once(once(once(html,oldRt,rt),token(oldRt),token(rt)),token(oldCss),token(newCss));
 a.equal(once(once(once(result,token(newCss),token(oldCss)),token(rt),token(oldRt)),rt,oldRt),html,'parent changes only embedded child and CSP');a.equal(hash(result),nextPin);
 for(const [doc,q] of [[result,result.match(policy)[1]],[nextChild,nextChild.match(policy)[1]],[nextChild,result.match(policy)[1]]]){
  for(const m of doc.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(m[1])),'exact inline CSP');
  a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/);
 }
 a.match(result,/data-cq-access="locked"/);
 return {html:result,child:nextChild,report:{baseSha:expected,candidateSha:nextPin,oldChildSha:OLD_CHILD,childSha:NEW_CHILD,coreSha:CORE,exactReverse:true,scriptUnchanged:true,runtimeCsp:token(rt),styleCsp:token(newCss)}};
}
function build(f,r){
 const v=transform(f,BEFORE,AFTER),b=transform(r,FALLBACK,NEW_FALLBACK);a.equal(v.child,b.child);
 a.equal(hash(fs.readFileSync(path.join(__dirname,'../cq-r9b/R9B_core.cjs'),'utf8').trimEnd()),CORE);
 return {...v,rollback:b.html,report:{scope:'R9-B2-B01 CSS-only layout repair; no deploy',...v.report,rollback:b.report}};
}
if(require.main===module){
 const [f,r,out]=process.argv.slice(2);a.ok(f&&r&&out);const t=build(fs.readFileSync(f,'utf8'),fs.readFileSync(r,'utf8'));
 fs.mkdirSync(out,{recursive:true});
 for(const [name,v] of [['candidate.html',t.html],['rollback.html',t.rollback],['child.html',t.child],['build-report.json',JSON.stringify(t.report,null,2)+'\n']])fs.writeFileSync(path.join(out,name),v);
 console.log('R9B_B01_BUILD '+JSON.stringify(t.report));
}
module.exports={build,transform,BEFORE,AFTER,FALLBACK,NEW_FALLBACK,NEW_CHILD,CORE};
