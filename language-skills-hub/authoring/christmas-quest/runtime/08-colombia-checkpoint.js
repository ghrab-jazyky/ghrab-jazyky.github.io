/* Composition root. The explicit legacy facade is for the existing Island QA suite only. */
/* CO.5: pure campaign checkpoint adapter. Local educational progress, not authentication. */
(function(root){'use strict';
const validSeed=n=>Number.isInteger(n)&&n>=1&&n<=4294967295;
function coOrder(seed,round){let x=(seed^Math.imul(round+1,0x9e3779b9))>>>0;const a=[0,1,2,3];for(let i=3;i>0;i--){x=(x+0x6d2b79f5)>>>0;let z=x;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);let j=((z^(z>>>14))>>>0)%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,3);}
const initial=seed=>({seed,round:0,lit:0,started:false,pace:'normal',discoveries:1});
const isComplete=c=>c.round===2&&c.lit===3&&c.started===true;
const paceOK=p=>['normal','relaxed','step'].includes(p);
function sanitize(raw,old,seed){const c=initial(validSeed(raw?.seed)?raw.seed:seed);if(!raw||raw.started!==true)return c;if(!Number.isInteger(raw.round)||raw.round<0||raw.round>2||!Number.isInteger(raw.lit)||raw.lit<0||raw.lit>3)return c;c.started=true;c.round=raw.round;c.lit=raw.lit;c.discoveries=Math.max(c.round+1+(c.lit===3?1:0),Number.isInteger(raw.discoveries)?Math.min(c.round+2,raw.discoveries):0);if(paceOK(raw.pace))c.pace=raw.pace;return c;}
function reduce(cp,a){const c={...cp};const reject=()=>({checkpoint:cp,result:'stale'});if(!a||a.round!==c.round||isComplete(c))return reject();switch(a.type){case 'start':if(c.started||!paceOK(a.pace))return reject();c.started=true;c.pace=a.pace;break;case 'pace':if(!c.started||!paceOK(a.pace))return reject();c.pace=a.pace;break;case 'light':if(!c.started||c.lit>=3||coOrder(c.seed,c.round)[c.lit]!==a.id)return reject();c.lit++;if(c.lit===3)c.discoveries=Math.max(c.discoveries,c.round+2);break;case 'next':if(!c.started||c.lit!==3||c.round>=2)return reject();c.round++;c.lit=0;break;case 'restartRound':if(!c.started)return reject();c.lit=0;break;default:return reject();}return {checkpoint:c,result:'ok'};}
root.CQ_CO_RULES=Object.freeze({id:'CO',artifactId:'co-farol',initial,sanitize,reduce,isComplete,hasProgress:c=>!!c?.started,earnedEggs:()=>[],eggIds:Object.freeze([]),actions:Object.freeze(['start','light','next','restartRound','pace']),order:coOrder});
})(window);


