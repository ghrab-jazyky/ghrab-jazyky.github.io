/* Island rules, lifted from the owner-approved 0.4.8 engine. No DOM or campaign state. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CQ_IS_RULES=api;})(typeof window==='undefined'?globalThis:window,()=>{'use strict';
const MASK=4095,SYMBOLS=['star','moon','diamond','snowflake'],GLYPHS=['✦','☾','◆','❄'];
const clone=x=>JSON.parse(JSON.stringify(x)),clamp=(v,a,b)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):a;
const validSeed=n=>Number.isInteger(n)&&n>=1&&n<=4294967295;
function puzzle(seed){let v=seed>>>0;const rand=()=>{v=(v+0x6D2B79F5)>>>0;let t=v;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};const int=n=>Math.floor(rand()*n),shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
 const values=[int(2),int(2),int(2)],dial=int(4),bands=1+int(2),emblems=shuffle(SYMBOLS),symbol=emblems[(dial+2)%4],other=emblems[(dial+3)%4],startDial=(dial+1+int(3))%4;
 const tracks=values.map((x,i)=>{let a={heel:values[0],stride:values[1],thread:values[2]},attr=['heel','stride','thread'][i];return shuffle([{id:'match',kind:'boot',...a},{id:'near',kind:'boot',...a,[attr]:1-x},{id:'false',kind:int(2)?'paw':'runner'}])});
 const boxes=shuffle([symbol,other].flatMap(s=>[1,2].map(b=>({id:s+'-'+b,symbol:s,bands:b}))));
 return {values,dial,startDial,bands,emblems,symbol,tracks,boxes,target:symbol+'-'+bands};
}
function checkpoint(seed){return {missionVersion:3,seed,stage:'frost',round:0,payload:{frost:0,trail:0,ribbon:0,dial:puzzle(seed).startDial,aligned:false,window:false,sled:false,selection:null,claim:false,bell:0}}}
function sync(c){let p=c.payload;p.window=p.frost===MASK;p.sled=p.window&&p.trail===3&&p.ribbon===3&&p.aligned&&p.dial===puzzle(c.seed).dial;c.stage=p.claim?'complete':p.selection?'reveal':p.sled?'hideout':p.trail===3?'sled':p.window?'tracks':'frost';c.round=p.claim||p.selection?4:p.sled?3:p.trail===3?2:p.window?1:0;return c}
function sanitize(c,old,seed){const n=checkpoint(!old&&validSeed(c?.seed)?c.seed:seed);let z=c?.payload||{},p=n.payload;p.bell=clamp(z.bell,0,3);if(!old&&validSeed(c?.seed)&&c.missionVersion===3){p.frost=clamp(z.frost,0,MASK);p.trail=p.frost===MASK?clamp(z.trail,0,3):0;p.ribbon=p.trail===3?clamp(z.ribbon,0,3):0;p.dial=p.ribbon===3?clamp(z.dial,0,3):puzzle(c.seed).startDial;p.aligned=p.ribbon===3&&z.aligned===true&&p.dial===puzzle(c.seed).dial;sync(n);p.selection=p.sled&&z.selection===puzzle(c.seed).target?z.selection:null;p.claim=!!p.selection&&z.claim===true}return sync(n)}
function reduce(input,action){let c=clone(input),p=c.payload,q=puzzle(c.seed),result='ok';switch(action.type){
 case 'wipe':if(!p.window&&Number.isInteger(action.cell)&&action.cell>=0&&action.cell<12){p.frost|=1<<action.cell;result=p.frost===MASK?'window':'wiped'}break;
 case 'track':if(!p.window||p.trail>=3)result='earlyTrack';else if(action.round!==p.trail)result='stale';else{let o=q.tracks[p.trail].find(x=>x.id===action.mark);if(!o)result='stale';else if(o.id==='match'){p.trail++;result=p.trail===3?'trailDone':'trackRight'}else result=o.kind==='paw'?'trackPaw':o.kind==='runner'?'trackRunner':'trackSingle'}break;
 case 'ribbon':if(p.trail!==3)result='earlySled';else if(!p.sled&&p.ribbon<3){p.ribbon++;result=p.ribbon===3?'ribbonDone':'ribbonMoved'}break;
 case 'turn':if(p.trail===3&&p.ribbon===3&&!p.sled){p.dial=(p.dial+1)%4;result='dialMove'}break;
 case 'align':if(p.trail===3&&p.ribbon===3&&!p.sled){if(p.dial===q.dial){p.aligned=true;result='sled'}else result='wrongDial'}break;
 case 'box':if(!p.sled)result='earlyBox';else if(p.selection)result='found';else if(action.shape===q.target){p.selection=q.target;result='found'}else if(q.boxes.some(b=>b.id===action.shape))result=action.shape.startsWith(q.symbol+'-')?'wrongBands':'wrongShape';else result='stale';break;
case 'claim':if(p.selection===q.target&&p.sled){p.claim=true;result='claimed'}else result='earlyBox';break;
case 'bell':p.bell=Math.min(3,p.bell+1);result='bell';break;
default:result='stale';}
return {checkpoint:sync(c),result}}
const actions=Object.freeze(['wipe','track','ribbon','turn','align','box','claim','bell']);
return Object.freeze({id:'IS',artifactId:'SHOE',eggIds:['IS_BELL'],initial:checkpoint,sanitize,reduce,actions,isComplete:c=>c.payload.claim,hasProgress:c=>!!(c.payload.frost||c.payload.trail),earnedEggs:c=>c.payload.bell===3?['IS_BELL']:[],puzzle,MASK,SYMBOLS,GLYPHS});});

