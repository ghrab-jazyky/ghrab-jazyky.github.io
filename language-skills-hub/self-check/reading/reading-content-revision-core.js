/* RA04C: source-bound C2 revision selection and reconstruction.
 * Pure, local-only functions; no storage writes, network, DOM or timer changes.
 * The caller must pass the registry and snapshot for the SAME validated attempt.
 * Not yet connected to a live card. No security or anti-cheating guarantee.
 */
(function(root){
 'use strict';
 const LEGACY='asteroids-c2-v1',CURRENT='asteroids-c2-v2';
 const SCHEMA='LSH_ASTEROIDS_C2_REVISION_ARCHIVE_V1';
 const LANGS=['en','es','de','fr'];
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const copy=x=>JSON.parse(JSON.stringify(x));
 const validRevision=r=>r===LEGACY||r===CURRENT;
 const requireValid=(ok,msg)=>{if(!ok)throw new Error(msg)};
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
 const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 function recordRevision(state,value,label){
  requireValid(['missing','readable','unreadable','unavailable'].includes(state),'Invalid '+label+' state');
  requireValid(state==='missing'||state==='readable','Cannot safely identify '+label+' revision');
  if(state==='missing'){
   requireValid(value===null,'Unexpected '+label+' record');
   return null;
  }
  requireValid(record(value),'Invalid '+label+' record');
  if(!own(value,'contentRevision'))return LEGACY;
  requireValid(validRevision(value.contentRevision),'Unknown '+label+' content revision');
  return value.contentRevision;
 }
 function selectTimedRevision({registryState,registry,snapshotState,snapshot}){
  const reg=recordRevision(registryState,registry,'registry');
  const saved=recordRevision(snapshotState,snapshot,'snapshot');
  requireValid(!(reg&&saved&&reg!==saved),'Conflicting saved content revisions');
  // A pre-upgrade registration (even before Start) remains on the original
  // revision. An identified orphaned snapshot retains its own version; the
  // integration must still enforce the existing one-attempt identity policy.
  return saved||reg||CURRENT;
 }
 function pinRecord(value,revision){
  requireValid(record(value)&&validRevision(revision),'Invalid content revision pin');
  if(own(value,'contentRevision'))requireValid(value.contentRevision===revision,'Content revision is immutable');
  return {...value,contentRevision:revision};
 }
 function archiveFromProposal(proposal){
  requireValid(record(proposal)&&proposal.schema==='LSH_RA04B_C2_REVIEW_PROPOSAL_V1'&&
   proposal.status==='REVIEW_CANDIDATE_NOT_APPLIED','Unexpected review proposal');
  requireValid(Array.isArray(proposal.edits)&&proposal.edits.length===8,'Wrong reviewed item count');
  const languages={};
  for(const lang of LANGS){
   const f=proposal.fingerprints?.[lang];
   requireValid(record(f)&&digest(f.before)&&digest(f.after)&&f.before!==f.after,'Invalid reviewed fingerprints');
   const edits=proposal.edits.filter(e=>e.lang===lang&&e.level==='C2');
   requireValid(edits.length===2,'Wrong language item count');
   const ids=[lang+'-c2-structure-1',lang+'-c2-structure-2'];
   requireValid(ids.every(id=>edits.filter(e=>e.id===id).length===1),'Wrong reviewed item IDs');
   languages[lang]={before:f.before,after:f.after,items:edits.map(e=>({
    id:e.id,question:copy(e.before.question),feedback:copy(e.before.feedback)
   }))};
  }
  return {schema:SCHEMA,topic:'rl-asteroids',legacy:LEGACY,current:CURRENT,languages};
 }
 function validateArchive(archive,lang){
  requireValid(record(archive)&&archive.schema===SCHEMA&&archive.topic==='rl-asteroids'&&
   archive.legacy===LEGACY&&archive.current===CURRENT&&record(archive.languages)&&
   Object.keys(archive.languages).length===LANGS.length&&LANGS.every(l=>own(archive.languages,l)),
   'Invalid C2 revision archive');
  requireValid(LANGS.includes(lang),'Unsupported archive language');
  const spec=archive.languages[lang];
  requireValid(record(spec)&&digest(spec.before)&&digest(spec.after)&&spec.before!==spec.after&&
   Array.isArray(spec.items)&&spec.items.length===2,'Invalid archive language');
  for(const id of [lang+'-c2-structure-1',lang+'-c2-structure-2']){
   const matches=spec.items.filter(item=>record(item)&&item.id===id);
   requireValid(matches.length===1&&record(matches[0].question)&&record(matches[0].feedback)&&
    matches[0].question.id===id,'Missing or duplicate archived item');
  }
  return spec;
 }
 async function resolveC2({core,html,language,revision,archive}){
  requireValid(validRevision(revision),'Unsupported content revision');
  const spec=validateArchive(archive,language),topic='rl-asteroids',level='C2';
  const latest=core.variantFromData(core.parseReadingData(html),language,level);
  const currentBank=await core.validateSmartFeedback(html,topic,language,level,latest);
  requireValid(currentBank.sourceFingerprint===spec.after,'Unexpected current C2 fingerprint');
  if(revision===CURRENT)return {revision,variant:latest,bank:currentBank};
  const historical=copy(latest),bank=core.parseSmartFeedback(html);
  const selectedBank=bank.variants[language+'/'+level];
  for(const item of spec.items){
   const i=historical.questions.findIndex(q=>q.id===item.id);
   requireValid(i>=0,'Archived question missing from current variant');
   const now=historical.questions[i],old=item.question;
   requireValid(old.id===now.id&&old.kind===now.kind&&old.tab===now.tab&&
    old.q===now.q&&old.answer===now.answer&&Array.isArray(old.choices)&&
    old.choices.length===now.choices.length,'Archived question identity or scoring mismatch');
   historical.questions[i]=copy(old);
   selectedBank.questions[item.id]=copy(item.feedback);
  }
  core.validateVariant(historical);
  const fingerprint=await core.smartFeedbackFingerprint(topic,language,level,historical);
  requireValid(fingerprint===spec.before,'Historical C2 fingerprint mismatch');
  selectedBank.sourceFingerprint=fingerprint;
  const marker='<script type="application/json" id="lsh-smart-feedback-asteroids-v1">';
  requireValid(html.split(marker).length===2,'Invalid current feedback marker');
  const start=html.indexOf(marker)+marker.length,end=html.indexOf('</script>',start);
  requireValid(end>start,'Invalid current feedback payload');
  const restoredHtml=html.slice(0,start)+JSON.stringify(bank).replace(/</g,'\\u003c')+html.slice(end);
  const restored=await core.validateSmartFeedback(restoredHtml,topic,language,level,historical);
  return {revision,variant:historical,bank:restored};
 }
 const api=Object.freeze({LEGACY,CURRENT,SCHEMA,selectTimedRevision,pinRecord,archiveFromProposal,resolveC2});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.LSHReadingContentRevision=api;
})(typeof globalThis!=='undefined'?globalThis:this);
