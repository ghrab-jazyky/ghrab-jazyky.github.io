'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const marker='/* RA09 generated Reading reference practice bundle; do not edit */\n';
function buildBridge(annotation,core,runtime){
 if([annotation,core,runtime].some(s=>s.includes(marker)))throw Error('Generated input supplied as runtime source');
 return marker+"(()=>{\n 'use strict';\n const module={exports:{}};\n"+
  core+"\n"+annotation+"\n"+runtime+"\n const core=module.exports;\n"+
  " const profile=typeof TOPIC_ID==='undefined'?null:core.practiceReferenceProfile(TOPIC_ID);\n"+
  " if(!profile)return;\n installPracticeAnnotations(profile);\n installPracticeSmartFeedback(core,profile);\n})();\n";
}
function expected(){
 return buildBridge(fs.readFileSync(path.join(__dirname,'reading-practice-annotations-runtime.js'),'utf8'),
  fs.readFileSync(path.join(root,'self-check/reading/reading-core.js'),'utf8'),
  fs.readFileSync(path.join(__dirname,'smart-feedback-practice-runtime.js'),'utf8'));
}
if(require.main===module){
 const file=path.join(root,'self-check/reading/reading-practice-annotations.js'),next=expected();
 if(process.argv.includes('--check')){if(fs.readFileSync(file,'utf8')!==next)throw Error('Reading reference practice bundle out of date');console.log('PASS practice bundle exact source parity');}
 else fs.writeFileSync(file,next);
}
module.exports={marker,buildBridge,expected};
