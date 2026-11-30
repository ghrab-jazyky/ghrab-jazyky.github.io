'use strict';
/* ET5.1 exact-source candidate generator. Never overwrites production HTML. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const {build:buildChild}=require('./ET5_child_build.cjs');
const {createETMission}=require('./ET5_parent.cjs');
const root=path.resolve(__dirname,'../../..');
const rel='language-skills-hub/konverzace/christmas-quest/index.html';
const BASE_SHA='2a4387c10e0154f33198d5b9f6055eb38353676c9b0dd5b3f18ff4e7126f3848';
const digest=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc);
const hash=v=>"'sha256-"+digest(v,'base64')+"'";
const runtimePattern=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/;
const cspPattern=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/;
const L={
en:{title:'The Lost Calendar',culture:'Calendars and Genna in Ethiopia',description:'Explore three rooms, recover twelve fragments and restore the calendar.',travel:'Travel to Ethiopia',traveling:'Travelling to Ethiopia…',help:'Read the briefing, recover the fragments in order and reach each arch. Completed rooms are saved.',headings:['Genna','Thirteen months','Calendars and communities'],reveal:'You have recovered the three pages and earned the calendar.',bridge:'All eight destinations are complete. Explore your passport and the discoveries from your journey.',auBridge:'Seven destinations complete. Your final destination is Ethiopia.',vocab:[['calendar','kalendář','A calendar marks special days.'],['fragment','úlomek','Recover each fragment in order.'],['arch','oblouk','Reach the eastern arch.'],['leap year','přestupný rok','The last month has six days in a leap year.'],['tradition','tradice','Traditions vary between communities.'],['briefing','instruktáž','Read the briefing before entering.']]},
es:{title:'El calendario perdido',culture:'Los calendarios y Genna en Etiopía',description:'Explora tres salas, recupera doce fragmentos y restaura el calendario.',travel:'Viajar a Etiopía',traveling:'Viajando a Etiopía…',help:'Lee las instrucciones, recupera los fragmentos en orden y llega a cada arco. Las salas terminadas se guardan.',headings:['Genna','Trece meses','Calendarios y comunidades'],reveal:'Has recuperado las tres páginas y conseguido el calendario.',bridge:'Has completado los ocho destinos. Explora tu pasaporte y los descubrimientos del viaje.',auBridge:'Siete destinos completados. Tu último destino es Etiopía.',vocab:[['calendario','kalendář','Un calendario señala días especiales.'],['fragmento','úlomek','Recupera cada fragmento en orden.'],['arco','oblouk','Llega al arco del este.'],['año bisiesto','přestupný rok','El último mes tiene seis días en un año bisiesto.'],['tradición','tradice','Las tradiciones varían entre comunidades.'],['instrucciones','instruktáž','Lee las instrucciones antes de entrar.']]},
de:{title:'Der verlorene Kalender',culture:'Kalender und Genna in Äthiopien',description:'Erkunde drei Räume, sammle zwölf Fragmente und stelle den Kalender wieder her.',travel:'Nach Äthiopien reisen',traveling:'Reise nach Äthiopien…',help:'Lies die Hinweise, sammle die Fragmente in der richtigen Reihenfolge und erreiche jeden Torbogen. Abgeschlossene Räume werden gespeichert.',headings:['Genna','Dreizehn Monate','Kalender und Gemeinschaften'],reveal:'Du hast die drei Seiten gefunden und den Kalender verdient.',bridge:'Alle acht Reiseziele sind abgeschlossen. Entdecke deinen Reisepass und die Erkenntnisse deiner Reise.',auBridge:'Sieben Ziele abgeschlossen. Dein letztes Reiseziel ist Äthiopien.',vocab:[['Kalender','kalendář','Ein Kalender zeigt besondere Tage.'],['Fragment','úlomek','Sammle die Fragmente in der richtigen Reihenfolge.'],['Torbogen','oblouk','Erreiche den östlichen Torbogen.'],['Schaltjahr','přestupný rok','Im Schaltjahr hat der letzte Monat sechs Tage.'],['Tradition','tradice','Traditionen unterscheiden sich je nach Gemeinschaft.'],['Hinweis','instruktáž','Lies die Hinweise vor dem Betreten.']]},
fr:{title:'Le calendrier perdu',culture:'Les calendriers et Genna en Éthiopie',description:'Explore trois salles, récupère douze fragments et restaure le calendrier.',travel:'Partir en Éthiopie',traveling:'En route vers l’Éthiopie…',help:'Lis les consignes, récupère les fragments dans l’ordre et rejoins chaque arche. Les salles terminées sont enregistrées.',headings:['Genna','Treize mois','Calendriers et communautés'],reveal:'Tu as récupéré les trois pages et gagné le calendrier.',bridge:'Les huit destinations sont terminées. Explore ton passeport et les découvertes de ton voyage.',auBridge:'Sept destinations terminées. Ta dernière destination est l’Éthiopie.',vocab:[['calendrier','kalendář','Un calendrier indique les jours particuliers.'],['fragment','úlomek','Récupère chaque fragment dans l’ordre.'],['arche','oblouk','Rejoins l’arche à l’est.'],['année bissextile','přestupný rok','Le dernier mois compte six jours lors d’une année bissextile.'],['tradition','tradice','Les traditions varient selon les communautés.'],['consignes','instruktáž','Lis les consignes avant d’entrer.']]}
};
const wrap=(viewBox,body)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+viewBox+'">'+body+'</svg>';
const rings=(cx,cy,r)=>Array.from({length:13},(_,j)=>{const t=j*Math.PI*2/13;return '<circle cx="'+(cx+Math.cos(t)*r).toFixed(2)+'" cy="'+(cy+Math.sin(t)*r).toFixed(2)+'" r="4.5" fill="#edc785"/>'}).join('');
const assets={
 'archive.svg':wrap('0 0 640 360','<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#132f3d"/><stop offset="1" stop-color="#402f39"/></linearGradient><radialGradient id="h"><stop stop-color="#ffce87" stop-opacity=".85"/><stop offset="1" stop-color="#ffce87" stop-opacity="0"/></radialGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="320" cy="170" r="155" fill="url(#h)"/><path d="M75 332V113Q75 40 170 40H470Q565 40 565 113V332Z" fill="#203849" stroke="#ad8055" stroke-width="8"/><path d="M206 332V160Q206 48 320 48Q434 48 434 160V332Z" fill="#0b1c2a" stroke="#d8ac6c" stroke-width="7"/><path d="M244 332V170Q244 92 320 92Q396 92 396 170V332Z" fill="#244b4b" stroke="#a57d53" stroke-width="3"/><circle cx="320" cy="205" r="57" fill="#142b36" stroke="#e6c286" stroke-width="3"/><circle cx="320" cy="205" r="43" fill="none" stroke="#cda568" stroke-width="2"/>'+rings(320,205,43)+'<path d="M320 184L326 199L342 205L326 211L320 226L314 211L298 205L314 199Z" fill="#f3d590"/><path d="M0 332H640V360H0Z" fill="#332b35"/><path d="M100 332L320 265L540 332M220 360L320 265L420 360" stroke="#b48b60" opacity=".5" fill="none" stroke-width="2"/>'),
 'calendar.svg':wrap('0 0 320 320','<defs><radialGradient id="g"><stop stop-color="#fce8a9"/><stop offset=".65" stop-color="#b58a54"/><stop offset="1" stop-color="#69513d"/></radialGradient></defs><circle cx="160" cy="160" r="146" fill="#102c3b" stroke="#d9b579" stroke-width="4"/><circle cx="160" cy="160" r="114" fill="url(#g)" stroke="#ffdf97" stroke-width="3"/><circle cx="160" cy="160" r="93" fill="#203d45" stroke="#f0c77c" stroke-width="3"/>'+rings(160,160,79)+'<circle cx="160" cy="160" r="58" fill="#b8905b" stroke="#ffe0a2" stroke-width="3"/><path d="M160 112L173 145L208 160L173 175L160 208L147 175L112 160L147 145Z" fill="#fff0b8" stroke="#825b38" stroke-width="2"/><circle cx="160" cy="160" r="15" fill="#765238"/><path d="M82 252Q160 274 238 252" fill="none" stroke="#efcb86" stroke-width="3"/>'),
 'stamp.svg':wrap('0 0 240 240','<circle cx="120" cy="120" r="108" fill="#102d3a" stroke="#dfbd80" stroke-width="4" stroke-dasharray="6 4"/><circle cx="120" cy="120" r="94" fill="none" stroke="#dfbd80"/><text x="120" y="58" fill="#dfbd80" font-size="21" font-family="sans-serif" text-anchor="middle">ETHIOPIA</text><circle cx="120" cy="119" r="38" fill="none" stroke="#dfbd80" stroke-width="2"/>'+rings(120,119,30)+'<path d="M120 97L127 112L143 119L127 126L120 141L113 126L97 119L113 112Z" fill="#dfbd80"/><text x="120" y="185" fill="#dfbd80" font-size="14" font-family="sans-serif" text-anchor="middle">DESTINATION 08</text>')
};
function bankFrom(source){
 const line=source.split('\n').find(x=>x.startsWith('const ET4_BANK='));
 a.ok(line,'ET4.1 bank anchor');
 const end=line.indexOf(',ET4_UI=');
 a.ok(end>0,'ET4.1 UI anchor');
 const b=JSON.parse(line.slice('const ET4_BANK='.length,end));
 a.equal(b.version,'ET4.1');a.equal(b.languages.length,4);a.equal(b.levels.length,6);return b;
}
function build(base,source,rules){
 a.equal(digest(base),BASE_SHA,'Exact approved AU6 runtime required');
 const child=buildChild(source),bank=bankFrom(source),journal={},meta={};
 for(const [lang,x] of Object.entries(L)){
  const bands={};
  for(const [band,level] of [['low','A1'],['mid','B1'],['high','C1']]){
   const facts=bank.variants[lang][level].culture;a.equal(facts.length,3);
   bands[band]={reveal:x.reveal,bridgeText:x.bridge,cultureExtraText:'',etFact0:facts[0],etFact1:facts[1],etFact2:facts[2]};
  }
  journal[lang]={title:x.title,cultureTitle:x.culture,sources:bank.sources.slice(0,2).map(s=>s.url).join('; '),secretText:'',sections:x.headings.map((heading,i)=>({heading,asset:i===0?'archive.svg':'calendar.svg',key:'etFact'+i})),bands,vocab:x.vocab};
  meta[lang]={description:x.description,travel:x.travel,traveling:x.traveling,help:x.help};
 }
 const oldRT=base.match(runtimePattern)?.[1];a.ok(oldRT,'gated runtime');
 const operations=[];
 let html=base;
 function edit(from,to,label){
  a.ok(from&&from!==to,label);a.equal(html.split(from).length,2,label+' unique anchor');html=html.replace(from,()=>to);operations.push({from,to,label});
 }
 const auStyle=base.match(/<style id="cq-mission-css-au" media="not all">([\s\S]*?)<\/style>/);
 a.ok(auStyle,'AU style anchor');
 const etStyle=auStyle[1].replace(/au-/g,'et-');
 const styleTag='<style id="cq-mission-css-et" media="not all">'+etStyle+'</style>';
 edit(auStyle[0],auStyle[0]+styleTag,'add ET stylesheet');
 edit('<meta name="cq-build" content="0.10.0">','<meta name="cq-build" content="0.11.0">','candidate build');
 edit("['ET','ethiopia','missionET',[61,52.5]]","['ET','ethiopia','missionET',[61,52.5],{folder:'et',thumbnail:'archive.svg',artifact:'calendar.svg',stamp:'stamp.svg',meta:'CQ_ET_META',rulesGlobal:'CQ_ET_RULES',scripts:Object.freeze(['mission.js']),journal:'journal.js',stylesheet:'mission.css'}]",'ET registry');
 const core="(function(root){'use strict';const node=typeof module==='object'&&module.exports;const registry=node?require('./core/registry.js')";
 edit(core,rules+'\n'+core,'ET rules before campaign core');
 const auJournalLine=oldRT.split('\n').find(x=>x.startsWith('window.CQ_CONTENT.registerJournal("AU",'));
 a.ok(auJournalLine&&auJournalLine.endsWith(');'),'AU journal anchor');
 const au=JSON.parse(auJournalLine.slice('window.CQ_CONTENT.registerJournal("AU",'.length,-2));
 for(const [lang,x] of Object.entries(L))for(const b of Object.values(au[lang].bands))b.bridgeText=x.auBridge;
 edit(auJournalLine,'window.CQ_CONTENT.registerJournal("AU",'+JSON.stringify(au)+');','AU journal bridge wording only');
 let registration='window.CQ_ET_META='+JSON.stringify(meta)+';\nwindow.CQ_CONTENT.registerJournal("ET",'+JSON.stringify(journal)+');\n';
 for(const [name,svg] of Object.entries(assets))registration+='window.CQ_EMBED_ASSETS['+JSON.stringify('missions/et/assets/'+name)+']='+JSON.stringify('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))+';\n';
 registration+='window.CQ_ET_DOCUMENT='+JSON.stringify(Buffer.from(child.html).toString('base64'))+';\nwindow.CQ_CONTENT.registerMission("ET",('+createETMission.toString()+'));\n';
 edit('/* Generic campaign shell',registration+'\n/* Generic campaign shell','ET content and mission lifecycle');
 const newRT=html.match(runtimePattern)?.[1];a.ok(newRT);new vm.Script(newRT,{filename:'cq-gated-runtime.js'});
 const oldCsp=html.match(cspPattern)?.[1];a.ok(oldCsp);
 a.ok(oldCsp.includes(hash(oldRT)),'old gated runtime hash');
 let newCsp=oldCsp.replace(hash(oldRT),hash(newRT));
 const add=(directive,token)=>{const rx=new RegExp('(^|;\\s*)'+directive+'([^;]*)');a.ok(rx.test(newCsp),'CSP directive '+directive);newCsp=newCsp.replace(rx,(all,prefix,tail)=>tail.includes(token)?all:prefix+directive+tail+' '+token)};
 add('script-src',"'sha256-"+child.scriptHash+"'");
 add('style-src',"'sha256-"+child.styleHash+"'");
 add('style-src',hash(etStyle));
 edit(oldCsp,newCsp,'CSP exact runtime and child hashes');
 // Prove all changes are exactly the seven explicitly reversible operations.
 let reversed=html;
 for(const {from,to,label} of operations.slice().reverse()){a.equal(reversed.split(to).length,2,'reverse '+label);reversed=reversed.replace(to,()=>from)}
 a.equal(reversed,base,'no unrelated bytes changed');
 const policy=html.match(cspPattern)[1],childPolicy=child.html.match(cspPattern)[1];
 for(const m of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(policy.includes(hash(m[1])),'parent inline CSP hash');
 for(const m of child.html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){a.ok(policy.includes(hash(m[1])),'inherited CSP hash');a.ok(childPolicy.includes(hash(m[1])),'child inline CSP hash')}
 for(const p of [policy,childPolicy]){a.match(p,/connect-src 'none'/);a.doesNotMatch(p,/unsafe-inline|unsafe-eval/)}
 a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);
 const payloads=t=>Object.fromEntries([...t.matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],digest(m[2])]));
 const oldPayloads=payloads(oldRT),newPayloads=payloads(newRT);
 a.ok(Object.keys(oldPayloads).length>=1,'historical payload identity');
 for(const [key,value] of Object.entries(oldPayloads))a.equal(newPayloads[key],value,'unchanged '+key);
 a.ok(newPayloads.CQ_ET_DOCUMENT,'ET payload');
 const compact=newRT.replace(/[A-Za-z0-9+/=]{400,}/g,'[EMBEDDED ASSET]');
 const excerpts=[];
 for(const rx of [/function (?:renderPassport|renderFinish|renderFinale|renderAtlas|campaign|missionAct|completeMission|nav)\s*\(/g,/\b(?:PLAYABLE|allComplete|campaignComplete|isCampaignComplete)\s*=/g,/data-go=["'](?:finish|finale)["']/g]){
  let m,n=0;while((m=rx.exec(compact))&&n++<15)excerpts.push({anchor:m[0],excerpt:compact.slice(Math.max(0,m.index-120),m.index+1300)});
 }
 return {html,child:child.html,report:{scope:'ET5.1 deterministic candidate only; NO DEPLOY',baseSha:BASE_SHA,sha256:digest(html),childSha:child.sha256,operations:operations.map(({label,from,to})=>({label,oldBytes:Buffer.byteLength(from),newBytes:Buffer.byteLength(to)})),historicalPayloads:oldPayloads,newPayloads,excerpts}};
}
module.exports={build,BASE_SHA,root,rel};
if(require.main===module){
 const input=fs.readFileSync(path.join(root,rel),'utf8'),source=fs.readFileSync(path.join(__dirname,'ET4_1_CERTIFIED_SOURCE.html'),'utf8'),rules=fs.readFileSync(path.join(__dirname,'ET5_rules.cjs'),'utf8');
 const result=build(input,source,rules);
 const out=path.resolve(process.argv[2]||path.join(root,'cq-et5-evidence'));
 a.notEqual(path.join(out,'candidate.html'),path.join(root,rel));
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'candidate.html'),result.html);fs.writeFileSync(path.join(out,'child.html'),result.child);
 fs.writeFileSync(path.join(out,'build-report.json'),JSON.stringify(result.report,null,2));
 console.log('ET5_BUILD '+JSON.stringify({...result.report,excerpts:undefined}));
 for(const row of result.report.excerpts)console.log('ET5_SHELL '+JSON.stringify(row));
}
