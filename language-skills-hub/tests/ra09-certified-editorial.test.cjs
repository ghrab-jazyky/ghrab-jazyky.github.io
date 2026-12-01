'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {expectedEdits,expectedF1Bank,summary}=require('./ra09-certified-editorial.cjs');
test('RA09 release: historical browser expectations preserve exact independent editorial chain',()=>{
 assert.deepEqual(summary,{questions:360,editorialChanges:73,tipStates:1329,revised:184,ra04f:23,ra10:94});
 for(const [stage,n] of [['RA04F',23],['RA06A',34],['RA06AB',73],['RA10',94]]){
  const edits=expectedEdits(stage);assert.equal(edits.length,n);assert.equal(new Set(edits.map(e=>e.id)).size,n);
  for(const e of edits){assert.equal(e.id,e.after.question.id);assert.equal(e.after.question.answer,e.after.feedback.correctIndex);}
 }
 assert.equal(Object.keys(expectedF1Bank().questions).length,18);
 assert.throws(()=>expectedEdits('unknown'));
});
