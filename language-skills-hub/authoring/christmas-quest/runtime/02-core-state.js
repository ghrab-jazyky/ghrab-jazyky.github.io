/* Shared campaign, validation and settings. Mission adapters are pure and explicit. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CQ_CORE=api;})(typeof window==='undefined'?globalThis:window,()=>{'use strict';
const LANG=Object.freeze(['en','es','de','fr']),LEVEL=Object.freeze(['A1','A2','B1','B2','C1','C2']),KEY='lsh.cq.progress.v3',LEGACY_KEY='lsh.cq.progress.v2',VERSION='0.4.0';
const band=l=>LEVEL.indexOf(l)<2?'low':LEVEL.indexOf(l)<4?'mid':'high';
const clone=x=>JSON.parse(JSON.stringify(x)),validSeed=n=>Number.isInteger(n)&&n>=1&&n<=4294967295;
function newSeed(previous=0){let n=0;try{n=globalThis.crypto.getRandomValues(new Uint32Array(1))[0]}catch(_){n=Math.floor(Math.random()*4294967295)+1}return n&&n!==previous?n:(previous%4294967295)+1}
function createEngine(order,adapters){order=Object.freeze([...order]);const registry=Object.freeze({...adapters}),playable=Object.freeze(order.filter(id=>registry[id]));if(!order.length||new Set(order).size!==order.length||!registry[order[0]])throw Error('Invalid campaign registry');for(const [id,a] of Object.entries(registry)){if(!order.includes(id)||a.id!==id||!a.artifactId||!['initial','sanitize','reduce','isComplete','hasProgress','earnedEggs'].every(k=>typeof a[k]==='function'))throw Error('Invalid mission adapter: '+id)}
function campaign(s,sequence=order,installed=playable){const done=new Set(Array.isArray(s.completed)?s.completed:[]);let count=0;while(count<sequence.length&&done.has(sequence[count]))count++;return {count,total:sequence.length,next:sequence[count]||null,complete:count===sequence.length,chapters:sequence.map((id,i)=>({id,status:i<count?'completed':i===count?(installed.includes(id)?'available':'upcoming'):'locked',playable:installed.includes(id)}))}}
function canEnter(s,id){const c=campaign(s).chapters.find(x=>x.id===id);return !!c&&c.playable&&(c.status==='available'||c.status==='completed')}
function fresh(seed=newSeed()){return {schemaVersion:1,contentVersion:VERSION,language:'en',level:'B1',mode:'solo',settings:{quality:'auto',reducedMotion:'system',music:false,effects:false},visitedIntro:false,currentCountry:null,completed:[],artifacts:[],eggs:[],checkpoints:{[order[0]]:registry[order[0]].initial(validSeed(seed)?seed:newSeed())},finalesSeen:[]}}
function award(s,id,storedData){if(s.completed.includes(id))return;if(campaign(s).next!==id)throw Error('Out-of-order reward');const a=registry[id],entry={countryId:id,artifactId:a.artifactId};if(a.sanitizeArtifact){const data=a.sanitizeArtifact(storedData)||a.artifactData(s.checkpoints[id]);if(!data)throw Error('Missing valid artifact data');entry.data=data}s.completed.push(id);s.artifacts.push(entry)}
function sanitize(raw){if(typeof raw==='string'){if(raw.length>65536)throw Error('size');raw=JSON.parse(raw)}if(!raw||raw.schemaVersion!==1||![VERSION,'0.3.0','0.2.0','0.2.1','0.2.2'].includes(raw.contentVersion))throw Error('schema');const old=raw.contentVersion!==VERSION,s=fresh(!old&&validSeed(raw.checkpoints?.[order[0]]?.seed)?raw.checkpoints[order[0]].seed:newSeed());if(LANG.includes(raw.language))s.language=raw.language;if(LEVEL.includes(raw.level))s.level=raw.level;if(['solo','pair'].includes(raw.mode))s.mode=raw.mode;let x=raw.settings||{};if(['auto','ultra','balanced','performance'].includes(x.quality))s.settings.quality=x.quality;if(['system','on','off'].includes(x.reducedMotion))s.settings.reducedMotion=x.reducedMotion;s.settings.music=x.music===true;s.settings.effects=x.effects===true;s.visitedIntro=raw.visitedIntro===true;
 // Preserve earned rewards during replay; only registered IDs in a contiguous prefix are accepted.
 for(const id of order){const a=registry[id];if(!a||!canEnter(s,id))break;const c=raw.checkpoints?.[id],stored=Array.isArray(raw.artifacts)&&raw.artifacts.find(x=>x?.countryId===id&&x.artifactId===a.artifactId),known=Array.isArray(raw.completed)&&raw.completed.includes(id)&&!!stored&&(!a.sanitizeArtifact||!!a.sanitizeArtifact(stored.data));if(id===order[0]||c||known){s.checkpoints[id]=a.sanitize(c,old,s.checkpoints[id]?.seed||newSeed(),s.level);const cp=s.checkpoints[id];if(known||a.isComplete(cp))award(s,id,known?stored.data:undefined);for(const e of a.eggIds||[])if(a.earnedEggs(cp).includes(e)||(Array.isArray(raw.eggs)&&raw.eggs.includes(e)))s.eggs.push(e)}if(!s.completed.includes(id))break;}
 if((!old||!s.completed.includes(raw.currentCountry))&&canEnter(s,raw.currentCountry)){s.currentCountry=raw.currentCountry;if(!s.checkpoints[s.currentCountry])s.checkpoints[s.currentCountry]=registry[s.currentCountry].initial(newSeed())}s.finalesSeen=campaign(s).complete&&Array.isArray(raw.finalesSeen)&&raw.finalesSeen.includes('grand')?['grand']:s.completed.length&&Array.isArray(raw.finalesSeen)&&raw.finalesSeen.includes('demo')?['demo']:[];return s}
 function launch(search,s){let q=new URLSearchParams(search),unique=k=>q.getAll(k).length===1?q.get(k):null,l=unique('lang'),v=unique('level'),lock=unique('zamek')==='1'&&LANG.includes(l)&&LEVEL.includes(v);return {language:LANG.includes(l)?l:s.language,level:LEVEL.includes(v)?v:s.level,lock}}
 function reduce(s,action){let n=clone(s),result='ok';switch(action.type){
 case 'mission':{const id=action.country,a=registry[id];if(!a||!canEnter(n,id)||n.currentCountry!==id||!n.checkpoints[id]||!a.actions.includes(action.action?.type)){result='chapterUnavailable';break;}const r=a.reduce(n.checkpoints[id],action.action);n.checkpoints[id]=r.checkpoint;result=r.result;if(a.isComplete(r.checkpoint))award(n,id);for(const e of a.earnedEggs(r.checkpoint)){if((a.eggIds||[]).includes(e)&&!n.eggs.includes(e)){n.eggs.push(e);if(result==='bell')result='egg'}}break;}
 case 'resetMission':{const id=action.country||n.currentCountry||order[0];if(!canEnter(n,id)){result='chapterUnavailable';break;}const previous=n.checkpoints[id]?.seed||0;n.checkpoints[id]=registry[id].initial(validSeed(action.seed)&&action.seed!==previous?action.seed:newSeed(previous));break;}
 case 'resetAll':n=fresh(newSeed(n.checkpoints[order[0]]?.seed));break;
 case 'resetProgress':{let old=n;n=fresh(newSeed(n.checkpoints[order[0]]?.seed));n.language=old.language;n.level=old.level;n.mode=old.mode;n.settings={...old.settings};break;}
 case 'language':if(!action.lock&&LANG.includes(action.value))n.language=action.value;else result='locked';break;
 case 'level':if(!action.lock&&LEVEL.includes(action.value))n.level=action.value;else result='locked';break;
 case 'mode':if(['solo','pair'].includes(action.value))n.mode=action.value;break;
 case 'setting':if(action.key==='quality'&&['auto','ultra','balanced','performance'].includes(action.value)||action.key==='reducedMotion'&&['system','on','off'].includes(action.value)||['music','effects'].includes(action.key)&&typeof action.value==='boolean')n.settings[action.key]=action.value;break;
 case 'intro':
  if(!n.visitedIntro&&typeof action.gameSound==='boolean'){
   n.settings.music=action.gameSound;n.settings.effects=action.gameSound;
  }
  n.visitedIntro=true;break;
 case 'enter':{let id=action.country||order[0];if(canEnter(n,id)){n.currentCountry=id;if(!n.checkpoints[id])n.checkpoints[id]=registry[id].initial(newSeed())}else result='chapterUnavailable';break;}
 case 'leave':n.currentCountry=null;break;
 case 'finale':if(campaign(n).complete&&!n.finalesSeen.includes('grand'))n.finalesSeen.push('grand');else if(!campaign(n).complete)result='chapterUnavailable';break;
 default:result='stale';}return {state:n,result}}
// R6: protected namespace. Never write the historical v2/v1 key.
// This block lives inside createEngine, so all validation uses the real rules.
 const same=(a,b)=>{if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]))};
 function writeVerified(storage,key,raw){
  storage.setItem(key,raw);
  if(storage.getItem(key)!==raw)throw Error('storage verification');
 }
 function parsedState(raw){
  if(typeof raw!=='string'||raw.length>65536)throw Error('save size');
  return JSON.parse(raw);
 }
 function canonical(raw){
  const parsed=parsedState(raw),normalized=sanitize(parsed);
  if(!same(parsed,normalized))throw Error('protected state is not canonical');
  return normalized;
 }
 function migrate(raw){
  const old=parsedState(raw),s=sanitize(old);
  // Known earned records must survive; unknown future/invalid records are
  // not silently discarded. The byte-exact legacy source remains archived.
  for(const id of old.completed||[])if(!s.completed.includes(id))throw Error('completion loss');
  for(const art of old.artifacts||[])if(!s.artifacts.some(a=>same(a,art)))throw Error('artifact loss');
  for(const egg of old.eggs||[])if(!s.eggs.includes(egg))throw Error('egg loss');
  if(old.finalesSeen?.includes('grand')&&!s.finalesSeen.includes('grand'))throw Error('finale loss');
  for(const [id,cp] of Object.entries(old.checkpoints||{})){
   if(!registry[id])throw Error('unknown checkpoint');
   const next=s.checkpoints[id];
   if(Array.isArray(cp?.rounds)&&!cp.rounds.every((r,i)=>same(r,next?.rounds?.[i])))throw Error('round record loss');
   if(Number.isInteger(cp?.missionVersion)&&Number.isInteger(next?.missionVersion)&&cp.missionVersion>next.missionVersion)throw Error('newer checkpoint');
  }
  return s;
 }
 function load(storage,key=KEY){
  const blocked=()=>({state:fresh(),error:'storage',blocked:true});
  if(key!==KEY&&key!==KEY+'.qa')return blocked();
  const suffix=key===KEY+'.qa'?'.qa':'',marker=key+'.initialized.v1',archive=key+'.migration-source.v1';
  try{
   const current=storage.getItem(key),initialized=storage.getItem(marker);
   if(initialized!==null&&initialized!=='1')throw Error('marker');
   if(current!==null){
    const state=canonical(current);
    if(initialized===null)writeVerified(storage,marker,'1');
    return {state,error:null};
   }
   if(initialized!==null)throw Error('protected save missing; refuse stale legacy import');
   const v2=LEGACY_KEY+suffix,v1='lsh.cq.progress.v1'+suffix;
   let sourceKey=v2,raw=storage.getItem(v2);
   if(raw===null){sourceKey=v1;raw=storage.getItem(v1)}
   const existingArchive=storage.getItem(archive);
   let state,error=null;
   if(raw!==null){
    state=migrate(raw);
    const record=JSON.stringify({sourceKey,raw});
    if(existingArchive!==null&&existingArchive!==record)throw Error('interrupted migration source changed');
    if(existingArchive===null)writeVerified(storage,archive,record);
    // Nonparticipating old builds may still write v2. Never silently migrate
    // a source that changed between read and verified archive creation.
    if(storage.getItem(sourceKey)!==raw||(sourceKey===v1&&storage.getItem(v2)!==null))throw Error('legacy source changed');
    if(parsedState(raw).contentVersion!==VERSION)error='upgraded';
   }else{
    if(existingArchive!==null)throw Error('interrupted migration source missing');
    state=fresh();
   }
   const serialized=JSON.stringify(state);
   canonical(serialized);
   if(storage.getItem(key)!==null)throw Error('protected save appeared');
   writeVerified(storage,key,serialized);
   // Write the marker last. If interrupted after the verified value write,
   // next start recognizes the protected value and completes the marker.
   writeVerified(storage,marker,'1');
   return {state,error};
  }catch(_){return blocked()}
 }
 function save(storage,s,key=KEY){
  try{
   if(key!==KEY&&key!==KEY+'.qa')return false;
   if(storage.getItem(key+'.initialized.v1')!=='1'||storage.getItem(key)===null)return false;
   const raw=JSON.stringify(sanitize(s));canonical(raw);
   writeVerified(storage,key,raw);return true;
  }catch(_){return false}
 }
 return Object.freeze({LANG,LEVEL,KEY,VERSION,CHAPTERS:order,PLAYABLE:playable,campaign,canEnter,band,fresh,sanitize,launch,reduce,load,save,validSeed,rules:id=>registry[id]||null});}
return Object.freeze({createEngine});});

