'use strict';
// Build-time only. Both offline bundles must see exactly the same approved cards.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const core=require('../self-check/reading/reading-core.js');
const {createReadingCatalogRegistry}=require('./reading-catalog-capabilities.cjs');
const entries=require('../data/cards.json').entries.filter(e=>e.skill==='cteni');
const profiles=require('./reading-profiles.json');

function compile(rows=profiles){
 const ids=new Set(),practiceIds=new Set(),active=[],catalog=[];
 for(const row of rows){
  const {topicId,practiceTopicId,mode}=row;
  const entry=entries.find(e=>e.id===topicId);
  assert(entry && !ids.has(topicId) && !practiceIds.has(practiceTopicId),'Unknown or duplicate reading identity');
  ids.add(topicId);practiceIds.add(practiceTopicId);
  assert(['legacy','reference'].includes(mode),'Unsupported reading mode');
  assert.match(entry.relative,/^cteni\/[a-z0-9-]+\/index\.html$/);
  const html=read(entry.relative);
  assert.equal(html.match(/const TOPIC_ID='([^']+)'/m)?.[1],practiceTopicId,'Practice topic mismatch');
  const {languages,levels,relative}=entry;
  if(mode==='reference'){
   const profile=core.createReferenceProfile({topicId,practiceTopicId,languages,levels});
   assert(html.includes('reading-practice-annotations.js'),'Missing practice bridge: '+topicId);
   const bank=core.parseSmartFeedback(html,profile);
   assert.equal(bank.topicId,topicId);
   assert.deepEqual(Object.keys(bank.variants).sort(),[...profile.variantKeys].sort());
   active.push(profile);
  }
  if(row.catalog){
   const {titleCaseActions,rehearsalVersion,pdfDownloadStem}=row.catalog;
   catalog.push({topicId,relative,languages,levels,titleCaseActions,rehearsalVersion,pdfDownloadStem});
  }
 }
 assert.equal(ids.size,entries.length,'Every reading card needs an explicit mode');
 createReadingCatalogRegistry(catalog);
 return {active,catalog};
}

const quote=v=>v===null?'null':"'"+v+"'"; // Inputs restricted by both registry validators.
const list=a=>'['+a.map(quote).join(',')+']';
const axis=(a,key)=>list(a)===list(core[key])?key:list(a);
function outputs(rows=profiles){
 const {active,catalog}=compile(rows);
 const generated={};
 function replace(file,start,end,lines){
  const source=read(file);
  assert.equal(source.split(start).length,2,'Expected one registry in '+file);
  const from=source.indexOf(start)+start.length,to=source.indexOf(end,from);
  assert(to>from,'Missing end of registry in '+file);
  generated[file]=source.slice(0,from)+lines.join(',\n')+source.slice(to);
 }
 replace('self-check/reading/reading-core.js',' const REFERENCE_PROFILES=Object.freeze([\n','\n ]);',
  active.map(p=>`  createReferenceProfile({topicId:${quote(p.topicId)},practiceTopicId:${quote(p.practiceTopicId)},languages:${axis(p.languages,'LANGUAGES')},levels:${axis(p.levels,'LEVELS')}})`));
 replace('scripts/reading-catalog-capabilities.cjs','const readingCatalogRegistry=createReadingCatalogRegistry([\n','\n]);',
  catalog.map(p=>` {topicId:${quote(p.topicId)},relative:${quote(p.relative)},languages:${list(p.languages)},levels:${list(p.levels)},\n  titleCaseActions:${p.titleCaseActions},rehearsalVersion:${quote(p.rehearsalVersion)},pdfDownloadStem:${quote(p.pdfDownloadStem)}}`));
 return generated;
}
async function verifyContent(rows=profiles){
 for(const profile of compile(rows).active){
  const html=read(entries.find(e=>e.id===profile.topicId).relative);
  const data=core.parseReadingData(html);
  for(const lang of profile.languages)for(const level of profile.levels){
   const variant=core.variantFromData(data,lang,level);
   await core.validateSmartFeedback(html,profile.topicId,lang,level,variant,profile);
  }
 }
}
async function run(){
 const write=process.argv[2]==='--write';
 assert(write||process.argv[2]==='--check','Use --check or --write');
 await verifyContent();
 for(const [file,next] of Object.entries(outputs())){
  if(read(file)===next)continue;
  assert(write,'Stale reading profile in '+file);
  fs.writeFileSync(path.join(root,file),next);
 }
 for(const bundle of ['smart-feedback-practice-bundle.cjs','reading-catalog-capabilities-bundle.cjs']){
  execFileSync(process.execPath,[path.join(__dirname,bundle),...(write?[]:['--check'])],{stdio:'inherit'});
 }
 console.log('PASS reading profiles and feedback content');
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={compile,outputs,verifyContent};
