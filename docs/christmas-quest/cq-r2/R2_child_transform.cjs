'use strict';
// Exact child v0.11.0 -> R2.2. Only explicit script edits; CSS/map geometry retained.
function transform(script,core){
 function edit(a,b){if(script.split(a).length!==2)throw Error('R2 child anchor: '+a.slice(0,140));script=script.replace(a,()=>b)}
 function line(prefix,fn){const rows=script.split('\n'),idx=rows.map((r,j)=>r.startsWith(prefix)?j:-1).filter(j=>j>=0);if(idx.length!==1)throw Error('R2 line '+prefix);rows[idx[0]]=fn(rows[idx[0]]);script=rows.join('\n')}
 function sub(s,a,b){if(s.split(a).length!==2)throw Error('R2 inline anchor: '+a);return s.replace(a,()=>b)}
 edit('(function game(){',core+'\n(function game(){');
 edit("let locale='en',level='B1',staticLocaleNodes=[];","let locale='en',level='B1',staticLocaleNodes=[];\nconst R2=window.CQ_ET_R2;\nlet campaignSeed=1,requiredOrder=[],mistakes=0,openedSeals=new Set(),pendingWrong=null;");
 line('function reset(',s=>sub(s,'i=n;z=LEVELS[i];g=layout(z,i);',"i=n;const cfg=LEVELS[i],placed=R2.placementFor(campaignSeed,i);z={...cfg,pieces:cfg.pieces.map(([x,y],j)=>[x,y,placed[j]])};requiredOrder=R2.orderFor(campaignSeed,i);mistakes=0;openedSeals=new Set();pendingWrong=null;g=layout(z,i);"));
 line('function update(',s=>sub(s,"data(canvas,'round',String(i+1));","data(canvas,'round',String(i+1));data(canvas,'mistakes',String(mistakes));"));
 line('function brief(',s=>{
  s=sub(s,"function brief(back){show(","function brief(back){const b=R2.briefing(campaignSeed,i,locale,level,mode);show(");
  s=sub(s,"'<div class=\"brief\">'+lesson().clues[i]+'</div>'+briefingRules()","'<div class=\"brief\"><p>'+escapeText(b.title)+'</p><ol>'+b.lines.map(x=>'<li>'+escapeText(x)+'</li>').join('')+'</ol></div><p>'+escapeText(b.hidden)+'</p>'+briefingRules()");
  return sub(s,"lesson().pair","escapeText(b.pair)");
 });
 edit('function brief(back){','function escapeText(v){return String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}\nfunction brief(back){');
 // The canvas shows neutral seals before the light pulse.
 line('function mist(',s=>sub(s,"text(f?symbols[f[2]]:'✶',","text(f?'?':'✶',"));
 line('function collect(',s=>{
  s=sub(s,'function collect(){','function collect(){if(pendingWrong&&!eq(pendingWrong,p)){g[pendingWrong.y][pendingWrong.x]="M";pendingWrong=null;}');
  s=sub(s,'if(t&&!frags.includes(t[2])){if(t[2]===z.pieces[frags.length][2]){','if(t&&cell(p.x,p.y)==="."&&!frags.includes(t[2])&&!pendingWrong){if(t[2]===requiredOrder[frags.length]){');
  return sub(s,"else say('This fragment comes later in the archivist’s sequence.',true)","else{const bad=R2.wrongChoice({round:i,score,base,mistakes});score=bad.score;mistakes=bad.mistakes;pendingWrong={x:p.x,y:p.y};tone('hurt');say(R2.briefing(campaignSeed,i,locale,level,mode).wrong,true)}");
 });
 line('function fire(',s=>sub(s,"g[q.y][q.x]='.';n++;burst(q.x,q.y,P()[6],15)","g[q.y][q.x]='.';if(!openedSeals.has(key(q.x,q.y))){openedSeals.add(key(q.x,q.y));n++}burst(q.x,q.y,P()[6],15)"));
 edit("function valid(cp){return cp&&cp.missionVersion===1&&Array.isArray(cp.rounds)&&cp.rounds.length<=3&&cp.rounds.every((r,j)=>r&&r.round===j&&Number.isInteger(r.stats?.score)&&Number.isInteger(r.stats?.hearts)&&Array.isArray(r.stats?.fragments))}","function valid(cp){return !!cp&&cp.missionVersion===2&&Number.isInteger(cp.seed)&&cp.seed>=1&&cp.seed<=4294967295&&Array.isArray(cp.rounds)&&cp.rounds.length<=3&&JSON.stringify(R2.rules.sanitize(cp,false,cp.seed))===JSON.stringify(cp)}");
 edit("clear();startedRound=-1;const records=cp.rounds,n=records.length;","clear();startedRound=-1;campaignSeed=cp.seed;const records=cp.rounds,n=records.length;");
 edit("frags=[...records[2].stats.fragments];finale()","frags=[...records[2].stats.fragments];mistakes=records[2].stats.mistakes||0;finale()");
 edit("request('finishRound',{score,hearts:hp,fragments:[...frags]},done)","request('finishRound',{score,hearts:hp,fragments:[...frags],mistakes},done)");
 edit("if(!pending||d.requestId!==pending.id||!valid(d.checkpoint))return;","if(!pending||d.requestId!==pending.id||!valid(d.checkpoint)||d.checkpoint.seed!==campaignSeed)return;");
 edit("r[i].stats.hearts===hp&&r[i].stats.fragments.join('|')===frags.join('|')","r[i].stats.hearts===hp&&r[i].stats.mistakes===mistakes&&r[i].stats.fragments.join('|')===frags.join('|')");
 return script;
}
module.exports={transform};
