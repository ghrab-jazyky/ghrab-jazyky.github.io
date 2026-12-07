/* AU5: round-boundary campaign adapter. Local practice, not anti-cheat. */
(function(root){'use strict';
const goals=[6,8,10],seedOK=x=>Number.isInteger(x)&&x>=1&&x<=4294967295,integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const initial=seed=>({missionVersion:1,seed:seedOK(seed)?seed:1,started:false,rounds:[]});
function validate(c,a){const r=c.rounds.length,s=a?.stats,p=c.rounds.at(-1)?.stats?.score||0;if(r>=3||a?.round!==r||!s||!integer(s.hits,1,goals[r])||typeof s.emptyBoard!=='boolean'||(s.hits!==goals[r]&&!s.emptyBoard)||!integer(s.shots,s.hits,500)||!integer(s.quizCorrect,0,4)||!integer(s.powerUsed,0,Math.min(s.quizCorrect,s.shots))||!integer(s.score,p+15,p+100000))return null;
 const {lang,level,mode}=a;if(!['en','es','de','fr'].includes(lang)||!['A1','A2','B1','B2','C1','C2'].includes(level)||!['solo','pair'].includes(mode))return null;
 return {round:r,stats:{score:s.score,hits:s.hits,shots:s.shots,quizCorrect:s.quizCorrect,powerUsed:s.powerUsed,emptyBoard:s.emptyBoard},lang,level,mode};}
function sanitize(raw,old,fallback){const c=initial(seedOK(raw?.seed)?raw.seed:fallback);if(raw?.missionVersion!==1||!Array.isArray(raw.rounds))return c;c.started=raw.started===true;for(const a of raw.rounds.slice(0,3)){const record=validate(c,a);if(!record)break;c.rounds.push(record);c.started=true;}return c;}
function reduce(cp,a){const c=sanitize(cp,false,cp?.seed);const reject=()=>({checkpoint:cp,result:'stale'});if(!a||a.round!==c.rounds.length||c.rounds.length===3)return reject();if(a.type==='start'){c.started=true;return {checkpoint:c,result:'ok'}}if(a.type!=='finishRound'||!c.started)return reject();const record=validate(c,a);if(!record)return reject();c.rounds.push(record);return {checkpoint:c,result:'ok'};}
root.CQ_AU_RULES=Object.freeze({id:'AU',artifactId:'au-summer-lantern',initial,sanitize,reduce,isComplete:c=>c?.rounds?.length===3,hasProgress:c=>!!c?.started,earnedEggs:()=>[],eggIds:Object.freeze([]),actions:Object.freeze(['start','finishRound'])});
})(typeof window==='undefined'?globalThis:window);

