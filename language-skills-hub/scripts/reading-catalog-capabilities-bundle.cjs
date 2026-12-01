'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const start='/* BEGIN GENERATED RA09 CATALOG CAPABILITIES */\n',end='/* END GENERATED RA09 CATALOG CAPABILITIES */\n';
const exportsLine='module.exports={createReadingCatalogRegistry,readingCatalogRegistry};\n';
const targets=['assets/hub.js','self-check/reading/print-page.js'];
function expected(file){
 const canonical=fs.readFileSync(path.join(__dirname,'reading-catalog-capabilities.cjs'),'utf8');
 if(!canonical.endsWith(exportsLine))throw Error('Missing canonical exports');
 const before=fs.readFileSync(path.join(root,file),'utf8');
 if(before.split(start).length!==2||before.split(end).length!==2)throw Error('Missing/duplicate generated block: '+file);
 const a=before.indexOf(start),b=before.indexOf(end);
 if(b<a)throw Error('Invalid generated block order');
 return before.slice(0,a)+start+canonical.slice(0,-exportsLine.length)+end+before.slice(b+end.length);
}
if(require.main===module){
 for(const file of targets){
  const next=expected(file),p=path.join(root,file);
  if(process.argv.includes('--check')){if(fs.readFileSync(p,'utf8')!==next)throw Error('Outdated capability bundle: '+file);}
  else fs.writeFileSync(p,next);
 }
 console.log('PASS exact embedded catalog capability source parity');
}
module.exports={expected,targets};
