'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const marker='\n/* F6 Smart Feedback practice bundle (generated; do not edit) */\n';
function buildBridge(prefix,core,runtime){
 if(prefix.includes(marker))throw Error('Bridge prefix already contains F6');
 return prefix+marker+
  "(()=>{\n 'use strict';\n if(typeof TOPIC_ID==='undefined'||TOPIC_ID!=='asteroids-planetary-defence')return;\n const module={exports:{}};\n"+
  core+"\n"+runtime+"\n installPracticeSmartFeedback(module.exports);\n})();\n";
}
function expected(source){
 const at=source.indexOf(marker);
 if(at<0||source.indexOf(marker,at+marker.length)>=0)throw Error('Expected exactly one F6 bundle marker');
 return buildBridge(source.slice(0,at),
  fs.readFileSync(path.join(root,'self-check/reading/reading-core.js'),'utf8'),
  fs.readFileSync(path.join(__dirname,'smart-feedback-practice-runtime.js'),'utf8'));
}
if(require.main===module){
 const file=path.join(root,'self-check/reading/reading-practice-annotations.js'),source=fs.readFileSync(file,'utf8');
 const next=expected(source);
 if(process.argv.includes('--check')){if(source!==next)throw Error('F6 practice bundle out of date');console.log('PASS practice bundle exact source parity');}
 else fs.writeFileSync(file,next);
}
module.exports={marker,buildBridge,expected};
