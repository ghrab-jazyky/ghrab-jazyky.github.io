'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const {build:buildR5,ROOT,REL}=require('../cq-r5/R5_build_candidate.cjs'),{build:buildR4}=require('../cq-r4/R4_build_candidate.cjs');
const R5_SHA='972daa04beec852e46dfc99844801c62f1d4fa727e0f9d933973f234479bad90';
const R4_SHA='ddecc5860c80a4d037a07a998decafbc92571274bdf70f9b7114981e64b5cafd';
const CHILD_SHA='efdc05e0bc60cf78fbce85f26da3df623abfaa11a95dcf3470ddfb951ba6b77c';
const hash=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc),token=v=>"'sha256-"+hash(v,'base64')+"'";
const rtRx=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,gateRx=/<script id="cqDeveloperGate">([\s\S]*?)<\/script>/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/;
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8').trimEnd();
const messages={"en":["Safe progress could not be opened","Christmas Quest has stopped to protect your saved expedition. No older progress will be imported over the protected save. Keep your browser data, close other game tabs and reload. If this continues, contact your teacher."],"es":["No se ha podido abrir el progreso de forma segura","Christmas Quest se ha detenido para proteger tu expedición guardada. No se importará un progreso antiguo sobre la partida protegida. Conserva los datos del navegador, cierra las demás pestañas del juego y vuelve a cargar. Si el problema continúa, consulta a tu docente."],"de":["Der Spielstand konnte nicht sicher geöffnet werden","Christmas Quest wurde angehalten, um deinen gespeicherten Fortschritt zu schützen. Ältere Spielstände werden nicht über den geschützten Spielstand importiert. Behalte deine Browserdaten, schließe die anderen Spiel-Tabs und lade neu. Wenn das Problem bleibt, wende dich an deine Lehrkraft."],"fr":["Impossible d’ouvrir la progression en toute sécurité","Christmas Quest s’est arrêté pour protéger ton expédition sauvegardée. Une ancienne progression ne remplacera pas la sauvegarde protégée. Conserve les données du navigateur, ferme les autres onglets du jeu et recharge la page. Si le problème persiste, contacte ton enseignant ou ton enseignante."]};
function patcher(s){const original=s,edits=[];function once(v,from,to){a.equal(v.split(from).length,2,'R6 unique anchor '+from.slice(0,120));return v.replace(from,()=>to)}return {edit(from,to,label){s=once(s,from,to);edits.push({from,to,label})},get value(){return s},proof(){let v=s;for(const e of edits.slice().reverse())v=once(v,e.to,e.from);a.equal(v,original);return edits.map(e=>({label:e.label,oldBytes:Buffer.byteLength(e.from),newBytes:Buffer.byteLength(e.to)}))}}}
function protect(t,kind,expected){
 const before=t.html; a.equal(hash(before),expected,'exact prior certificate '+kind);a.equal(hash(t.child),CHILD_SHA);
 const oldRT=before.match(rtRx)[1],oldGate=before.match(gateRx)[1],p=patcher(oldRT),g=patcher(oldGate);
 p.edit("KEY='lsh.cq.progress.v2',LEGACY_KEY='lsh.cq.progress.v1'","KEY='lsh.cq.progress.v3',LEGACY_KEY='lsh.cq.progress.v2'","isolated protected save namespace");
 const storage=oldRT.match(/ function backupRaw\(storage,key,raw\)\{[^\n]*\}\n function load\(storage,key=KEY\)\{[^\n]*\}\n function save\(storage,s,key=KEY\)\{[^\n]*\}/);
 a.ok(storage,'exact old storage implementation');
 p.edit(storage[0],read('R6_storage.js'),'verified migration, canonical load, fail closed');
 p.edit('loaded=C.load(storage,storageKey);let state=loaded.state;','loaded=C.load(storage,storageKey);if(loaded.blocked){window.CQ_SESSION_GUARD?.blockStorage();return}let state=loaded.state;','block unsafe initial state before UI or writes');
 p.edit(" if(lastSaved.ok&&now.ok&&lastSaved.raw!==now.raw){sessionGuard.freeze();return false}\n return true;"," if(!lastSaved.ok||!now.ok||now.raw===null){sessionGuard.blockStorage();return false}\n if(lastSaved.raw!==now.raw){sessionGuard.freeze();return false}\n return true;","fail closed on unavailable/deleted protected save");
 const persist=oldRT.match(/^function persist\(\)\{[^\n]*\}$/m)[0];
 const dispatch=oldRT.match(/^function dispatch\(type,props=\{\}\)\{[^\n]*\}$/m)[0];
 p.edit(persist,"function persist(){if(!writable())return false;if(!C.save(storage,state,storageKey)){storageError='storage';sessionGuard.blockStorage();return false}lastSaved=readSaved();if(!lastSaved.ok||lastSaved.raw===null){sessionGuard.blockStorage();return false}setText('storageMsg',assetFailed?t('assetError'):storageError?t(storageError):'');return true}",'verified writes; storage error stops session');
 p.edit(dispatch,"function dispatch(type,props={}){if(!writable())return 'stale';const previous=state,r=C.reduce(state,{type,...props});state=r.state;if(!persist()){state=previous;return 'stale'}return r.result}",'no successful action acknowledgement after failed write');
 p.edit("function requestProgressReset(){confirmAction('resetProgressAsk',()=>{navEpoch++;disposeMission();dispatch('resetProgress');selectedChapter=C.CHAPTERS[0];journalChapter=null;stopMusic();$('cultureDetails').open=false;renderStatic();nav('intro')})}","function requestProgressReset(){confirmAction('resetProgressAsk',()=>{if(dispatch('resetProgress')!=='ok')return;navEpoch++;disposeMission();selectedChapter=C.CHAPTERS[0];journalChapter=null;returnView='intro';stopMusic();$('cultureDetails').open=false;nav('intro');renderStatic()})}",'reset only after verified save; leave finale before render');
 // Preserve the v2 exclusive-lock name, so R1-R5 participating builds still
 // serialize with R6. Only the data key is different.
 g.edit(" const progress=window.CQ_QA_BUILD===true?'lsh.cq.progress.v2.qa':'lsh.cq.progress.v2';"," const progress=window.CQ_QA_BUILD===true?'lsh.cq.progress.v2.qa':'lsh.cq.progress.v2';\n const protectedProgress=window.CQ_QA_BUILD===true?'lsh.cq.progress.v3.qa':'lsh.cq.progress.v3';","unchanged shared lock name; new protected lookup");
 g.edit(" let lang=new URLSearchParams(location.search).get('lang');"," for(const [locale,words] of Object.entries("+JSON.stringify(messages)+"))messages[locale].storage=words;\n let lang=new URLSearchParams(location.search).get('lang');","localized storage failure");
 g.edit("localStorage.getItem(progress)||'null'","localStorage.getItem(protectedProgress)||localStorage.getItem(progress)||'null'","prefer protected language");
 g.edit("if(kind==='conflict'||kind==='error'){","if(kind==='conflict'||kind==='error'||kind==='storage'){","reload available on storage failure");
 g.edit(" function freeze(){active=false;notice('conflict')}"," function freeze(){active=false;notice('conflict')}\n function blockStorage(){active=false;notice('storage')}","localized fail closed");
 g.edit("allowed(),freeze});","allowed(),freeze,blockStorage});","storage guard API");
 const rt=p.value,gate=g.value;new vm.Script(rt,{filename:'R6-'+kind+'-runtime.js'});new vm.Script(gate,{filename:'R6-gate.js'});
 const h=patcher(before);h.edit(oldRT,rt,'protected campaign storage');h.edit(token(oldRT),token(rt),'exact runtime CSP');h.edit(oldGate,gate,'protected session gate');h.edit(token(oldGate),token(gate),'exact gate CSP');
 const html=h.value,changes=h.proof(),q=html.match(policy)[1];
 for(const item of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(item[1])),'parent inline CSP');
 for(const item of t.child.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(item[1])),'inherited CSP');
 a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/);
 const payloads=s=>Object.fromEntries([...s.matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],hash(m[2])]));
 a.deepEqual(payloads(oldRT),payloads(rt),'all destination documents byte-identical');
 a.match(html,/data-cq-access="locked"/);
 return {html,report:{kind,baseSha:expected,candidateSha:hash(html),childSha:hash(t.child),payloads:payloads(rt),scriptChanges:p.proof(),gateChanges:g.proof(),changes}};
}
function build(bytes){
 const forward=protect(buildR5(bytes),'forward',R5_SHA),rollback=protect(buildR4(bytes),'compatible-rollback',R4_SHA);
 const runtime=h=>h.match(rtRx)[1],core=h=>runtime(h).slice(runtime(h).indexOf('/* Ordered campaign metadata'),runtime(h).indexOf('window.CQ_COMMON='));
 a.equal(core(forward.html),core(rollback.html),'same campaign engine and all checkpoint rules');
 a.equal(forward.html.match(gateRx)[1],rollback.html.match(gateRx)[1],'same protected session gate');
 return {html:forward.html,rollback:rollback.html,report:{scope:'CQ-R6 protected save namespace and compatible rollback; NO DEPLOY',key:'lsh.cq.progress.v3',legacyKey:'lsh.cq.progress.v2',schemaVersion:1,forward:forward.report,rollback:rollback.report}};
}
if(require.main===module){
 const t=build(fs.readFileSync(path.join(ROOT,REL))),out=path.join(ROOT,'cq-r6-evidence');
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'candidate.html'),t.html);fs.writeFileSync(path.join(out,'rollback.html'),t.rollback);fs.writeFileSync(path.join(out,'build-report.json'),JSON.stringify(t.report,null,2));console.log('R6_BUILD '+JSON.stringify(t.report));
}
module.exports={build,R5_SHA,R4_SHA,ROOT,REL};
