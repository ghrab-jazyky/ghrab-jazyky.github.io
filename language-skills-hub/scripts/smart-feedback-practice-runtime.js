/* F6 / RA09: profile-scoped practice-only progressive feedback. The card owns
 * selection, first-attempt tracking, checking, evidence navigation and storage.
 * Retry clears one current choice. The validated bank and first attempts stay intact.
 * RA04A: progressive disclosure. The original verdict is the fallback; its
 * duplicate answer/explanation is hidden only when the enhanced panel exists.
 */
function installPracticeSmartFeedback(core,profile){
 'use strict';
 const tasks=document.getElementById('questions'),reader=document.getElementById('readingBody');
 if(!tasks||!reader||typeof DATA==='undefined'||typeof state==='undefined'||
    typeof checked!=='function'||typeof curr!=='function')return;
 const root=document.documentElement;
 const marker=profile.markerId;
 if(document.getElementById(marker))window.LSHReadingSkillNavigation?.(document.getElementById('skillTabs'),true);
 const nodes=document.querySelectorAll('script[id="'+marker+'"][type="application/json"]');
 const bankHtml=nodes.length===1?'<script type="application/json" id="'+marker+'">'+nodes[0].textContent+'</script>':'';
 const cache=new Map();
 const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
 const element=(tag,cls,text)=>{
  const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
 };
 const style=element('style');
 style.id='sf-practice-style';
 style.textContent=[
  // F6 mobile: remove the enclosing grid as well as the inner grid/flex label.
  // After a viewport resize WebKit could retain an old auto-row height even
  // when the child span had already reflowed. Normal block flow and sibling
  // margins let the label follow the text without a grid track height cache.
  // Scoped to practice; pinch zoom and user font scaling remain available.
  '@media(max-width:850px){#questions .qcard .choices{display:block;-webkit-text-size-adjust:100%;text-size-adjust:100%}#questions .qcard .choices>.choice+.choice{margin-block-start:7px}#questions .qcard .choices .choice{display:block;position:relative;min-width:0;min-height:44px;height:auto;max-height:none;padding:10px 11px;padding-inline-start:38px;font-size:1rem;line-height:1.5;-webkit-text-size-adjust:100%;text-size-adjust:100%}#questions .qcard .choices .choice>input{position:absolute;inset-inline-start:11px;top:calc(10px + .25em);margin:0;width:16px;height:16px}#questions .qcard .choices .choice>span{display:block;min-width:0;max-width:100%;height:auto;max-height:none;font:inherit;white-space:normal;overflow-wrap:anywhere;-webkit-text-size-adjust:100%;text-size-adjust:100%}}',
  // The card's desktop workspace is a two-column grid with sticky panels.
  // On narrow screens use actual document flow for both panels, not a
  // single-column grid with cached track heights during WebKit resizing.
  '@media screen and (max-width:850px){main.workspace{display:block}main.workspace>#reading,main.workspace>#tasks{position:static;display:block;width:100%;min-width:0;height:auto;max-height:none;overflow:visible}main.workspace>#tasks{margin-block-start:14px}main.workspace>#reading #readingBody{max-height:none;overflow:visible}}',
  '#questions .sf-practice{margin:12px 0 7px;padding:12px;border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:11px;background:var(--field);color:var(--text);min-width:0;overflow-wrap:anywhere;line-height:1.55}',
  '#questions .sf-practice[data-state="correct"]{border-left-color:var(--good)}',
  '#questions .sf-practice[data-state="wrong"]{border-left-color:var(--bad)}',
  '#questions .sf-practice[data-state="unanswered"]{border-left-color:var(--warn)}',
  // Existing verdict direct children are known: strong, answer div, reason p,
  // evidence button and our panel. Leave evidence navigation explicit and live.
  // The explicit ready marker is removed on fallback; no relational selector is required.
  '@media screen{#questions .verdict[data-sf-practice-ready="1"]>strong,#questions .verdict[data-sf-practice-ready="1"]>div,#questions .verdict[data-sf-practice-ready="1"]>.reason,#questions .verdict[data-sf-practice-ready="1"]>.gap-legacy-solution{display:none!important}}',
  '#questions .sf-practice-head{display:flex;align-items:baseline;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:8px}',
  '#questions .sf-practice-title{font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);font-weight:850}',
  '#questions .sf-practice-state{font-size:.75rem;color:var(--muted);font-weight:750}',
  '#questions .sf-practice-part{margin:8px 0;min-width:0}',
  '#questions .sf-practice-part h4{font-size:.81rem;margin:0 0 3px;color:var(--text);font-weight:800}',
  '#questions .sf-practice-part p{margin:0;color:var(--text);font-size:.84rem}',
  '#questions .sf-practice-answer{padding:9px 10px;border:1px solid var(--border);border-radius:9px;background:var(--panel2)}',
  '#questions .sf-practice-tip{padding:9px 10px;border:1px solid var(--border);border-radius:9px;background:var(--panel2)}',
  '#questions .sf-practice-detail{margin:10px 0 0;border-top:1px solid var(--border);padding-top:7px}',
  '#questions .sf-practice-detail summary{cursor:pointer;color:var(--accent);font-weight:800;font-size:.82rem;padding:5px 0}',
  '#questions .sf-practice-quote{margin:6px 0;padding:8px 10px;background:var(--panel2);border-left:2px solid var(--accent);border-radius:5px;overflow-wrap:anywhere}',
  '#questions .sf-practice-quote p{margin:2px 0 0;color:var(--text);font-size:.84rem}',
  '#questions .sf-practice-quote-label,#questions .sf-practice-note{color:var(--muted);font-size:.75rem;font-weight:650}',
  '#questions .verdict .sf-practice-retry{border:1px solid var(--border);border-radius:8px;text-decoration:none;padding:7px 10px;margin:9px 0 0;font-size:.8rem;min-height:44px}',
  '#questions .sf-practice-retry:hover{border-color:var(--accent)}',
  '#questions .sf-practice[data-state="wrong"]{container-type:inline-size}#questions .sf-practice-actions{position:relative}',
  '#questions .sf-practice[data-state="wrong"] .sf-practice-detail{border:0;padding:0;margin:8px 0 0}',
  '#questions .sf-practice[data-state="wrong"] :is(.sf-practice-retry,summary){box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;width:100%;min-height:44px;padding:10px 12px;border:1px solid var(--accent);border-radius:9px;font-size:.86rem;line-height:1.4;cursor:pointer;list-style:none}',
  '#questions .sf-practice[data-state="wrong"] summary::-webkit-details-marker{display:none}',
  '#questions .sf-practice[data-state="wrong"] summary::after{content:"";width:6px;height:6px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);margin:-3px 0 0 12px;flex:none}',
  '#questions .sf-practice[data-state="wrong"] details[open] summary::after{transform:rotate(225deg);margin-top:3px}',
  '#questions .sf-practice[data-state="wrong"] .sf-practice-retry{background:var(--accent);color:var(--bg);margin:0}',
  '#questions .sf-practice[data-state="wrong"] :is(summary,.sf-practice-retry):focus-visible{outline:2px solid var(--text);outline-offset:3px}',
  '#questions .sf-practice[data-state="wrong"] .sf-practice-detail summary:hover{background:var(--panel2)}',
  '@container (min-width: 29rem){#questions .sf-practice[data-state="wrong"] .sf-practice-retry{position:absolute;top:0;left:0;width:9rem}#questions .sf-practice[data-state="wrong"] .sf-practice-detail summary{margin-left:9.5rem;width:calc(100% - 9.5rem)}}',
  '@media screen{#questions .sf-practice[data-state="wrong"][data-solution="closed"]~.evidence-button{display:none}}',
  '#questions .sf-practice-fallback{display:block;color:var(--muted);margin:7px 0}',
  '@media print{#questions .sf-practice,#questions .sf-practice-fallback{display:none!important}}'
 ].join('\n');
 document.head.append(style);
 function identity(){return state.language+'/'+state.level}
 function record(){
  const id=identity();
  if(cache.has(id))return cache.get(id);
  const rec={status:'pending',bank:null};cache.set(id,rec);
  const language=state.language,level=state.level;
  Promise.resolve().then(()=>core.validateSmartFeedback(bankHtml,profile.topicId,language,level,core.variantFromData(DATA,language,level),profile))
   .then(bank=>{rec.bank=bank;rec.status='ready';},()=>{rec.status='fallback';})
   .then(()=>{if(identity()===id)schedule()});
  return rec;
 }
 function section(parent,label,value,cls=''){
  const part=element('section','sf-practice-part '+cls);
  part.append(element('h4','',label),element('p','',value));parent.append(part);
 }
 function addFeedback(card,verdict,q,selected,bank,signature){
  const v=curr(),f=bank.questions[q.id],correct=selected===q.answer;
  const item={id:q.id,prompt:q.q,correct,answered:selected!==null,selectedIndex:selected,
   selectedAnswer:selected===null?null:q.choices[selected],correctIndex:q.answer,correctAnswer:q.choices[q.answer]};
  const rich=correct?{status:'correct',correctWhy:f.correctWhy,evidence:f.evidence}:core.resolveSmartFeedback(item,bank,v);
  if(!rich)return;
  const panel=element('section','sf-practice');panel.lang='cs';panel.dataset.state=rich.status;
  panel.dataset.signature=signature;panel.setAttribute('aria-label','Smart Feedback – procvičování');
  const head=element('div','sf-practice-head');
  head.append(element('strong','sf-practice-title','Smart Feedback · strategie'),
   element('span','sf-practice-state',correct?'Správná odpověď':selected===null?'Nezodpovězeno':'Můžeš odpověď opravit'));
  panel.append(head);
  if(rich.status==='wrong'&&q.kind==='gap')section(panel,'Doplnění věty',gapRevealed()?'Řešení mezery je nyní v textu. Porovnej svou volbu s řešením a s kontextem.':'Vynechaná věta zůstává skrytá. Porovnej svou volbu s kontextem.');
  if(rich.status==='unanswered')section(panel,'První krok · dokonči otázku',q.kind==='gap'?(gapRevealed()?'Odpověď zatím chybí. Řešení mezery je nyní v textu. Porovnej jednotlivé možnosti s kontextem.':'Odpověď zatím chybí. Vynechaná věta zůstává skrytá, dokud ji nedoplníš správně nebo neodkryješ řešení.'):'Odpověď zatím chybí. Využij radu a vrať se k úloze, než odkryješ řešení.');
  if(!correct){
   section(panel,'Strategie pro další pokus',rich.tip,'sf-practice-tip');
   const retry=element('button','sf-practice-retry',selected===null?'Vybrat odpověď':'Zkusit znovu');
   retry.type='button';
   // An open annotation draft must be protected before repainting the text.
   if(selected!==null)retry.dataset.gapDisclosure='true';
   retry.addEventListener('click',()=>{
    const first=card.querySelector('.choices input');
    if(!first||!card.isConnected)return;
    const choice=card.querySelector('.choices input:checked');
    if(choice){
     const attempt=entry();
     delete attempt.values[q.id];
     choice.checked=false;
     if(q.kind==='gap')delete attempt.gapReveal;
     const repaint=activeEvidence!==null||q.kind==='gap';
     activeEvidence=null;
     clearReturn();
     verdict.hidden=true;
     save();
     if(repaint)renderReading();
     updateProgress();
     renderResult();
    }
    first.focus({preventScroll:true});
    card.scrollIntoView({block:'center',behavior:'instant'});
    first.scrollIntoView({block:'nearest',behavior:'instant'});
   });
   panel.append(retry);
  }
  const detail=element('details','sf-practice-detail');
  detail.append(element('summary','',correct?'Proč je to správně · opora v textu':'Zobrazit řešení a podrobný rozbor'));
  if(rich.status==='wrong'){
   const summary=detail.querySelector('summary');
   const label=summary.textContent;
   panel.dataset.solution='closed';
   // Native toggle events can arrive after the next paint. Mirror open before it.
   new MutationObserver(()=>{
    panel.dataset.solution=detail.open?'open':'closed';
    summary.textContent=detail.open?'Skrýt řešení a rozbor':label;
   }).observe(detail,{attributes:true,attributeFilter:['open']});
  }
  if(q.kind==='gap'){
   detail.querySelector('summary').dataset.gapDisclosure='true';
   detail.addEventListener('toggle',()=>{if(detail.open&&detail.isConnected)discloseGap(q.id)});
  }
  // Keep the correct answer and the authored diagnostic behind a deliberate
  // disclosure. Some detailed diagnoses identify the answer directly.
  if(!correct){
   section(detail,'Správná odpověď',q.choices[q.answer],'sf-practice-answer');
   detail.querySelector('.sf-practice-answer p').lang=state.language;
  }
  if(rich.status==='wrong')section(detail,'Proč tvoje volba nesedí',rich.whyWrong);
  section(detail,'Proč je tato odpověď správná',rich.correctWhy);
  // Retain the original explanation in the studied language when distinct.
  if(q.explanation&&q.explanation.trim()!==rich.correctWhy.trim()){
   section(detail,'Původní vysvětlení',q.explanation,'sf-practice-original');
   detail.querySelector('.sf-practice-original p').lang=state.language;
  }
  let omitted=0;
  for(const e of rich.evidence){
   // Only cite text already visible. The gap's own explicit disclosure may reveal it.
   const paragraph=reader.querySelector('#paragraph-'+e.p);
   if(!paragraph||!paragraph.textContent.includes(e.text)){omitted++;continue;}
   const quote=element('blockquote','sf-practice-quote');
   const text=element('p','',e.text);text.lang=state.language;
   quote.append(element('span','sf-practice-quote-label','Odstavec '+(e.p+1)),text);
   detail.append(quote);
  }
  if(omitted)detail.append(element('p','sf-practice-note','Část opory je v dosud skryté větě. Zobrazí se po správném doplnění nebo otevření řešení úlohy s mezerou.'));
  if(rich.status==='wrong'){
   const actions=element('div','sf-practice-actions');
   actions.append(panel.querySelector('.sf-practice-retry'),detail);
   panel.append(actions);
  }else panel.append(detail);
  // The original answer/diagnostic remains available if validation fails.
  // The evidence button is a separate explicit opt-in to source evidence.
  verdict.insertBefore(panel,verdict.querySelector('.evidence-button'));
 }
 function markReady(verdict,ready){
  if(ready)verdict.setAttribute('data-sf-practice-ready','1');
  else verdict.removeAttribute('data-sf-practice-ready');
 }
 function sync(){
  const id=identity(),rec=record(),v=curr();
  root.dataset.sfPracticeVariant=id;root.dataset.sfPracticeStatus=rec.status;
  for(const card of tasks.querySelectorAll('.qcard[data-question]')){
   const verdict=card.querySelector('.verdict');if(!verdict)continue;
   const panel=verdict.querySelector('.sf-practice'),fallback=verdict.querySelector('.sf-practice-fallback');
   const q=v.questions.find(item=>item.id===card.dataset.question);
   if(!q||verdict.hidden||!checked(q.tab)||rec.status==='pending'){markReady(verdict,false);panel?.remove();fallback?.remove();continue;}
   if(rec.status!=='ready'||!own(rec.bank.questions,q.id)){
    markReady(verdict,false);panel?.remove();
    if(!fallback){const notice=element('small','sf-practice-fallback','Rozšířená zpětná vazba není dostupná. Původní vysvětlení zůstává k dispozici.');notice.lang='cs';verdict.append(notice);}
    continue;
   }
   fallback?.remove();
   const input=card.querySelector('.choices input:checked');
   const selected=input?Number(input.value):null;
   if(input&&(!/^\d+$/.test(input.value)||!Number.isInteger(selected)||selected<0||selected>=q.choices.length)){markReady(verdict,false);panel?.remove();continue;}
   const prefix=id+':'+q.id+':'+selected+':';
   const signature=prefix+String(gapRevealed());
   if(panel?.dataset.signature===signature){markReady(verdict,true);continue;}
   const same=panel?.dataset.signature?.startsWith(prefix);
   const wasOpen=same&&panel.querySelector('details')?.open;
   const hadFocus=same&&panel.contains(document.activeElement);
   markReady(verdict,false);panel?.remove();addFeedback(card,verdict,q,selected,rec.bank,signature);
   const next=verdict.querySelector('.sf-practice details');markReady(verdict,!!next);
   if(wasOpen&&next)next.open=true;
   if(hadFocus&&next)next.querySelector('summary')?.focus({preventScroll:true});
  }
 }
 let queued=false;
 function schedule(){
  if(queued)return;queued=true;queueMicrotask(()=>{queued=false;sync()});
 }
 const observer=new MutationObserver(schedule);
 observer.observe(tasks,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
 observer.observe(reader,{subtree:true,childList:true});
 schedule();
}
