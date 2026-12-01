'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const {build:buildR4,ROOT,REL}=require('../cq-r4/R4_build_candidate.cjs');
const R4_SHA='ddecc5860c80a4d037a07a998decafbc92571274bdf70f9b7114981e64b5cafd',R4_RT_SHA='52fb72272e0b345386667f3773262dbfb844636e62bee704df56ab27bd3ef801',CHILD_SHA='efdc05e0bc60cf78fbce85f26da3df623abfaa11a95dcf3470ddfb951ba6b77c';
const hash=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc),token=v=>"'sha256-"+hash(v,'base64')+"'";
const runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,style=/<style>([\s\S]*?)<\/style>/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/;
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8').trimEnd();
function once(s,from,to){a.equal(s.split(from).length,2,'R5 unique anchor '+from.slice(0,120));return s.replace(from,()=>to)}
function patcher(s){const original=s,edits=[];return {edit(from,to,label){s=once(s,from,to);edits.push({from,to,label})},get value(){return s},proof(){let v=s;for(const e of edits.slice().reverse())v=once(v,e.to,e.from);a.equal(v,original);return edits.map(e=>({label:e.label,oldBytes:Buffer.byteLength(e.from),newBytes:Buffer.byteLength(e.to)}))}}}
function build(bytes){
 const t=buildR4(bytes),before=t.html,oldRT=before.match(runtime)[1],oldCSS=before.match(style)[1];
 a.equal(hash(before),R4_SHA);a.equal(hash(oldRT),R4_RT_SHA);a.equal(hash(t.child),CHILD_SHA);
 const p=patcher(oldRT);
 const anchor="async function renderBridge(){const epoch=++renderEpoch,j=journey(),id=state.completed.at(-1),next=j.next;";
 p.edit(anchor,read('R5_finale.js')+'\n'+anchor+"show('grandFinale',j.complete);show('cqChapterBridge',!j.complete);if(j.complete){const first=!state.finalesSeen.includes('grand');if(first)dispatch('finale');await renderGrand(epoch,j,first);return}stopGrandReveal();$('grandArtifacts').replaceChildren();$('grandPins').replaceChildren();",'separate full-campaign finale from chapter bridge');
 p.edit("const h=$('finale').querySelector('h1');h.textContent=t(j.complete?'finaleTitle':'bridgeTitle');if(j.complete){dispatch('finale');text('bridgeText','finaleText');return}","const h=$('cqChapterBridge').querySelector('h1');h.textContent=t('bridgeTitle');",'retain original partial bridge only');
 p.edit("async function nav(id,focus=true){","async function nav(id,focus=true,passportChapter=null){",'optional earned passport destination');
 p.edit("if(id==='passport'){if(state.currentCountry&&state.completed.includes(state.currentCountry))journalChapter=state.currentCountry;await renderPassport()}","if(id==='passport'){if(passportChapter&&state.completed.includes(passportChapter))journalChapter=passportChapter;else if(state.currentCountry&&state.completed.includes(state.currentCountry))journalChapter=state.currentCountry;await renderPassport()}",'select earned artifact in passport');
 p.edit("if(id==='finale'){await renderBridge();if(epoch!==navEpoch)return;document.querySelector('.finale').classList.remove('skipped');show('skipFinal',!reduced());setTimeout(()=>{if(epoch===navEpoch&&view==='finale')show('skipFinal',false)},5000)}","if(id==='finale'){await renderBridge();if(epoch!==navEpoch)return;if(journey().complete){if(focus)$('grandTitle').focus({preventScroll:true})}else{if(focus){const h=$('cqChapterBridge').querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true})}$('cqChapterBridge').classList.remove('skipped');show('skipFinal',!reduced());setTimeout(()=>{if(epoch===navEpoch&&view==='finale'&&!journey().complete)show('skipFinal',false)},5000)}}",'focus actual heading and preserve bridge skip');
 p.edit("function switchView(id,focus){view=id;","function switchView(id,focus){if(view==='finale'&&id!=='finale')stopGrandReveal();view=id;",'stop reveal on exit');
 p.edit("if(focus){const h=$(id)?.querySelector('h1');","if(focus&&id!=='finale'){const h=$(id)?.querySelector('h1');",'avoid focus on hidden finale heading');
 p.edit("if(view==='scene'&&active)active.visibility();else el.classList.remove('paused')}","if(view==='scene'&&active)active.visibility();else el.classList.remove('paused');if(view==='finale'&&journey().complete){if(reduced()||state.settings.quality==='performance')stopGrandReveal();else $('grandReveal').disabled=false}}",'honor motion and performance preferences');
 p.edit("$('again').addEventListener('click',()=>nav('atlas'));","$('again').addEventListener('click',()=>nav('atlas'));$('grandReveal').addEventListener('click',()=>{$('grandFinale').dataset.reveal==='playing'?stopGrandReveal():startGrandReveal()});",'manual replay and immediate skip');
 p.edit("show('atlasFinale',j.complete)}","show('atlasFinale',j.complete);if(j.complete)setText('atlasFinale',t('finaleTitle'))}",'distinct grand finale launch label');
 const rt=p.value,scriptChanges=p.proof();new vm.Script(rt,{filename:'R5-parent.js'});
 const h=patcher(before),newCSS=oldCSS+'\n'+read('R5_finale.css')+'\n';
 h.edit(oldRT,rt,'parent UI script');h.edit(token(oldRT),token(rt),'parent CSP script');
 h.edit(oldCSS,newCSS,'scoped finale stylesheet');h.edit(token(oldCSS),token(newCSS),'parent CSP stylesheet');
 h.edit('<section id="finale" class="view" hidden><div class="finale">','<section id="finale" class="view" hidden><div class="finale" id="cqChapterBridge">','identify unchanged bridge');
 h.edit('</div></div></div></section>\n<section id="settings"','</div></div></div>'+read('R5_finale.html')+'</section>\n<section id="settings"','append separate grand finale');
 const html=h.value,changes=h.proof(),q=html.match(policy)[1];
 for(const item of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(item[1])),'parent inline CSP');
 for(const item of t.child.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(item[1])),'inherited CSP');
 a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/);
 const payloads=s=>Object.fromEntries([...s.matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],hash(m[2])]));
 a.deepEqual(payloads(oldRT),payloads(rt),'all destination documents byte-identical');
 a.match(html,/data-cq-access="locked"/);
 return {...t,html,report:{scope:'CQ-R5 dedicated grand finale UI only; NO DEPLOY',r4Sha:R4_SHA,candidateSha:hash(html),childSha:hash(t.child),oldPayloads:payloads(oldRT),newPayloads:payloads(rt),scriptChanges,changes}};
}
if(require.main===module){
 const t=build(fs.readFileSync(path.join(ROOT,REL))),out=path.join(ROOT,'cq-r5-evidence');
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'candidate.html'),t.html);fs.writeFileSync(path.join(out,'build-report.json'),JSON.stringify(t.report,null,2));console.log('R5_BUILD '+JSON.stringify(t.report));
}
module.exports={build,R4_SHA,ROOT,REL};
