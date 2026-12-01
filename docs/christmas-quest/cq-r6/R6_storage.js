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
