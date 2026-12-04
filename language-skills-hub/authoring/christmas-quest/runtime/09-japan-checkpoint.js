/* JP5b: round-boundary campaign checkpoint. Local practice, not anti-cheat. */
(function(root){'use strict';
const totals=[10,22,36],targets=[[5,5],[6,6],[7,7]],seconds=[48,50,52];
const seedOK=x=>Number.isInteger(x)&&x>=1&&x<=4294967295;
const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const empty=()=>({score:0,correct:0,wrong:0,bombHits:0,best:0,slowUses:0,energy:0});
const initial=seed=>({missionVersion:1,seed,started:false,rounds:[]});
const last=c=>c.rounds.at(-1)?.stats||empty();
function validate(c,a){
 const r=c.rounds.length,p=last(c),s=a?.stats;
 if(r>=3||a?.round!==r||!Array.isArray(a.counts)||a.counts.length!==2||a.counts.some((n,i)=>n!==targets[r][i])||!s)return null;
 const gained=totals[r]-p.correct;
 if(s.correct!==totals[r]||!integer(s.score,0,p.score+gained*200+seconds[r]*5)||!integer(s.wrong,p.wrong,p.wrong+300)||!integer(s.bombHits,p.bombHits,s.wrong)||s.bombHits-p.bombHits>s.wrong-p.wrong||!integer(s.best,p.best,Math.max(p.best,gained))||!integer(s.slowUses,p.slowUses,p.slowUses+30)||!integer(s.energy,0,100))return null;
 const lang=a.lang,level=a.level,mode=a.mode;
 if(!['en','es','de','fr'].includes(lang)||!['A1','A2','B1','B2','C1','C2'].includes(level)||!['solo','pair'].includes(mode))return null;
 return {round:r,counts:[...targets[r]],stats:Object.fromEntries(Object.keys(empty()).map(k=>[k,s[k]])),lang,level,mode};
}
function sanitize(raw,old,fallback){const c=initial(seedOK(raw?.seed)?raw.seed:seedOK(fallback)?fallback:1);if(raw?.missionVersion!==1||!Array.isArray(raw.rounds))return c;c.started=raw.started===true;for(const a of raw.rounds.slice(0,3)){const record=validate(c,a);if(!record)break;c.rounds.push(record);c.started=true;}return c;}
function reduce(cp,a){const c=sanitize(cp,false,cp?.seed);const reject=()=>({checkpoint:cp,result:'stale'});if(!a||a.round!==c.rounds.length||c.rounds.length===3)return reject();if(a.type==='start'){c.started=true;return {checkpoint:c,result:'ok'}}if(a.type!=='finishRound'||!c.started)return reject();const record=validate(c,a);if(!record)return reject();c.rounds.push(record);return {checkpoint:c,result:'ok'};}
root.CQ_JP_RULES=Object.freeze({id:'JP',artifactId:'jp-christmas-cake',initial,sanitize,reduce,isComplete:c=>c?.rounds?.length===3,hasProgress:c=>!!c?.started,earnedEggs:()=>[],eggIds:Object.freeze([]),actions:Object.freeze(['start','finishRound'])});
})(typeof window==='undefined'?globalThis:window);

