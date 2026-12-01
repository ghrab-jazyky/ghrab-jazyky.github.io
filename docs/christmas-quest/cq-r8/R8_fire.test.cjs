'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),a=require('node:assert/strict'),{test}=require('node:test');
const {build,ROOT,REL}=require('./R8_build_candidate.cjs');
const t=build(fs.readFileSync(path.join(ROOT,REL)));
const script=h=>h.match(/<script>([\s\S]*?)<\/script>/)[1],old=script(t.oldChild),next=script(t.child);
function run(source,tiles,scored,step,self,lang){
 const g=[tiles.split('')],openedSeals=new Set(scored),coords=g[0].map((_,x)=>({x,y:0})),calls=[];
 const c={g,openedSeals,charge:{x:0,y:0},blast:null,score:100,foes:[{x:0,y:0,stun:0},{x:99,y:99,stun:0}],step,p:self?{x:0,y:0}:{x:99,y:99},locale:lang,ray:()=>coords,key:(x,y)=>x+','+y,cell:(x,y)=>g[y][x],P:()=>Array(7).fill('color'),burst:(...x)=>calls.push(['burst',...x]),tone:(...x)=>calls.push(['tone',...x]),say:m=>{c.message=m},hit:(...x)=>calls.push(['hit',...x]),collect:()=>calls.push(['collect'])};
 const ui=source.match(/^const ET4_BANK=(\{[^\n]*\}),ET4_UI=(\{[^\n]*\});$/m)[2];
 const loc=source.match(/^function T4\(value\)\{[\s\S]*?^\}/m)[0];
 const fire=source.match(/^function fire\(\)\{[^\n]*\}/m)[0];
 vm.runInNewContext('const ET4_UI='+ui+';const pick=(es,de,fr)=>({es,de,fr}[locale]);'+loc+'\n'+fire+'\nfire();localized=T4(message);',c);
 return {message:c.message,localized:c.localized,state:{g:c.g,opened:[...c.openedSeals],score:c.score,blast:c.blast,charge:c.charge,foes:c.foes,calls}};
}
const expected=(lang,n)=>lang==='en'?n+' mist '+(n===1?'seal':'seals')+' dispelled.':lang==='es'?n+(n===1?' sello eliminado.':' sellos eliminados.'):lang==='de'?n+' Nebelsiegel entfernt.':n+(n===1?' sceau dissipé.':' sceaux dissipés.');
test('exact extracted fire and T4: exhaustive 4-tile fresh/reopened/mixed/empty states, both time modes and hit paths',()=>{
 let checks=0,regressions=0;
 for(const lang of ['en','es','de','fr'])for(let state=0;state<256;state++)for(const step of [false,true])for(const self of [false,true]){
  const codes=Array.from({length:4},(_,i)=>(state>>(i*2))&3),tiles=codes.map(c=>c&1?'M':'.').join(''),scored=codes.flatMap((c,i)=>c&2?[i+',0']:[]);
  const a0=run(old,tiles,scored,step,self,lang),b=run(next,tiles,scored,step,self,lang);
  a.equal(JSON.stringify(a0.state),JSON.stringify(b.state),'all non-notice effects identical');
  const opened=codes.filter(c=>c&1).length,rewarded=codes.filter(c=>c===1).length;
  a.equal(b.state.score,100+rewarded*35);
  a.equal(b.localized,opened?expected(lang,opened):a0.localized);
  if(opened===rewarded)a.equal(b.message,a0.message);
  else {a.notEqual(b.localized,a0.localized);regressions++}
  checks++;
 }
 console.log('R8_EXACT_VM '+JSON.stringify({checks,correctedReopenStates:regressions}));
 a.equal(checks,4096);a.equal(regressions,2800);
});
