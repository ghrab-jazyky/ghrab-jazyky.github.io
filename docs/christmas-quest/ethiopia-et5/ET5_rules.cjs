/* ET5 preflight: validated, round-boundary campaign records. Local practice, not anti-cheat. */
(function(root){
'use strict';
const orders=Object.freeze([
 Object.freeze(['moon','star','sun']),
 Object.freeze(['bell','moon','flame','star']),
 Object.freeze(['flame','moon','sun','bell','star'])
]);
const maxGain=Object.freeze([1430,1970,2475]);
const langs=['en','es','de','fr'],levels=['A1','A2','B1','B2','C1','C2'],modes=['solo','pair'];
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const seedOK=n=>integer(n,1,4294967295);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const initial=seed=>({missionVersion:1,seed:seedOK(seed)?seed:1,started:false,activeRound:null,rounds:[]});
function validate(c,a){
 const round=c.rounds.length,order=orders[round],s=a?.stats;
 if(!order||!object(a)||a.round!==round||!object(s)||!integer(s.hearts,1,3))return null;
 const old=c.rounds.at(-1)?.stats.score||0;
 const minimum=300+round*150+s.hearts*50;
 // The maximum is determined by the finite number of seals, items and fragments.
 // A hit can reduce the score to the last completed round, but never below it.
 if(!integer(s.score,old+minimum,old+maxGain[round]-(3-s.hearts)*50))return null;
 if(!Array.isArray(s.fragments)||s.fragments.length!==order.length||!order.every((k,j)=>s.fragments[j]===k))return null;
 if(!langs.includes(a.lang)||!levels.includes(a.level)||!modes.includes(a.mode))return null;
 return {round,stats:{score:s.score,hearts:s.hearts,fragments:[...order]},lang:a.lang,level:a.level,mode:a.mode};
}
function sanitize(raw,old,fallback){
 const c=initial(seedOK(raw?.seed)?raw.seed:fallback);
 if(!object(raw)||raw.missionVersion!==1||!Array.isArray(raw.rounds))return c;
 c.started=raw.started===true;
 for(const a of raw.rounds.slice(0,3)){
  const record=validate(c,a);if(!record)break;
  c.rounds.push(record);c.started=true;
 }
 // An active round is retained only if it matches the validated prefix exactly.
 if(c.started&&c.rounds.length<3&&raw.rounds.length===c.rounds.length&&raw.activeRound===c.rounds.length)c.activeRound=c.rounds.length;
 return c;
}
function reduce(cp,a){
 const c=sanitize(cp,false,cp?.seed),reject=()=>({checkpoint:cp,result:'stale'});
 if(!object(a)||a.round!==c.rounds.length||c.rounds.length===3)return reject();
 if(a.type==='start'){c.started=true;c.activeRound=c.rounds.length;return {checkpoint:c,result:'ok'}}
 if(a.type!=='finishRound'||c.activeRound!==c.rounds.length)return reject();
 const record=validate(c,a);if(!record)return reject();
 c.rounds.push(record);c.activeRound=null;return {checkpoint:c,result:'ok'};
}
const api=Object.freeze({id:'ET',artifactId:'et-lost-calendar',initial,sanitize,reduce,
 isComplete:c=>sanitize(c,false,c?.seed).rounds.length===3,
 hasProgress:c=>sanitize(c,false,c?.seed).started,
 earnedEggs:()=>[],eggIds:Object.freeze([]),actions:Object.freeze(['start','finishRound'])});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.CQ_ET_RULES=api;
})(typeof window==='undefined'?globalThis:window);
