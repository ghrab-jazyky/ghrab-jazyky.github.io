window.CQ_CONTENT.registerMission("ET",(function createETMission(host,env){
 'use strict';env=env||window;
 const doc=env.document,root=host.root,cls=()=>doc.documentElement.classList;
 let frame=null,active=false,disposed=false,session=0,config='',ready=false,navigating=false,timeout=null,lastRequest=0;
 const send=(type,props={})=>frame?.contentWindow?.postMessage({cqET:true,session,type,...props},'*');
 const current=()=>({checkpoint:host.state().checkpoints.ET,earned:host.state().completed.includes('ET')});
 const getConfig=()=>[host.lang(),host.level(),host.state().mode].join('|');
 function stop(){
  env.clearTimeout(timeout);timeout=null;ready=false;navigating=false;lastRequest=0;
  const old=frame;frame=null;old?.closest('#scene')?.remove();cls().remove('et-active');
 }
 function mount(){
  if(!active||disposed)return;stop();session++;config=getConfig();cls().add('et-active');
  const f=doc.createElement('iframe');f.id='etArcade';f.className='et-arcade';
  f.title='The Lost Calendar · '+({en:'Ethiopia',es:'Etiopía',de:'Äthiopien',fr:'Éthiopie'})[host.lang()];
  f.setAttribute('sandbox','allow-scripts');f.setAttribute('allow','fullscreen *');f.setAttribute('allowfullscreen','');
  frame=f;const bytes=Uint8Array.from(env.atob(env.CQ_ET_DOCUMENT),c=>c.charCodeAt(0));
  f.srcdoc=new env.TextDecoder().decode(bytes);
  const section=doc.createElement('section');section.id='scene';section.className='view et-view';section.setAttribute('aria-label',f.title);
  const h=doc.createElement('h1');h.className='et-sr-title';h.textContent=f.title;
  section.append(h,f);root.replaceChildren(section);
  const mounted=session;timeout=env.setTimeout(()=>{if(active&&!ready&&mounted===session){stop();host.nav('atlas')}},12000);
 }
 function navigate(view,finished=false){
  if(!active||navigating)return;
  if(finished){if(view!=='finale'||!current().earned)return}
  else if(!['atlas','passport'].includes(view)||(view==='passport'&&!current().earned))return;
  navigating=true;const mounted=session;
  const go=()=>{if(active&&!disposed&&mounted===session)host.nav(view)};
  const exit=doc.exitFullscreen||doc.webkitExitFullscreen;
  if(doc.fullscreenElement===frame&&exit)Promise.resolve(exit.call(doc)).catch(()=>{}).finally(go);else go();
 }
 const idOK=n=>Number.isSafeInteger(n)&&n>=1;
 function message(e){
  if(!active||disposed||!frame||e.source!==frame.contentWindow||e.origin!=='null'||host.view()!=='scene')return;
  const d=e.data;if(!d||d.cqET!==true)return;
  if(d.type==='ready'&&!ready&&d.session===null){
   ready=true;host.setMissionAudioPaused?.(false);env.clearTimeout(timeout);timeout=null;frame.focus({preventScroll:true});
   send('init',{...current(),lang:host.lang(),level:host.level(),mode:host.state().mode,effects:host.state().settings.effects,reduced:host.reduced()});return;
  }
  if(!ready||d.session!==session||navigating)return;if(d.type==='audioPause'){if(typeof d.paused==='boolean')host.setMissionAudioPaused?.(d.paused);return;}
  if(d.type==='action'){
   const a=d.action,id=d.requestId;
   if(!idOK(id))return;
   if(id!==lastRequest+1||!a||!['start','finishRound'].includes(a.type)){
    send('resync',{...current(),requestId:id});return;
   }
   lastRequest=id;
   const props=a.type==='start'?{round:a.round}:{round:a.round,stats:a.stats,lang:host.lang(),level:host.level(),mode:host.state().mode};
   const earnedBefore=current().earned;
   const result=host.missionAct(a.type,props,d.audio===true);
   const snapshot=current();
   send(result==='ok'?'ack':'resync',{...snapshot,action:a.type,requestId:id});
   if(result==='ok'&&!earnedBefore&&snapshot.earned)navigate('finale',true);
  }else if(d.type==='sync'&&idOK(d.requestId)){
   if(d.requestId===lastRequest+1)lastRequest=d.requestId;
   send('resync',{...current(),requestId:d.requestId});
  }else if(d.type==='nav')navigate(d.view);
  else if(d.type==='reset'&&current().earned){
   const wanted=session;
   host.confirm('replayAsk',()=>{if(!active||disposed||wanted!==session||host.view()!=='scene')return;if(host.act('resetMission')==='ok')mount()});
  }
 }
 env.addEventListener('message',message);
 return {
  enter(){active=true;mount()},leave(){active=false;stop()},
  dispose(){disposed=true;active=false;stop();env.removeEventListener('message',message);root.replaceChildren()},
  refresh(){if(active&&config!==getConfig())mount();else if(active)send('prefs',{effects:host.state().settings.effects,reduced:host.reduced()})},
  reset(){if(active)mount()},visibility(){if(active&&doc.hidden)send('pause')},fullscreenChanged(){},
  snapshot:()=>({etCheckpoint:host.state().checkpoints.ET,etFrameReady:ready})
 };
}));

