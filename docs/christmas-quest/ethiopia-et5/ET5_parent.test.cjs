'use strict';
function testParent(R,createMission){
 const checks=[];function check(v,label){if(!v)throw Error(label);checks.push(label)}
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const messages=[],classes=new Set(),handlers=new Set(),timers=new Map(),history=[],actions=[];
 let nextTimer=0,confirm=null,activeView='scene',lang='es',level='B2',state={mode:'pair',settings:{effects:false},checkpoints:{ET:R.initial(777)},completed:[]};
 function element(tag){
  const el={tag,id:'',children:[],attrs:{},parent:null,removed:false,setAttribute(k,v){this.attrs[k]=v},append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}},replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.append(...nodes)},closest(q){return q==='#scene'?(this.parent?.id==='scene'?this.parent:null):null},remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}this.removed=true},focus(){}};
  if(tag==='iframe')el.contentWindow={postMessage(d,target){messages.push({data:JSON.parse(JSON.stringify(d)),target,source:el.contentWindow})}};
  return el;
 }
 const root=element('main'),doc={documentElement:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}},createElement:element,hidden:false,fullscreenElement:null};
 const env={document:doc,CQ_ET_DOCUMENT:'WA==',atob:()=> 'X',TextDecoder:class{decode(bytes){return String.fromCharCode(...bytes)}},setTimeout(fn){const id=++nextTimer;timers.set(id,fn);return id},clearTimeout:id=>timers.delete(id),addEventListener(t,fn){if(t==='message')handlers.add(fn)},removeEventListener(t,fn){if(t==='message')handlers.delete(fn)}};
 const host={root,state:()=>state,lang:()=>lang,level:()=>level,reduced:()=>true,view:()=>activeView,
  nav(view){history.push(view);activeView=view},missionAct(type,props){actions.push({type,...props});const res=R.reduce(state.checkpoints.ET,{type,...props});if(res.result==='ok'){state.checkpoints.ET=res.checkpoint;if(R.isComplete(res.checkpoint)&&!state.completed.includes('ET'))state.completed.push('ET')}return res.result},act(type){if(type==='resetMission'){state.checkpoints.ET=R.initial(778);return 'ok'}return 'stale'},confirm(k,fn){check(k==='replayAsk','shell confirmation contract');confirm=fn}};
 const mission=createMission(host,env),frame=()=>root.children[0]?.children[1],last=()=>messages.at(-1)?.data;
 function dispatch(data,source=frame()?.contentWindow,origin='null'){for(const fn of handlers)fn({data:{cqET:true,...data},source,origin})}
 const orders=[['moon','star','sun'],['bell','moon','flame','star'],['flame','moon','sun','bell','star']];
 mission.enter();const first=frame();check(first.attrs.sandbox==='allow-scripts'&&first.attrs.allow==='fullscreen'&&classes.has('et-active'),'isolated mount');
 check(first.srcdoc==='X','offline srcdoc');
 dispatch({type:'ready',session:null},{});check(messages.length===0,'reject foreign window');
 dispatch({type:'ready',session:null},first.contentWindow,'https://foreign.invalid');check(messages.length===0,'reject non-opaque origin');
 dispatch({type:'ready',session:null});check(last().type==='init'&&last().session===1&&last().lang==='es'&&last().level==='B2'&&last().mode==='pair','canonical handshake');
 check(timers.size===0&&mission.snapshot().etFrameReady,'ready clears timeout');
 dispatch({type:'nav',session:1,view:'passport'});check(history.length===0,'passport not available before earning');
 dispatch({type:'action',session:0,requestId:1,action:{type:'start',round:0}});check(actions.length===0,'reject stale session');
 dispatch({type:'action',session:1,requestId:1,action:{type:'start',round:0}});check(last().type==='ack'&&state.checkpoints.ET.activeRound===0,'start acknowledged');
 dispatch({type:'action',session:1,requestId:1,action:{type:'finishRound',round:0}});check(actions.length===1&&last().type==='resync','duplicate request cannot mutate');
 dispatch({type:'action',session:1,requestId:2,action:{type:'finishRound',round:0,stats:{score:1070,hearts:1,fragments:orders[0]},lang:'evil',level:'C9',mode:'solo'}});check(last().type==='ack'&&state.checkpoints.ET.rounds.length===1,'first round stored');
 check(actions[1].lang==='es'&&actions[1].level==='B2'&&actions[1].mode==='pair','child cannot override configuration');
 const saved=JSON.stringify(state.checkpoints.ET);
 lang='fr';level='C1';mission.refresh();const second=frame();check(second!==first&&first.parent.removed,'configuration remounts old frame');
 dispatch({type:'ready',session:null},first.contentWindow);check(!mission.snapshot().etFrameReady,'old frame handshake rejected');
 dispatch({type:'ready',session:null});check(last().session===2&&JSON.stringify(last().checkpoint)===saved&&last().lang==='fr','resume uses stored boundary with new configuration');
 dispatch({type:'sync',session:2,requestId:1});check(last().type==='resync'&&actions.length===2,'sync consumes lost action without applying');
 dispatch({type:'action',session:2,requestId:2,action:{type:'start',round:1}});check(last().type==='ack','next start after sync');
 dispatch({type:'action',session:2,requestId:3,action:{type:'finishRound',round:2,stats:{score:4225,hearts:1,fragments:orders[2]}}});check(last().type==='resync'&&state.checkpoints.ET.rounds.length===1,'skipped round rejected');
 dispatch({type:'action',session:2,requestId:4,action:{type:'finishRound',round:1,stats:{score:2315,hearts:1,fragments:orders[1]}}});check(last().type==='ack'&&!last().earned,'second room does not award artifact');
 dispatch({type:'action',session:2,requestId:5,action:{type:'start',round:2}});check(last().type==='ack','third start');
 dispatch({type:'action',session:2,requestId:6,action:{type:'finishRound',round:2,stats:{score:4225,hearts:1,fragments:orders[2]}}});check(last().type==='ack'&&last().earned&&same(state.completed,['ET']),'third room earns artifact once');
 dispatch({type:'action',session:2,requestId:6,action:{type:'finishRound',round:2,stats:{score:4225,hearts:1,fragments:orders[2]}}});check(last().type==='resync'&&same(state.completed,['ET']),'duplicate final acknowledgement cannot re-award');
 const complete=JSON.stringify(state.checkpoints.ET);
 dispatch({type:'reset',session:2});check(typeof confirm==='function'&&JSON.stringify(state.checkpoints.ET)===complete,'replay requires confirmation');
 confirm=null;dispatch({type:'reset',session:2});check(typeof confirm==='function','cancel then replay allowed');
 confirm();check(state.checkpoints.ET.rounds.length===0&&same(state.completed,['ET']),'confirmed replay resets only checkpoint');
 dispatch({type:'ready',session:null});check(last().session===3&&last().earned,'replay retains earned passport');
 doc.hidden=true;mission.visibility();check(last().type==='pause','pause on hidden page');
 dispatch({type:'nav',session:3,view:'passport'});check(history.at(-1)==='passport','passport navigation allowed after award');
 mission.leave();check(!classes.has('et-active')&&!frame(),'leave disposes frame');
 activeView='scene';mission.enter();const timed=[...timers.values()][0];timed();check(history.at(-1)==='atlas'&&!frame(),'unready iframe times out to atlas');
 mission.dispose();check(handlers.size===0&&timers.size===0,'dispose removes listener and timer');
 return checks;
}
const checks=testParent(require('./ET5_rules.cjs'),require('./ET5_parent.cjs').createETMission);
for(const name of checks)console.log('PASS '+name);
console.log('ET5 parent adapter: '+checks.length+'/'+checks.length+' mock-host checks passed');
