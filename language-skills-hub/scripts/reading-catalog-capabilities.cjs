/* RA09 F10: explicit build-time Reading catalog capabilities; default off. */
function createReadingCatalogRegistry(configs){
 const byTopic=new Map(),sources=new Set(),stems=new Set();
 const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
 const ensure=(ok,message)=>{if(!ok)throw new Error(message)};
 const axis=(values,allowed)=>{
  ensure(Array.isArray(values)&&values.length>0&&new Set(values).size===values.length&&values.every(x=>allowed.includes(x)),'Invalid capability variants');
  return Object.freeze(values.slice());
 };
 const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&new Set(a).size===b.length&&b.every(x=>a.includes(x));
 ensure(Array.isArray(configs),'Invalid capability registry');
 for(const c of configs){
  ensure(plain(c)&&typeof c.topicId==='string'&&/^rl-[a-z0-9-]{3,76}$/.test(c.topicId)&&
   typeof c.relative==='string'&&/^cteni\/[a-z0-9-]+\/index\.html$/.test(c.relative)&&
   !byTopic.has(c.topicId)&&!sources.has(c.relative),'Invalid or duplicate capability identity');
  ensure(typeof c.titleCaseActions==='boolean'&&(c.rehearsalVersion===null||
   typeof c.rehearsalVersion==='string'&&/^[a-z0-9][a-z0-9-]{0,80}$/.test(c.rehearsalVersion)),'Invalid teacher capability');
  ensure(c.pdfDownloadStem===null||typeof c.pdfDownloadStem==='string'&&
   /^[A-Za-z0-9][A-Za-z0-9-]{0,100}$/.test(c.pdfDownloadStem)&&!stems.has(c.pdfDownloadStem),'Invalid PDF capability');
  const languages=axis(c.languages,['en','es','de','fr']),levels=axis(c.levels,['A1','A2','B1','B2','C1','C2']);
  const directory='printouts/'+c.topicId;
  const pdf=c.pdfDownloadStem===null?null:Object.freeze({directory,manifestPath:directory+'/manifest-all.json',downloadStem:c.pdfDownloadStem});
  const p=Object.freeze({topicId:c.topicId,relative:c.relative,languages,levels,titleCaseActions:c.titleCaseActions,rehearsalVersion:c.rehearsalVersion,pdf});
  byTopic.set(p.topicId,p);sources.add(p.relative);if(pdf)stems.add(pdf.downloadStem);
 }
 const forTopic=topic=>byTopic.get(topic)||null;
 const forEntry=e=>{
  if(!plain(e)||e.skill!=='cteni')return null;
  const p=forTopic(e.id);
  return p&&e.relative===p.relative&&same(e.languages,p.languages)&&same(e.levels,p.levels)?p:null;
 };
 function pdfFile(p,lang,level,mode,format){
  if(!p||forTopic(p.topicId)!==p||!p.pdf||!p.languages.includes(lang)||!p.levels.includes(level)||
     !['practice','test'].includes(mode)||!['text','all'].includes(format))return null;
  return {path:p.pdf.directory+'/'+lang+'/'+level+'/'+mode+'-'+format+'.pdf',
   download:p.pdf.downloadStem+'-'+lang+'-'+level+'-'+mode+'-'+format+'.pdf'};
 }
 function validManifest(p,m){
  if(!p||forTopic(p.topicId)!==p||!p.pdf||!plain(m)||m.schema!=='RL_PDF_PRINT_ASSET_V1'||
   m.topic!==p.topicId||typeof m.sourceSha256!=='string'||!/^[a-f0-9]{64}$/.test(m.sourceSha256)||!Array.isArray(m.files))return false;
  const remaining=new Set();
  for(const lang of p.languages)for(const level of p.levels)for(const mode of ['practice','test'])for(const format of ['text','all'])
   remaining.add(pdfFile(p,lang,level,mode,format).path);
  return m.files.length<=remaining.size&&m.files.every(f=>plain(f)&&typeof f.path==='string'&&remaining.delete(f.path)&&
   Number.isSafeInteger(f.bytes)&&f.bytes>15000&&typeof f.sha256==='string'&&/^[a-f0-9]{64}$/.test(f.sha256));
 }
 return Object.freeze({forTopic,forEntry,pdfFile,validManifest});
}
const readingCatalogRegistry=createReadingCatalogRegistry([
 {topicId:'rl-asteroids',relative:'cteni/asteroids/index.html',languages:['en','es','de','fr'],levels:['A1','A2','B1','B2','C1','C2'],
  titleCaseActions:true,rehearsalVersion:'rl-lock-rehearsal-20261120-9',pdfDownloadStem:'Reading-Lab-Asteroids'}
]);
module.exports={createReadingCatalogRegistry,readingCatalogRegistry};
