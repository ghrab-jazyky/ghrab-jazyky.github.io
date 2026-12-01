'use strict';
// R1 is a narrowly scoped, reproducible candidate on the exact ET9 release.
// Does not modify the live game or its manifest; the candidate is not a release.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const BASE='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142';
const ROOT=path.resolve(__dirname,'../../..'),REL='language-skills-hub/konverzace/christmas-quest/index.html';
const hash=(x,enc='hex')=>crypto.createHash('sha256').update(x).digest(enc);
function once(s,a,b){assert.equal(s.split(a).length,2,'unique anchor: '+a.slice(0,100));return s.replace(a,()=>b)}
function build(bytes){
 assert.equal(hash(bytes),BASE,'unexpected input; never patch a different release');
 let html=bytes.toString('utf8');
 const m=html.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/),g=html.match(/<script id="cqDeveloperGate">([\s\S]*?)<\/script>/);
 assert.ok(m&&g);let script=m[1];
 script=once(script,"function persist(){if(loaded.blocked||!C.save(storage,state,storageKey))storageError='storage';setText('storageMsg',assetFailed?t('assetError'):storageError?t(storageError):'')}\nfunction dispatch(type,props={}){const r=C.reduce(state,{type,...props});state=r.state;persist();return r.result}",`// The gate holds a browser-arbitrated exclusive lock for this document.
// A nonparticipating older build is detected as an external write, not merged.
const sessionGuard=window.CQ_SESSION_GUARD;
function readSaved(){try{return {ok:true,raw:storage.getItem(storageKey)}}catch(_){return {ok:false,raw:null}}}
let lastSaved=readSaved();
function writable(){
 if(!sessionGuard?.canWrite())return false;
 const now=readSaved();
 if(lastSaved.ok&&now.ok&&lastSaved.raw!==now.raw){sessionGuard.freeze();return false}
 return true;
}
window.addEventListener('storage',event=>{if(event.key===storageKey||event.key===null)writable()});
function persist(){if(!writable())return;if(loaded.blocked||!C.save(storage,state,storageKey))storageError='storage';else lastSaved=readSaved();setText('storageMsg',assetFailed?t('assetError'):storageError?t(storageError):'')}
function dispatch(type,props={}){if(!writable())return 'stale';const r=C.reduce(state,{type,...props});state=r.state;persist();return r.result}`);
 const gate=fs.readFileSync(path.join(__dirname,'R1_gate.js'),'utf8').trimEnd();
 new Function(gate);new Function(script);
 html=once(html,m[0],m[0].replace(m[1],()=>script));html=once(html,g[0],g[0].replace(g[1],()=>gate));
 html=once(html,"'sha256-"+hash(m[1],'base64')+"'","'sha256-"+hash(script,'base64')+"'");
 html=once(html,"'sha256-"+hash(g[1],'base64')+"'","'sha256-"+hash(gate,'base64')+"'");
 const built=Buffer.from(html,'utf8');
 // Proof that no other bytes change (incl. all mission payloads/CSS).
 let back=once(html,script,m[1]);back=once(back,gate,g[1]);back=once(back,"'sha256-"+hash(script,'base64')+"'","'sha256-"+hash(m[1],'base64')+"'");back=once(back,"'sha256-"+hash(gate,'base64')+"'","'sha256-"+hash(g[1],'base64')+"'");assert.equal(hash(back),BASE,'reversibility');
 return built;
}
if(require.main===module){const input=process.argv[2]||path.join(ROOT,REL),out=process.argv[3]||path.join(ROOT,'cq-r1-evidence','candidate.html');const bytes=build(fs.readFileSync(input));fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,bytes);console.log('R1_CANDIDATE '+JSON.stringify({input:BASE,output:hash(bytes),bytes:bytes.length,path:out}));}
module.exports={BASE,ROOT,REL,build,hash};
