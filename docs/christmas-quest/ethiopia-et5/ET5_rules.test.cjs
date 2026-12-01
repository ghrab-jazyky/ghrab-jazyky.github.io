'use strict';
const ET=require('./ET5_rules.cjs');
function verify(ET){
let checks=0;const ok=(v,n)=>{if(!v)throw Error(n);checks++};
const orders=[['moon','star','sun'],['bell','moon','flame','star'],['flame','moon','sun','bell','star']];
const gains=[1430,1970,2475],scores=[1070,2315,4225],cfg={lang:'en',level:'B1',mode:'solo'};
const record=(r,score=scores[r],hearts=1,config=cfg)=>({type:'finishRound',round:r,stats:{score,hearts,fragments:[...orders[r]]},...config});
const initial=()=>ET.initial(123456),start=(cp,r)=>ET.reduce(cp,{type:'start',round:r}),finish=(cp,a)=>ET.reduce(cp,a);
let cp=initial();
ok(cp.seed===123456&&cp.rounds.length===0&&!cp.started&&cp.activeRound===null,'initial checkpoint');
ok(ET.initial(0).seed===1&&ET.initial(-1).seed===1&&ET.initial(4294967296).seed===1,'invalid seed fallback');
ok(!ET.hasProgress(cp)&&!ET.isComplete(cp),'initial status');
ok(finish(cp,record(0)).result==='stale','finish before start');
ok(start(cp,1).result==='stale','cannot skip first round');
ok(start(cp,0).result==='ok','start first round');cp=start(cp,0).checkpoint;
ok(ET.hasProgress(cp)&&!ET.isComplete(cp)&&cp.activeRound===0,'started status');
ok(ET.sanitize(JSON.parse(JSON.stringify(cp)),false,999).activeRound===0,'restore active round at validated boundary');
ok(ET.sanitize({...cp,activeRound:1},false,999).activeRound===null,'reject stale active round');
ok(start(cp,0).result==='ok','repeat start is idempotent');
const snapshot=JSON.stringify(cp);
for(const value of [null,undefined,[],true,{},'start',{type:'other',round:0},{type:'finishRound',round:0,stats:null}]){
 const result=finish(cp,value);ok(result.result==='stale'&&result.checkpoint===cp,'reject malformed action');
}
for(const v of [0,2.1,4,NaN,'2']){
 const a=record(0);a.stats.hearts=v;ok(finish(cp,a).result==='stale','invalid hearts');
}
for(const v of [-1,349,1331,1431,Infinity,NaN,1070.5,'1070']){
 const a=record(0);a.stats.score=v;ok(finish(cp,a).result==='stale','invalid score');
}
for(const v of [[],['moon','star'],['moon','moon','sun'],['star','moon','sun'],['moon','star','sun','bell'],['moon','star',null]]){
 const a=record(0);a.stats.fragments=v;ok(finish(cp,a).result==='stale','invalid fragment sequence');
}
for(const [k,v] of [['lang','cz'],['level','B3'],['mode','admin'],['lang',null],['level',1],['mode',{}]]){
 const a=record(0);a[k]=v;ok(finish(cp,a).result==='stale','invalid configuration '+k);
}
ok(JSON.stringify(cp)===snapshot,'rejected actions do not mutate checkpoint');
for(let r=0;r<3;r++){
 let s=start(cp,r);ok(s.result==='ok','start round '+r);cp=s.checkpoint;
 let a=record(r);let before=JSON.stringify(cp),res=finish(cp,a);
 ok(res.result==='ok'&&res.checkpoint.rounds.length===r+1&&res.checkpoint.activeRound===null,'complete round '+r);
 ok(JSON.stringify(cp)===before,'immutable state');
 cp=res.checkpoint;a.stats.fragments[0]='spoof';
 ok(cp.rounds[r].stats.fragments[0]===orders[r][0],'no alias to action');
 ok(finish(cp,record(r)).result==='stale','stale duplicate finish');
 if(r<2)ok(finish(cp,record(r+1)).result==='stale','later finish requires its own start');
 ok(ET.isComplete(cp)===(r===2),'artifact gate '+r);
 let restored=ET.sanitize(JSON.parse(JSON.stringify(cp)),false,999);
 ok(JSON.stringify(restored)===JSON.stringify(cp),'round-boundary restore '+r);
}
ok(cp.rounds[2].stats.score===4225,'certified playthrough fixture');
ok(start(cp,3).result==='stale'&&finish(cp,{type:'finishRound',round:3}).result==='stale','no fourth round');
ok(ET.earnedEggs(cp).length===0&&ET.artifactId==='et-lost-calendar','artifact contract');
let bad=JSON.parse(JSON.stringify(cp));bad.rounds[1].stats.fragments.reverse();
ok(ET.sanitize({...bad,activeRound:1},false,99).rounds.length===1&&!ET.isComplete(bad)&&ET.sanitize({...bad,activeRound:1},false,99).activeRound===null,'malformed saved later round truncates prefix and clears active round');
bad=JSON.parse(JSON.stringify(cp));bad.rounds[2].stats.score=999999;
ok(ET.sanitize(bad,false,99).rounds.length===2&&!ET.isComplete(bad),'inflated score cannot unlock artifact');
ok(ET.sanitize({missionVersion:9,seed:44,rounds:cp.rounds},false,99).rounds.length===0,'unknown mission version');
ok(ET.sanitize({missionVersion:1,seed:0,started:'yes',rounds:[]},false,99).seed===99,'safe fallback seed');
ok(!ET.hasProgress({missionVersion:1,started:'yes',rounds:[]}), 'strict started boolean');
let lower=initial(),upper=initial();
for(let r=0;r<3;r++){
 lower=start(lower,r).checkpoint;upper=start(upper,r).checkpoint;
 const l=lower.rounds.at(-1)?.stats.score||0,u=upper.rounds.at(-1)?.stats.score||0;
 let lo=record(r,l+300+r*150+50,1),hi=record(r,u+gains[r],3);
 ok(finish(lower,lo).result==='ok','minimum legitimate score '+r);
 ok(finish(upper,hi).result==='ok','maximum legitimate score '+r);
 lower=finish(lower,lo).checkpoint;upper=finish(upper,hi).checkpoint;
}
for(const lang of ['en','es','de','fr'])for(const level of ['A1','A2','B1','B2','C1','C2'])for(const mode of ['solo','pair']){
 let c=start(initial(),0).checkpoint;
 const res=finish(c,record(0,1070,1,{lang,level,mode}));
 ok(res.result==='ok'&&res.checkpoint.rounds[0].lang===lang&&res.checkpoint.rounds[0].level===level&&res.checkpoint.rounds[0].mode===mode,'valid canonical variant '+lang+'/'+level+'/'+mode);
}
let changed=initial();
for(let r=0;r<3;r++){changed=start(changed,r).checkpoint;changed=finish(changed,record(r,scores[r],1,[cfg,{lang:'es',level:'A1',mode:'pair'},{lang:'fr',level:'C2',mode:'solo'}][r])).checkpoint}
ok(ET.isComplete(changed)&&changed.rounds[1].lang==='es','configuration change only at round boundary');
return checks;
}
console.log('PASS ET5 rules',verify(ET));
