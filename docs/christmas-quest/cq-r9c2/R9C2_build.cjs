'use strict';
// Exact successor of the certified R9-C1 B02 pair. Text and fail-closed notice only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),a=require('node:assert/strict');
const FORWARD='9fc60df6d191d741a36215693b88ebd1530f6c32f597aaf845243172db1dd16c',ROLLBACK='1f3b6ddb6e5fe21112584a043f71822df784a7d6900a67929efcf3341c98e827',CHILD='70d25449e57a301c4c643afdcf0faae45336140bc63d7c6f595fc03d9ce55a65';
const sha=(v,enc='hex')=>crypto.createHash('sha256').update(v).digest(enc),token=v=>"'sha256-"+sha(v,'base64')+"'";
const script=/<script>([\s\S]*?)<\/script>/,runtime=/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/,gate=/<script id="cqDeveloperGate">([\s\S]*?)<\/script>/,payload=/window\.CQ_ET_DOCUMENT="([^"]+)";/,policy=/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/;
const church='https://www.eotc-ma.com/beliefs-and-origins-order-of-calend';
const law='https://ethiodata.et/wp-content/uploads/2026/05/Proclamation-to-Determine-Public-Holidays-and-Celebration-of-Public-Holidays-Proclamation-No.1334_2024.pdf';
const levels=['A1','A2','B1','B2','C1','C2'];
// Church's usual date and leap-year reckoning are attributed rather than imposing
// a universal Gregorian conversion. The civil holiday is a distinct statement.
const facts={
 en:[
 'Many Ethiopian Orthodox Christians celebrate Genna, their Christmas festival, in January. It is usually on 7 January.',
 'In Ethiopia, many Orthodox Christians celebrate Christmas, called Genna, usually on 7 January. The usual date in the Ethiopian calendar is 29 Tahsas. Many Christians in other countries celebrate Christmas on 25 December.',
 'Many Ethiopian Orthodox Christians celebrate Genna. The usual church date is 29 Tahsas in the Ethiopian calendar; a church calendar also gives 28 Tahsas in leap-year reckoning. The public holiday is normally 7 January in the Gregorian calendar. Many Christians in other countries celebrate Christmas on 25 December.',
 'Genna is Christmas for many Ethiopian Orthodox Christians. Church calendars give 29 Tahsas as the customary date and also describe 28 Tahsas in leap-year reckoning. Ethiopia normally marks the public holiday on 7 January in the Gregorian calendar, with possible leap-year exceptions. The difference from 25 December reflects distinct calendar traditions.',
 'For many Ethiopian Orthodox Christians, Genna is the feast of Christmas. Church sources identify 29 Tahsas as the customary liturgical date, with 28 Tahsas specified in leap-year reckoning in a church calendar. Separately, Ethiopian law establishes 7 January as the standard civil holiday, subject to leap-year variation. The discrepancy with 25 December reflects distinct calendrical traditions rather than a different celebration of Christmas.',
 'Genna, the Christmas feast observed by many Ethiopian Orthodox Christians, is conventionally dated to 29 Tahsas in church sources; a church calendar also specifies 28 Tahsas in leap-year reckoning. The civil holiday is a separate matter: Ethiopian legislation stipulates 7 January as its customary Gregorian date, allowing for leap-year variation. Describing Genna simply as a belated Christmas would impose one calendrical frame of reference on another.'
 ],
 es:[
 'Muchos cristianos ortodoxos etíopes celebran Genna, su fiesta de Navidad, en enero. Suele ser el 7 de enero.',
 'En Etiopía, muchos cristianos ortodoxos celebran la Navidad, llamada Genna, normalmente el 7 de enero. La fecha habitual en el calendario etíope es el 29 de tahsas. En muchos otros países, los cristianos celebran la Navidad el 25 de diciembre.',
 'Muchos cristianos ortodoxos etíopes celebran Genna. La fecha habitual de la Iglesia es el 29 de tahsas del calendario etíope; un calendario eclesiástico también indica el 28 de tahsas en el cómputo de los años bisiestos. El día festivo suele ser el 7 de enero del calendario gregoriano. Muchos cristianos de otros países celebran la Navidad el 25 de diciembre.',
 'Genna es la Navidad para muchos cristianos ortodoxos etíopes. Los calendarios eclesiásticos indican el 29 de tahsas como fecha habitual y también contemplan el 28 de tahsas en el cómputo de los años bisiestos. En Etiopía, el día festivo suele ser el 7 de enero del calendario gregoriano, con posibles excepciones en años bisiestos. La diferencia respecto al 25 de diciembre refleja distintas tradiciones calendáricas.',
 'Para muchos cristianos ortodoxos etíopes, Genna es la festividad de Navidad. Las fuentes eclesiásticas sitúan la fecha litúrgica habitual en el 29 de tahsas; un calendario de la Iglesia también indica el 28 de tahsas en el cómputo de los años bisiestos. Por otra parte, la legislación etíope fija el 7 de enero como fecha civil habitual, con posibles variaciones en años bisiestos. La aparente discrepancia con el 25 de diciembre refleja distintas tradiciones de cómputo del tiempo, no una celebración distinta de la Navidad.',
 'Genna, la festividad navideña que observan muchos cristianos ortodoxos etíopes, se sitúa tradicionalmente el 29 de tahsas según las fuentes eclesiásticas; un calendario de la Iglesia también especifica el 28 de tahsas en el cómputo de los años bisiestos. La fecha civil es otra cuestión: la legislación etíope establece el 7 de enero como fecha gregoriana habitual, con posibles variaciones en años bisiestos. Calificarla sin más de Navidad tardía impondría el marco calendárico de una tradición sobre otra.'
 ],
 de:[
 'Viele äthiopisch-orthodoxe Christen feiern Genna, ihr Weihnachtsfest, im Januar. Meist ist es am 7. Januar.',
 'In Äthiopien feiern viele orthodoxe Christen Weihnachten, genannt Genna, meist am 7. Januar. Im äthiopischen Kalender ist der 29. Tahsas das übliche Datum. Viele Christen in anderen Ländern feiern Weihnachten am 25. Dezember.',
 'Viele äthiopisch-orthodoxe Christen feiern Genna. Das übliche kirchliche Datum ist der 29. Tahsas im äthiopischen Kalender; ein Kirchenkalender nennt bei der Schaltjahrberechnung auch den 28. Tahsas. Der gesetzliche Feiertag fällt meist auf den 7. Januar im gregorianischen Kalender. Viele Christen in anderen Ländern feiern Weihnachten am 25. Dezember.',
 'Genna ist das Weihnachtsfest vieler äthiopisch-orthodoxer Christen. Kirchenkalender nennen den 29. Tahsas als übliches Datum und bei der Schaltjahrberechnung auch den 28. Tahsas. Der gesetzliche Feiertag in Äthiopien fällt gewöhnlich auf den 7. Januar im gregorianischen Kalender; in Schaltjahren sind Abweichungen möglich. Der Unterschied zum 25. Dezember spiegelt verschiedene Kalendertraditionen wider.',
 'Für viele äthiopisch-orthodoxe Christen ist Genna das Weihnachtsfest. Kirchliche Quellen nennen den 29. Tahsas als übliches liturgisches Datum; ein Kirchenkalender führt bei der Schaltjahrberechnung auch den 28. Tahsas an. Davon zu unterscheiden ist der staatliche Feiertag: Das äthiopische Gesetz nennt den 7. Januar als übliches Datum, mit möglichen Abweichungen in Schaltjahren. Die scheinbare Abweichung vom 25. Dezember beruht auf unterschiedlichen Kalendertraditionen, nicht auf einem anderen Weihnachtsfest.',
 'Genna, das Weihnachtsfest vieler äthiopisch-orthodoxer Christen, wird in kirchlichen Quellen üblicherweise auf den 29. Tahsas datiert; ein Kirchenkalender nennt bei der Schaltjahrberechnung auch den 28. Tahsas. Der staatliche Feiertag ist davon zu unterscheiden: Das äthiopische Gesetz bestimmt den 7. Januar als übliches gregorianisches Datum und lässt Abweichungen in Schaltjahren zu. Es kurzerhand als verspätetes Weihnachten zu bezeichnen hieße, den Bezugsrahmen einer Kalendertradition einer anderen aufzuzwingen.'
 ],
 fr:[
 'Beaucoup de chrétiens orthodoxes éthiopiens fêtent Genna, leur fête de Noël, en janvier. C’est généralement le 7 janvier.',
 'En Éthiopie, beaucoup de chrétiens orthodoxes célèbrent Noël, appelé Genna, généralement le 7 janvier. Dans le calendrier éthiopien, la date habituelle est le 29 tahsas. Dans beaucoup d’autres pays, les chrétiens fêtent Noël le 25 décembre.',
 'De nombreux chrétiens orthodoxes éthiopiens célèbrent Genna. La date habituelle de l’Église est le 29 tahsas du calendrier éthiopien ; un calendrier ecclésiastique indique aussi le 28 tahsas dans le calcul lié aux années bissextiles. Le jour férié est généralement le 7 janvier du calendrier grégorien. De nombreux chrétiens d’autres pays fêtent Noël le 25 décembre.',
 'Genna est la fête de Noël de nombreux chrétiens orthodoxes éthiopiens. Les calendriers ecclésiastiques indiquent le 29 tahsas comme date habituelle et mentionnent aussi le 28 tahsas dans le calcul lié aux années bissextiles. En Éthiopie, le jour férié tombe normalement le 7 janvier du calendrier grégorien, avec de possibles exceptions lors des années bissextiles. L’écart avec le 25 décembre reflète des traditions calendaires distinctes.',
 'Pour de nombreux chrétiens orthodoxes éthiopiens, Genna est la fête de Noël. Les sources ecclésiastiques donnent le 29 tahsas comme date liturgique habituelle ; un calendrier de l’Église indique aussi le 28 tahsas dans le calcul lié aux années bissextiles. Il faut distinguer le jour férié civil : la législation éthiopienne fixe habituellement sa date au 7 janvier, avec de possibles variations lors des années bissextiles. L’écart apparent avec le 25 décembre relève de traditions calendaires différentes, non d’une autre célébration de Noël.',
 'Genna, la fête de Noël observée par de nombreux chrétiens orthodoxes éthiopiens, est traditionnellement datée du 29 tahsas dans les sources ecclésiastiques ; un calendrier de l’Église précise aussi le 28 tahsas dans le calcul lié aux années bissextiles. La date civile relève d’une autre question : la législation éthiopienne retient le 7 janvier comme date grégorienne habituelle, avec de possibles variations lors des années bissextiles. La qualifier simplement de Noël tardif reviendrait à imposer le cadre de référence d’une tradition calendaire à une autre.'
 ]
};
const saveNotice={
 en:['Your latest progress could not be saved safely','The game has stopped. Your latest action was not confirmed as saved. Your last verified save may still be available. Do not clear browser data. Close other game tabs and reload; if the problem continues, contact your teacher.'],
 es:['No se ha podido guardar tu último progreso de forma segura','El juego se ha detenido. No se ha podido confirmar que se guardara tu última acción. Es posible que tu última partida verificada siga disponible. No borres los datos del navegador. Cierra las demás pestañas del juego y vuelve a cargar; si el problema continúa, consulta a tu docente.'],
 de:['Dein letzter Fortschritt konnte nicht sicher gespeichert werden','Das Spiel wurde angehalten. Es konnte nicht bestätigt werden, dass deine letzte Aktion gespeichert wurde. Dein letzter geprüfter Spielstand ist möglicherweise noch verfügbar. Lösche keine Browserdaten. Schließe die anderen Spiel-Tabs und lade neu. Wenn das Problem bleibt, wende dich an deine Lehrkraft.'],
 fr:['Impossible de sauvegarder ta dernière progression en toute sécurité','Le jeu s’est arrêté. La sauvegarde de ta dernière action n’a pas pu être confirmée. Ta dernière sauvegarde vérifiée est peut-être encore disponible. N’efface pas les données du navigateur. Ferme les autres onglets du jeu puis recharge la page. Si le problème persiste, contacte ton enseignant ou ton enseignante.']
};
function once(s,from,to){a.equal(s.split(from).length-1,1,'unique C2 anchor '+from.slice(0,100));return s.replace(from,()=>to)}
function edit(s,edits){let v=s;for(const [x,y] of edits)v=once(v,x,y);let back=v;for(const [x,y] of edits.slice().reverse())back=once(back,y,x);a.equal(back,s,'byte-exact reverse');return v}
function extract(doc){return Buffer.from(doc.match(runtime)[1].match(payload)[1],'base64').toString('utf8')}
function transform(doc,expected){
 a.equal(sha(doc),expected,'exact B02 input');
 const rt=doc.match(runtime)[1],b64=rt.match(payload)[1],child=extract(doc);a.equal(sha(child),CHILD);
 const oldScript=child.match(script)[1],bankRaw=oldScript.match(/^const ET4_BANK=(.*?),ET4_UI=/m)[1],bank=JSON.parse(bankRaw),oldB1=bank.variants.en.B1.culture[0];
 for(const [lang,texts] of Object.entries(facts)){
   a.equal(texts.length,6);
   for(const [i,l] of levels.entries()){a.match(bank.variants[lang][l].culture[0],/Genna/);bank.variants[lang][l].culture[0]=texts[i]}
 }
 bank.sources.push({url:church,scope:'Ethiopian Orthodox parish calendar: 29 Tahsas and 28 Tahsas in leap-year reckoning; checked 2026-12-02. Gregorian conversion not asserted.'});
 const levelRaw=oldScript.match(/^const LEVELS=(\[.*\]);$/m)[1],levelData=JSON.parse(levelRaw);
 a.equal(levelData[0].culture,oldB1);a.equal(levelData[0].reward,'07 JAN');levelData[0].culture=facts.en[2];levelData[0].reward='GENNA';
 const nextScript=edit(oldScript,[[bankRaw,JSON.stringify(bank)],[levelRaw,JSON.stringify(levelData)]]);
 new vm.Script(nextScript);
 const nextChild=edit(child,[[oldScript,nextScript],[token(oldScript),token(nextScript)]]);
 const journalRaw=rt.match(/^window\.CQ_CONTENT\.registerJournal\("ET",(.*)\);$/m)[1],journal=JSON.parse(journalRaw);
 for(const [lang,texts] of Object.entries(facts)){
   const j=journal[lang];for(const [band,index] of [['low',0],['mid',2],['high',4]]){a.match(j.bands[band].etFact0,/Genna/);j.bands[band].etFact0=texts[index]}
   j.sources+='; '+church+'; '+law;
 }
 const prevPersist="if(!C.save(storage,state,storageKey)){storageError='storage';sessionGuard.blockStorage();return false}lastSaved=readSaved();if(!lastSaved.ok||lastSaved.raw===null){sessionGuard.blockStorage();return false}";
 const nextPersist="if(!C.save(storage,state,storageKey)){storageError='storage';sessionGuard.blockStorage('write');return false}lastSaved=readSaved();if(!lastSaved.ok||lastSaved.raw===null){sessionGuard.blockStorage('write');return false}";
 const nextRt=edit(rt,[[b64,Buffer.from(nextChild,'utf8').toString('base64')],[journalRaw,JSON.stringify(journal)],[prevPersist,nextPersist]]);
 new vm.Script(nextRt);
 const oldGate=doc.match(gate)[1];
 const nextGate=edit(oldGate,[
 [" let lang=new URLSearchParams(location.search).get('lang');"," for(const [locale,words] of Object.entries("+JSON.stringify(saveNotice)+"))messages[locale].storageWrite=words;\n let lang=new URLSearchParams(location.search).get('lang');"],
 ["if(kind==='conflict'||kind==='error'||kind==='storage'){","if(kind==='conflict'||kind==='error'||kind==='storage'||kind==='storageWrite'){"],
 ["  }\n }\n function freeze(){","  }\n  if(kind==='storage'||kind==='storageWrite'){ps[0].setAttribute('role','alert');h.tabIndex=-1;h.focus({preventScroll:true})}\n }\n function freeze(){"],
 ["function blockStorage(){active=false;notice('storage')}","function blockStorage(reason){active=false;notice(reason==='write'?'storageWrite':'storage')}"]
 ]);
 new vm.Script(nextGate);
 const result=edit(doc,[[rt,nextRt],[oldGate,nextGate],[token(rt),token(nextRt)],[token(oldGate),token(nextGate)],[token(oldScript),token(nextScript)]]);
 a.equal(extract(result),nextChild);
 for(const [d,q] of [[result,result.match(policy)[1]],[nextChild,nextChild.match(policy)[1]],[nextChild,result.match(policy)[1]]]){
   for(const m of d.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(q.includes(token(m[1])),'exact inline CSP');
   a.match(q,/connect-src 'none'/);a.doesNotMatch(q,/unsafe-inline|unsafe-eval/);
 }
 a.match(result,/data-cq-access="locked"/);
 // Verify non-target data and existing game/bridge code by reconstructing exact
 // source with only the enumerated reversible edits. Verify every variant.
 const after=JSON.parse(nextScript.match(/^const ET4_BANK=(.*?),ET4_UI=/m)[1]);
 const before=JSON.parse(bankRaw);
 for(const [lang,texts] of Object.entries(facts))for(const [i,l] of levels.entries()){
  a.equal(after.variants[lang][l].culture[0],texts[i]);
  a.deepEqual(after.variants[lang][l].culture.slice(1),before.variants[lang][l].culture.slice(1));
  const reverted=structuredClone(after.variants[lang][l]);reverted.culture[0]=before.variants[lang][l].culture[0];a.deepEqual(reverted,before.variants[lang][l]);
 }
 const restoreBank=structuredClone(after);restoreBank.sources.pop();restoreBank.variants=before.variants;a.deepEqual(restoreBank,before);
 const oldJournal=JSON.parse(journalRaw),restoreJournal=structuredClone(journal);
 for(const [lang,texts] of Object.entries(facts)){for(const [band,index] of [['low',0],['mid',2],['high',4]]){a.equal(journal[lang].bands[band].etFact0,texts[index]);restoreJournal[lang].bands[band].etFact0=oldJournal[lang].bands[band].etFact0}restoreJournal[lang].sources=oldJournal[lang].sources}a.deepEqual(restoreJournal,oldJournal);
 return {html:result,child:nextChild,candidateSha:sha(result),childSha:sha(nextChild),runtimeCsp:token(nextRt),childCsp:token(nextScript),gateCsp:token(nextGate),sourceSha:expected};
}
function main(src,out){
 const read=n=>fs.readFileSync(path.join(src,n),'utf8'),report=JSON.parse(read('build-report.json')),core=read('R9C1_core.cjs');
 a.equal(report.candidateSha,FORWARD);a.equal(report.rollback.candidateSha,ROLLBACK);a.equal(report.childSha,CHILD);a.equal(report.b02.exactReverse,true);a.equal(sha(core),report.coreSha);
 const f=transform(read('candidate.html'),FORWARD),r=transform(read('rollback.html'),ROLLBACK);a.equal(f.child,r.child);
 const next={...report,candidateSha:f.candidateSha,childSha:f.childSha,runtimeCsp:f.runtimeCsp,childCsp:f.childCsp,gateCsp:f.gateCsp,rollback:{...report.rollback,candidateSha:r.candidateSha,childSha:r.childSha,runtimeCsp:r.runtimeCsp,childCsp:r.childCsp,gateCsp:r.gateCsp},scope:'R9-C2 ET-F12 factual text and N10 fail-closed write notice (NO DEPLOY)',c2:{sourceForward:FORWARD,sourceRollback:ROLLBACK,sourceChild:CHILD,exactReverse:true,candidateSha:f.candidateSha,rollbackSha:r.candidateSha,childSha:f.childSha,variantTexts:24,journalTexts:12,noticeLocales:4}};
 fs.mkdirSync(out,{recursive:true});
 for(const [n,v] of [['candidate.html',f.html],['rollback.html',r.html],['child.html',f.child],['R9C1_core.cjs',core],['build-report.json',JSON.stringify(next,null,2)+'\n']])fs.writeFileSync(path.join(out,n),v);
 console.log('C2_BUILD '+JSON.stringify(next.c2));
}
if(require.main===module){const [src,out]=process.argv.slice(2);a.ok(src&&out);main(src,out)}
module.exports={transform,facts,saveNotice,church,law,FORWARD,ROLLBACK,CHILD};
