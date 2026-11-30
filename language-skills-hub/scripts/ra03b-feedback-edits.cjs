'use strict';
// RA03B F09: only three distractor tips, grounded in the target-language
// paragraph and selected option. Exact pinned source reversal preserves RA03A
// and earlier F1/F4/F6 evidence without weakening live bank validation.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const BEFORE="e5eef19e3ad08963604f82bad38a8d42a367ef9db1513508aa93e0d2b8b829c0",AFTER="9b13a1d07ba5a6689aee6da5aaa879489bb46b3e7350a0e829362af0da25427e";
const CHANGES=Object.freeze([
  {
    "lang": "es",
    "id": "es-b2-gist-1",
    "index": "0",
    "textClues": [
      "La mayoría",
      "podría"
    ],
    "choiceClue": "casi siempre",
    "tip": "V prvním odstavci porovnej výrazy „La mayoría“ a „podría“ s výrazem „casi siempre“ v této odpovědi. Vyjadřují stejnou míru jistoty?",
    "before": "Ověř slova vyjadřující míru jistoty, například většina, mohl by nebo téměř."
  },
  {
    "lang": "de",
    "id": "de-b2-gist-1",
    "index": "0",
    "textClues": [
      "den meisten",
      "treffen könnte"
    ],
    "choiceClue": "fast immer",
    "tip": "V prvním odstavci porovnej výrazy „den meisten“ a „treffen könnte“ s výrazem „fast immer“ v této odpovědi. Vyjadřují stejnou míru jistoty?",
    "before": "Ověř slova vyjadřující míru jistoty, například většina, mohl by nebo téměř."
  },
  {
    "lang": "fr",
    "id": "fr-b2-gist-1",
    "index": "3",
    "textClues": [
      "la plupart",
      "pourrait"
    ],
    "choiceClue": "presque toujours",
    "tip": "V prvním odstavci porovnej výrazy „la plupart“ a „pourrait“ s výrazem „presque toujours“ v této odpovědi. Vyjadřují stejnou míru jistoty?",
    "before": "Ověř slova vyjadřující míru jistoty, například většina, mohl by nebo téměř."
  }
].map(Object.freeze));
const marker="<script type=\"application/json\" id=\"lsh-smart-feedback-asteroids-v1\">";
const serialize=b=>JSON.stringify(b).replace(/</g,'\\u003c');
const sha=s=>createHash('sha256').update(s).digest('hex');
function changeBank(bank,reverse=false){
 const next=structuredClone(bank);
 for(const e of CHANGES){
  const item=next.variants[e.lang+'/B2'].questions[e.id].distractors[e.index];
  assert.equal(item.tip,reverse?e.tip:e.before,e.id);
  item.tip=reverse?e.before:e.tip;
 }
 return next;
}
function transform(source,reverse){
 assert.equal(sha(source),reverse?AFTER:BEFORE);
 assert.equal(source.split(marker).length,2);
 const start=source.indexOf(marker)+marker.length,end=source.indexOf('</script>',start);
 const raw=source.slice(start,end),bank=JSON.parse(raw);
 assert.equal(serialize(bank),raw);
 const result=source.slice(0,start)+serialize(changeBank(bank,reverse))+source.slice(end);
 assert.equal(sha(result),reverse?BEFORE:AFTER);
 return result;
}
const applySource=source=>transform(source,false);
function revertSource(source){const prior=transform(source,true);assert.equal(applySource(prior),source);return prior;}
function revertVersion(raw){
 const a='"rl-asteroids": "'+AFTER+'"',b='"rl-asteroids": "'+BEFORE+'"';
 assert.equal(raw.split(a).length,2);return raw.replace(a,b);
}
module.exports={BEFORE,AFTER,CHANGES,changeBank,applySource,revertSource,revertVersion};
