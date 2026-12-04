/* AU5: isolated mission lifecycle, analogous to the CO adapter. */
window.CQ_CONTENT.registerMission('AU',host=>{'use strict';
 const root=host.root;let frame=null,active=false,disposed=false,session=0,config='',ready=false,navigating=false,timeout=null;
 const cls=()=>document.documentElement.classList;
 const send=(type,props={})=>frame?.contentWindow?.postMessage({cqAU:true,session,type,...props},'*');
 const current=()=>({checkpoint:host.state().checkpoints.AU,earned:host.state().completed.includes('AU')});
 function stop(){clearTimeout(timeout);timeout=null;ready=false;navigating=false;const old=frame;frame=null;old?.closest('#scene')?.remove();cls().remove('au-active');}
 function mount(){if(!active||disposed)return;stop();session++;config=[host.lang(),host.level(),host.state().mode].join('|');cls().add('au-active');const f=document.createElement('iframe');f.id='auArcade';f.className='au-arcade';f.title='Beach Lights Pop · '+({en:'Australia',es:'Australia',de:'Australien',fr:'Australie'})[host.lang()];f.setAttribute('sandbox','allow-scripts');f.setAttribute('allow','fullscreen');frame=f;const bytes=Uint8Array.from(atob(window.CQ_AU_DOCUMENT),c=>c.charCodeAt(0));f.srcdoc=new TextDecoder().decode(bytes);const section=document.createElement('section');section.id='scene';section.className='view au-view';section.setAttribute('aria-label',f.title);const h=document.createElement('h1');h.className='au-sr-title';h.textContent=f.title;section.append(h,f);root.replaceChildren(section);timeout=setTimeout(()=>{if(active&&!ready){stop();host.nav('atlas');}},12000);}
 function navigate(view){if(!active||navigating||!['atlas','passport'].includes(view)||(view==='passport'&&!current().earned))return;navigating=true;const exit=document.exitFullscreen||document.webkitExitFullscreen;if(document.fullscreenElement===frame&&exit)Promise.resolve(exit.call(document)).catch(()=>{}).finally(()=>{if(active)host.nav(view)});else host.nav(view);}
 function message(e){if(!active||disposed||!frame||e.source!==frame.contentWindow||e.origin!=='null'||host.view()!=='scene')return;const d=e.data;if(!d||d.cqAU!==true)return;
  if(d.type==='ready'&&!ready){ready=true;host.setMissionAudioPaused?.(false);clearTimeout(timeout);frame.focus({preventScroll:true});send('init',{...current(),lang:host.lang(),level:host.level(),mode:host.state().mode,effects:host.state().settings.effects,reduced:host.reduced()});return;}
  if(!ready||d.session!==session)return;if(d.type==='audioPause'){if(!navigating&&typeof d.paused==='boolean')host.setMissionAudioPaused?.(d.paused);return;}
  if(d.type==='action'){const a=d.action;if(!a||!['start','finishRound'].includes(a.type))return;const props=a.type==='start'?{round:a.round}:{round:a.round,stats:a.stats,lang:host.lang(),level:host.level(),mode:host.state().mode};const result=host.missionAct(a.type,props);send(result==='ok'?'ack':'resync',{...current(),action:a.type});}
  else if(d.type==='nav')navigate(d.view);
  else if(d.type==='reset'){const wanted=session;host.confirm('replayAsk',()=>{if(!active||disposed||wanted!==session||host.view()!=='scene')return;if(host.act('resetMission')==='ok')mount();});}
 }
 window.addEventListener('message',message);
 return {enter(){active=true;mount()},leave(){active=false;stop()},dispose(){disposed=true;active=false;stop();window.removeEventListener('message',message);root.replaceChildren()},refresh(){if(active&&config!==[host.lang(),host.level(),host.state().mode].join('|'))mount();else if(active)send('prefs',{reduced:host.reduced()})},reset(){if(active)mount()},visibility(){if(active&&document.hidden)send('pause')},fullscreenChanged(){},snapshot:()=>({auCheckpoint:host.state().checkpoints.AU,auFrameReady:ready})};
});

