/* Aurora D11: presentation lifecycle around existing motion; no game state or audio ownership. */
(function(root){'use strict';
function create({motion,read,onMode,onAutoLow,requestFrame,cancelFrame}){
 let mounted=false,disposed=false,failed=false,mode=null,id=null,last=null,samples=[];
 const reset=()=>{last=null;samples=[]};
 function cancel(){if(id!==null)cancelFrame(id);id=null;reset()}
 function policy(s){return !s.entered?'idle':s.paused||s.hidden?'paused':failed||s.reduced||s.quality==='performance'||s.autoLow?'static':'full'}
 function sync(){
  if(!mounted||disposed)return;
  const next=policy(read());
  if(next!==mode){cancel();mode=next;motion.set(mode==='full');onMode(mode)}
  if(mode==='full'&&id===null)id=requestFrame(frame);
  else if(mode!=='full')cancel();
 }
 function frame(ts){
  id=null;if(disposed||!mounted)return;
  const s=read();
  if(policy(s)!=='full'){sync();return}
  try{motion.tick(ts,s.mood,s.quality)}catch(_){failed=true;sync();return}
  if(s.quality==='auto'){
   if(last!==null&&ts-last>0&&ts-last<200)samples.push(ts-last);
   last=ts;
   if(samples.length>=60){const mean=samples.reduce((a,b)=>a+b,0)/samples.length;reset();if(mean>27&&!s.autoLow)onAutoLow();}
  }else reset();
  sync();
 }
 function mount(){if(mounted||disposed)return;try{motion.init()}catch(_){failed=true}mounted=true;sync()}
 function dispose(){if(disposed)return;disposed=true;cancel();if(mounted)motion.set(false);mode='disposed';onMode(mode)}
 return Object.freeze({mount,sync,dispose});
}
root.CQ_CINEMATIC_PRESENTATION=create;
})(typeof window==='undefined'?globalThis:window);

