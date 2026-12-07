/* Aurora D05: derive audio only from successfully committed mission transitions.
 * No state mutation, persistence, network, DOM or mission-specific rules here. */
function d05MissionCues(previous,next,country,action,result){
 if(!action||!previous||!next||['stale','chapterUnavailable','locked'].includes(result))return [];
 const before=previous.checkpoints?.[country],after=next.checkpoints?.[country];
 if(!before||!after)return [];
 if(!previous.completed.includes(country)&&next.completed.includes(country))return ['S04','S05'];
 if(next.eggs.some(id=>!previous.eggs.includes(id)))return ['S06'];
 if(country==='IS'&&action.type==='bell'&&result==='bell')return ['I01'];
 // D04 played S04 once per Island playthrough, including a deliberate replay.
 if(country==='IS'&&action.type==='claim'&&result==='claimed'&&!before.payload?.claim&&after.payload?.claim)return ['S04'];
 if(country==='ES'&&action.type==='openLetter'&&result==='opened'&&!before.payload?.letterOpen&&after.payload?.letterOpen)return ['S07'];
 // Island's original S01/I02 effects cover its milestones; do not layer S02.
 if(country==='MX'&&[['find','searchDone'],['prepare','ready'],['strike','broken'],['tapStrike','broken']].some(([a,r])=>action.type===a&&result===r))return ['S02'];
 if(country==='ES'&&[['deliver','delivered'],['celebrate','celebrated']].some(([a,r])=>action.type===a&&result===r))return ['S02'];
 if(country==='PH'&&[['frame','frameDone'],['light','lit'],['hang','hung']].some(([a,r])=>action.type===a&&result===r))return ['S02'];
 if(country==='CO'&&action.type==='light'&&result==='ok'&&before.round===after.round&&before.lit===2&&after.lit===3)return ['S02'];
 if(['JP','AU','ET'].includes(country)&&action.type==='finishRound'&&result==='ok'&&Array.isArray(before.rounds)&&Array.isArray(after.rounds)&&after.rounds.length===before.rounds.length+1)return ['S02'];
 return [];
}
function d05AmbientKey(currentView,country,checkpoint){
 if(currentView==='atlas'||currentView==='scene'&&country==='IS')return 'A1';
 if(currentView!=='scene')return null;
 // MX: existing draw uses supplies during search, courtyard thereafter.
 if(country==='MX'&&['prepare','swing','reveal','complete'].includes(checkpoint?.stage))return 'A2';
 // PH: outdoor courtyard only after the parol is actually hung.
 if(country==='PH'&&checkpoint?.payload?.hung&&['festival','reveal','complete'].includes(checkpoint.stage))return 'A2';
 // CO night city / AU Beach Lights Pop are outdoor scenes.
 if(country==='CO'||country==='AU')return 'A2';
 // No authenticated fireplace scene in current source; A3 remains registered but inactive.
 return 'legacy';
}
function d05AwardDestination(country){return ({ES:'passport',PH:'atlas',ET:'finale'})[country]??null;}
