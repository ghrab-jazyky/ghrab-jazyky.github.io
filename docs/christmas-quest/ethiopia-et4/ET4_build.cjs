'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function build(source,bank,ui,hash){
const expect=(v,msg)=>{if(!v)throw Error(msg)};
expect(hash(source,"hex")==="7b09434eae596dd826f1e429b790c7b8972786e63fb48c7f06e0ce8ffa94afd2","baseline sha");
let html=source;const replace=(a,b)=>{expect(html.includes(a),"missing anchor "+a.slice(0,100));expect(html.indexOf(a)===html.lastIndexOf(a),"ambiguous anchor "+a.slice(0,100));html=html.replace(a,()=>b)};
const runtime=String.raw`
const ET4_BANK=__BANK__,ET4_UI=__UI__;
let locale='en',level='B1',staticLocaleNodes=[];
const lesson=()=>ET4_BANK.variants[locale][level];
const pick=(es,de,fr)=>({es,de,fr}[locale]);
function T4(value){
 let v=String(value),d=ET4_UI[locale];if(!d)return v;if(Object.hasOwn(d,v))return d[v];let m;
 if((m=v.match(/^FIELD BRIEF · (?:ENGLISH )?(A[12]|B[12]|C[12])$/)))return d['FIELD BRIEF']+' · '+locale.toUpperCase()+'/'+m[1];
 if((m=v.match(/^(.*?) · Area (\d+) of 3 · (\d+) shades$/)))return T4(m[1])+pick(' · Zona ',' · Bereich ',' · Zone ')+m[2]+'/3 · '+m[3]+pick(' sombras',' Schatten',' ombres');
 if((m=v.match(/^Recover (\d+) fragments in the archivist’s order\. (.*)$/)))return pick('Recupera '+m[1]+' fragmentos en el orden indicado. ','Berge '+m[1]+' Fragmente in der vorgegebenen Reihenfolge. ','Récupère '+m[1]+' fragments dans l’ordre indiqué. ')+T4(m[2]);
 if((m=v.match(/^Recover (\d+) fragments in this room\.$/)))return pick('Recupera '+m[1]+' fragmentos en esta sala.','Berge '+m[1]+' Fragmente in diesem Raum.','Récupère '+m[1]+' fragments dans cette salle.');
 if((m=v.match(/^(\d+) (steps|STEPS)$/)))return m[1]+(m[2]==='STEPS'?pick(' PASOS',' SCHRITTE',' PAS'):pick(' pasos',' Schritte',' pas'));
 if((m=v.match(/^(\d) of 3 hearts$/)))return m[1]+pick(' de 3 corazones',' von 3 Herzen',m[1]==='1'?' cœur sur 3':' cœurs sur 3');
 if((m=v.match(/^(Moon|Star|Sun|Bell|Flame) (collected|not collected)$/)))return T4(m[1])+ (m[2]==='collected'?pick(' · fragmento recuperado',' · geborgen',' · fragment récupéré'):pick(' · fragmento pendiente',' · fehlt',' · fragment manquant'));
 if(v.startsWith('PULSE / '))return d.PULSE+' / '+T4(v.slice(8));
 if((m=v.match(/^(SOLO|PAIR) \/ (STEP MODE|REAL TIME)$/)))return m[1]+' / '+T4(m[2]);
 if((m=v.match(/^PAGE (I|II) RESTORED$/)))return pick('PÁGINA '+m[1]+' RECUPERADA','SEITE '+m[1]+' GEBORGEN','PAGE '+m[1]+' RESTAURÉE');
 if((m=v.match(/^ARCHIVE PAGE (I|II|III)$/)))return pick('PÁGINA '+m[1],'ARCHIVSEITE '+m[1],'PAGE '+m[1]);
 if((m=v.match(/^Enter the (Archive of Lanterns|Chamber of Echoes|Vault of Time)$/)))return pick('Entra en: ','Betritt: ','Entre dans : ')+T4(m[1]);
 if((m=v.match(/^CULTURAL DISCOVERY (\d) \/ 3$/)))return pick('CULTURA ','KULTURELLE ENTDECKUNG ','DÉCOUVERTE CULTURELLE ')+m[1]+' / 3';
 if((m=v.match(/^(\d+) fragments · (\d+) total points\.$/)))return m[1]+pick(' fragmentos · ',' Fragmente · ',' fragments · ')+m[2]+pick(' puntos.',' Punkte.',' points.');
 if(v==='total points · 3/3 pages · 12/12 fragments')return pick('puntos · 3/3 páginas · 12/12 fragmentos','Punkte · 3/3 Seiten · 12/12 Fragmente','points · 3/3 pages · 12/12 fragments');
 if(v.startsWith('Shield absorbed the hit. '))return d['Shield absorbed the hit.']+' '+T4(v.slice('Shield absorbed the hit. '.length));
 if((m=v.match(/^(.*) −(\d+) points\.$/)))return T4(m[1])+' −'+m[2]+pick(' puntos.',' Punkte.',' points.');
 if((m=v.match(/^(Shield|Surge|Freeze) acquired\.$/)))return T4(m[1])+pick(' · conseguido.',' · erhalten.',' · obtenu.');
 if((m=v.match(/^(Moon|Star|Sun|Bell|Flame) restored\. Follow the next clue\.$/)))return T4(m[1])+pick(' · fragmento recuperado. Sigue la siguiente pista.',' · geborgen. Folge dem nächsten Hinweis.',' · fragment récupéré. Suis l’indice suivant.');
 if((m=v.match(/^The arch needs all (\d+) fragments\.$/)))return pick('El arco necesita los '+m[1]+' fragmentos.','Das Tor benötigt alle '+m[1]+' Fragmente.','L’arche exige les '+m[1]+' fragments.');
 if((m=v.match(/^(\d+) mist seals? dispelled\.$/)))return m[1]+pick(m[1]==='1'?' sello eliminado.':' sellos eliminados.',' Nebelsiegel entfernt.',m[1]==='1'?' sceau dissipé.':' sceaux dissipés.');
 return v;
}
function translateNode(node,raw){const trimmed=raw.trim();node.nodeValue=trimmed?raw.replace(trimmed,()=>T4(trimmed)):raw}
function translateTree(root){
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(w.nextNode())translateNode(w.currentNode,w.currentNode.nodeValue);
 for(const e of root.querySelectorAll('[aria-label],[title]'))for(const k of ['aria-label','title'])if(e.hasAttribute(k))e.setAttribute(k,T4(e.getAttribute(k)));
}
function captureStaticLocale(){
 const dynamic='#area,#subtitle,#objective,#boardTag,#boardState,#frags,#score,#count,#fuse,#hearts,#shield,#surge,#freeze,#msg,#modeLabel,#audio';
 for(const root of document.querySelectorAll('header,main')){
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(!n.parentElement.closest(dynamic))staticLocaleNodes.push([n,null,n.nodeValue])}
  for(const e of root.querySelectorAll('[aria-label],[title]'))if(!e.closest(dynamic)||e.id==='audio')for(const k of ['aria-label','title'])if(e.hasAttribute(k))staticLocaleNodes.push([e,k,e.getAttribute(k)]);
 }
}
function applyLocale(){
 document.documentElement.lang=locale;document.title='Christmas Quest | '+T4('The Lost Calendar')+' — ET4';
 document.body.dataset.cqLang=locale;document.body.dataset.cqLevel=level;
 for(const [n,k,raw] of staticLocaleNodes)if(n.isConnected){if(k)n.setAttribute(k,T4(raw));else translateNode(n,raw)}
}
function chooseLocale(){
 const row=document.createElement('div');row.className='et4-options';
 const make=(key,title,values,current)=>{const label=document.createElement('label'),select=document.createElement('select');select.id=key;label.textContent=T4(title);select.setAttribute('aria-label',T4(title));for(const [v,t] of values){const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o)}select.value=current;label.append(select);row.append(label);return select};
 const lang=make('et4Lang','Language',[['en','English'],['es','Español'],['de','Deutsch'],['fr','Français']],locale),lev=make('et4Level','Level',ET4_BANK.levels.map(v=>[v,v]),level);
 const change=()=>{if(phase!=='arrival')return;step=$('stepChoice').checked;locale=ET4_BANK.languages.includes(lang.value)?lang.value:'en';level=ET4_BANK.levels.includes(lev.value)?lev.value:'B1';applyLocale();reset(0);arrival()};
 lang.onchange=lev.onchange=change;$('dlgBody').querySelector('.choice').before(row);
}
const simpleRules={
 en:'Put light on a free tile. It goes two tiles: up, down, left and right. Stone and the first mist seal stop it. Move around a corner. Shield: one safe hit. Surge: three tiles next time. Freeze: stop the shades.',
 es:'Pon luz en una casilla libre. Avanza dos casillas: arriba, abajo, izquierda y derecha. La piedra y el primer sello la paran. Ve tras una esquina. Escudo: un golpe sin daño. Alcance: tres casillas la próxima vez. Hielo: para las sombras.',
 de:'Setze Licht auf ein freies Feld. Es reicht zwei Felder: oben, unten, links und rechts. Stein und das erste Nebelsiegel stoppen es. Geh um eine Ecke. Schild: ein Treffer ohne Schaden. Reichweite: beim nächsten Mal drei Felder. Frost: stoppt die Schatten.',
 fr:'Place la lumière sur une case libre. Elle va deux cases : en haut, en bas, à gauche et à droite. La pierre et le premier sceau l’arrêtent. Passe derrière un angle. Bouclier : un coup sans dégâts. Portée : trois cases la prochaine fois. Gel : arrête les ombres.'
};
const compass={
 en:'↑ north · ↗ north-east · → east · ↘ south-east · ↓ south · ↙ south-west · ← west · ↖ north-west',
 es:'↑ norte · ↗ noreste · → este · ↘ sureste · ↓ sur · ↙ suroeste · ← oeste · ↖ noroeste',
 de:'↑ Norden · ↗ Nordosten · → Osten · ↘ Südosten · ↓ Süden · ↙ Südwesten · ← Westen · ↖ Nordwesten',
 fr:'↑ nord · ↗ nord-est · → est · ↘ sud-est · ↓ sud · ↙ sud-ouest · ← ouest · ↖ nord-ouest'
};
function briefingRules(){
 const base='Arm light on a clear tile. It travels two tiles in four directions, stopping at stone or the first seal. Escape around a corner. Shield absorbs a hit; surge extends your next pulse to three tiles; freeze stops the shades.';
 return level==='A1'||level==='A2'?'<p>'+simpleRules[locale]+'</p><p class="et4-compass">'+compass[locale]+'</p>':'<p>'+base+'</p>';
}
`.replace("__BANK__",()=>JSON.stringify(bank).replace(/</g,"\\u003c")).replace("__UI__",()=>JSON.stringify(ui).replace(/</g,"\\u003c"));
replace("const symbols=",runtime+"\nconst symbols=");
replace('ET2.0 · THREE AREAS','ET4 · 48 VARIANTS');
replace('Fictional archive · EN/B1 prototype · no campaign writes','Fictional archive · standalone preview · no campaign writes');
replace("EN/B1 sample · fictional setting · isolated owner preview","'+locale.toUpperCase()+'/'+level+' · '+T4('Fictional setting · isolated owner preview')+'");
replace("function setText(e,v){v=String(v);","function setText(e,v){v=T4(v);");
replace("function attr(e,k,v){if(e.getAttribute(k)!==v)","function attr(e,k,v){if(k==='aria-label'||k==='title')v=T4(v);if(e.getAttribute(k)!==v)");
replace("$('area').textContent=z.title;","$('area').textContent=T4(z.title);");
replace("$('subtitle').textContent=z.sub+' · Area '+(i+1)+' of 3 · '+foes.length+' shades';","$('subtitle').textContent=T4(z.sub+' · Area '+(i+1)+' of 3 · '+foes.length+' shades');");
replace("$('objective').textContent='Recover '+z.pieces.length+' fragments in the archivist’s order. '+(i===0?'Reach the eastern arch.':'Reach the north-eastern arch. Avoid echo traps.');","$('objective').textContent=T4('Recover '+z.pieces.length+' fragments in the archivist’s order. '+(i===0?'Reach the eastern arch.':'Reach the north-eastern arch. Avoid echo traps.'));");
replace("$('boardTag').textContent=['ARCHIVE / I','ECHOES / II','VAULT / III'][i];","$('boardTag').textContent=T4(['ARCHIVE / I','ECHOES / II','VAULT / III'][i]);");
replace("s.textContent=names[k];","s.textContent=T4(names[k]);");
replace("$('dlgKicker').textContent=k;$('dlgTitle').textContent=title;$('dlgBody').innerHTML=body;","$('dlgKicker').textContent=T4(k);$('dlgTitle').textContent=T4(title);$('dlgBody').innerHTML=body;translateTree($('dlgBody'));");
replace("b.textContent=t;b.onclick=f;","b.textContent=T4(t);b.onclick=f;");
replace("update()}}\nfunction brief(back)","update()};chooseLocale()}\nfunction brief(back)");
replace("'FIELD BRIEF · ENGLISH B1'","'FIELD BRIEF · '+(locale==='en'?'ENGLISH ':'')+level");
replace("z.clue+'</div><p>Arm light on a clear tile. It travels two tiles in four directions, stopping at stone or the first seal. Escape around a corner. Shield absorbs a hit; surge extends your next pulse to three tiles; freeze stops the shades.</p>'","lesson().clues[i]+'</div>'+briefingRules()");
replace("'<p>Read silently. Describe the route without showing this screen. The explorer can request the briefing again from pause.</p>'","'<p>Read silently. Describe the route without showing this screen. The explorer can request the briefing again from pause.</p><p class=\"et4-pair\">'+lesson().pair+'</p>'");
replace("z.culture+'</p><p>'","lesson().culture[i]+'</p><p>'");
replace("Standalone final-scene preview. The actual atlas and campaign artifact are not changed.</p>","Standalone final-scene preview. The actual atlas and campaign artifact are not changed.</p><div class=\"et4-reflection\"><p><strong>Optional language challenge</strong></p><p>'+lesson().reflection+'</p><p class=\"small\">Discuss or write your response. This does not affect your score.</p></div>");
replace("text('CLEAR',cx,cy+18,8","text(T4('CLEAR'),cx,cy+18,8");
replace("reset(0);arrival();requestAnimationFrame(frame);","captureStaticLocale();applyLocale();reset(0);arrival();requestAnimationFrame(frame);");
replace("button:not(:disabled),input:not(:disabled)","button:not(:disabled),input:not(:disabled),select:not(:disabled)");
replace("</style>",`
/* ET4: compact configuration and language-aware learning scaffold. */
.et4-options{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
.et4-options label{display:flex;flex-direction:column;gap:4px;font-size:.78rem;color:#ffe5af;min-width:0}
.et4-options select{font:inherit;color:#fff0d4;background:#193b43;border:1px solid #c8a772;border-radius:8px;padding:8px;min-height:44px;width:100%}
.et4-options option{background:#193b43;color:#fff0d4}
.et4-pair,.et4-compass,.et4-reflection{border-left:2px solid #e8c77d;padding-left:9px}\n.et4-reflection{background:#ffffff08;padding:6px 10px;border-radius:4px;margin-top:8px}.et4-reflection p{margin:5px 0}
@media(max-width:350px){.et4-options{gap:5px}}
</style>`);
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1],css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
html=html.replace(/script-src 'sha256-[^']+'/,"script-src 'sha256-"+hash(script,"base64")+"'").replace(/style-src 'sha256-[^']+'/,"style-src 'sha256-"+hash(css,"base64")+"'");
expect(html.includes("connect-src 'none'")&&!html.includes("'unsafe-inline'")&&!html.includes("'unsafe-eval'"),"CSP weakened");
return html;
}
const root=__dirname,src=fs.readFileSync(path.join(root,'../ethiopia-et2/ET_The_Lost_Calendar_ET2.html'),'utf8'),read=n=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8')),hash=(s,e)=>crypto.createHash('sha256').update(s).digest(e);
const html=build(src,read('ET4_CONTENT.json'),read('ET4_UI.json'),hash),target=path.join(root,'ET_The_Lost_Calendar_ET4.html');
if(process.argv.includes('--check')){if(fs.readFileSync(target,'utf8')!==html)throw Error('generated HTML mismatch')}else fs.writeFileSync(target,html);
console.log(hash(html,'hex'));
