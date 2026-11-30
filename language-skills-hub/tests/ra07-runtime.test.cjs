'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const core=require('../self-check/reading/reading-core.js');
test('RA07 F07: omitted legacy defaults and exact 24 Reading identities',()=>{
 assert.deepEqual(core.readingUrl(''),{selection:{topic:'rl-asteroids',lang:'en',level:'B2'},locale:'en',valid:true,issues:[]});
 for(const lang of core.LANGUAGES)for(const level of core.LEVELS){
  const q='topic=rl-asteroids&lang='+lang+'&level='+level;
  const r=core.readingUrl(q);assert.ok(r.valid);assert.deepEqual(r.selection,{topic:'rl-asteroids',lang,level});
  for(const mode of ['practice','test'])for(const format of ['text','all']){
   const p=core.readingUrl(q+'&mode='+mode+'&format='+format,'print');
   assert.ok(p.valid);assert.deepEqual(p.selection,{topic:'rl-asteroids',lang,level,mode,format});
  }
 }
 assert.ok(core.readingUrl('topic=rl-asteroids&lang=de&level=C1&timer=45&attempt=legacytest').valid);
 assert.ok(core.readingUrl('topic=rl-asteroids&lang=fr&level=B2&timer=5').valid);
 assert.ok(core.readingUrl('timer=120').valid);
});
test('RA07 F07: reject explicit invalid and duplicate keys before using fallback',()=>{
 for(const [query,key] of [
  ['topic=','topic'],['topic=../index.html','topic'],['topic=rl-asteroids&topic=rl-asteroids','topic'],
  ['lang=','lang'],['lang=cs','lang'],['lang=EN','lang'],['lang=en&lang=fr','lang'],
  ['level=','level'],['level=B3','level'],['level=%20B2','level'],['level=B2&level=B2','level'],
  ['timer=0','timer'],['timer=4','timer'],['timer=121','timer'],['timer=05','timer'],['timer=','timer'],['timer=15&timer=15','timer'],
  ['timer=15&attempt=','attempt'],['timer=15&attempt=short','attempt'],['timer=15&attempt=legacytest&attempt=legacytest','attempt'],
  ['timer=15&p=','p'],['timer=15&p=abcdef&p=abcdef','p']
 ]){
  const r=core.readingUrl(query);assert.equal(r.valid,false,query);assert.ok(r.issues.includes(key),query);
 }
 for(const [query,key] of [['mode=','mode'],['mode=exam','mode'],['mode=practice&mode=test','mode'],['format=','format'],['format=pdf','format'],['format=all&format=all','format']]){
  const r=core.readingUrl(query,'print');assert.equal(r.valid,false,query);assert.ok(r.issues.includes(key),query);
 }
 assert.equal(core.readingUrl('lang=fr&level=C9').locale,'fr');
 assert.equal(core.readingUrl('lang=fr&lang=en').locale,'en');
});
