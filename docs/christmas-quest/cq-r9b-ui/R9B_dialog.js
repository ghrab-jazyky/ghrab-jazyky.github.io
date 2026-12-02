// R9-B2: transient, language-first room plan. Never modify campaign storage.
const R9=window.CQ_ET_R9;
let r9Task=null,r9Identity='',r9Approval='',r9Revision=0,r9Draft={route:[],answers:{}};
const r9Words={
 en:{note:'Note',position:'Position',pass:'Pass the device',hidden:'The archivist’s private notes are now hidden. Hand the device to the explorer. Both sets of notes are needed to agree on a route.',explorer:'Read explorer notes',agreed:'Agreed route',incorrect:'Review the plan',resume:'Resume',again:'Read notes again'},
 es:{note:'Nota',position:'Posición',pass:'Pasa el dispositivo',hidden:'Las notas privadas del archivista están ocultas. Pasa el dispositivo a quien explora. Se necesitan ambos grupos de notas para acordar la ruta.',explorer:'Lee las notas de exploración',agreed:'Ruta acordada',incorrect:'Revisa el plan',resume:'Continuar',again:'Vuelve a leer las notas'},
 de:{note:'Hinweis',position:'Position',pass:'Gib das Gerät weiter',hidden:'Die privaten Hinweise der Archivperson sind ausgeblendet. Gib das Gerät an die erkundende Person weiter. Beide Hinweissätze sind nötig, um den Weg zu bestimmen.',explorer:'Hinweise der erkundenden Person lesen',agreed:'Vereinbarter Weg',incorrect:'Plan überprüfen',resume:'Fortsetzen',again:'Hinweise erneut lesen'},
 fr:{note:'Indice',position:'Position',pass:'Passe l’appareil',hidden:'Les indices privés de l’archiviste sont masqués. Passe l’appareil à la personne qui explore. Les deux ensembles d’indices sont nécessaires pour convenir du parcours.',explorer:'Lire les indices d’exploration',agreed:'Parcours convenu',incorrect:'Revoir le plan',resume:'Reprendre',again:'Relire les indices'}
};
function r9Config(){return [campaignSeed,i,locale,level,mode].join('|')}
function r9Reset(){r9Task=null;r9Identity='';r9Approval='';r9Revision=0;r9Draft={route:[],answers:{}}}
function r9Ready(){return r9Approval===r9Config()}
function r9Get(){
 const id=r9Config();
 if(r9Identity!==id){r9Reset();r9Identity=id}
 if(!r9Task){r9Task=R9.create(campaignSeed,i,requiredOrder,locale,level,mode,r9Revision);r9Draft={route:r9Task.fragments.map(()=>''),answers:{}}}
 return r9Task;
}
function r9Notes(t,role){
 const w=r9Words[locale],view=R9.publicView(t,role);
 return '<ul class="r9-notes" data-r9-notes="'+role+'">'+view.notes.map(n=>'<li class="r9-note"><span class="r9-note-index">'+escapeText(w.note)+' '+n.id+'</span><span class="r9-note-text">'+escapeText(n.text)+'</span></li>').join('')+'</ul>';
}
function r9Agreed(t){
 if(!r9Ready())return '';
 return '<div class="r9-agreed"><strong>'+escapeText(r9Words[locale].agreed)+'</strong><p>'+t.sequence.map(k=>escapeText(symbols[k]+' '+T4(names[k]))).join(' → ')+'</p></div>';
}
function brief(back=false){r9Read(mode==='pair'?'a':'solo',Boolean(back&&r9Ready()))}
function r9Read(role,reviewing=false){
 const t=r9Get(),u=t.ui,w=r9Words[locale];reviewing=Boolean(reviewing&&r9Ready());
 const header=role==='a'?u.roleA:role==='b'?u.roleB:u.title;
 const instructions=role==='a'?u.a:role==='b'?u.b:u.solo;
 const next=role==='a'?[u.conceal,()=>r9Handoff(reviewing),true]:reviewing?[w.resume,play,true]:[u.plan,r9Plan,true];
 const actions=[next];
 if(reviewing)actions.push(['Back to pause',pause]);
 const rules=role==='b'?'':'<p>'+escapeText(R2.briefing(campaignSeed,i,locale,level,mode).hidden)+'</p>'+briefingRules();
 show('brief',header,z.title,'<p class="r9-instructions">'+escapeText(instructions)+'</p>'+r9Notes(t,role)+r9Agreed(t)+rules,actions);
}
function r9Handoff(reviewing=false){
 const w=r9Words[locale];
 show('handoff','NEUTRAL HANDOVER',w.pass,'<p>'+escapeText(w.hidden)+'</p>',[[w.explorer,()=>r9Read('b',reviewing),true]]);
 const b=$('dlgActions').firstChild;b.disabled=true;
 setTimeout(()=>{if(phase==='handoff'&&b.isConnected){b.disabled=false;b.focus()}},350);
}
function r9Capture(){
 if(phase!=='plan'||!$('r9PlanForm'))return;
 const form=$('r9PlanForm');r9Draft.route=[...form.querySelectorAll('select[data-r9-position]')].map(e=>e.value);
 r9Draft.answers=Object.fromEntries([...form.querySelectorAll('input[data-r9-question]:checked')].map(e=>[e.dataset.r9Question,e.value]));
}
function r9Plan(){
 const t=r9Get(),u=t.ui,w=r9Words[locale],view=R9.publicView(t,'plan');
 const reference=mode==='solo'?'<details class="r9-reference"><summary>'+escapeText(u.review)+'</summary>'+r9Notes(t,'solo')+'</details>':'';
 const route=view.fragments.map((_,j)=>'<label class="r9-position"><span>'+escapeText(w.position)+' '+(j+1)+'</span><select data-r9-position="'+j+'"><option value="">'+escapeText(u.pick)+'</option>'+view.fragments.map(k=>'<option value="'+k+'"'+(r9Draft.route[j]===k?' selected':'')+'>'+escapeText(symbols[k]+' '+T4(names[k]))+'</option>').join('')+'</select></label>').join('');
 const questions=view.questions.map(q=>'<fieldset class="r9-question"><legend>'+escapeText(q.prompt)+'</legend>'+q.options.map(o=>'<label class="r9-option"><input type="radio" name="r9-q-'+q.id+'" data-r9-question="'+q.id+'" value="'+o.id+'"'+(r9Draft.answers[q.id]===o.id?' checked':'')+'><span>'+escapeText(o.text)+'</span></label>').join('')+'</fieldset>').join('');
 show('plan',u.title,u.plan,'<p class="r9-instructions">'+escapeText(mode==='solo'?u.solo:u.b)+'</p>'+reference+'<form id="r9PlanForm" class="r9-plan"><fieldset class="r9-route"><legend>'+escapeText(u.route)+'</legend><div class="r9-route-grid">'+route+'</div></fieldset><h3>'+escapeText(u.evidence)+'</h3>'+questions+'<p id="r9PlanStatus" role="status" aria-live="polite"></p></form>',[[u.submit,r9Check,true],[u.review,()=>{r9Capture();brief(false)}]]);
 $('r9PlanForm').addEventListener('change',()=>{r9Capture();$('r9PlanStatus').textContent=''});
 $('r9PlanForm').addEventListener('submit',e=>{e.preventDefault();r9Check()});
 requestAnimationFrame(()=>{if(phase==='plan')$('r9PlanForm').querySelector('select')?.focus({preventScroll:true})});
}
function r9Check(){
 if(phase!=='plan')return;
 const t=r9Get(),u=t.ui,w=r9Words[locale];r9Capture();
 const result=R9.evaluate(t,r9Draft.route,r9Draft.answers);
 if(result==='incomplete'){$('r9PlanStatus').textContent=u.empty;return}
 if(result==='review'){
  r9Revision=(r9Revision+1)%65536;r9Task=null;r9Draft={route:[],answers:{}};
  show('plan-review',u.title,w.incorrect,'<p class="r9-review">'+escapeText(u.retry)+'</p><p>'+escapeText(u.help)+'</p>',[[u.review,()=>brief(false),true]]);
  return;
 }
 if(result!=='accepted')return;
 r9Approval=r9Config();say(u.accepted);play();
}
