#!/usr/bin/env node
'use strict';
/* Release gate for pre-generated Asteroids PDF assets.
 * Requires pdftotext/pdfinfo (poppler-utils) and qpdf for structural validation.
 * --compare <directory> additionally checks that rebuilding the corpus produces
 * the same canonical PDF bytes (excluding only metadata timestamps),
 * semantic text and page counts as the committed PDF corpus.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {pdfContentSha256}=require('./pdf-content-sha256.cjs');
const ra03a=require('./ra03a-asteroids-ui-edits.cjs');
const root=path.resolve(__dirname,'..');
const pdfRoot=path.join(root,'printouts','rl-asteroids');
const manifest=JSON.parse(fs.readFileSync(path.join(pdfRoot,'manifest-all.json'),'utf8'));
const reading=require('../self-check/reading/reading-core.js');
const project=require('../self-check/reading/print-core.js');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/cards.json'),'utf8'));
const entry=reading.readingEntry(catalog,'rl-asteroids');
const data=reading.parseReadingData(fs.readFileSync(path.join(root,entry.relative),'utf8'));
const INPUTS=[
 'data/cards.json','cteni/asteroids/index.html','assets/school-logo.png',
 'self-check/reading/reading-core.js','self-check/reading/print-core.js',
 'self-check/reading/print-page.html','self-check/reading/print-page.js',
 'self-check/reading/print-page.css','scripts/build-reading-print-pdfs.cjs'
];
// Standalone conversation games do not supply Asteroids PDF inputs. Recover
// the exact approved catalog bytes by removing only the named additive cards.
function auditedPdfSource(filename){
 const bytes=fs.readFileSync(path.join(root,filename));
 // RA-03A changed only presentation/preferences, not the printable DATA.
 // Exact reversible UI edits reproduce the original PDF input; full PDF
 // rebuild comparison still checks all actual current output bytes.
 if(filename==='cteni/asteroids/index.html')return Buffer.from(ra03a.revertSource(bytes.toString('utf8')),'utf8');
 if(filename!=='data/cards.json')return bytes;
 const content=bytes.toString('utf8');
 const standaloneGames=[
  ['cl-city-quest-f2','konverzace/city-quest-f2/index.html'],
  ['cl-christmas-quest','konverzace/christmas-quest/index.html']
 ];
 const prefix='  "entries": [\n';
 let projected=content;
 for(const [id,relative] of standaloneGames){
  const matches=catalog.entries.filter(e=>e.id===id);
  if(matches.length===0)continue;
  const [game]=matches;
  if(matches.length!==1||game.skill!=='konverzace'||
     game.cardType!=='interactive-language-game'||game.relative!==relative)
   throw Error('Unexpected standalone game catalog state in PDF provenance: '+id);
  const added="    "+JSON.stringify(game,null,2).replace(/\n/g,"\n    ")+",\n";
  const current=prefix+added;
  if(projected.split(current).length!==2)
   throw Error('PDF catalog projection is not a single additive game entry: '+id);
  projected=projected.replace(current,prefix);
 }
 if(projected===content)return bytes;
 const original=Buffer.from(projected,'utf8');
 const gitBlob=crypto.createHash('sha1').update('blob '+original.length+'\0').update(original).digest('hex');
 if(gitBlob!=='649b1141a5c66352af0fa5d750cdafe1abd146e3')
  throw Error('PDF catalog projection differs from approved 34-card snapshot');
 return original;
}
function digest(usePublishedCatalog=false){
 const h=crypto.createHash('sha256');
 for(const filename of INPUTS){
  const bytes=usePublishedCatalog ? fs.readFileSync(path.join(root,filename)) : auditedPdfSource(filename);
  h.update(filename+'\0'+bytes.length+'\0');h.update(bytes);
 }
 return h.digest('hex');
}
function run(command,args){return execFileSync(command,args,{encoding:'utf8',maxBuffer:12*1024*1024})}
function normalized(s){
 return String(s).normalize('NFKC').replace(/\u00ad/g,'')
  .replace(/([\p{L}])[-‐]\s*\n(?=[\p{L}])/gu,'$1')
  .toLocaleLowerCase('und').replace(/[^\p{L}\p{N}]/gu,'');
}
function includedText(label,value,actual,after=0){
 const expected=normalized(value);
 if(expected.length<2)return after;
 const direct=actual.indexOf(expected,after);
 if(direct>=0)return direct+expected.length;
 // A page break can interrupt a text element with margin text. In that case
 // require EVERY word in source order; tolerate no missing chunks.
 const words=String(value).split(/\s+/).filter(Boolean).map(normalized).filter(Boolean);
 let cursor=after;
 for(const word of words){
  const found=actual.indexOf(word,cursor);
  if(found<0)throw Error('PDF ordered text mismatch: '+label+' missing '+word+
   ' after offset '+cursor+'; context='+actual.slice(Math.max(0,cursor-90),cursor+200)+
   '; first occurrence='+actual.indexOf(word,after)+
   '; expected snippet='+expected.slice(0,220));
  cursor=found+word.length;
 }
 return cursor;
}
function cleanPageFurniture(raw){
 return raw.split(/\r?\n/).filter(line=>
  !/^\s*(?:(?:Zdroj:|Téma inspirováno:)\s*British Council|PDF Reading Lab\s*·\s*Gymnázium Ostrava-Hrabůvka|Reading Lab\s*·\s*\d+\s*$)/u.test(line)
 ).join('\n');
}
function inspect(filename){
 const bytes=fs.readFileSync(filename);
 if(!bytes.subarray(0,8).toString('latin1').startsWith('%PDF')||
    !bytes.subarray(-1024).toString('latin1').includes('%%EOF'))
  throw Error('Invalid PDF wrapper: '+filename);
 run('qpdf',['--check',filename]);
 const info=run('pdfinfo',[filename]);
 const pages=Number(info.match(/^Pages:\s*(\d+)/m)?.[1]);
 const size=info.match(/^Page size:\s*([\d.]+)\s+x\s+([\d.]+)/m);
 if(!pages||pages>12||!size||Math.abs(Number(size[1])-595)>2||
    Math.abs(Number(size[2])-842)>2)throw Error('Invalid A4 page count/size: '+filename);
 // Reject visually blank pages that contain only the browser-generated
 // page number and attribution. Whole-document text parity cannot catch these.
 // A minimum of 30 alphanumeric content characters is intentionally lower
 // than a real exercise prompt, to flag empty sheets without penalizing a
 // legitimate short final paragraph or an ungraded reflection.
 for(let page=1;page<=pages;page++){
  const pageText=run('pdftotext',['-raw','-f',String(page),'-l',String(page),
   '-nopgbrk',filename,'-']);
  // Printed @page footer must retain school processing credit and BC disclaimer.
  const pageNormalized=normalized(pageText);
  if(!pageNormalized.includes(normalized('PDF Reading Lab'))||
     !pageNormalized.includes(normalized('Není oficiálním materiálem British Council')))
   throw Error('Missing print attribution/non-affiliation on page '+page+'/'+pages+': '+filename);
  const material=normalized(cleanPageFurniture(pageText));
  if(material.length<30)
   throw Error('Blank or near-empty PDF page '+page+'/'+pages+': '+filename+
    ' ('+material.length+' content characters after removing page furniture)');
 }
 const text=run('pdftotext',['-raw','-nopgbrk',filename,'-']);
 const actual=normalized(cleanPageFurniture(text));
 if(actual.length<100)throw Error('Empty PDF text: '+filename);
 return {bytes,actual,pages,raw:text};
}
if(manifest.schema!=='RL_PDF_PRINT_ASSET_V1'||manifest.topic!=='rl-asteroids')
 throw Error('Invalid manifest schema');
// Both archived PDFs and a fresh build remain verifiable. The archived 34-card
// input is pinned above; rebuilding the same 96 PDFs may write the current catalog
// digest into its temporary manifest. No other catalogue source is accepted.
if(!/^[a-f0-9]{64}$/.test(manifest.sourceSha256||'')||
    (manifest.sourceSha256!==digest() && manifest.sourceSha256!==digest(true)))
 throw Error('Stale sourceSha256 in PDF manifest');
if(!manifest.generator||!String(manifest.generator).includes('playwright'))
 throw Error('Missing generator provenance');
if(!Array.isArray(manifest.files)||manifest.files.length!==96)
 throw Error('Expected exactly 96 PDF records');
const byPath=new Map(manifest.files.map(x=>[x.path,x]));
if(byPath.size!==96)throw Error('Duplicate PDF records');
const compareAt=process.argv.indexOf('--compare');
const compareRoot=compareAt>=0?process.argv[compareAt+1]:null;
if(compareAt>=0&&!compareRoot)throw Error('Missing --compare directory');
let count=0,pageTotal=0,gapCount=0;
for(const lang of ['en','es','de','fr'])for(const level of ['A1','A2','B1','B2','C1','C2']){
 const variant=reading.variantFromData(data,lang,level);
 for(const mode of ['practice','test'])for(const format of ['text','all']){
  const key='printouts/rl-asteroids/'+lang+'/'+level+'/'+mode+'-'+format+'.pdf';
  const record=byPath.get(key);
  if(!record)throw Error('Missing manifest entry '+key);
  const filename=path.join(root,key);
  const inspected=inspect(filename),{bytes,pages}=inspected;
  if(['A1','A2','B1','B2'].includes(level)&&format==='text'&&pages!==1)
   throw Error('Unexpected extra page in lower-level text-only PDF: '+key);
  if(level==='B1'&&format==='all'&&pages>3)
   throw Error('B1 answer room introduced an extra sheet: '+key);
  // R-05: prevent an almost empty final page for long English C1/C2
  // text-only sheets. The footer is below y=770pt and excluded here.
  if(lang==='en'&&['C1','C2'].includes(level)&&format==='text'&&pages>1){
   const bbox=run('pdftotext',['-f',String(pages),'-l',String(pages),
    '-bbox',filename,'-']);
   const ys=[...bbox.matchAll(/<word[^>]*yMin="([\d.]+)"[^>]*yMax="([\d.]+)"[^>]*>/g)]
    .map(match=>[Number(match[1]),Number(match[2])])
    .filter(([top,bottom])=>Number.isFinite(top)&&Number.isFinite(bottom)&&
     top>=30&&bottom<770);
   if(!ys.length)throw Error('No readable words on last EN C1/C2 page: '+key);
   const span=Math.max(...ys.map(x=>x[1]))-Math.min(...ys.map(x=>x[0]));
   if(span/842<.15)
    throw Error('EN C1/C2 nearly empty last text page ('+
     (100*span/842).toFixed(1)+'% height): '+key);
  }
  if(record.bytes!==bytes.length||
     record.sha256!==crypto.createHash('sha256').update(bytes).digest('hex'))
   throw Error('PDF does not match manifest '+key);
  const model=project.printable(variant,mode,format);
  // Poppler -raw sometimes outputs positioned headings before the end of a
  // paragraph on the preceding page. The layout extractor orders text by
  // page coordinates. Both paths still require every expected word in order.
  const verifyProjection=(actual)=>{
   let cursor=includedText(key+' title',model.title,actual);
   if(model.warmup)cursor=includedText(key+' warmup',model.warmup,actual,cursor);
   for(const [index,para] of model.paragraphs.entries()){
    const parts=para.split(' […] ');
    for(const part of parts)
     cursor=includedText(key+' paragraph '+(index+1),part,actual,cursor);
   }
   if(format==='all'){
    for(const section of model.sections){
     cursor=includedText(key+' section',section.title,actual,cursor);
     for(const q of section.questions){
      cursor=includedText(key+' question '+q.number,q.number+'. '+q.prompt,actual,cursor);
      for(const option of q.choices)
       cursor=includedText(key+' option '+q.number,option,actual,cursor);
     }
    }
    if(model.reflection)cursor=includedText(key+' reflection',model.reflection,actual,cursor);
   }else{
    for(const q of variant.questions){
     if(normalized(q.q).length>12&&actual.includes(normalized(q.q)))
      throw Error('Exercise question appears in text-only PDF: '+key+' / '+q.id);
    }
    if(/_{10,}/.test(inspected.raw))
     throw Error('Student identification line in text-only PDF: '+key);
   }
   if(variant.pre&&!(mode==='practice'&&format==='all')&&
      actual.includes(normalized(variant.pre)))
    throw Error('Warm-up question leaked into wrong PDF variant: '+key);
  };
  let actual=inspected.actual,extractor='raw';
  try{verifyProjection(actual)}
  catch(rawError){
   const layoutText=run('pdftotext',['-layout','-nopgbrk',filename,'-']);
   const layout=normalized(cleanPageFurniture(layoutText));
   try{verifyProjection(layout);actual=layout;extractor='layout'}
   catch(layoutError){
    throw Error('No extractor could verify complete ordered PDF content: '+key+
     '\\nRAW: '+rawError.message+'\\nLAYOUT: '+layoutError.message);
   }
  }
  if(variant.gap){
   gapCount++;
   const sentence=normalized(variant.gap.sentence),observed=actual.split(sentence).length-1;
   const expected=mode==='practice'&&format==='text'?1:format==='all'?1:0;
   if(observed!==expected)throw Error('Missing sentence leaked/missing: '+key+
    ' expected '+expected+' occurrences, saw '+observed);
   if(mode==='test'||format==='all'){
    if(!/\[\s*(?:\u2026|\.{3})\s*\]/u.test(run('pdftotext',
     ['-raw','-nopgbrk',filename,'-'])))
     throw Error('Gap marker missing: '+key);
   }
  }
  if(compareRoot){
   const oldFile=path.join(compareRoot,lang,level,mode+'-'+format+'.pdf');
   const old=inspect(oldFile);
   const oldText=extractor==='raw'?old.actual:normalized(cleanPageFurniture(
    run('pdftotext',['-layout','-nopgbrk',oldFile,'-'])));
   if(oldText!==actual||old.pages!==pages)
    throw Error('Regenerated content/page count differs from committed PDF '+key);
   // Also compare every font, drawing, image stream and PDF byte except timestamps.
   if(pdfContentSha256(old.bytes)!==pdfContentSha256(bytes))
    throw Error('Regenerated full PDF bytes differ from committed PDF '+key);
  }
  count++;pageTotal+=pages;
 }
}
const diskFiles=[];
function walkPDFs(dir,rel=''){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const name=path.posix.join(rel,entry.name);
  if(entry.isDirectory())walkPDFs(path.join(dir,entry.name),name);
  else if(entry.isFile()&&entry.name.endsWith('.pdf'))
   diskFiles.push('printouts/rl-asteroids/'+name);
  else if(!(rel===''&&entry.name==='manifest-all.json'))
   throw Error('Unexpected non-PDF file or symlink inside Asteroids PDF corpus: '+name);
 }
}
walkPDFs(pdfRoot);
const expectedFiles=[...byPath.keys()].sort();
if(JSON.stringify(diskFiles.sort())!==JSON.stringify(expectedFiles))
 throw Error('Unexpected or missing PDF on disk (must match manifest exactly)');
console.log('PASS: '+count+' PDF variants; '+pageTotal+' A4 pages; '+gapCount+
 ' gap variants; manifest SHA256, text, source provenance'+
 (compareRoot?' and full-byte regeneration parity':''));
