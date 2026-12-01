'use strict';
// Same pure source is evaluated by Node and the connected development check.
// No assertion here substitutes for a real browser or independent language audit.
function runChecks(R){
 let assertions=0;
 const ok=(v,m)=>{assertions++;if(!v)throw Error(m)};
 const eq=(x,y,m)=>ok(JSON.stringify(x)===JSON.stringify(y),m);
 const permutations=a=>a.length===0?[[]]:a.flatMap((v,i)=>permutations(a.filter((_,j)=>j!==i)).map(p=>[v,...p]));
 const coverage=[new Set(),new Set(),new Set()],positions=[new Set(),new Set(),new Set()];
 for(let seed=1;seed<=4096;seed++)for(let r=0;r<3;r++){
  const order=R.orderFor(seed,r);
  eq(order,R.orderFor(seed,r),'determinism');
  eq([...order].sort(),[...R.legacyOrders[r]].sort(),'symbol identity');
  coverage[r].add(order.join('|'));
  const placement=R.placementFor(seed,r);
  eq(placement,R.placementFor(seed,r),'placement deterministic');
  eq([...placement].sort(),[...R.legacyOrders[r]].sort(),'placement symbol multiset');positions[r].add(placement.join('|'));
 }
 eq(coverage.map(x=>x.size),[6,24,120],'all permutations represented');
 eq(positions.map(x=>x.size),[6,24,120],'all placements represented');
 let generated=0,relations=0;
 for(let r=0;r<3;r++){
  const orders=permutations(R.legacyOrders[r]),seedFor=new Map();
  for(let seed=1;seed<=4096&&seedFor.size<orders.length;seed++)seedFor.set(R.orderFor(seed,r).join('|'),seed);
  for(const expected of orders)for(const lang of R.langs)for(const level of R.levels)for(const mode of R.modes){
   const b=R.briefing(seedFor.get(expected.join('|')),r,lang,level,mode);
   ok(b.lines.length>=2&&b.lines.every(x=>typeof x==='string'&&x.length>5),'nonempty localized lines');
   eq(b.pair!==null,mode==='pair','pair briefing separate');
   const solutions=orders.filter(p=>b.relations.every(([x,y])=>p.indexOf(y)===p.indexOf(x)+1));
   eq(solutions,[expected],'unique adjacency solution');
   if(['B1','B2','C1','C2'].includes(level)){
    ok(b.relations[0][0]!==expected[0],'advanced relation order must not expose route');relations++;
   }
   generated++;
  }
 }
 eq(generated,7200,'all 150 order variants x 24 languages/levels x 2 modes');
 for(let r=0;r<3;r++){
  eq(R.wrongChoice({round:r,base:500,score:600,mistakes:1}),{score:600-(40+15*r),mistakes:2,reseal:true,reopenReward:0},'penalty/reseal/no farming');
  eq(R.wrongChoice({round:r,base:500,score:500,mistakes:0}),{score:500,mistakes:1,reseal:true,reopenReward:0},'reseal even when score floor reached');
 }
 const {rules}=R,seed=777,legacy=[1170,2600,4510].map((score,round)=>({round,stats:{score,hearts:[3,1,1][round],fragments:[...R.legacyOrders[round]]},lang:'en',level:'B1',mode:'solo'}));
 for(let n=0;n<=3;n++){
  let raw={missionVersion:1,seed,started:true,activeRound:n===3?null:n,rounds:legacy.slice(0,n)};
  let c=rules.sanitize(raw,false,1);
  eq(c.rounds,raw.rounds,'legacy records preserved');eq(c.legacyPrefix,n,'legacy prefix');eq(c.activeRound,null,'legacy active round restarts');
  eq(rules.sanitize(c,false,1),c,'migration idempotent');eq(rules.isComplete(c),n===3,'legacy completion preserved');
  for(let r=n;r<3;r++){
   const order=R.orderFor(seed,r),good={type:'finishRound',round:r,stats:{score:(c.rounds.at(-1)?.stats.score||0)+300+r*150+50,hearts:1,fragments:order,mistakes:2},lang:'fr',level:'C2',mode:'pair'};
   eq(rules.reduce(c,good).result,'stale','finish requires acknowledged start');
   let start=rules.reduce(c,{type:'start',round:r});eq(start.result,'ok','start');c=start.checkpoint;
   const bad={...good,stats:{...good.stats,fragments:[...order].reverse()}};
   eq(rules.reduce(c,bad).result,'stale','reject wrong order');eq(rules.reduce(c,{...good,stats:{...good.stats,mistakes:-1}}).result,'stale','reject malformed mistakes');
   const end=rules.reduce(c,good);eq(end.result,'ok','accept valid new order');c=end.checkpoint;
   eq(rules.sanitize(c,false,1),c,'mixed legacy/new persistence');
  }
  eq(c.rounds.slice(0,n),raw.rounds,'legacy prefix remains byte-equivalent');ok(rules.isComplete(c),'complete after new rounds');
 }
 let cp=rules.initial(seed);eq(cp.missionVersion,2,'new schema');eq(cp.legacyPrefix,0,'no historical bypass');
 const bad={...cp,legacyPrefix:3};eq(rules.sanitize(bad,false,1),cp,'reject inconsistent legacy prefix');
 return {assertions,permutationCoverage:coverage.map(x=>x.size),placementCoverage:positions.map(x=>x.size),briefings:generated,advancedBriefings:relations,legacyMigrationCases:4,scope:'pure shared module only; no browser, production or linguistic certification'};
}
module.exports={runChecks};
if(require.main===module)console.log(JSON.stringify(runChecks(require('./R2_core.cjs')),null,2));
