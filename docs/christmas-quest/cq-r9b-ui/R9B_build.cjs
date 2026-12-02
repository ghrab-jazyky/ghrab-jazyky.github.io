'use strict';
// Exact certified R9-A pair -> R9-B2 language gate, no production changes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const FORWARD='0c4fa39bea764c54104d638151c66aa379473cdfab65d6f375ee65c7e5fa0691',FALLBACK='870ee49204f157e7e0733f922cd44fc88efa18a87fa578d017f205a4f53cbc6e',CHILD='8df2024eed6e0f46e646d68c2f4c8ebc5790fde11975c9c1c01ee73aee45dd46';
const hash=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc),token=v=>"'sha256-"+hash(v,'base64')+"'";
const script=/<script>([\s\S]*?)<\/script>/,style=/<style>([\s\S]*?)<\/style>/,runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/,payload=/window\.CQ_ET_DOCUMENT="([^"]+)";/;
function once(s,from,to){a.equal(s.split(from).length,2,'R9-B2 unique anchor '+from.slice(0,120));return s.replace(from,()=>to)}
function patch(s){const original=s,edits=[];return {edit(from,to,label){s=once(s,from,to);edits.push({from,to,label})},get value(){return s},proof(){let v=s;for(const e of edits.slice().reverse())v=once(v,e.to,e.from);a.equal(v,original);return edits.map(e=>e.label)}}}
const source=p=>fs.readFileSync(path.join(__dirname,p),'utf8').trimEnd();
const core=source('../cq-r9b/R9B_core.cjs'),dialog=source('R9B_dialog.js'),deltaCSS=source('R9B_plan.css');
function transform(html,expected){
 a.equal(hash(html),expected);const oldRt=html.match(runtime)[1],b64=oldRt.match(payload)[1],child=Buffer.from(b64,'base64').toString('utf8');a.equal(hash(child),CHILD);
 const oldScript=child.match(script)[1],oldCSS=child.match(style)[1],p=patch(oldScript);
 p.edit('(function game(){',core+'\n(function game(){','certified language planning core');
 const oldBrief=oldScript.match(/^function brief\(back\)\{[^\n]*\}\nfunction handoff\(\)\{[^\n]*\}$/m);a.ok(oldBrief);
 p.edit(oldBrief[0],dialog,'private briefing and complete plan dialog');
 p.edit('function reset(n){i=n;','function reset(n){r9Reset();i=n;','discard only transient room approval on reset/restore');
 p.edit('function play(){ET_BRIDGE.start(playNow)}','function play(){if(!r9Ready()){brief(false);return}ET_BRIDGE.start(playNow)}','language gate before campaign start');
 p.edit("function playNow(){phase='play';","function playNow(){if(!r9Ready()){brief(false);return}phase='play';",'gate on acknowledged start and resume');
 p.edit("['play','brief','handoff','paused'].includes(phase)","['play','brief','handoff','paused','confirm'].includes(phase)",'preserve pause on cancelled restart');
 // Dialog focus trap must include the new native disclosure control.
 p.edit("button:not(:disabled),input:not(:disabled),select:not(:disabled)')","button:not(:disabled),input:not(:disabled),select:not(:disabled),summary')",'include notes disclosure in keyboard navigation');
 const nextScript=p.value,newCSS=oldCSS+'\n'+deltaCSS+'\n';new vm.Script(nextScript);
 // Explicitly prove no change to rules, score, physics, cultural reveal, bridge,
 // R9-A gesture protection or protected progress implementation.
 const mechanics=s=>s.split('\n').filter(l=>/^function (?:reset|collect|fire|hit|advance|move|complete|finale)\(/.test(l)).map(l=>l.replace('function reset(n){r9Reset();','function reset(n){'));
 a.deepEqual(mechanics(nextScript),mechanics(oldScript),'core game functions unchanged');
 const bridge=s=>s.slice(s.indexOf('const ET_BRIDGE=(function childBridge(){'));a.equal(bridge(nextScript),bridge(oldScript),'unchanged campaign protocol');
 const ch=patch(child);ch.edit(oldScript,nextScript,'child script');ch.edit(oldCSS,newCSS,'language plan styles');ch.edit(token(oldScript),token(nextScript),'script CSP');ch.edit(token(oldCSS),token(newCSS),'style CSP');const nextChild=ch.value;
 const rt=once(oldRt,b64,Buffer.from(nextChild,'utf8').toString('base64'));new vm.Script(rt);
 const h=patch(html);h.edit(oldRt,rt,'embedded ET only');h.edit(token(oldRt),token(rt),'parent CSP');h.edit(token(oldScript),token(nextScript),'inherited script CSP');h.edit(token(oldCSS),token(newCSS),'inherited style CSP');const result=h.value;
 for(const [doc,q] of [[result,result.match(policy)[1]],[nextChild,nextChild.match(policy)[1]],[nextChild,result.match(policy)[1]]]){
  for(const m of doc.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(m[1])),'inline hash');
  a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/);
 }
 a.match(result,/data-cq-access="locked"/);
 return {html:result,child:nextChild,report:{baseSha:expected,candidateSha:hash(result),childSha:hash(nextChild),oldChildSha:CHILD,coreSha:hash(core),runtimeCsp:token(rt),childCsp:token(nextScript),styleCsp:token(newCSS),exactReverse:true,changes:[...p.proof(),...ch.proof(),...h.proof()]}};
}
function build(forward,rollback){const f=transform(forward,FORWARD),r=transform(rollback,FALLBACK);a.equal(f.child,r.child);return {...f,rollback:r.html,report:{scope:'R9-B2 language-first complete plan, no deploy',...f.report,rollback:r.report}}}
if(require.main===module){
 const [f,r,out]=process.argv.slice(2);a.ok(f&&r&&out,'usage: node R9B_build.cjs forward.html rollback.html out');
 const t=build(fs.readFileSync(f,'utf8'),fs.readFileSync(r,'utf8'));fs.mkdirSync(out,{recursive:true});
 for(const [name,v] of [['candidate.html',t.html],['rollback.html',t.rollback],['child.html',t.child],['build-report.json',JSON.stringify(t.report,null,2)+'\n']])fs.writeFileSync(path.join(out,name),v);
 console.log('R9B_BUILD '+JSON.stringify(t.report));
}
module.exports={build,transform,FORWARD,FALLBACK,CHILD};
