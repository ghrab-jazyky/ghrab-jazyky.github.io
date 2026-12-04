/* CQ-R2.1: shared, offline, deterministic order + briefing + checkpoint rules.
 * No DOM, random external state or network. Local practice, not anti-cheat.
 * This module is not yet wired into the production child or parent. */
(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CQ_ET_R2=api;
})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const legacyOrders=Object.freeze([
  Object.freeze(['moon','star','sun']),
  Object.freeze(['bell','moon','flame','star']),
  Object.freeze(['flame','moon','sun','bell','star'])
 ]);
 const langs=Object.freeze(['en','es','de','fr']),levels=Object.freeze(['A1','A2','B1','B2','C1','C2']),modes=Object.freeze(['solo','pair']);
 const maxGain=Object.freeze([1430,1970,2475]);
 const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 const seedOK=n=>integer(n,1,4294967295);
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const copy=a=>[...a];
 const factorial=n=>n<2?1:n*factorial(n-1);
 function mix32(x){x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0}
 function orderFor(seed,round){
  if(!seedOK(seed)||!integer(round,0,2))throw new RangeError('ET seed/round');
  // Unrank a seeded permutation of the exact existing room's symbol set.
  // Distinct seeds can legitimately produce the same order: only 3!, 4!, 5! exist.
  const pool=copy(legacyOrders[round]).sort(),out=[];
  let rank=mix32((seed^Math.imul(round+1,0x9e3779b9))>>>0)%factorial(pool.length);
  while(pool.length){const size=factorial(pool.length-1),index=Math.floor(rank/size);out.push(pool.splice(index,1)[0]);rank%=size}
  return out;
 }
 // Independently shuffle the symbol identities of the existing fragment tiles.
 function placementFor(seed,round){
  if(!seedOK(seed)||!integer(round,0,2))throw new RangeError('ET seed/round');
  return orderFor(mix32((seed^0xa5a5a5a5)>>>0)||1,round);
 }
 const glyphs=Object.freeze({moon:'☾',star:'★',sun:'☀',bell:'♢',flame:'♨'});
 // Names and descriptions use target-language noun phrases. German cases are
 // explicit, rather than concatenating an article that could disagree.
 const names={
  en:{moon:'the Moon',star:'the Star',sun:'the Sun',bell:'the Bell',flame:'the Flame'},
  es:{moon:'la Luna',star:'la Estrella',sun:'el Sol',bell:'la Campana',flame:'la Llama'},
  de:{moon:['der Mond','den Mond','dem Mond'],star:['der Stern','den Stern','dem Stern'],sun:['die Sonne','die Sonne','der Sonne'],bell:['die Glocke','die Glocke','der Glocke'],flame:['die Flamme','die Flamme','der Flamme']},
  fr:{moon:'la Lune',star:'l’Étoile',sun:'le Soleil',bell:'la Cloche',flame:'la Flamme'}
 };
 const descriptions={
  en:{moon:'the crescent in the night sky',star:'the pointed light in the night sky',sun:'the radiant disc that lights the day',bell:'the instrument that rings',flame:'the tongue of fire'},
  es:{moon:'la media luna nocturna',star:'la luz nocturna de puntas',sun:'el disco radiante que ilumina el día',bell:'el instrumento que repica',flame:'la lengua de fuego'},
  de:{moon:['die nächtliche Mondsichel','die nächtliche Mondsichel','der nächtlichen Mondsichel'],star:['das spitze Licht am Nachthimmel','das spitze Licht am Nachthimmel','dem spitzen Licht am Nachthimmel'],sun:['die strahlende Scheibe des Tages','die strahlende Scheibe des Tages','der strahlenden Scheibe des Tages'],bell:['das Instrument, das läutet','das Instrument, das läutet','dem Instrument, das läutet'],flame:['die Feuerzunge','die Feuerzunge','der Feuerzunge']},
  fr:{moon:'le croissant nocturne',star:'la lumière étoilée aux pointes',sun:'le disque rayonnant qui éclaire le jour',bell:'l’instrument qui sonne',flame:'la langue de feu'}
 };
 const cap=s=>s[0].toLocaleUpperCase()+s.slice(1);
 const word=(lang,key,indirect=false,caseIndex=0)=>{
  const v=(indirect?descriptions:names)[lang][key];return lang==='de'?v[caseIndex]:v;
 };
 const ui={
  en:{title:'Restore the fragments in this order.',relations:'These clues are not listed in route order. Work out the sequence before entering.',wrong:'Not yet. This fragment belongs later in the sequence. Its seal will close again.',hidden:'A light pulse reveals the hidden symbol. A wrong choice costs points and reseals the fragment. Reopening the same seal earns no extra points.',pair:'Archivist: work out the order, then guide your explorer in English. Explorer: repeat back the next clue before acting. Ask for clarification if needed.'},
  es:{title:'Restaura los fragmentos en este orden.',relations:'Estas pistas no siguen el orden del recorrido. Deduce la secuencia antes de entrar.',wrong:'Todavía no. Este fragmento va más adelante. Su sello volverá a cerrarse.',hidden:'Un pulso de luz revela el símbolo oculto. Una elección incorrecta resta puntos y vuelve a sellar el fragmento. Abrir de nuevo el mismo sello no da puntos adicionales.',pair:'Guía del archivo: deduce el orden y orienta en español a quien explora. Si exploras, repite la siguiente pista antes de actuar. Pide aclaraciones si las necesitas.'},
  de:{title:'Stelle die Fragmente in dieser Reihenfolge wieder her.',relations:'Diese Hinweise stehen nicht in der Reihenfolge des Weges. Leite vor dem Betreten die richtige Abfolge ab.',wrong:'Noch nicht. Dieses Fragment kommt später an die Reihe. Sein Siegel schließt sich wieder.',hidden:'Ein Lichtimpuls enthüllt das verborgene Symbol. Eine falsche Wahl kostet Punkte und versiegelt das Fragment erneut. Für das erneute Öffnen desselben Siegels gibt es keine Zusatzpunkte.',pair:'Archivrolle: Ermittle die Reihenfolge und leite die erkundende Person auf Deutsch an. Wiederhole beim Erkunden den nächsten Hinweis, bevor du handelst. Frage nach, wenn etwas unklar ist.'},
  fr:{title:'Restaure les fragments dans cet ordre.',relations:'Ces indices ne suivent pas l’ordre du parcours. Déduis la séquence avant d’entrer.',wrong:'Pas encore. Ce fragment vient plus tard dans la séquence. Son sceau va se refermer.',hidden:'Une impulsion lumineuse révèle le symbole caché. Un mauvais choix coûte des points et referme le sceau du fragment. Rouvrir le même sceau ne rapporte pas de points supplémentaires.',pair:'Archiviste : déduis l’ordre, puis guide en français la personne qui explore. Si tu explores, reformule le prochain indice avant d’agir. Demande une précision si nécessaire.'}
 };
 function simple(lang,s,index,last){
  const first=index===0,final=index===last;
  if(lang==='en')return (first?'First: ':final?'Finally: ':'Then: ')+word(lang,s)+'.';
  if(lang==='es')return (first?'Primero: ':final?'Por último: ':'Después: ')+word(lang,s)+'.';
  if(lang==='de')return (first?'Zuerst: ':final?'Zum Schluss: ':'Dann: ')+word(lang,s, false,0)+'.';
  return (first?'D’abord : ':final?'Enfin : ':'Puis : ')+word(lang,s)+'.';
 }
 function nextSentence(lang,a,b){
  if(lang==='en')return 'After '+word(lang,a)+', collect '+word(lang,b)+'.';
  if(lang==='es')return 'Después de '+word(lang,a)+', recupera '+word(lang,b)+'.';
  if(lang==='de')return 'Sammle nach '+word(lang,a,false,2)+' '+word(lang,b,false,1)+'.';
  return 'Après '+word(lang,a)+', récupère '+word(lang,b)+'.';
 }
 function relationSentence(lang,level,a,b){
  const indirect=level!=='B1',x=word(lang,a,indirect),y=word(lang,b,indirect);
  if(lang==='en'){
   if(level==='B1')return cap(y)+' comes immediately after '+x+'.';
   if(level==='B2')return 'Collect '+y+' directly after '+x+', with no fragment in between.';
   if(level==='C1')return 'Regardless of where they are hidden, '+y+' must immediately follow '+x+'.';
   return 'No fragment may intervene between '+x+' and '+y+'; the former must precede the latter.';
  }
  if(lang==='es'){
   if(level==='B1')return cap(y)+' va inmediatamente después de '+x+'.';
   if(level==='B2')return 'Recupera '+y+' justo después de '+x+', sin recoger otro fragmento entre ambos.';
   if(level==='C1')return 'Con independencia de dónde se oculten, '+y+' debe seguir inmediatamente a '+x+'.';
   return 'No puede intercalarse ningún fragmento entre '+x+' y '+y+'; el primero debe preceder al segundo.';
  }
  if(lang==='de'){
   const xa=word(lang,a,indirect,1),xd=word(lang,a,indirect,2),yd=word(lang,b,indirect,2);
   if(level==='B1')return cap(y)+' folgt unmittelbar auf '+xa+'.';
   if(level==='B2')return 'Sammle '+word(lang,b,true,1)+' unmittelbar nach '+xd+', ohne ein weiteres Fragment dazwischen aufzunehmen.';
   if(level==='C1')return 'Unabhängig von ihrer Lage muss '+y+' unmittelbar auf '+xa+' folgen.';
   return 'Zwischen '+xd+' und '+yd+' darf kein weiteres Fragment liegen; '+x+' hat Vorrang.';
  }
  if(level==='B1')return cap(y)+' vient immédiatement après '+x+'.';
  if(level==='B2')return 'Récupère '+y+' juste après '+x+', sans prendre de fragment intermédiaire.';
  if(level==='C1')return 'Quels que soient leurs emplacements, '+y+' doit suivre immédiatement '+x+'.';
  return 'Aucun fragment ne doit s’intercaler entre '+x+' et '+y+' ; on ne peut restaurer '+y+' qu’après '+x+'.';
 }
 function briefing(seed,round,lang,level,mode='solo'){
  if(!langs.includes(lang)||!levels.includes(level)||!modes.includes(mode))throw new RangeError('ET configuration');
  const sequence=orderFor(seed,round),last=sequence.length-1;
  let relations=sequence.slice(0,-1).map((a,j)=>[a,sequence[j+1]]);
  // For B1+ present the adjacency constraints in reverse order. Thus reading
  // mentions from top to bottom is not the collection sequence.
  if(!['A1','A2'].includes(level))relations=relations.reverse();
  const lines=level==='A1'?sequence.map((s,j)=>simple(lang,s,j,last)):
   level==='A2'?[simple(lang,sequence[0],0,last),...relations.map(([a,b])=>nextSentence(lang,a,b))]:
   relations.map(([a,b])=>relationSentence(lang,level,a,b));
  return {lang,level,mode,title:['A1','A2'].includes(level)?ui[lang].title:ui[lang].relations,lines,relations,wrong:ui[lang].wrong,hidden:ui[lang].hidden,pair:mode==='pair'?ui[lang].pair:null};
 }
 function penaltyFor(round){if(!integer(round,0,2))throw new RangeError('ET round');return 40+15*round}
 function wrongChoice({round,score,base,mistakes}){
  if(!integer(score,0,Number.MAX_SAFE_INTEGER)||!integer(base,0,score)||!integer(mistakes,0,65535))throw new RangeError('ET score/mistakes');
  return {score:Math.max(base,score-penaltyFor(round)),mistakes:Math.min(65535,mistakes+1),reseal:true,reopenReward:0};
 }
 // Parent-side checkpoint schema. Preserve certified legacy records verbatim
 // (v1 order), use seeded order only for new rounds. A started but incomplete v1
 // room restarts; a complete v1 destination remains complete.
 const initial=seed=>({missionVersion:2,seed:seedOK(seed)?seed:1,legacyPrefix:0,started:false,activeRound:null,rounds:[]});
 function validate(c,a,legacy){
  const round=c.rounds.length,s=a?.stats;
  if(!integer(round,0,2)||!object(a)||a.round!==round||!object(s)||!integer(s.hearts,1,3))return null;
  const order=legacy?legacyOrders[round]:orderFor(c.seed,round),old=c.rounds.at(-1)?.stats.score||0,minimum=300+round*150+s.hearts*50;
  if(!integer(s.score,old+minimum,old+maxGain[round]-(3-s.hearts)*50))return null;
  if(!Array.isArray(s.fragments)||s.fragments.length!==order.length||!order.every((k,j)=>s.fragments[j]===k))return null;
  if(!langs.includes(a.lang)||!levels.includes(a.level)||!modes.includes(a.mode)||(!legacy&&!integer(s.mistakes,0,65535)))return null;
  return {round,stats:{score:s.score,hearts:s.hearts,fragments:copy(order),...(!legacy?{mistakes:s.mistakes}:{})},lang:a.lang,level:a.level,mode:a.mode};
 }
 function sanitize(raw,old,fallback){
  const c=initial(seedOK(raw?.seed)?raw.seed:fallback);
  if(!object(raw)||![1,2].includes(raw.missionVersion)||!Array.isArray(raw.rounds))return c;
  const v1=raw.missionVersion===1;
  if(!v1&&!integer(raw.legacyPrefix,0,Math.min(3,raw.rounds.length)))return c;
  c.started=raw.started===true;
  for(const a of raw.rounds.slice(0,3)){
   const record=validate(c,a,v1||c.rounds.length<raw.legacyPrefix);
   if(!record)break;c.rounds.push(record);c.started=true;
  }
  c.legacyPrefix=v1?c.rounds.length:Math.min(raw.legacyPrefix,c.rounds.length);
  if(!v1&&c.started&&c.rounds.length<3&&raw.rounds.length===c.rounds.length&&raw.activeRound===c.rounds.length)c.activeRound=c.rounds.length;
  return c;
 }
 function reduce(cp,a){
  const c=sanitize(cp,false,cp?.seed),reject=()=>({checkpoint:cp,result:'stale'});
  if(!object(a)||a.round!==c.rounds.length||c.rounds.length===3)return reject();
  if(a.type==='start'){c.started=true;c.activeRound=c.rounds.length;return {checkpoint:c,result:'ok'}}
  if(a.type!=='finishRound'||c.activeRound!==c.rounds.length)return reject();
  const record=validate(c,a,false);if(!record)return reject();
  c.rounds.push(record);c.activeRound=null;return {checkpoint:c,result:'ok'};
 }
 const rules=Object.freeze({id:'ET',artifactId:'et-lost-calendar',initial,sanitize,reduce,isComplete:c=>sanitize(c,false,c?.seed).rounds.length===3,hasProgress:c=>sanitize(c,false,c?.seed).started,earnedEggs:()=>[],eggIds:Object.freeze([]),actions:Object.freeze(['start','finishRound'])});
 return Object.freeze({langs,levels,modes,legacyOrders,orderFor,placementFor,briefing,penaltyFor,wrongChoice,rules});
});
window.CQ_ET_RULES=window.CQ_ET_R2.rules;

