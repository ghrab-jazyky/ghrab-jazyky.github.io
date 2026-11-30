'use strict';
/* ET5.1 deterministic child build. Source pin: ET4.1, CI 46425248123. NO DEPLOY. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const SOURCE_SHA='b29db542233ac88e7aec964b8ef3c084b475b7a96f91058b63e48c7f93b61e78';
const hash=(s,encoding='hex')=>crypto.createHash('sha256').update(s).digest(encoding);
function childBridge(){
  'use strict';
  const words={
    en:['Atlas','Passport','Saving progress…','Waiting for the campaign to confirm this room.','Progress could not be confirmed. Restore the last acknowledged room.','Synchronise','Continue your expedition','The last completed room is saved. Start this room again.','The calendar is saved in your passport.','Replay destination','The campaign is connecting…','Step mode (no time pressure)'],
    es:['Atlas','Pasaporte','Guardando el progreso…','Esperando a que la campaña confirme esta sala.','No se ha podido confirmar el progreso. Restaura la última sala confirmada.','Sincronizar','Continúa tu expedición','La última sala completada está guardada. Empieza esta sala de nuevo.','El calendario está guardado en tu pasaporte.','Repetir destino','Conectando con la campaña…','Modo por pasos (sin límite de tiempo)'],
    de:['Atlas','Reisepass','Fortschritt wird gespeichert…','Die Bestätigung dieses Raums durch die Kampagne steht aus.','Der Fortschritt konnte nicht bestätigt werden. Stelle den letzten bestätigten Raum wieder her.','Synchronisieren','Setze deine Expedition fort','Der letzte abgeschlossene Raum ist gespeichert. Beginne diesen Raum erneut.','Der Kalender ist in deinem Reisepass gespeichert.','Reiseziel wiederholen','Verbindung zur Kampagne wird hergestellt…','Schrittmodus (ohne Zeitdruck)'],
    fr:['Atlas','Passeport','Enregistrement en cours…','La campagne doit confirmer cette salle.','Impossible de confirmer la progression. Restaure la dernière salle confirmée.','Synchroniser','Poursuis ton expédition','La dernière salle terminée est enregistrée. Recommence cette salle.','Le calendrier est enregistré dans ton passeport.','Rejouer la destination','Connexion à la campagne…','Mode pas à pas (sans limite de temps)']
  };
  let session=null,parentOrigin=null,pending=null,seq=0,timer=null,earned=false,startedRound=-1;
  const w=n=>(words[locale]||words.en)[n];
  const send=(type,props={})=>{if(window.parent!==window)parent.postMessage({cqET:true,session,type,...props},parentOrigin&&parentOrigin!=='null'?parentOrigin:'*')};
  function valid(cp){return cp&&cp.missionVersion===1&&Array.isArray(cp.rounds)&&cp.rounds.length<=3&&cp.rounds.every((r,j)=>r&&r.round===j&&Number.isInteger(r.stats?.score)&&Number.isInteger(r.stats?.hearts)&&Array.isArray(r.stats?.fragments))}
  const clear=()=>{clearTimeout(timer);timer=null;pending=null};
  function nav(view){if(session!==null&&['atlas','passport'].includes(view)&&(view!=='passport'||earned))send('nav',{view})}
  function refreshNav(){
    const a=$('etAtlas'),p=$('etPassport');if(a){a.textContent=w(0);a.disabled=session===null}if(p){p.textContent=w(1);p.hidden=!earned;p.disabled=session===null}
    const footer=document.querySelector('.footer span:first-child');if(footer)footer.textContent=earned?w(8):'Christmas Quest · Ethiopia';
  }
  function dialogNav(){
    if(session===null)return;
    const c=$('dlgActions');for(const [v,n] of [['atlas',0],['passport',1]]){if(v==='passport'&&!earned)continue;const b=document.createElement('button');b.textContent=w(n);b.onclick=()=>nav(v);c.append(b)}
    refreshNav();
  }
  function restore(cp,warning=false){
    if(!valid(cp))return false;
    clear();startedRound=-1;const records=cp.rounds,n=records.length;
    applyLocale();base=records.at(-1)?.stats.score||0;
    if(n===3){base=records[1].stats.score;reset(2);score=records[2].stats.score;hp=records[2].stats.hearts;frags=[...records[2].stats.fragments];finale()}
    else {reset(n);if(n===0&&!cp.started&&!warning)arrival();else show('arrival','ETHIOPIA',w(6),'<p>'+w(7)+'</p><label class="checkbox"><input id="stepChoice" type="checkbox" '+(step?'checked':'')+'> '+w(11)+'</label>',[['Read the briefing',()=>{step=$('stepChoice').checked;brief(false)},true]])}
    if(warning)say(w(4),true);refreshNav();return true;
  }
  function synchronise(){
    if(!pending)return;
    clearTimeout(timer);
    pending.sync=true;send('sync',{requestId:pending.id});
    timer=setTimeout(()=>{if(!pending)return;show('saving','ETHIOPIA',w(4),'<p>'+w(4)+'</p>',[[w(5),synchronise,true]])},8000);
  }
  function request(type,stats,done){
    if(session===null||pending)return;
    const id=++seq;pending={id,type,done,sync:false};show('saving','ETHIOPIA',w(2),'<p>'+w(3)+'</p>',[]);
    send('action',{requestId:id,action:{type,round:i,...(stats?{stats}:{})}});
    timer=setTimeout(synchronise,8000);
  }
  function start(done){if(session===null||pending)return;if(startedRound===i){done();return}request('start',null,done)}
  function finish(done){request('finishRound',{score,hearts:hp,fragments:[...frags]},done)}
  function replay(){if(session!==null&&!pending)send('reset')}
  function receive(e){
    if(e.source!==window.parent||window.parent===window)return;const d=e.data;if(!d||d.cqET!==true)return;
    if(session===null&&d.type==='init'){
      if(!Number.isSafeInteger(d.session)||d.session<1||!ET4_BANK.languages.includes(d.lang)||!ET4_BANK.levels.includes(d.level)||!['solo','pair'].includes(d.mode)||!valid(d.checkpoint))return;
      session=d.session;parentOrigin=e.origin;locale=d.lang;level=d.level;mode=d.mode;reduced=d.reduced===true;earned=d.earned===true;restore(d.checkpoint);return;
    }
    if(session===null||e.origin!==parentOrigin||d.session!==session)return;
    if(d.type==='prefs'){reduced=d.reduced===true;return}
    if(d.type==='pause'){if(phase==='play')pause();return}
    if(!pending||d.requestId!==pending.id||!valid(d.checkpoint))return;
    if(d.type==='resync'){earned=d.earned===true;restore(d.checkpoint,true);return}
    if(d.type!=='ack'||pending.sync||d.action!==pending.type)return;
    const r=d.checkpoint.rounds,ok=pending.type==='start'?r.length===i&&d.checkpoint.activeRound===i:r.length===i+1&&r[i].stats.score===score&&r[i].stats.hearts===hp&&r[i].stats.fragments.join('|')===frags.join('|');
    if(!ok){synchronise();return}
    const job=pending;earned=d.earned===true;clear();if(job.type==='start')startedRound=i;else startedRound=-1;job.done();refreshNav();
  }
  function init(){
    const top=document.querySelector('.topright');for(const [id,v,n] of [['etPassport','passport',1],['etAtlas','atlas',0]]){const b=document.createElement('button');b.id=id;b.textContent=w(n);b.onclick=()=>nav(v);top.prepend(b)}
    refreshNav();window.addEventListener('message',receive);show('connecting','ETHIOPIA',w(10),'<p>'+w(10)+'</p>',[]);send('ready');
  }
  return {init,dialogNav,start,finish,replay,word:w};
}
const ET6_RESPONSIVE_CSS="\n/* ET6-B01: embedded navigation must reflow, not widen the document.\n   Keep every action accessible and preserve the original board/simulation. */\n.top,.topright,.brand,.brand>div:last-child,.hero>div:first-child,.layout,.side,.panel{min-width:0}\n.topright button[hidden]{display:none}\n#etAtlas,#etPassport{max-width:100%;white-space:normal;overflow-wrap:anywhere}\n.topright #audio,.topright #full,.topright #pause{flex:0 0 44px}\n@media(max-width:680px){\n  .top{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;padding:7px 12px}\n  .brand{gap:8px}.brandmark{flex:none}\n  .brandname{white-space:normal;overflow-wrap:anywhere}\n  .topright{display:grid;grid-template-columns:minmax(44px,1fr) minmax(44px,1fr) repeat(3,44px);gap:6px;max-width:100%;width:100%;align-items:stretch}\n  .topright button{min-width:44px;min-height:44px;max-width:100%;padding:5px 4px;font-size:.81rem}\n  #etAtlas{grid-column:1;grid-row:1}\n  #etPassport{grid-column:2;grid-row:1}\n  .topright:has(#etPassport[hidden]) #etAtlas{grid-column:1/3}\n  #audio{grid-column:3;grid-row:1}#full{grid-column:4;grid-row:1}#pause{grid-column:5;grid-row:1}\n  .tag{display:none}\n  .hero{min-width:0}.hero h1,.sub{overflow-wrap:anywhere}.route{flex:none}\n  .controls{grid-template-columns:minmax(140px,1fr) minmax(0,1fr)}\n  .act,.act button,.meters>div{min-width:0}.act button{min-width:44px;overflow-wrap:anywhere}\n  .meters{flex-wrap:wrap;gap:6px 10px}.meters small,.fragment span,.boardtop span{overflow-wrap:anywhere}\n  .footer{flex-wrap:wrap}\n  .overlay{grid-template-columns:minmax(0,1fr)}\n  .dialog{min-width:0;max-width:100%;overflow-wrap:anywhere}\n  .dialog .cta button{min-width:44px;min-height:44px;max-width:100%;overflow-wrap:anywhere}\n  .resultcard{max-width:100%}\n  .finalsteps{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;width:100%;max-width:280px;margin-inline:auto;justify-items:center}\n  .finalsteps span{width:min(29px,100%);height:29px}\n}\n@media(max-width:300px){\n  .topright{grid-template-columns:repeat(3,minmax(44px,1fr))}\n  #etAtlas{grid-column:1/3;grid-row:1}#etPassport{grid-column:3;grid-row:1}\n  .topright:has(#etPassport[hidden]) #etAtlas{grid-column:1/-1}\n  #audio{grid-column:1;grid-row:2}#full{grid-column:2;grid-row:2}#pause{grid-column:3;grid-row:2}\n  .controls{grid-template-columns:minmax(0,1fr)}\n}\n";
function transform(html,bridge){
 const edit=(from,to)=>{const a=html.indexOf(from);if(a<0||html.indexOf(from,a+from.length)>=0)throw Error('ET5 anchor not unique: '+from.slice(0,120));html=html.slice(0,a)+to+html.slice(a+from.length)};
 const line=(prefix,edits)=>{const rows=html.split('\n'),matches=rows.map((r,j)=>r.startsWith(prefix)?j:-1).filter(j=>j>=0);if(matches.length!==1)throw Error('ET5 line anchor: '+prefix);const j=matches[0];for(const [from,to] of edits){if(rows[j].split(from).length!==2)throw Error('ET5 inner anchor: '+from);rows[j]=rows[j].replace(from,to)}html=rows.join('\n')};
 edit(",reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;",";let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;");
 edit('<span class="tag">ET4 · 48 VARIANTS</span>','<span class="tag">CHAPTER 08</span>');
 edit('</style></head><body data-zone="0">',ET6_RESPONSIVE_CSS+'</style></head><body data-zone="0">');
 line('function show(', [["$('overlay').hidden=false;requestAnimationFrame","$('overlay').hidden=false;ET_BRIDGE.dialogNav();requestAnimationFrame"]]);
 edit("function play(){phase='play';","function play(){ET_BRIDGE.start(playNow)}\nfunction playNow(){phase='play';");
 line('function arrival(', [["};chooseLocale()}","};chooseLocale();$('dlgBody').querySelector('.choice')?.remove();$('dlgBody').querySelector('.et4-options')?.remove()}"],["T4('Fictional setting · isolated owner preview')","'Christmas Quest · Ethiopia'"]]);
 line('function complete(', [["tone('win');show('reveal'","tone('win');ET_BRIDGE.finish(()=>show('reveal'"],["()=>i<2?transition():finale(),true]])}","()=>i<2?transition():finale(),true]]))}"]]);
 line('function finale(', [["'EXPEDITION COMPLETE · PROTOTYPE'","'EXPEDITION COMPLETE'"],["Standalone final-scene preview. The actual atlas and campaign artifact are not changed.","'+ET_BRIDGE.word(8)+'"],["[['Play again',()=>{base=0;reset(0);arrival()},true]]","[[ET_BRIDGE.word(9),ET_BRIDGE.replay,true]]"]]);
 edit("captureStaticLocale();applyLocale();reset(0);arrival();requestAnimationFrame(frame);","const ET_BRIDGE=("+bridge+")();\ncaptureStaticLocale();applyLocale();reset(0);ET_BRIDGE.init();requestAnimationFrame(frame);");
 return html;
}
function build(source){
 if(hash(source)!==SOURCE_SHA)throw Error('ET4.1 SHA-256 mismatch; stop');
 let html=transform(source,childBridge.toString());
 const old=source.match(/<script>([\s\S]*?)<\/script>/),now=html.match(/<script>([\s\S]*?)<\/script>/),oldStyle=source.match(/<style>([\s\S]*?)<\/style>/),style=html.match(/<style>([\s\S]*?)<\/style>/);
 if(!old||!now||!oldStyle||!style)throw Error('ET4.1 script/style anchor missing');
 const previous=hash(old[1],'base64'),scriptHash=hash(now[1],'base64'),styleHash=hash(style[1],'base64');
 const pin="'sha256-"+previous+"'";if(html.split(pin).length!==2)throw Error('ET4.1 CSP anchor missing');
 html=html.replace(pin,"'sha256-"+scriptHash+"'");
 const stylePin="'sha256-"+hash(oldStyle[1],'base64')+"'";if(html.split(stylePin).length!==2)throw Error('ET4.1 style CSP mismatch');
 html=html.replace(stylePin,"'sha256-"+styleHash+"'");
 new vm.Script(now[1],{filename:'ET5-child.js'});
 return {html,sha256:hash(html),scriptHash,styleHash};
}
module.exports={build,transform,childBridge,SOURCE_SHA};
if(require.main===module){const result=build(fs.readFileSync(path.join(__dirname,'ET4_1_CERTIFIED_SOURCE.html'),'utf8'));if(process.argv[2])fs.writeFileSync(process.argv[2],result.html);console.log(JSON.stringify({sha256:result.sha256,scriptHash:result.scriptHash,styleHash:result.styleHash,bytes:Buffer.byteLength(result.html)}));}
