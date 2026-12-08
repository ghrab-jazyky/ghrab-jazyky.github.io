/* Aurora D11: presentation lifecycle around existing motion; no game state or audio ownership. */
(function(root){'use strict';
// React to repeated missed frames before they disappear into a long average.
const AUTO_WARMUP_MS=1000, AUTO_SAMPLE_SIZE=24, AUTO_SLOW_INTERVAL=34, AUTO_SLOW_FRAMES=2, AUTO_SLOW_MEAN=27;
function create({motion,read,onMode,onAutoLow,requestFrame,cancelFrame}){
 let mounted=false,disposed=false,failed=false,mode=null,id=null,autoStartedAt=null,last=null,samples=[];
 const clearSample=()=>{last=null;samples=[]};
 const reset=()=>{autoStartedAt=null;clearSample()};
 function cancel(){if(id!==null)cancelFrame(id);id=null;reset()}
 function policy(s){return !s.entered?'idle':s.paused||s.hidden?'paused':failed||s.reduced||s.quality==='performance'||(s.quality==='auto'&&s.autoLow)?'static':'full'}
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
   // Let entry and resume finish rendering before judging steady performance.
   autoStartedAt??=ts;
   if(ts-autoStartedAt<AUTO_WARMUP_MS){sync();return}
   if(last!==null&&ts-last>0&&ts-last<200)samples.push(ts-last);
   last=ts;
   if(samples.length>=AUTO_SAMPLE_SIZE){
    const mean=samples.reduce((total,interval)=>total+interval,0)/samples.length;
    const slowFrames=samples.filter(interval=>interval>AUTO_SLOW_INTERVAL).length;
    clearSample();
    if(mean>AUTO_SLOW_MEAN||slowFrames>=AUTO_SLOW_FRAMES)onAutoLow();
   }
  }else reset();
  sync();
 }
 function mount(){if(mounted||disposed)return;try{motion.init()}catch(_){failed=true}mounted=true;sync()}
 function dispose(){if(disposed)return;disposed=true;cancel();if(mounted)motion.set(false);mode='disposed';onMode(mode)}
 return Object.freeze({mount,sync,dispose});
}
root.CQ_CINEMATIC_PRESENTATION=create;
})(typeof window==='undefined'?globalThis:window);

