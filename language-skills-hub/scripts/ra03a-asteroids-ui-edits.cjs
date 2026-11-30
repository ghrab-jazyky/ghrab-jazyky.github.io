'use strict';
// RA-03A: exact reversible UI-only changes. No generic normalization.
// Historic PDF and F1/F4/F6 evidence may be reproduced only by reversing
// these literals and matching the complete certified source hash.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const BEFORE="6776eb422a143ed03a442abb057aa9e39d8175fdcbe9b01d4e126076630a8bc1",AFTER="e5eef19e3ad08963604f82bad38a8d42a367ef9db1513508aa93e0d2b8b829c0";
const EDITS=Object.freeze([
  [
    "id=\"offlineMeta\">100% offline</span>",
    "id=\"offlineMeta\">Offline once loaded</span>"
  ],
  [
    "offline:'100% offline'",
    "offline:'Offline once loaded'"
  ],
  [
    "offline:'100 % sin conexión'",
    "offline:'Sin conexión tras cargar'"
  ],
  [
    "offline:'100 % offline'",
    "offline:'Offline nach dem Laden'"
  ],
  [
    "offline:'100 % hors ligne'",
    "offline:'Hors ligne après chargement'"
  ],
  [
    "privacy:'Everything works offline, including the embedded word dictionary. No account, cookies, analytics, network calls or names. Preferences are stored locally; responses in this browser tab.'",
    "privacy:'Once the page and its resources have loaded, practice and the Czech dictionary work offline. Opening or reloading the page may require internet access. No account or analytics. Preferences are stored locally; responses stay in this browser tab.'"
  ],
  [
    "privacy:'Todo funciona sin conexión, incluido el diccionario checo. Sin cuentas, analítica, envíos de datos ni nombres. Las preferencias se guardan localmente; las respuestas, en esta pestaña.'",
    "privacy:'Una vez cargados la página y sus recursos, la práctica y el diccionario checo funcionan sin conexión. Abrir o recargar la página puede requerir acceso a internet. Sin cuentas ni analítica. Las preferencias se guardan localmente y las respuestas permanecen en esta pestaña.'"
  ],
  [
    "privacy:'Die Karte funktioniert vollständig offline, auch das tschechische Wörterbuch. Keine Konten, Analysedienste, Übertragung oder Namen. Einstellungen werden lokal gespeichert; Antworten in diesem Tab.'",
    "privacy:'Sobald die Seite und ihre Ressourcen geladen sind, funktionieren die Übungen und das tschechische Wörterbuch offline. Zum Öffnen oder Neuladen kann eine Internetverbindung erforderlich sein. Keine Konten oder Analysedienste. Einstellungen werden lokal gespeichert; Antworten bleiben in diesem Tab.'"
  ],
  [
    "privacy:'Tout fonctionne hors ligne, y compris le dictionnaire tchèque. Pas de compte, de suivi, de transmission de données ni de noms. Les préférences restent sur cet appareil ; les réponses, dans cet onglet.'",
    "privacy:'Une fois la page et ses ressources chargées, les exercices et le dictionnaire tchèque fonctionnent hors ligne. Une connexion à Internet peut être nécessaire pour ouvrir ou recharger la page. Pas de compte ni de suivi statistique. Les préférences restent sur cet appareil et les réponses dans cet onglet.'"
  ],
  [
    "const p=JSON.parse(LOCAL?.getItem(prefsKey)||'{}');if(LEVELS.includes(p.level))",
    "const p=JSON.parse(LOCAL?.getItem(prefsKey)||'{}');if(typeof p.language==='string'&&Object.prototype.hasOwnProperty.call(DATA,p.language))state.language=p.language;if(LEVELS.includes(p.level))"
  ],
  [
    "feedback.append(el('p','reason',more().notGiven));",
    "feedback.append(el('p','reason',i18n().notstated));"
  ],
  [
    "load();try{const qp=new URLSearchParams(location.search),ql=qp.get('lang'),qv=qp.get('level');if(DATA[ql])state.language=ql;if(LEVELS.includes(qv))state.level=qv;}catch(_){}render();save();",
    "load();try{const qp=new URLSearchParams(window.LSH_OFFLINE_QS||location.search),ql=qp.getAll('lang'),qv=qp.getAll('level');if(ql.length===1&&Object.prototype.hasOwnProperty.call(DATA,ql[0]))state.language=ql[0];if(qv.length===1&&LEVELS.includes(qv[0]))state.level=qv[0];}catch(_){}render();save();"
  ]
].map(Object.freeze));
const sha=s=>createHash('sha256').update(s).digest('hex');
function one(s,a,b){assert.equal(s.split(a).length,2,'Expected one RA03A literal: '+a);return s.replace(a,b);}
function applySource(before){assert.equal(sha(before),BEFORE);let after=before;for(const [a,b] of EDITS)after=one(after,a,b);assert.equal(sha(after),AFTER);return after;}
function revertSource(after){assert.equal(sha(after),AFTER);let before=after;for(const [a,b] of EDITS.slice().reverse())before=one(before,b,a);assert.equal(sha(before),BEFORE);assert.equal(applySource(before),after);return before;}
function revertVersion(raw){const after='"rl-asteroids": "'+AFTER+'"',before='"rl-asteroids": "'+BEFORE+'"';return one(raw,after,before);}
module.exports={BEFORE,AFTER,EDITS,applySource,revertSource,revertVersion};
