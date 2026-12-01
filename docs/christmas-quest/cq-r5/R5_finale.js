
const R5_COPY={"en":{"kicker":"EXPEDITION COMPLETE","intro":"Eight destinations, eight keepsakes. The Christmas atlas shines again.","places":"Destinations","keepsakes":"Keepsakes","collection":"The eight lights of the atlas","collectionText":"Select a keepsake to revisit its story in your passport.","skip":"Skip reveal","replay":"Replay reveal","reflection":"Your final language challenge","prompts":["Which Christmas tradition do you like best? Say where it comes from and why you like it.","Compare two traditions from the journey. Explain one similarity and one difference, then recommend one to a friend.","Reflect on how the journey challenged your assumptions about Christmas. Compare cultural perspectives without treating one tradition as the norm."],"optional":"Optional · discuss or write · no score","route":"Your completed expedition"},"es":{"kicker":"EXPEDICIÓN COMPLETADA","intro":"Ocho destinos, ocho recuerdos. El atlas navideño vuelve a brillar.","places":"Destinos","keepsakes":"Recuerdos","collection":"Las ocho luces del atlas","collectionText":"Elige un recuerdo para volver a descubrir su historia en el pasaporte.","skip":"Saltar animación","replay":"Repetir animación","reflection":"Tu último reto lingüístico","prompts":["¿Qué tradición navideña te gusta más? Di de dónde viene y por qué te gusta.","Compara dos tradiciones del viaje. Explica una semejanza y una diferencia, y recomienda una a alguien de tu clase.","Reflexiona sobre cómo el viaje ha cuestionado tus ideas sobre la Navidad. Compara perspectivas culturales sin considerar una tradición como la norma."],"optional":"Opcional · habla o escribe · sin puntuación","route":"Tu expedición completada"},"de":{"kicker":"EXPEDITION ABGESCHLOSSEN","intro":"Acht Reiseziele, acht Erinnerungsstücke. Der Weihnachtsatlas leuchtet wieder.","places":"Reiseziele","keepsakes":"Erinnerungsstücke","collection":"Die acht Lichter des Atlas","collectionText":"Wähle ein Erinnerungsstück, um seine Geschichte im Reisepass noch einmal zu entdecken.","skip":"Animation überspringen","replay":"Animation wiederholen","reflection":"Deine letzte Sprachaufgabe","prompts":["Welche Weihnachtstradition gefällt dir am besten? Sag, woher sie kommt und warum sie dir gefällt.","Vergleiche zwei Traditionen der Reise. Erkläre eine Gemeinsamkeit und einen Unterschied und empfehle eine Tradition jemandem aus deiner Klasse.","Überlege, wie die Reise deine Vorstellungen von Weihnachten hinterfragt hat. Vergleiche kulturelle Perspektiven, ohne eine Tradition als Norm zu betrachten."],"optional":"Freiwillig · sprechen oder schreiben · ohne Punkte","route":"Deine abgeschlossene Expedition"},"fr":{"kicker":"EXPÉDITION TERMINÉE","intro":"Huit destinations, huit souvenirs. L’atlas de Noël brille à nouveau.","places":"Destinations","keepsakes":"Souvenirs","collection":"Les huit lumières de l’atlas","collectionText":"Choisis un souvenir pour retrouver son histoire dans ton passeport.","skip":"Passer l’animation","replay":"Rejouer l’animation","reflection":"Ton dernier défi linguistique","prompts":["Quelle tradition de Noël préfères-tu ? Dis d’où elle vient et pourquoi tu l’aimes.","Compare deux traditions du voyage. Explique une ressemblance et une différence, puis recommande une tradition à une personne de ta classe.","Réfléchis à la manière dont le voyage a remis en question tes idées sur Noël. Compare les perspectives culturelles sans considérer une tradition comme la norme."],"optional":"Facultatif · à l’oral ou à l’écrit · sans points","route":"Ton expédition terminée"}};
const R5_NS='http://www.w3.org/2000/svg';
let grandRevealTimer=null;
function stopGrandReveal(){
 clearTimeout(grandRevealTimer);grandRevealTimer=null;
 $('grandFinale').dataset.reveal='still';
 const b=$('grandReveal');b.textContent=R5_COPY[lang].replay;b.disabled=reduced()||state.settings.quality==='performance';
}
function startGrandReveal(){
 stopGrandReveal();
 if(view!=='finale'||!journey().complete||reduced()||state.settings.quality==='performance')return;
 const el=$('grandFinale');void el.offsetWidth;el.dataset.reveal='playing';
 $('grandReveal').textContent=R5_COPY[lang].skip;
 grandRevealTimer=setTimeout(stopGrandReveal,1900);
}
async function renderGrand(epoch,j,first){
 const words=R5_COPY[lang],locale=lang,ids=C.CHAPTERS.filter(id=>state.completed.includes(id)),earned=ids.filter(id=>state.artifacts.some(a=>a.countryId===id));
 // Campaign reducer is authoritative; never invent an unearned keepsake.
 if(!j.complete||ids.length!==j.total||earned.length!==j.total){stopGrandReveal();return false}
 for(const [id,value] of Object.entries({grandKicker:words.kicker,grandTitle:t('finaleTitle'),grandIntro:words.intro,grandPlaces:words.places,grandKeepsakes:words.keepsakes,grandPlaceCount:ids.length+' / '+j.total,grandArtifactCount:earned.length+' / '+j.total,grandCollection:words.collection,grandCollectionText:words.collectionText,grandRouteLabel:words.route,grandOptional:words.optional,grandReflection:words.reflection,grandVariant:lang.toUpperCase()+' · '+level+' · '+t(state.mode)}))setText(id,value);
 const band=level==='A1'||level==='A2'?0:level==='B1'||level==='B2'?1:2;
 setText('grandPrompt',words.prompts[band]);setText('grandBand',['A1–A2','B1–B2','C1–C2'][band]);
 A.setAsset($('grandMapImage'),ids[0],'atlas.svg');
 const points=ids.map(id=>mapPositions[id].map((v,k)=>v*(k?4.03:10)));
 $('grandPath').setAttribute('d',points.map(([x,y],i)=>i?' Q'+((points[i-1][0]+x)/2)+' '+(Math.min(points[i-1][1],y)-25)+' '+x+' '+y:'M'+x+' '+y).join(' '));
 const pins=$('grandPins'),grid=$('grandArtifacts');pins.replaceChildren();grid.replaceChildren();
 const titles=[];
 for(const [i,id] of ids.entries()){
  const [x,y]=points[i],g=document.createElementNS(R5_NS,'g'),c=document.createElementNS(R5_NS,'circle'),n=document.createElementNS(R5_NS,'text');
  g.setAttribute('class','grand-pin');g.dataset.country=id;g.setAttribute('transform','translate('+x+' '+y+')');
  c.setAttribute('r','17');n.textContent=String(i+1);g.append(c,n);pins.append(g);
  const li=document.createElement('li'),b=document.createElement('button'),num=document.createElement('span'),img=document.createElement('img'),name=document.createElement('b'),title=document.createElement('small');
  b.type='button';b.className='grand-artifact';b.dataset.country=id;
  num.className='grand-num';num.textContent=String(i+1).padStart(2,'0')+' · ✓';num.setAttribute('aria-hidden','true');
  img.alt='';setEarnedArtifact(img,id);
  name.textContent=countryName(id);title.textContent=t('artifact');b.append(num,img,name,title);li.append(b);grid.append(li);
  b.addEventListener('click',()=>nav('passport',true,id));titles.push([id,title]);
 }
 stopGrandReveal();if(first)startGrandReveal();
 try{
  const journals=await Promise.all(titles.map(async([id,title])=>({title,word:(await A.journal(id))[locale].title})));
  if(epoch!==renderEpoch||view!=='finale'||lang!==locale)return true;
  for(const {title,word} of journals)title.textContent=word;
 }catch(e){if(epoch===renderEpoch&&view==='finale')toast('chapterLoadFail')}
 return true;
}
