'use strict';
// Exact extracted campaign engines; no replacement/mock sanitizer.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),cp=require('node:child_process');
const {ROOT,REL,build}=require('./R6_build_candidate.cjs');
const t=build(fs.readFileSync(path.join(ROOT,REL)));
function engine(html){
 const rt=html.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1];
 const core=rt.slice(rt.indexOf('/* Ordered campaign metadata'),rt.indexOf('window.CQ_COMMON='));
 const context=vm.createContext({crypto:crypto.webcrypto,URLSearchParams});context.window=context;
 vm.runInContext(core,context);return context.CQ;
}
const C=engine(t.html),B=engine(t.rollback),V2='lsh.cq.progress.v2',V3='lsh.cq.progress.v3',MARK=V3+'.initialized.v1',ARC=V3+'.migration-source.v1',all=['IS','MX','ES','PH','CO','JP','AU','ET'];
const fixture=JSON.parse(fs.readFileSync(path.join(ROOT,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const plain=x=>JSON.parse(JSON.stringify(x));
function save(legacy=3){
 const lang='en',level='B2',mode='pair';
 return {...fixture,language:lang,level,mode,visitedIntro:true,currentCountry:'ET',completed:legacy===3?all:all.slice(0,7),artifacts:[...fixture.artifacts,{countryId:'AU',artifactId:'au-summer-lantern'},...(legacy===3?[{countryId:'ET',artifactId:'et-lost-calendar'}]:[])],checkpoints:{...fixture.checkpoints,AU:{missionVersion:1,seed:123456,started:true,rounds:[900,2100,3645].map((score,round)=>({round,stats:{score,hits:[6,8,10][round],shots:[6,8,10][round],quizCorrect:0,powerUsed:0,emptyBoard:false},lang,level,mode}))},ET:{missionVersion:1,seed:777,started:legacy>0,activeRound:legacy>0&&legacy<3?legacy:null,rounds:[1170,2600,4510].slice(0,legacy).map((score,round)=>({round,stats:{score,hearts:[3,1,1][round],fragments:[['moon','star','sun'],['bell','moon','flame','star'],['flame','moon','sun','bell','star']][round]},lang,level,mode}))}},settings:{...fixture.settings,music:false,effects:false,reducedMotion:'on'},finalesSeen:legacy===3?['grand']:[]};
}
function store(entries={},fail=()=>false){
 const m=new Map(Object.entries(entries)),writes=[];
 return {m,writes,getItem(k){return m.has(k)?m.get(k):null},setItem(k,v){if(fail(k,v))throw Error('simulated quota');writes.push(k);m.set(k,v)},removeItem(k){m.delete(k)}};
}
function seeded(legacy=3){return store({[V2]:JSON.stringify(save(legacy))})}
function loaded(s,api=C,key=V3){const v=api.load(s,key);a.notEqual(v.blocked,true,'load must not block');return plain(v.state)}
function reject(s,api=C,key=V3){const before=[...s.m];a.equal(api.load(s,key).blocked,true);a.deepEqual([...s.m],before,'blocked read must preserve stored data')}
test('same rules, protected namespace and legacy migration in forward/rollback, exact source archive',()=>{
 a.equal(C.KEY,V3);a.equal(B.KEY,V3);
 for(const api of [C,B])for(const legacy of [0,1,2,3]){
  const s=seeded(legacy),raw=s.getItem(V2),m=loaded(s,api);
  a.equal(s.getItem(V2),raw);a.deepEqual(JSON.parse(s.getItem(ARC)),{sourceKey:V2,raw});
  a.equal(s.getItem(MARK),'1');a.equal(m.checkpoints.ET.missionVersion,2);a.equal(m.checkpoints.ET.legacyPrefix,legacy);
  a.deepEqual(m.checkpoints.ET.rounds,save(legacy).checkpoints.ET.rounds);
  a.deepEqual(m.completed,save(legacy).completed);a.deepEqual(m.artifacts,save(legacy).artifacts);
  a.deepEqual(loaded(s,api===C?B:C),m);
 }
});
test('both real engines share latest progress; old writes do not replace newer save',()=>{
 const s=seeded(2),m=loaded(s);
 const q=C.rules('ET'),entered=C.reduce(m,{type:'mission',country:'ET',action:{type:'start',round:2}});a.equal(entered.result,'ok');
 const f=C.reduce(entered.state,{type:'mission',country:'ET',action:{type:'finishRound',round:2,stats:{score:4510,hearts:1,fragments:q.sanitize(entered.state.checkpoints.ET,false,777).rounds.length===2?getOrder(t.html,777,2):[],mistakes:2},lang:'en',level:'B2',mode:'pair'}});
 a.equal(f.result,'ok');a.equal(f.state.completed.length,8);a.equal(C.save(s,f.state),true);
 const before=s.getItem(V3);s.setItem(V2,JSON.stringify({...save(2),completed:all.slice(0,7)}));
 a.deepEqual(loaded(s,B),JSON.parse(before));const update=B.reduce(JSON.parse(before),{type:'setting',key:'effects',value:true});
 a.equal(B.save(s,update.state),true);a.equal(loaded(s).settings.effects,true);a.equal(loaded(s).checkpoints.ET.rounds[2].stats.mistakes,2);
});
function getOrder(html,seed,round){
 const rt=html.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1],ctx=vm.createContext({crypto:crypto.webcrypto,URLSearchParams});ctx.window=ctx;
 vm.runInContext(rt.slice(rt.indexOf('/* Ordered campaign metadata'),rt.indexOf('window.CQ_COMMON=')),ctx);return plain(ctx.CQ_ET_R2.orderFor(seed,round));
}
test('reset does not resurrect frozen legacy progress; marker prevents missing-key reimport',()=>{
 const s=seeded(),m=loaded(s),reset=C.reduce(m,{type:'resetProgress'}).state;
 a.equal(C.save(s,reset),true);a.deepEqual(loaded(s,B).completed,[]);a.equal(JSON.parse(s.getItem(V2)).completed.length,8);
 s.removeItem(V3);reject(s,B);
});
test('fresh/legacy v1 fallback and QA partition isolation',()=>{
 const s=store({[V2]:JSON.stringify(save(2)),[V2+'.qa']:JSON.stringify(save(3))});
 a.equal(loaded(s).completed.length,7);a.equal(loaded(s,B,V3+'.qa').completed.length,8);
 a.equal(JSON.parse(s.getItem(V3)).completed.length,7);
 const old=store({'lsh.cq.progress.v1':JSON.stringify(save(3))});
 a.equal(loaded(old).completed.length,8);a.equal(JSON.parse(old.getItem(ARC)).sourceKey,'lsh.cq.progress.v1');
 const fresh=store();a.deepEqual(loaded(fresh).completed,[]);a.equal(fresh.getItem(MARK),'1');
});
test('malformed, future, noncanonical protected or legacy save fails closed',()=>{
 for(const raw of ['{','x'.repeat(65537),JSON.stringify({...save(),schemaVersion:2}),JSON.stringify({...save(),completed:[...all,'XX']}),JSON.stringify({...save(),checkpoints:{...save().checkpoints,ET:{...save().checkpoints.ET,missionVersion:99}}})])reject(store({[V2]:raw}));
 for(const raw of ['{',JSON.stringify({...save(),schemaVersion:9}),JSON.stringify({...plain(C.sanitize(save())),unrecognizedFutureField:true})])reject(store({[V3]:raw,[MARK]:'1',[V2]:JSON.stringify(save())}));
});
test('quota/archive interruption, marker interruption and changed legacy source',()=>{
 for(const key of [ARC,V3,MARK]){
  const raw=JSON.stringify(save()),s=store({[V2]:raw},k=>k===key);
  a.equal(C.load(s).blocked,true);a.equal(s.getItem(V2),raw);
  if(key===ARC)a.equal(s.getItem(V3),null);
  if(key===V3)a.equal(s.getItem(ARC),JSON.stringify({sourceKey:V2,raw}));
  const next=store(Object.fromEntries(s.m));a.equal(loaded(next,B).completed.length,8);
 }
 const raw=JSON.stringify(save()),s=store({[V2]:raw,[ARC]:JSON.stringify({sourceKey:V2,raw})});
 s.setItem(V2,JSON.stringify(save(2)));reject(s);
});
test('actual write failure preserves previous verified progress',()=>{
 const s=seeded(),m=loaded(s),old=s.getItem(V3),failed=store(Object.fromEntries(s.m),k=>k===V3);
 const update=C.reduce(m,{type:'setting',key:'music',value:true}).state;
 a.equal(C.save(failed,update),false);a.equal(failed.getItem(V3),old);
});
