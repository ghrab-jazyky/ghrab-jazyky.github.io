'use strict';
// Exact R2.2 -> R3. Only the Ethiopia child document and its hash pins change.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const {build:buildR2,ROOT,REL}=require('../cq-r2/R2_build_candidate.cjs');
const R2_SHA='3367a73d095dfb77df0ac72d5abea933f4012f52b8e224280cfbb572ced69af1';
const CHILD_SHA='7843d128e34746eee19053cbe49c64e9618c99aa66bed4aee4ed4b13123d198f';
const hash=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc);
const token=v=>"'sha256-"+hash(v,'base64')+"'";
const script=/<script>([\s\S]*?)<\/script>/,style=/<style>([\s\S]*?)<\/style>/,runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/;
const css=fs.readFileSync(path.join(__dirname,'R3_responsive.css'),'utf8');
function once(s,from,to){a.equal(s.split(from).length,2,'R3 unique anchor '+from.slice(0,100));return s.replace(from,()=>to)}
function transformChild(original){
 a.equal(hash(original),CHILD_SHA,'exact R2 child required');
 const before=original.match(script)[1],oldCSS=original.match(style)[1];
 let next=before;
 const changes=[];
 function edit(from,to){next=once(next,from,to);changes.push([from,to])}
 const guide={
 en:'Touch controls: tap an adjacent free tile to move. Tap your own tile to place a light pulse. The arrow buttons and light-pulse button also work.',
 es:'Controles táctiles: toca una casilla libre contigua para moverte. Toca tu propia casilla para colocar un pulso de luz. También puedes usar las flechas y el botón de pulso de luz.',
 de:'Touch-Steuerung: Tippe auf ein benachbartes freies Feld, um dich zu bewegen. Tippe auf dein eigenes Feld, um einen Lichtimpuls zu setzen. Du kannst auch die Pfeiltasten und die Lichtimpuls-Taste verwenden.',
 fr:'Commandes tactiles : touche une case libre voisine pour avancer. Touche ta propre case pour placer une impulsion lumineuse. Tu peux aussi utiliser les flèches et le bouton d’impulsion lumineuse.'
 };
 edit('function briefingRules(){','const R3_TOUCH='+JSON.stringify(guide)+';\nfunction briefingRules(){');
 edit("return level==='A1'||level==='A2'?'<p>'+simpleRules[locale]+'</p><p class=\"et4-compass\">'+compass[locale]+'</p>':'<p>'+base+'</p>';","return (level==='A1'||level==='A2'?'<p>'+simpleRules[locale]+'</p><p class=\"et4-compass\">'+compass[locale]+'</p>':'<p>'+base+'</p>')+'<p class=\"et-touch-guide\">'+R3_TOUCH[locale]+'</p>';");
 edit("$('dlgBody').innerHTML=body;translateTree($('dlgBody'));","$('dlgBody').innerHTML=body;translateTree($('dlgBody'));$('dlgBody').scrollTop=0;");
 edit("$('overlay').querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')","$('overlay').querySelectorAll('#dlgBody[tabindex=\"0\"],button:not(:disabled),input:not(:disabled),select:not(:disabled)')");
 edit("for(const [n,k,raw] of staticLocaleNodes)if(n.isConnected){if(k)n.setAttribute(k,T4(raw));else translateNode(n,raw)}","for(const [n,k,raw] of staticLocaleNodes)if(n.isConnected){if(k)n.setAttribute(k,T4(raw));else translateNode(n,raw)}\n  canvas.setAttribute('aria-label',canvas.getAttribute('aria-label')+' '+R3_TOUCH[locale]);");
 edit("$('overlay').onkeydown=e=>{if(e.key!=='Tab')return;","$('dlgBody').addEventListener('keydown',function(e){\n  // Handle only the focusable scroll region itself. Never steal navigation\n  // from its inputs/buttons or interfere with modified browser shortcuts.\n  if(e.target!==this||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;\n  const max=Math.max(0,this.scrollHeight-this.clientHeight),top=this.scrollTop,page=Math.max(1,this.clientHeight-24);\n  let next;\n  switch(e.key){\n   case 'Home':next=0;break;\n   case 'End':next=max;break;\n   case 'PageUp':next=top-page;break;\n   case 'PageDown':next=top+page;break;\n   case 'ArrowUp':next=top-40;break;\n   case 'ArrowDown':next=top+40;break;\n   default:return;\n  }\n  e.preventDefault();e.stopPropagation();\n  this.scrollTop=Math.min(max,Math.max(0,next));\n });\n $('overlay').onkeydown=e=>{if(e.key!=='Tab')return;");
 edit("function show(s,k,title,body,actions){","function r3CtaLabel(button,text){const label=document.createElement('span');label.className='r3-cta-label';label.textContent=text;button.replaceChildren(label)}\nfunction show(s,k,title,body,actions){");
 edit("b.textContent=T4(t);b.onclick=f;","r3CtaLabel(b,T4(t));b.onclick=f;");
 edit("b.textContent=w(n);b.onclick=()=>nav(v);c.append(b)","r3CtaLabel(b,w(n));b.onclick=()=>nav(v);c.append(b)");
 edit("$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else say('Fullscreen is unavailable in this browser.')}catch{say('Fullscreen is unavailable in this browser.')}};","$('full').onclick=async()=>{try{\n if(document.fullscreenElement&&typeof document.exitFullscreen==='function')await document.exitFullscreen();\n else if(document.fullscreenEnabled&&typeof document.documentElement.requestFullscreen==='function')await document.documentElement.requestFullscreen();\n else say('Fullscreen is unavailable in this browser.');\n }catch{say('Fullscreen is unavailable in this browser.')}};\n document.addEventListener('fullscreenchange',()=>{$('full').setAttribute('aria-pressed',String(!!document.fullscreenElement))});\n $('full').setAttribute('aria-pressed',String(!!document.fullscreenElement));");
 // Verify the exact reversible script diff, including all untouched mechanics.
 let back=next;for(const [from,to] of changes.slice().reverse())back=once(back,to,from);a.equal(back,before);
 new vm.Script(next,{filename:'R3-child.js'});
 const newCSS=oldCSS+'\n'+css;
 let child=once(original,before,next);child=once(child,oldCSS,newCSS);
 child=once(child,'<div id="dlgBody"></div>','<div id="dlgBody" tabindex="0" role="region" aria-labelledby="dlgTitle"></div>');
 child=once(child,token(before),token(next));child=once(child,token(oldCSS),token(newCSS));
 return {child,oldScript:before,newScript:next,oldCSS,newCSS};
}
function build(bytes){
 const r2=buildR2(bytes);a.equal(hash(r2.html),R2_SHA,'exact certified R2.2');
 const before=r2.html,oldRT=before.match(runtime)[1],oldPayload=oldRT.match(/window.CQ_ET_DOCUMENT="([^"]+)";/)[1];
 a.equal(Buffer.from(oldPayload,'base64').toString('utf8'),r2.child);
 const t=transformChild(r2.child),newPayload=Buffer.from(t.child,'utf8').toString('base64');
 // An opaque-origin srcdoc cannot be matched reliably by an implicit 'src'
 // allowlist. Delegate only the fullscreen feature to this local iframe.
 const oldAllow="  const f=doc.createElement('iframe');f.id='etArcade';f.className='et-arcade';\n  f.title='The Lost Calendar · '+({en:'Ethiopia',es:'Etiopía',de:'Äthiopien',fr:'Éthiopie'})[host.lang()];\n  f.setAttribute('sandbox','allow-scripts');f.setAttribute('allow','fullscreen');",newAllow="  const f=doc.createElement('iframe');f.id='etArcade';f.className='et-arcade';\n  f.title='The Lost Calendar · '+({en:'Ethiopia',es:'Etiopía',de:'Äthiopien',fr:'Éthiopie'})[host.lang()];\n  f.setAttribute('sandbox','allow-scripts');f.setAttribute('allow','fullscreen *');f.setAttribute('allowfullscreen','');";
 const rt=once(once(oldRT,oldPayload,newPayload),oldAllow,newAllow);
 a.equal(once(once(rt,newAllow,oldAllow),newPayload,oldPayload),oldRT,'parent delta restricted to ET payload and fullscreen delegation');
 new vm.Script(rt,{filename:'R3-parent.js'});
 let html=once(before,oldRT,rt);html=once(html,token(oldRT),token(rt));html=once(html,token(t.oldScript),token(t.newScript));html=once(html,token(t.oldCSS),token(t.newCSS));
 let back=once(html,rt,oldRT);back=once(back,token(rt),token(oldRT));back=once(back,token(t.newScript),token(t.oldScript));back=once(back,token(t.newCSS),token(t.oldCSS));a.equal(back,before,'exact reversible parent delta');
 const p=html.match(policy)[1],cp=t.child.match(policy)[1];
 for(const item of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(p.includes(token(item[1])),'parent inline CSP');
 for(const item of t.child.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){a.ok(p.includes(token(item[1])),'inherited CSP');a.ok(cp.includes(token(item[1])),'child CSP')}
 for(const q of [p,cp]){a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/)}
 const payloads=s=>Object.fromEntries([...s.matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],hash(m[2])]));
 const old=payloads(oldRT),now=payloads(rt);
 for(const k of Object.keys(old))if(k!=='CQ_ET_DOCUMENT')a.equal(now[k],old[k],k+' unchanged');
 return {html,child:t.child,report:{scope:'CQ-R3 isolated responsive candidate; no deployment',r2Sha:R2_SHA,candidateSha:hash(html),oldChildSha:CHILD_SHA,childSha:hash(t.child),oldPayloads:old,newPayloads:now,gameMechanics:'exact reversible UI-only script changes; R2 shared core unchanged',fullscreen:'ET iframe only: explicit fullscreen wildcard and legacy boolean; sandbox unchanged'}};
}
if(require.main===module){
 const input=fs.readFileSync(path.join(ROOT,REL));const result=build(input),out=path.join(ROOT,'cq-r3-evidence');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'candidate.html'),result.html);fs.writeFileSync(path.join(out,'child.html'),result.child);fs.writeFileSync(path.join(out,'build-report.json'),JSON.stringify(result.report,null,2));console.log('R3_BUILD '+JSON.stringify(result.report));
}
module.exports={build,transformChild,R2_SHA,ROOT,REL};
