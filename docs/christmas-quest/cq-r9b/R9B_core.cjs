/* CQ-R9-B1: language-first route planning. Deterministic/offline.
 * A local practice task, NOT an anti-cheat or an assessment certificate.
 * Existing campaign order, scores, missionVersion 2 and saves are unchanged.
 */
(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CQ_ET_R9=api;
})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const langs=['en','es','de','fr'],levels=['A1','A2','B1','B2','C1','C2'],modes=['solo','pair'];
 const rooms=[['moon','star','sun'],['bell','moon','flame','star'],['flame','moon','sun','bell','star']];
 const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 function mix(x){x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0}
 function rng(seed,salt){let x=mix((seed^salt)>>>0);return n=>{x=(x+0x9e3779b9)>>>0;return mix(x)%n}}
 function shuffle(v,r){const a=[...v];for(let j=a.length-1;j>0;j--){const k=r(j+1);[a[j],a[k]]=[a[k],a[j]]}return a}
 function permutations(a){return a.length===0?[[]]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(t=>[x,...t]))}
 const permutationsByRoom=rooms.map(permutations);
 const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
 const fact=(kind,a,b=null,k=null)=>({kind,a,b,k});
 function matches(c,route){
  const x=route.indexOf(c.a),y=c.b===null?-1:route.indexOf(c.b);
  if(x<0||(c.b!==null&&y<0))return false;
  switch(c.kind){
   case 'adj':return y===x+1;
   case 'before':return x<y;
   case 'pos':return x===c.k;
   case 'notpos':return x!==c.k;
   case 'gap':return Math.abs(x-y)===c.k;
   case 'notgap':return Math.abs(x-y)!==c.k;
   case 'apart':return Math.abs(x-y)>1;
   case 'near':return Math.abs(x-y)===1;
   default:throw RangeError('unknown relation');
  }
 }
 function solve(facts,round){if(!integer(round,0,2))throw RangeError('room');return permutationsByRoom[round].filter(p=>facts.every(f=>matches(f,p))).map(p=>[...p])}
 function checkInput(seed,round,sequence,lang,level,mode,revision){
  if(!integer(seed,1,4294967295)||!integer(round,0,2)||!langs.includes(lang)||!levels.includes(level)||!modes.includes(mode)||!integer(revision,0,65535))throw RangeError('R9 configuration');
  if(!Array.isArray(sequence)||sequence.length!==rooms[round].length||new Set(sequence).size!==sequence.length||!rooms[round].every(s=>sequence.includes(s)))throw RangeError('R9 order');
 }
 function candidates(sequence,high){
  const out=[],n=sequence.length;
  for(let i=0;i<n;i++){
   out.push(fact('pos',sequence[i],null,i));
   if(high)for(let k=0;k<n;k++)if(k!==i)out.push(fact('notpos',sequence[i],null,k));
   for(let j=i+1;j<n;j++){
    out.push(fact('before',sequence[i],sequence[j]));
    if(high&&j-i>=2)out.push(fact('gap',sequence[i],sequence[j],j-i),fact('apart',sequence[i],sequence[j]));
   }
  }
  return out;
 }
 function irreducible(chosen,round,r){
  let a=[...chosen];
  for(const f of shuffle(a,r)){const b=a.filter(x=>x!==f);if(solve(b,round).length===1)a=b}
  return a;
 }
 function selectFacts(seed,round,seq,level,mode){
  const r=rng(seed,Math.imul(round+1,0x68bc21eb)^Math.imul(levels.indexOf(level)+1,0x85ebca6b));
  if(level==='A1'||level==='A2'){
   const a=seq.slice(0,-1).map((s,i)=>fact('adj',s,seq[i+1]));
   return level==='A1'&&mode==='solo'?a:shuffle(a,r);
  }
  const high=level!=='B1',pool=candidates(seq,high),special=c=>c.kind==='gap'||c.kind==='apart',all=permutationsByRoom[round];
  // Greedy randomized independent constraints followed by irreducibility:
  // every proper subset leaves >=2 solutions, so each role is necessary.
  for(let attempt=0;attempt<24;attempt++){
   let possible=all,chosen=[];
   const order=shuffle(pool,r);
   if(high){const first=shuffle(pool.filter(special),r)[0];chosen.push(first);possible=possible.filter(p=>matches(first,p))}
   while(possible.length>1){
    const choices=order.filter(c=>possible.some(p=>!matches(c,p)));
    if(!choices.length)break;
    // Prefer relations (rather than a list of positions), but vary the topology.
    const relational=choices.filter(c=>c.kind!=='pos');
    const eligible=relational.length&&r(5)!==0?relational:choices;
    const c=eligible[r(eligible.length)];chosen.push(c);possible=possible.filter(p=>matches(c,p));
   }
   if(possible.length!==1)continue;
   const minimal=irreducible(chosen,round,r);
   if(minimal.length>=2&&minimal.length<=seq.length+1&&(!high||minimal.some(special)))return shuffle(minimal,r);
  }
  // Guaranteed independent mixed fallback, even in a three-symbol room.
  if(high){
   const f=[fact('gap',seq[0],seq.at(-1),seq.length-1),fact('before',seq[0],seq.at(-1))];
   for(let i=1;i<seq.length-2;i++)f.push(fact('before',seq[i],seq[i+1]));
   return shuffle(f,r);
  }
  return shuffle(seq.slice(0,-1).map((s,i)=>fact('before',s,seq[i+1])),r);
 }
 const nouns={
  en:{moon:'the Moon',star:'the Star',sun:'the Sun',bell:'the Bell',flame:'the Flame'},
  es:{moon:'la Luna',star:'la Estrella',sun:'el Sol',bell:'la Campana',flame:'la Llama'},
  de:{moon:['der Mond','dem Mond'],star:['der Stern','dem Stern'],sun:['die Sonne','der Sonne'],bell:['die Glocke','der Glocke'],flame:['die Flamme','der Flamme']},
  fr:{moon:'la Lune',star:'l’Étoile',sun:'le Soleil',bell:'la Cloche',flame:'la Flamme'}
 };
 const indirect={
  en:{moon:'the crescent in the night sky',star:'the pointed night light',sun:'the radiant disc of the day',bell:'the ringing instrument',flame:'the tongue of fire'},
  es:{moon:'la media luna nocturna',star:'la luz nocturna de puntas',sun:'el disco radiante del día',bell:'el instrumento que repica',flame:'la lengua de fuego'},
  de:{moon:['die nächtliche Mondsichel','der nächtlichen Mondsichel'],star:['das spitze Licht am Nachthimmel','dem spitzen Licht am Nachthimmel'],sun:['die strahlende Scheibe des Tages','der strahlenden Scheibe des Tages'],bell:['das läutende Instrument','dem läutenden Instrument'],flame:['die Feuerzunge','der Feuerzunge']},
  fr:{moon:'le croissant nocturne',star:'la lumière étoilée aux pointes',sun:'le disque rayonnant du jour',bell:'l’instrument qui sonne',flame:'la langue de feu'}
 };
 const cap=s=>s[0].toLocaleUpperCase()+s.slice(1);
 const word=(lang,key,detail=false,c=0)=>{const v=(detail?indirect:nouns)[lang][key];return lang==='de'?v[c]:v};
 function render(c,lang,detail=false,form=0){
  let {kind,a,b,k}=c;
  if(['gap','notgap','apart','near'].includes(kind)&&form%2)[a,b]=[b,a];
  const x=word(lang,a,detail),y=b===null?'':word(lang,b,detail),X=cap(x),Y=y&&cap(y),p=k+1,g=k-1,flip=form%2===1;
  if(kind==='adj'||kind==='before'){
   const exact=kind==='adj';
   if(lang==='en')return flip?Y+' comes '+(exact?'immediately ':'')+'after '+x+'.':X+' comes '+(exact?'immediately ':'')+'before '+y+'.';
   if(lang==='es')return flip?Y+' va '+(exact?'justo ':'')+'después de '+x+'.':X+' va '+(exact?'justo ':'')+'antes de '+y+'.';
   if(lang==='de')return flip?Y+' kommt '+(exact?'unmittelbar ':'')+'nach '+word(lang,a,detail,1)+'.':X+' kommt '+(exact?'unmittelbar ':'')+'vor '+word(lang,b,detail,1)+'.';
   return flip?Y+' vient '+(exact?'juste ':'')+'après '+x+'.':X+' vient '+(exact?'juste ':'')+'avant '+y+'.';
  }
  if(kind==='pos'||kind==='notpos'){
   const neg=kind==='notpos';
   if(lang==='en')return X+' '+(neg?'does not occupy':'occupies')+' position '+p+'.';
   if(lang==='es')return X+' '+(neg?'no ocupa':'ocupa')+' la posición '+p+'.';
   if(lang==='de')return X+' steht '+(neg?'nicht ':'')+'an Position '+p+'.';
   return X+' '+(neg?'n’occupe pas':'occupe')+' la position '+p+'.';
  }
  if(kind==='gap'||kind==='notgap'){
   const neg=kind==='notgap';
   if(lang==='en')return neg?'There '+(g===1?'is':'are')+' not exactly '+g+' other fragment'+(g===1?'':'s')+' between '+x+' and '+y+'.':'Exactly '+g+' other fragment'+(g===1?' lies':'s lie')+' between '+x+' and '+y+'.';
   if(lang==='es')return 'Entre '+x+' y '+y+' '+(neg?'no ':'')+'hay exactamente '+g+' fragmento'+(g===1?'':'s')+' más.';
   if(lang==='de')return 'Zwischen '+word(lang,a,detail,1)+' und '+word(lang,b,detail,1)+' '+(g===1?'liegt':'liegen')+' '+(neg?'nicht ':'')+'genau '+g+' weitere'+(g===1?'s Fragment':' Fragmente')+'.';
   return 'Entre '+x+' et '+y+', '+(neg?'il n’y a pas':'il y a')+' exactement '+g+' autre'+(g===1?' fragment':'s fragments')+'.';
  }
  if(kind==='apart'||kind==='near'){
   const neg=kind==='apart';
   if(lang==='en')return X+' and '+y+' must '+(neg?'not ':'')+'be consecutive.';
   if(lang==='es')return X+' y '+y+' '+(neg?'no ':'')+'deben ser consecutivos.';
   if(lang==='de')return X+' und '+y+' müssen '+(neg?'mit Abstand ':'')+(neg?'geborgen werden, nicht direkt nacheinander.':'direkt nacheinander geborgen werden.');
   return X+' et '+y+' doivent '+(neg?'être séparés par au moins un autre fragment.':'se suivre sans autre fragment entre eux.');
  }
  throw RangeError('render relation');
 }
 function a1(c,lang){
  const x=word(lang,c.a),y=word(lang,c.b);
  return {en:'Find '+x+'. Immediately next: '+y+'.',es:'Busca '+x+'. Justo después: '+y+'.',de:'Finde dieses Fragment: '+x+'. Direkt danach: '+y+'.',fr:'Trouve '+x+'. Puis, tout de suite, '+y+'.'}[lang];
 }
 function contrary(c,seq){
  switch(c.kind){
   case 'adj':return fact('adj',c.b,c.a);
   case 'before':return fact('before',c.b,c.a);
   case 'pos':return fact('notpos',c.a,null,c.k);
   case 'notpos':return fact('pos',c.a,null,c.k);
   case 'gap':return fact('notgap',c.a,c.b,c.k);
   case 'notgap':return fact('gap',c.a,c.b,c.k);
   case 'apart':return fact('near',c.a,c.b);
   case 'near':return fact('apart',c.a,c.b);
   default:throw RangeError('contrary');
  }
 }
 function corrected(lang,truth,old,form){
  return {
   en:form?'Follow the revised instruction: '+truth+' Disregard the earlier entry: '+old:'An earlier entry stated: '+old+' That entry has been withdrawn. The revised instruction reads: '+truth,
   es:form?'Sigue la instrucción revisada: '+truth+' Descarta la anotación anterior: '+old:'Una anotación anterior decía: '+old+' Esa anotación se ha anulado. La instrucción revisada dice: '+truth,
   de:form?'Maßgeblich ist die überarbeitete Anweisung: '+truth+' Der ältere Eintrag ist ungültig: '+old:'Im älteren Eintrag stand: '+old+' Dieser Eintrag wurde widerrufen. Die überarbeitete Anweisung lautet: '+truth,
   fr:form?'Suis la consigne révisée : '+truth+' Écarte l’ancienne mention : '+old:'Une ancienne mention indiquait : '+old+' Cette mention a été annulée. La consigne révisée est la suivante : '+truth
  }[lang];
 }
 function observation(lang,id,intact){
  return {en:'Record '+id+': the witness reports that the marker is '+(intact?'intact.':'damaged.'),es:'Registro '+id+': el testigo indica que la marca está '+(intact?'intacta.':'dañada.'),de:'Eintrag '+id+': Laut Zeugenaussage ist die Markierung '+(intact?'unversehrt.':'beschädigt.'),fr:'Relevé '+id+' : selon le témoignage, le repère est '+(intact?'intact.':'endommagé.')}[lang];
 }
 function conditional(lang,id,yes,no,reverse){
  return {
   en:reverse?'Rule '+id+': if the marker is damaged, apply this instruction: '+no+' Otherwise: '+yes:'Rule '+id+': provided the marker is intact, apply this instruction: '+yes+' Otherwise: '+no,
   es:reverse?'Regla '+id+': si la marca está dañada, aplica esta instrucción: '+no+' De lo contrario: '+yes:'Regla '+id+': siempre que la marca esté intacta, aplica esta instrucción: '+yes+' De lo contrario: '+no,
   de:reverse?'Regel '+id+': Ist die Markierung beschädigt, gilt folgende Anweisung: '+no+' Andernfalls: '+yes:'Regel '+id+': Sofern die Markierung unversehrt ist, gilt folgende Anweisung: '+yes+' Andernfalls: '+no,
   fr:reverse?'Règle '+id+' : si le repère est endommagé, applique cette consigne : '+no+' Dans le cas contraire : '+yes:'Règle '+id+' : à condition que le repère soit intact, applique cette consigne : '+yes+' Dans le cas contraire : '+no
  }[lang];
 }
 function wrongAlternatives(f,seq,r){
  const first=contrary(f,seq),pool=[];
  const add=c=>{if(!matches(c,seq)&&!pool.some(x=>JSON.stringify(x)===JSON.stringify(c))&&JSON.stringify(c)!==JSON.stringify(first))pool.push(c)};
  // Prefer plausible alternatives about the same symbols, not unrelated filler.
  const a=f.a,b=f.b||seq.find(s=>s!==a);
  for(const v of [fact('before',a,b),fact('before',b,a),fact('adj',a,b),fact('adj',b,a),fact('near',a,b),fact('apart',a,b)])add(v);
  for(let k=0;k<seq.length;k++){add(fact('pos',a,null,k));add(fact('notpos',a,null,k))}
  return [first,pool[r(pool.length)]];
 }
 const UI={
  en:{title:'Decode the route',roleA:'Private notes · Archivist',roleB:'Private notes · Explorer',solo:'Read the records carefully. Work out the complete route and the meaning of the selected notes.',a:'Read your notes without showing the screen. Remember or write down the information you need to explain.',b:'Read your own notes. Then ask your partner for the missing information. Agree on a route in English.',conceal:'Hide notes and pass device',plan:'Build the route',route:'Complete route',pick:'Choose a fragment',evidence:'Meaning of the notes',question:id=>'Which interpretation of note '+id+' is valid?',submit:'Check the whole plan',review:'Review the notes',retry:'The plan is not ready yet. Recheck the meaning of the notes and the order together. No game points are lost.',help:'No individual answer is revealed. Check before/after, positions, exclusions, corrections or conditions in your notes.',back:'Return to the plan',accepted:'Route confirmed. Follow your agreed plan in the room.',empty:'Choose each fragment once and answer every interpretation question.'},
  es:{title:'Descifra la ruta',roleA:'Notas privadas · Archivista',roleB:'Notas privadas · Explorador/a',solo:'Lee los registros con atención. Deduce la ruta completa y el significado de las notas seleccionadas.',a:'Lee tus notas sin mostrar la pantalla. Recuerda o anota la información que debes explicar.',b:'Lee tus propias notas. Pide a tu pareja la información que falta. Acordad la ruta en español.',conceal:'Oculta las notas y pasa el dispositivo',plan:'Construye la ruta',route:'Ruta completa',pick:'Elige un fragmento',evidence:'Significado de las notas',question:id=>'¿Qué interpretación de la nota '+id+' es válida?',submit:'Comprueba el plan completo',review:'Revisa las notas',retry:'El plan aún no está listo. Revisad el significado de las notas y el orden. No se pierden puntos de juego.',help:'No se revela ninguna respuesta individual. Comprueba las relaciones temporales, posiciones, exclusiones, correcciones o condiciones.',back:'Vuelve al plan',accepted:'Ruta confirmada. Sigue el plan acordado en la sala.',empty:'Elige cada fragmento una sola vez y responde a todas las preguntas de interpretación.'},
  de:{title:'Entschlüssle den Weg',roleA:'Private Hinweise · Archivperson',roleB:'Private Hinweise · Erkundende Person',solo:'Lies die Einträge aufmerksam. Ermittle die vollständige Reihenfolge und die Bedeutung der ausgewählten Hinweise.',a:'Lies deine Hinweise, ohne den Bildschirm zu zeigen. Merke oder notiere dir, was du erklären musst.',b:'Lies deine eigenen Hinweise. Frage deine Partnerperson nach den fehlenden Informationen. Einigt euch auf Deutsch auf einen Weg.',conceal:'Hinweise ausblenden und Gerät weitergeben',plan:'Weg zusammenstellen',route:'Vollständige Reihenfolge',pick:'Fragment auswählen',evidence:'Bedeutung der Hinweise',question:id=>'Welche Auslegung von Hinweis '+id+' gilt?',submit:'Gesamten Plan prüfen',review:'Hinweise erneut lesen',retry:'Der Plan ist noch nicht richtig. Überprüft die Bedeutung der Hinweise und die Reihenfolge. Es gehen keine Spielpunkte verloren.',help:'Einzelne Lösungen werden nicht verraten. Achte auf zeitliche Beziehungen, Positionen, Ausschlüsse, Korrekturen und Bedingungen.',back:'Zurück zum Plan',accepted:'Weg bestätigt. Folge im Raum dem vereinbarten Plan.',empty:'Wähle jedes Fragment genau einmal und beantworte alle Verständnisfragen.'},
  fr:{title:'Déchiffre le parcours',roleA:'Indices privés · Archiviste',roleB:'Indices privés · Personne qui explore',solo:'Lis les relevés attentivement. Déduis le parcours complet et le sens des indices sélectionnés.',a:'Lis tes indices sans montrer l’écran. Retiens ou note les informations que tu dois expliquer.',b:'Lis tes propres indices. Demande à ton partenaire les informations manquantes. Mettez-vous d’accord sur un parcours en français.',conceal:'Masque les indices et passe l’appareil',plan:'Construis le parcours',route:'Parcours complet',pick:'Choisis un fragment',evidence:'Sens des indices',question:id=>'Quelle interprétation de l’indice '+id+' est valable ?',submit:'Vérifie le plan complet',review:'Relis les indices',retry:'Le plan n’est pas encore correct. Revoyez le sens des indices et leur ordre. Aucun point de jeu n’est perdu.',help:'Aucune réponse individuelle n’est révélée. Vérifie les relations temporelles, positions, exclusions, corrections ou conditions.',back:'Reviens au plan',accepted:'Parcours confirmé. Suis le plan convenu dans la salle.',empty:'Choisis chaque fragment une seule fois et réponds à toutes les questions de compréhension.'}
 };
 function create(seed,round,sequence,lang,level,mode='solo',revision=0){
  checkInput(seed,round,sequence,lang,level,mode,revision);
  const seq=[...sequence],facts=selectFacts(seed,round,seq,level,mode);
  const r=rng(seed,Math.imul(round+1,0x27d4eb2d)^Math.imul(levels.indexOf(level)+1,0x165667b1));
  const qR=rng(seed,Math.imul(round+1,0x1b873593)^Math.imul(revision+1,0x9e3779b9)^Math.imul(levels.indexOf(level)+1,0x7feb352d));
  const detail=['B2','C1','C2'].includes(level),a=[],b=[],notes=[],records=[];
  const firstForm=r(2);
  for(const [j,f] of facts.entries()){
   const id=j+1,form=(firstForm+j)%2,plain=render(f,lang,detail,form),opposite=contrary(f,seq);
   let text=level==='A1'?a1(f,lang):plain;
   if(level==='C1')text=corrected(lang,plain,render(opposite,lang,detail,1-form),r(2));
   if(level==='C2'){
    const intact=r(2)===1,obs={id,text:observation(lang,id,intact)},other=render(opposite,lang,detail,1-form),rule={id,text:conditional(lang,id,intact?plain:other,intact?other:plain,r(2))};
    a.push(obs);b.push(rule);notes.push(obs,rule);records.push({id,fact:f,opposite,intact,form});continue;
   }
   const note={id,text};notes.push(note);(j%2?b:a).push(note);records.push({id,fact:f,opposite,form});
  }
  const count=level==='A1'||level==='A2'?1:Math.min(level==='C1'||level==='C2'?3:2,records.length);
  const picked=shuffle(records,qR).slice(0,count).sort((a,b)=>a.id-b.id);
  const questions=picked.map(rec=>{
   const alternatives=shuffle([rec.fact,...wrongAlternatives(rec.fact,seq,qR)],qR),answer=alternatives.indexOf(rec.fact);
   return {id:rec.id,prompt:UI[lang].question(rec.id),options:alternatives.map((c,j)=>({id:String(j),text:render(c,lang,false,1-rec.form)})),answer:String(answer),alternatives};
  });
  const result={seed,round,lang,level,mode,revision,sequence:seq,fragments:[...rooms[round]].sort(),facts,records,notes,roles:{a,b},questions,ui:UI[lang]};
  return result;
 }
 function evaluate(task,route,answers){
  if(!Array.isArray(route)||route.length!==task.sequence.length||new Set(route).size!==route.length||!route.every(x=>task.fragments.includes(x))||!answers||typeof answers!=='object'||Array.isArray(answers)||task.questions.some(q=>!q.options.some(o=>o.id===answers[q.id])))return 'incomplete';
  // All-or-nothing feedback: no per-position/per-option oracle. No penalty or
  // permanent lock, and no claim that guessing is mathematically impossible.
  return same(route,task.sequence)&&task.questions.every(q=>answers[q.id]===q.answer)?'accepted':'review';
 }
 function publicView(task,role){
  const notes=role==='a'||role==='b'?task.roles[role]:role==='solo'&&task.mode==='solo'?task.notes:[];
  return {notes:notes.map(n=>({...n})),fragments:[...task.fragments],questions:task.questions.map(({id,prompt,options})=>({id,prompt,options:options.map(o=>({...o}))}))};
 }
 return Object.freeze({langs,levels,modes,rooms,create,evaluate,publicView,solve,matches,render,selectFacts,permutations,word});
});
