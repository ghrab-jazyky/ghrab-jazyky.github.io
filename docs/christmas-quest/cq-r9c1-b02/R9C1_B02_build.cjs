'use strict';
// Exact successor of the C1 candidate and compatible rollback, not a publisher.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const FORWARD='a6c40c692a2a5dfa1bbed246abad48a89fa31d7f9fb72abb1c95088f74d2d702',ROLLBACK='a2200cbdf96ffb7c1e2979b2fcfbdd650abd2b309fb3865035392cd3fd4f9ea0',CHILD='8714c87178dfc37fbd43792ec3a18d0fc729de5dab3c44d61504fcbc64b3bc48';
const sha=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc),token=v=>"'sha256-"+sha(v,'base64')+"'";
const script=/<script>([\s\S]*?)<\/script>/,runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,payload=/window\.CQ_ET_DOCUMENT="([^"]+)";/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/;
const OLD="if(e.target.id==='r9Dossier'){if(k==='p'||k==='Escape'){e.preventDefault();pause()}return}";
const NEW="if(e.target.id==='r9Dossier'){if(k==='p'||k==='Escape'){e.preventDefault();pause();return}if(e.ctrlKey||e.altKey||e.metaKey)return;const panel=e.target,top=panel.scrollTop,page=Math.max(1,Math.floor(panel.clientHeight*0.9)),max=Math.max(0,panel.scrollHeight-panel.clientHeight);let next;switch(e.key){case 'ArrowDown':next=top+40;break;case 'ArrowUp':next=top-40;break;case 'PageDown':next=top+page;break;case 'PageUp':next=top-page;break;case 'Home':next=0;break;case 'End':next=max;break;case ' ':next=top+(e.shiftKey?-page:page);break;default:return}e.preventDefault();panel.scrollTo({top:Math.max(0,Math.min(max,next)),behavior:'instant'});return}";
function once(s,from,to){a.equal(s.split(from).length-1,1,'unique B02 anchor: '+from.slice(0,100));return s.replace(from,()=>to)}
function edit(s,edits){let v=s;for(const [x,y] of edits)v=once(v,x,y);let back=v;for(const [x,y] of edits.slice().reverse())back=once(back,y,x);a.equal(back,s,'byte-exact reverse');return v}
function extract(doc){const rt=doc.match(runtime)[1];return Buffer.from(rt.match(payload)[1],'base64').toString('utf8')}
function transform(doc,expected){
 a.equal(sha(doc),expected,'exact C1 input');
 const rt=doc.match(runtime)[1],b64=rt.match(payload)[1],child=extract(doc);a.equal(sha(child),CHILD);
 const oldScript=child.match(script)[1],nextScript=edit(oldScript,[[OLD,NEW]]);new vm.Script(nextScript);
 const nextChild=edit(child,[[oldScript,nextScript],[token(oldScript),token(nextScript)]]);
 const nextRt=edit(rt,[[b64,Buffer.from(nextChild,'utf8').toString('base64')]]);new vm.Script(nextRt);
 const result=edit(doc,[[rt,nextRt],[token(rt),token(nextRt)],[token(oldScript),token(nextScript)]]);
 a.equal(extract(result),nextChild);
 for(const [d,q] of [[result,result.match(policy)[1]],[nextChild,nextChild.match(policy)[1]],[nextChild,result.match(policy)[1]]]){
   for(const m of d.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(m[1])),'exact inline CSP');
   a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/);
 }
 a.match(result,/data-cq-access="locked"/);
 return {html:result,child:nextChild,candidateSha:sha(result),childSha:sha(nextChild),runtimeCsp:token(nextRt),childCsp:token(nextScript),sourceSha:expected};
}
// Unit-test the exact code inserted into the real key listener. Browser tests
// additionally use actual keyboard events against the exact built HTML.
function unit(){
 const handler=new vm.Script('(function(e,k,pause){'+NEW+';throw new Error("fell through to game")})').runInNewContext();
 let paused=0;const p={id:'r9Dossier',scrollTop:0,clientHeight:100,scrollHeight:320,scrollTo(o){a.equal(o.behavior,'instant');this.scrollTop=o.top}};
 function key(key,extra={},consumed=true){let count=0;handler({target:p,key,preventDefault(){count++},...extra},key.toLowerCase(),()=>paused++);a.equal(count,consumed?1:0)}
 key('End');a.equal(p.scrollTop,220);key('ArrowDown');a.equal(p.scrollTop,220);
 key('Home');a.equal(p.scrollTop,0);key('ArrowDown');a.equal(p.scrollTop,40);key('ArrowUp');a.equal(p.scrollTop,0);
 key('PageDown');a.equal(p.scrollTop,90);key('PageUp');a.equal(p.scrollTop,0);
 key(' ');a.equal(p.scrollTop,90);key(' ',{shiftKey:true});a.equal(p.scrollTop,0);
 key('ArrowUp');a.equal(p.scrollTop,0);key('ArrowLeft',{},false);key('End',{ctrlKey:true},false);a.equal(p.scrollTop,0);
 key('p');a.equal(paused,1);
 let escapePrevented=0;handler({target:p,key:'Escape',preventDefault(){escapePrevented++}},'Escape',()=>paused++);a.equal(paused,2);a.equal(escapePrevented,1);
 p.scrollHeight=p.clientHeight;key('End');a.equal(p.scrollTop,0);
 console.log('PASS B02 deterministic scroll, edge clamp, modifiers and pause unit checks');
}
function main(src,out){
 unit();
 const read=n=>fs.readFileSync(path.join(src,n),'utf8'),report=JSON.parse(read('build-report.json')),core=read('R9C1_core.cjs');
 a.equal(report.candidateSha,FORWARD);a.equal(report.rollback.candidateSha,ROLLBACK);a.equal(report.childSha,CHILD);a.equal(report.exactReverse,true);a.equal(sha(core),report.coreSha);
 const f=transform(read('candidate.html'),FORWARD),r=transform(read('rollback.html'),ROLLBACK);a.equal(f.child,r.child);
 const next={...report,candidateSha:f.candidateSha,childSha:f.childSha,runtimeCsp:f.runtimeCsp,childCsp:f.childCsp,rollback:{...report.rollback,candidateSha:r.candidateSha,childSha:r.childSha,runtimeCsp:r.runtimeCsp,childCsp:r.childCsp},scope:'R9-C1 B02 explicit focused dossier keyboard scroll only (NO DEPLOY)',b02:{sourceForward:FORWARD,sourceRollback:ROLLBACK,sourceChild:CHILD,exactReverse:true,candidateSha:f.candidateSha,rollbackSha:r.candidateSha,childSha:f.childSha}};
 fs.mkdirSync(out,{recursive:true});
 for(const [n,v] of [['candidate.html',f.html],['rollback.html',r.html],['child.html',f.child],['R9C1_core.cjs',core],['build-report.json',JSON.stringify(next,null,2)+'\n']])fs.writeFileSync(path.join(out,n),v);
 console.log('B02_BUILD '+JSON.stringify(next.b02));
}
if(require.main===module){const [src,out]=process.argv.slice(2);a.ok(src&&out);main(src,out)}
module.exports={transform,unit,FORWARD,ROLLBACK,CHILD};
