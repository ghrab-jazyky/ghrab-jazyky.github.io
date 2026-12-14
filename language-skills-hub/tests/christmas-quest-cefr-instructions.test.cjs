'use strict';
// CEFR instruction differentiation for Christmas Quest.
// Every listed instruction must have an approved A1-A2 text in every supported language, keep the
// rules of the B1-B2 text (numbers and placeholders), use shorter sentences, never fall back to English,
// and core task statements must have a distinct C1-C2 text. Embedded chapter documents are checked too.
const {test}=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');

const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'konverzace/christmas-quest/index.html'),'utf8');
const LANGS=['en','es','de','fr'];
const SOURCES={IS:'CQ_LOCALES',MX:'CQ_MX_LOCALES',ES:'CQ_ES_LOCALES',PH:'CQ_PH_LOCALES'};

function windowLine(name){
 const line=html.split('\n').find(l=>l.startsWith('window.'+name+'='));
 a.ok(line,name+' is present');
 return line;
}
function evaluate(line){
 const sandbox={window:{},console:{warn(){}}};
 vm.runInNewContext(line,sandbox);
 return sandbox.window;
}
const CEFR=evaluate(windowLine('CQ_CEFR')).CQ_CEFR;
const locales=Object.fromEntries(Object.entries(SOURCES).map(([id,name])=>[id,evaluate(windowLine(name))[name]]));
const child=id=>Buffer.from(windowLine('CQ_'+id+'_DOCUMENT').match(/="([^"]+)"/)[1],'base64').toString('utf8');

const placeholders=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
const numbers=s=>[...s.matchAll(/\d+/g)].map(m=>m[0]).sort();
const sentences=s=>s.split(/(?<=[.!?¡¿])\s+|;\s*/).map(x=>x.trim()).filter(Boolean);
const words=s=>s.split(/\s+/).filter(w=>/[\p{L}\d]/u.test(w)).length;
const meanSentence=s=>{const list=sentences(s);return list.reduce((n,x)=>n+words(x),0)/list.length};
function objectAt(text,start){ // balanced {...} starting at `start`, honouring JSON strings
 let depth=0,quoted=false,escaped=false;
 for(let i=start;i<text.length;i++){const c=text[i];
  if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue}
  if(c==='"')quoted=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0)return JSON.parse(text.slice(start,i+1));}
 throw Error('unbalanced object');
}

function sameRules(label,easy,original){
 a.deepEqual(placeholders(easy),placeholders(original),label+': placeholders are kept');
 for(const n of numbers(original))a.ok(numbers(easy).includes(n),label+': keeps the number '+n);
}

test('A1-A2 instruction texts are complete, approved and rule-preserving in every host chapter',()=>{
 let count=0;
 for(const [chapter,keys] of Object.entries(CEFR.required)){
  a.ok(SOURCES[chapter],'known chapter '+chapter);
  a.ok(keys.length>=20,chapter+' lists its instruction keys');
  for(const lang of LANGS)for(const key of keys){
   const label=`${chapter}/${lang}/${key}`;
   const easy=CEFR.data[chapter]?.[lang]?.low?.[key],original=locales[chapter][lang][key];
   a.equal(typeof original,'string',label+': B1-B2 source text exists');
   a.equal(typeof easy,'string',label+': A1-A2 text exists');
   a.ok(easy.trim().length>0,label+': not empty');
   if(meanSentence(original)>7)a.notEqual(easy,original,label+': differs from the B1-B2 text');
   if(lang!=='en')a.notEqual(easy,CEFR.data[chapter].en.low[key],label+': no English fallback');
   sameRules(label,easy,original);
   a.ok(meanSentence(easy)<=Math.max(10,meanSentence(original)),label+': sentences are not longer than the original ('+meanSentence(easy).toFixed(1)+' words)');
   a.equal(CEFR.text(chapter,lang,'low',key),easy,label+': resolver returns the approved text');
   count++;
  }
 }
 a.ok(count>=400,'covers '+count+' chapter/language/key combinations');
 a.equal(CEFR.missing().length,0,'no instruction falls back silently');
});

test('C1-C2 core task statements differ from B1-B2 and keep the rules',()=>{
 for(const [chapter,keys] of Object.entries(CEFR.core))for(const lang of LANGS)for(const key of keys){
  const label=`${chapter}/${lang}/${key}`;
  const rich=CEFR.data[chapter]?.[lang]?.high?.[key],original=locales[chapter][lang][key];
  a.equal(typeof rich,'string',label+': C1-C2 text exists');
  a.notEqual(rich,original,label+': differs from B1-B2');
  sameRules(label,rich,original);
 }
 a.equal(CEFR.text('MX','de','mid','searchTask'),undefined,'B1-B2 keeps the authored chapter text');
});

test('host chapters resolve instructions through the CEFR resolver',()=>{
 for(const [id,needle] of [['IS',"window.CQ_CEFR.text('IS',lang,C.band(level),k)"],['MX',"window.CQ_CEFR.text('MX',host.lang(),host.engine.band(host.level()),k)"],
  ['ES',"window.CQ_CEFR.text('ES',host.lang(),host.engine.band(host.level()),k)"],['PH',"window.CQ_CEFR.text('PH',host.lang(),host.engine.band(host.level()),k)"]])
  a.equal(html.split(needle).length-1,1,id+' uses the resolver once');
});

test('embedded chapters carry complete A1-A2 instruction tables in all four languages',()=>{
 const co=child('CO');
 const low=JSON.parse(co.match(/const CEFR_LOW=(\{.*?\});\n/)[1]);
 a.ok(Object.keys(low).length>=20);
 for(const [key,v] of Object.entries(low)){
  a.ok(co.includes("'"+key.replace(/'/g,"\\'")+"'")||co.includes(key),'CO key is used: '+key);
  for(const lang of LANGS){a.equal(typeof v[lang],'string',`CO ${lang} ${key}`);sameRules('CO '+lang+' '+key,v[lang],key)}
 }
 a.match(co,/function tr\(k,v=\{\}\)\{let s=\(lowBand\(\)\?CEFR_LOW\[k\]\?\.\[lang\]:undefined\)\?\?/);

 const jp=child('JP');
 const UI=objectAt(jp,jp.indexOf('const UI=')+'const UI='.length);
 for(const lang of LANGS)for(const key of Object.keys(UI[lang]).filter(k=>k.endsWith('Easy'))){
  const base=key.slice(0,-4);
  a.equal(typeof UI[lang][key],'string',`JP ${lang} ${key}`);
  if(typeof UI[lang][base]==='string')a.deepEqual(placeholders(UI[lang][key]),placeholders(UI[lang][base]),`JP ${lang} ${key} placeholders`);
 }
 a.ok(jp.includes("if(String(level).startsWith('A')&&typeof UI[lang][key+'Easy']==='string')key+='Easy';"));

 const au=child('AU');
 const auLow=JSON.parse(au.match(/const AU_LOW=(\{.*?\}),AU_QLOW=/)[1]);
 for(const [key,v] of Object.entries(auLow)){a.ok(au.includes(JSON.stringify(key).slice(1,-1)),'AU key is used: '+key);for(const lang of LANGS)sameRules('AU '+lang+' '+key,v[lang],key)}

 const et=child('ET');
 const etLow=JSON.parse(et.match(/const ET_LOW=(\{.*?\}),ET_LOW_TOUCH=/)[1]);
 for(const [key,v] of Object.entries(etLow))for(const lang of LANGS){a.equal(typeof v[lang],'string',`ET ${lang} ${key}`);sameRules('ET '+lang+' '+key,v[lang],key)}
 const intro=JSON.parse(et.match(/const introCopyLow=(\{.*?\});\n/)[1]);
 for(const lang of LANGS)for(const k of ['goal','controls'])a.ok(intro[lang][k].includes(k==='goal'?'12':'WASD'),`ET ${lang} ${k} keeps its rule details`);
 const brief=JSON.parse(et.match(/const uiLow=(\{.*?\});\n/)[1]);
 for(const lang of LANGS)a.deepEqual(Object.keys(brief[lang]).sort(),['hidden','pair','relations','title','wrong']);
});

test('every inline script and style of the game and its chapter documents is allowed by hash only',()=>{
 const hash=s=>"'sha256-"+crypto.createHash('sha256').update(s,'utf8').digest('base64')+"'";
 const policy=doc=>doc.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
 const parent=policy(html);
 a.doesNotMatch(parent,/unsafe-inline|unsafe-eval|\*/);
 a.match(parent,/connect-src 'none'/);
 const blocks=doc=>[...doc.matchAll(/<(script|style)(\s[^>]*)?>([\s\S]*?)<\/\1>/g)].filter(m=>!/\ssrc=/.test(m[2]||''));
 for(const m of blocks(html))a.ok(parent.includes(hash(m[3])),'parent CSP allows '+m[1]+(m[2]||''));
 for(const id of ['CO','JP','AU','ET']){
  const doc=child(id),own=policy(doc);
  for(const m of blocks(doc)){
   a.ok(own.includes(hash(m[3])),id+' CSP allows its '+m[1]);
   a.ok(parent.includes(hash(m[3])),'parent CSP allows the '+id+' '+m[1]+' (srcdoc inherits it)');
  }
 }
});
