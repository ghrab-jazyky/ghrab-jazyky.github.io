'use strict';
// Exact R9-B2-B01 successor. Text and accessibility only; no save/rule change.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const BEFORE='acd5e7ecb0ffab3a679c82232036b1fb118bd4fef42c09b131cf7308976fa297',OLD_FALLBACK='d5fd3cf41291304ee558ca632a2be0cfeba056a94a52b2fe6d09891b38de326c',OLD_CHILD='4462323842a8d89a332d46bd9c45da3c11b9903ac4944058f05df40d16302ea4',OLD_CORE='2c1d006615a8bd8224223d5fee3ea389e517a5eda78b05a146d6086b929792ff';
const hash=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc),token=v=>"'sha256-"+hash(v,'base64')+"'";
const script=/<script>([\s\S]*?)<\/script>/,style=/<style>([\s\S]*?)<\/style>/,runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/,payload=/window\.CQ_ET_DOCUMENT="([^"]+)";/;
function replace(s,from,to,n=1){a.equal(s.split(from).length-1,n,'C1 anchor '+from.slice(0,100));return s.split(from).join(to)}
function patch(s){const original=s,edits=[];return {edit(from,to,label,n=1){s=replace(s,from,to,n);edits.push({from,to,label,n})},get value(){return s},proof(){// Reverse only the exact edited ranges, not arbitrary future occurrences.
 let v=s;for(const e of edits.slice().reverse())v=replace(v,e.to,e.from,e.n);a.equal(v,original);return edits.map(e=>e.label)}}}
const beginner={"en":{"title":"Find the route","roleA":"Your notes · Archivist","roleB":"Your notes · Explorer","solo":"Read the notes. Choose the order. Answer the questions.","a":"Read your notes. Tell your partner what they say. Do not show the screen.","b":"Read your notes. Ask your partner. Choose the order together. Speak English.","conceal":"Hide notes and pass the device","plan":"Choose the order","route":"Order of fragments","pick":"Choose a fragment","evidence":"Read and choose","question":"What does note {n} mean?","submit":"Check","review":"Read again","retry":"Not quite right. Read the notes again. You keep your points.","help":"Check before, after and the numbers.","back":"Back to the plan","accepted":"Good! Follow your plan.","empty":"Choose each fragment once. Answer all questions."},"es":{"title":"Encuentra la ruta","roleA":"Tus notas · Archivo","roleB":"Tus notas · Exploración","solo":"Lee las notas. Elige el orden. Responde a las preguntas.","a":"Lee tus notas. Cuenta a tu pareja lo que dicen. No muestres la pantalla.","b":"Lee tus notas. Pregunta a tu pareja. Elegid el orden. Hablad en español.","conceal":"Oculta las notas y pasa el dispositivo","plan":"Elige el orden","route":"Orden de los fragmentos","pick":"Elige un fragmento","evidence":"Lee y elige","question":"¿Qué significa la nota {n}?","submit":"Comprueba","review":"Lee otra vez","retry":"No está bien todavía. Leed las notas otra vez. Conserváis los puntos.","help":"Comprueba antes, después y los números.","back":"Vuelve al plan","accepted":"¡Bien! Sigue el plan.","empty":"Elige cada fragmento una vez. Responde a todas las preguntas."},"de":{"title":"Finde den Weg","roleA":"Deine Hinweise · Archiv","roleB":"Deine Hinweise · Erkundung","solo":"Lies die Hinweise. Wähle die Reihenfolge. Beantworte die Fragen.","a":"Lies deine Hinweise. Erkläre sie deinem Partner oder deiner Partnerin. Zeige den Bildschirm nicht.","b":"Lies deine Hinweise. Frag nach. Wählt zusammen die Reihenfolge. Sprecht Deutsch.","conceal":"Hinweise ausblenden und Gerät weitergeben","plan":"Reihenfolge wählen","route":"Reihenfolge der Fragmente","pick":"Fragment wählen","evidence":"Lesen und wählen","question":"Was bedeutet Hinweis {n}?","submit":"Prüfen","review":"Noch einmal lesen","retry":"Noch nicht richtig. Lest die Hinweise noch einmal. Eure Punkte bleiben.","help":"Achte auf vor, nach und die Zahlen.","back":"Zurück zum Plan","accepted":"Gut! Folge deinem Plan.","empty":"Wähle jedes Fragment einmal. Beantworte alle Fragen."},"fr":{"title":"Trouve le parcours","roleA":"Tes indices · Archives","roleB":"Tes indices · Exploration","solo":"Lis les indices. Choisis l’ordre. Réponds aux questions.","a":"Lis tes indices. Explique-les à ton partenaire. Ne montre pas l’écran.","b":"Lis tes indices. Pose des questions. Choisissez l’ordre ensemble. Parlez français.","conceal":"Masque les indices et passe l’appareil","plan":"Choisis l’ordre","route":"Ordre des fragments","pick":"Choisis un fragment","evidence":"Lis et choisis","question":"Que veut dire l’indice {n} ?","submit":"Vérifie","review":"Relis","retry":"Ce n’est pas encore correct. Relisez les indices. Vous gardez vos points.","help":"Vérifie avant, après et les nombres.","back":"Reviens au plan","accepted":"Bien ! Suis ton plan.","empty":"Choisis chaque fragment une fois. Réponds à toutes les questions."}};
const help={"en":{"easy":"Light opens a seal. A wrong fragment may cost points. The seal closes again. Open the same seal again: no extra points.","advanced":"A light pulse reveals the hidden symbol. A wrong choice may cost points, but the score from completed rooms is protected. The seal closes again. Reopening it earns no extra points.","touch":"Tap the next free tile to move. Tap your tile for light. You can also use the arrow and light buttons.","pass":"Pass the device. Your partner needs the other notes too."},"es":{"easy":"La luz abre un sello. Un fragmento incorrecto puede restar puntos. El sello se cierra. Abrir el mismo sello otra vez no da más puntos.","advanced":"Un pulso de luz revela el símbolo oculto. Una elección incorrecta puede restar puntos, pero conserva la puntuación de las salas terminadas. El sello vuelve a cerrarse. Abrirlo otra vez no da puntos adicionales.","touch":"Toca una casilla libre al lado para moverte. Toca tu casilla para usar la luz. También puedes usar las flechas y el botón de luz.","pass":"Pasa el dispositivo. Tu pareja necesita las otras notas."},"de":{"easy":"Licht öffnet ein Siegel. Ein falsches Fragment kann Punkte kosten. Das Siegel schließt sich wieder. Dasselbe Siegel: keine neuen Punkte.","advanced":"Ein Lichtimpuls enthüllt das verborgene Symbol. Eine falsche Wahl kann Punkte kosten. Punkte aus abgeschlossenen Räumen bleiben erhalten. Das Siegel schließt sich wieder. Erneutes Öffnen bringt keine Zusatzpunkte.","touch":"Tippe auf ein freies Nachbarfeld. Tippe auf dein Feld für Licht. Du kannst auch die Pfeile und die Lichttaste benutzen.","pass":"Gib das Gerät weiter. Ihr braucht auch die anderen Hinweise."},"fr":{"easy":"La lumière ouvre un sceau. Un mauvais fragment peut coûter des points. Le sceau se referme. Ouvre le même sceau : pas de points en plus.","advanced":"Une impulsion lumineuse révèle le symbole caché. Un mauvais choix peut coûter des points, mais le score des salles terminées est conservé. Le sceau se referme. Le rouvrir ne rapporte pas de points supplémentaires.","touch":"Touche une case libre à côté pour avancer. Touche ta case pour la lumière. Tu peux aussi utiliser les flèches et le bouton de lumière.","pass":"Passe l’appareil. Il vous faut aussi les autres indices."}};
const oldWords=[
 ['the pointed light in the night sky','the twinkling point of light in the night sky',1],
 ['la luz nocturna de puntas','el punto de luz que brilla en el cielo nocturno',1],
 ['das spitze Licht am Nachthimmel','das funkelnde Licht am Nachthimmel',2],
 ['dem spitzen Licht am Nachthimmel','dem funkelnden Licht am Nachthimmel',1],
 ['la lumière étoilée aux pointes','le point lumineux qui scintille dans le ciel nocturne',1],
 ['das Instrument, das läutet','das läutende Instrument',2],
 ['dem Instrument, das läutet','dem läutenden Instrument',1]
];
const newWords=[
 ['the pointed night light','the twinkling point of light in the night sky',1],
 ['la luz nocturna de puntas','el punto de luz que brilla en el cielo nocturno',1],
 ['das spitze Licht am Nachthimmel','das funkelnde Licht am Nachthimmel',1],
 ['dem spitzen Licht am Nachthimmel','dem funkelnden Licht am Nachthimmel',1],
 ['la lumière étoilée aux pointes','le point lumineux qui scintille dans le ciel nocturne',1]
];
function coreSlice(s){const i=s.indexOf('/* CQ-R9-B1:'),j=s.indexOf('\n(function game(){',i);a.ok(i>=0&&j>i);return s.slice(i,j)}
function changeCore(old){
 a.equal(hash(old),OLD_CORE);const p=patch(old);
 for(const [x,y,n] of newWords)p.edit(x,y,'star description',n);
 p.edit(' function create(seed,round,sequence,lang,level,mode='," const beginnerUI="+JSON.stringify(beginner)+";\n function levelUI(lang,level){if(!['A1','A2'].includes(level))return UI[lang];const u=beginnerUI[lang];return {...UI[lang],...u,question:id=>u.question.replace('{n}',id)}}\n function create(seed,round,sequence,lang,level,mode=",'beginner UI only');
 p.edit("const seq=[...sequence],facts=selectFacts(seed,round,seq,level,mode);","const seq=[...sequence],facts=selectFacts(seed,round,seq,level,mode),ui=levelUI(lang,level);",'choose language register');
 p.edit('prompt:UI[lang].question(rec.id)','prompt:ui.question(rec.id)','beginner question');
 p.edit('questions,ui:UI[lang]','questions,ui','beginner instructions and review');
 p.proof();new vm.Script(p.value);return p.value;
}
function transform(html,expected){
 a.equal(hash(html),expected);const oldRt=html.match(runtime)[1],b64=oldRt.match(payload)[1],child=Buffer.from(b64,'base64').toString('utf8');a.equal(hash(child),OLD_CHILD);
 const oldScript=child.match(script)[1],oldCSS=child.match(style)[1],oldCore=coreSlice(oldScript),newCore=changeCore(oldCore);
 // Patch old R2 descriptions inside child only (historical rules still identical).
 const legacyIndex=oldScript.indexOf('/* CQ-R2.1:'),newIndex=oldScript.indexOf('/* CQ-R9-B1:');
 const legacy=oldScript.slice(legacyIndex,newIndex),legacyPatch=patch(legacy);
 for(const [x,y,n] of oldWords)legacyPatch.edit(x,y,'unused historical wording',n);
 legacyPatch.proof();
 const p=patch(oldScript);
 p.edit(legacy,legacyPatch.value,'legacy child wording');p.edit(oldCore,newCore,'revised exact core');
 p.edit("Rejoins l'arche","Rejoins l’arche",'French apostrophe',6);
 p.edit("La lumière s'estompe.","La lumière s’estompe.",'French feedback apostrophe');
 p.edit("return m[1]+' / '+T4(m[2]);","return ({es:{SOLO:'SOLO',PAIR:'PAREJA'},de:{SOLO:'SOLO',PAIR:'PAAR'},fr:{SOLO:'SOLO',PAIR:'DUO'}}[locale][m[1]])+' / '+T4(m[2]);",'localized mode label');
 p.edit('function briefingRules(){','const r9Help='+JSON.stringify(help)+';\nconst r9Beginner=()=>level===\'A1\'||level===\'A2\';\nfunction briefingRules(){','register-specific help');
 p.edit(`return (level==='A1'||level==='A2'?'<p>'+simpleRules[locale]+'</p><p class="et4-compass">'+compass[locale]+'</p>':'<p>'+base+'</p>')+'<p class="et-touch-guide">'+R3_TOUCH[locale]+'</p>';`,`return (r9Beginner()?'<p>'+simpleRules[locale]+'</p>':'<p>'+base+'</p>')+'<p class="et-touch-guide">'+(r9Beginner()?r9Help[locale].touch:R3_TOUCH[locale])+'</p>';`,'remove obsolete compass list, simpler touch help');
 p.edit("escapeText(R2.briefing(campaignSeed,i,locale,level,mode).hidden)","escapeText(r9Help[locale][r9Beginner()?'easy':'advanced'])",'accurate penalty floor and simplified rules');
 p.edit('escapeText(w.hidden)','escapeText(r9Beginner()?r9Help[locale].pass:w.hidden)','beginner neutral handover');
 p.edit("if(e.target instanceof HTMLButtonElement&&[' ','Enter'].includes(e.key))return;","if(e.target.id==='r9Dossier'){if(k==='p'||k==='Escape'){e.preventDefault();pause()}return}if(e.target instanceof HTMLButtonElement&&[' ','Enter'].includes(e.key))return;",'focused dossier does not move avatar');
 const nextScript=p.value;new vm.Script(nextScript);
 // Preserve actual game and bridge. Only the key listener and text/UI helpers change.
 const mechanics=s=>s.split('\n').filter(l=>/^function (?:reset|collect|fire|hit|advance|move|complete|finale)\(/.test(l));
 a.deepEqual(mechanics(nextScript),mechanics(oldScript));
 const bridge=s=>s.slice(s.indexOf('const ET_BRIDGE=(function childBridge(){'));a.equal(bridge(nextScript),bridge(oldScript));
 const css=fs.readFileSync(path.join(__dirname,'R9C1_accessibility.css'),'utf8').trimEnd(),nextCSS=oldCSS+'\n'+css+'\n';
 const c=patch(child);
 c.edit(oldScript,nextScript,'child script');c.edit(oldCSS,nextCSS,'accessibility CSS');c.edit(token(oldScript),token(nextScript),'script CSP');c.edit(token(oldCSS),token(nextCSS),'style CSP');
 c.edit('<aside class="side"><section class="panel">','<aside class="side"><section class="panel" id="r9Dossier" tabindex="0" role="region" aria-label="Mission dossier">','named keyboard-scrollable dossier');
 const nextChild=c.value;
 const r=patch(oldRt);
 r.edit(b64,Buffer.from(nextChild,'utf8').toString('base64'),'ET payload only');
 r.edit('El pasaporte del viajero','Pasaporte de viaje','inclusive ES passport',2);
 r.edit('Le passeport du voyageur','Passeport de voyage','inclusive FR passport',2);
 const rt=r.value;new vm.Script(rt);
 const h=patch(html);h.edit(oldRt,rt,'runtime');h.edit(token(oldRt),token(rt),'parent CSP');h.edit(token(oldScript),token(nextScript),'inherited script CSP');h.edit(token(oldCSS),token(nextCSS),'inherited style CSP');
 h.edit('<a class="skip" href="#main" data-t="continue">Continue</a><header class="top">','<header class="top"><a class="skip" href="#main" data-t="continue">Continue</a>','skip link belongs to header landmark');
 const result=h.value;
 for(const [doc,q] of [[result,result.match(policy)[1]],[nextChild,nextChild.match(policy)[1]],[nextChild,result.match(policy)[1]]]){
  for(const m of doc.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(m[1])),'exact inline CSP');
  a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/);
 }
 a.match(result,/data-cq-access="locked"/);
 return {html:result,child:nextChild,core:newCore,report:{baseSha:expected,candidateSha:hash(result),oldChildSha:OLD_CHILD,childSha:hash(nextChild),oldCoreSha:OLD_CORE,coreSha:hash(newCore),runtimeCsp:token(rt),childCsp:token(nextScript),styleCsp:token(nextCSS),exactReverse:true,changes:[...p.proof(),...c.proof(),...r.proof(),...h.proof()]}};
}
function build(f,r){const v=transform(f,BEFORE),b=transform(r,OLD_FALLBACK);a.equal(v.child,b.child);a.equal(v.core,b.core);return {...v,rollback:b.html,report:{scope:'R9-C1 language/accessibility, no deploy',...v.report,rollback:b.report}}}
if(require.main===module){
 const [f,r,out]=process.argv.slice(2);a.ok(f&&r&&out);const t=build(fs.readFileSync(f,'utf8'),fs.readFileSync(r,'utf8'));fs.mkdirSync(out,{recursive:true});
 for(const [name,v] of [['candidate.html',t.html],['rollback.html',t.rollback],['child.html',t.child],['R9C1_core.cjs',t.core],['build-report.json',JSON.stringify(t.report,null,2)+'\n']])fs.writeFileSync(path.join(out,name),v);
 console.log('R9C1_BUILD '+JSON.stringify(t.report));
}
module.exports={build,transform,changeCore,coreSlice,BEFORE,OLD_FALLBACK,OLD_CHILD,OLD_CORE};
