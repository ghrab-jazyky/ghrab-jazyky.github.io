'use strict';
// Test-side planner only: no production changes and no access to live storage.
// Step-mode transitions are read from the exact candidate's immutable child.
// Actual browsers subsequently execute and validate every planned key.
const vm=require('node:vm'),a=require('node:assert/strict'),crypto=require('node:crypto');
function simulator(child){
 a.equal(crypto.createHash('sha256').update(child).digest('hex'),'0c87abb7414ab63a8b2c8d3bedfe99ef0fcbd6db9eae6cd45fabf54e72dd183f','exact audited R8 child');
 const script=child.match(/<script>([\s\S]*?)<\/script>/)[1],lines=script.split('\n');
 const one=prefix=>{const m=lines.filter(x=>x.startsWith(prefix));a.equal(m.length,1,prefix);return m[0]};
 const cfg=one('const LEVELS='),layout=script.slice(script.indexOf('function layout(z,i){'),script.indexOf('/* CQ-R2.1:'));
 const rules=script.slice(script.indexOf('/* CQ-R2.1:'),script.indexOf('(function game(){'));
 const mechanics=['function hit(','function collect(','function ray(','function arm(','function fire(','function freeze(','function neighbors(','function target(','function foeMove(','const active=','function danger(','function advance(','function move(','function wait('].map(one).join('\n');
 const initCode=`
 const R2=globalThis.CQ_ET_R2,dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 let locale='en',level='B1',mode='solo',campaignSeed,i,z,g,p,foes,frags,items,powers,hp,score,base,charge,blast,phase,step=true,clock,tick,guard,frozen,mistakes,requiredOrder,openedSeals,pendingWrong;
 function say(){} function tone(){} function burst(){} function update(){}
 function complete(){charge=blast=null;score+=300+i*150+hp*50;phase='reveal'}
 function init(seed,round,points){campaignSeed=seed;i=round;const cfg=LEVELS[i],placed=R2.placementFor(seed,i);z={...cfg,pieces:cfg.pieces.map(([x,y],j)=>[x,y,placed[j]])};requiredOrder=R2.orderFor(seed,i);mistakes=0;openedSeals=new Set();pendingWrong=null;g=layout(z,i);p={x:z.start[0],y:z.start[1],vx:z.start[0],vy:z.start[1],face:1};foes=z.enemies.map(([x,y,type],j)=>({x,y,vx:x,vy:y,type,j,stun:0,next:0,dx:j%2?1:-1,dy:0}));frags=[];items=z.items.map(([x,y,type])=>({x,y,type,used:false}));powers={shield:0,surge:0,freeze:0};hp=3;score=base=points;charge=blast=null;clock=tick=guard=frozen=0;phase='play';return snapshot()}
 function snapshot(){return JSON.parse(JSON.stringify({i,z,g,p,foes,frags,items,powers,hp,score,base,charge,phase,tick,guard,frozen,mistakes,requiredOrder,openedSeals:[...openedSeals],pendingWrong}))}
 function restore(s){({i,z,g,p,foes,frags,items,powers,hp,score,base,charge,phase,tick,guard,frozen,mistakes,requiredOrder,pendingWrong}=JSON.parse(JSON.stringify(s)));openedSeals=new Set(s.openedSeals);clock=tick*450;blast=null;return snapshot()}
 function action(k){if(k==='Space')arm();else if(k==='f')freeze();else if(k==='.')wait();else {const j=['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].indexOf(k);if(j<0)throw Error('key '+k);move(...dirs[j])}return snapshot()}
 `;
 const src=[cfg,layout,rules,one('const symbols='),one('const key='),initCode,mechanics,';({init,action,snapshot,restore})'].join('\n');
 return vm.runInNewContext(src,{}, {filename:'candidate-step-test-vm.js'});
}
const dirs=[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']];
const key=(x,y)=>x+','+y,man=(x,y,u,v)=>Math.abs(x-u)+Math.abs(y-v);
function route(s,to,{allowMist=true,avoid=new Set(),visits=new Map(),risk=0,jitter=0,random=()=>0}={}){
 const start=[s.p.x,s.p.y],q=[{x:start[0],y:start[1],cost:0,path:[]}],best=new Map([[key(...start),0]]);
 for(;q.length;){q.sort((a,b)=>a.cost-b.cost);const n=q.shift();if(n.x===to[0]&&n.y===to[1])return n.path;if(n.cost>best.get(key(n.x,n.y)))continue;
  for(const [dx,dy,k] of dirs){const x=n.x+dx,y=n.y+dy,t=s.g[y]?.[x],id=key(x,y);if((t!=='.'&&!(allowMist&&t==='M'))||avoid.has(id))continue;
   const near=s.foes.reduce((r,f)=>r+(f.stun||s.frozen?0:Math.max(0,3-man(x,y,f.x,f.y))),0),trap=s.z.traps.some(h=>h[0]===x&&h[1]===y)?1:0;
   const cost=n.cost+1+(t==='M'?3:0)+risk*(near*.75+trap*2)+(visits.get(id)||0)*.05+jitter*random();
   if(cost>=(best.get(id)??Infinity))continue;best.set(id,cost);q.push({x,y,cost,path:[...n.path,k]})
  }
 }return null;
}
function escape(sim,s,avoid){
 const n=s.charge.steps,initial=s,options=[];
 function visit(st,path){
  if(!st.charge||path.length===n||st.phase!=='play'){
   const loss=(st.hp<initial.hp?initial.hp-st.hp:0)+(st.hp>initial.hp?4:0),wrong=st.mistakes-initial.mistakes;
   options.push({path,rank:loss*100+wrong*60+(initial.powers.shield-st.powers.shield)*8+(st.p.x===st.z.start[0]&&st.p.y===st.z.start[1]&&path.length>0?30:0)-st.frags.length*20+path.length*.1});return;
  }
  for(const [dx,dy,k] of [...dirs,[0,0,'.']]){const x=st.p.x+dx,y=st.p.y+dy;if(k!=='.'&&(st.g[y]?.[x]!=='.'||(st.charge.x===x&&st.charge.y===y)||avoid.has(key(x,y))))continue;
   sim.restore(st);visit(sim.action(k),[...path,k]);
  }
 }
 visit(s,[]);sim.restore(s);options.sort((a,b)=>a.rank-b.rank);return options[0]?.path||Array(n).fill('.');
}
function plan(sim,seed,round,base,{limit=1000,tries=16}={}){
 for(let attempt=0;attempt<tries;attempt++){
  let s=sim.init(seed,round,base),actions=[],visits=new Map(),routeQueue=[],targetKey='',lastCount=0,prng=(seed^Math.imul(attempt+1,0x9e3779b9))>>>0;
  const random=()=>{prng=(Math.imul(prng,1664525)+1013904223)>>>0;return prng/4294967296};
  const apply=k=>{actions.push(k);const prior=s;s=sim.action(k);if(s.frags.length!==lastCount){lastCount=s.frags.length;visits.clear();routeQueue=[]}if(k.startsWith('Arrow')&&Math.abs(prior.p.x-s.p.x)+Math.abs(prior.p.y-s.p.y)!==1)routeQueue=[];return s};
  while(actions.length<limit&&s.phase==='play'){
   const target=s.requiredOrder[s.frags.length],via=[s.z.exit[0],s.z.exit[1]+1];
   // Reproduce the actual reported upward final D-pad step in room 3.
   if(!target&&s.p.x===via[0]&&s.p.y===via[1]){apply('ArrowUp');continue}
   const goal=target?s.z.pieces.find(v=>v[2]===target).slice(0,2):via;
   const avoid=new Set(s.z.pieces.filter(v=>v[2]!==target&&!s.frags.includes(v[2])).map(v=>key(...v)));avoid.add(key(...s.z.exit));
   if(targetKey!==key(...goal)){targetKey=key(...goal);routeQueue=[];visits.clear()}
   const here=key(s.p.x,s.p.y);visits.set(here,(visits.get(here)||0)+1);
   if(s.charge){for(const k of escape(sim,s,avoid)){apply(k);if(!s.charge||s.phase!=='play')break}routeQueue=[];continue}
   if(s.powers.freeze&&!s.frozen&&s.foes.some(f=>!f.stun&&man(s.p.x,s.p.y,f.x,f.y)<=3)){apply('f');continue}
   if(!routeQueue.length){const risk=attempt===0?.8:[.2,1.4,2.4,.4][attempt%4];routeQueue=route(s,goal,{avoid,visits,risk,jitter:attempt?1:0,random})||route(s,goal,{avoid:new Set([key(...s.z.exit)]),visits,risk,jitter:attempt?1:0,random});if(!routeQueue?.length){apply('.');continue}}
   const k=routeQueue.shift(),[dx,dy]=dirs.find(d=>d[2]===k),x=s.p.x+dx,y=s.p.y+dy;
   if(s.g[y]?.[x]==='M'){apply('Space');routeQueue=[]}else if(s.g[y]?.[x]==='.'){apply(k)}else routeQueue=[];
  }
  if(s.phase==='reveal'&&s.frags.length===s.z.pieces.length&&s.mistakes===0&&actions.at(-1)==='ArrowUp'){return {actions,stats:{score:s.score,hearts:s.hp,fragments:s.frags,mistakes:s.mistakes},attempt}}
 }
 throw Error('step planner failed: '+[seed,round,base]);
}
module.exports={simulator,plan};
