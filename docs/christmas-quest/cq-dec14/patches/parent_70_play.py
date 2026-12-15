# Landscape phones: the parent-hosted chapters (Iceland, Mexico, Spain, Philippines) fit the screen
# while playing. The picture takes the left column at the largest 16:9 size the height allows; the
# task, the current controls, LUMI and the buttons share the right column. The step list is hidden
# there (the head tag or the task line already shows the step). The focus view, the pair role screen
# and the reward layouts keep their own rules.
# Selectors carry four ids so they outrank the older landscape rules without !important.
F='html:not(.scene-focus-active,.mx-focus-active,.es-focus-active,.ph-focus-active)'
P=F+' body #main #scene#scene#scene'
IS=P+':not(.scene-focus,.role-blocked,.mx-view,.es-view,.ph-view):has(>.scene-grid)'
ES=P+'.es-view:not(.es-focus,.mx-focus)'
PH=P+'.ph-view:not(.ph-focus)'
MX=P+'.mx-view:not(.mx-focus,[data-stage=reveal],[data-stage=complete])'
CSS=r"""
@media (orientation:landscape) and (max-height:500px){
 FB:has(#main #scene:not([hidden],.scene-focus,.role-blocked):where(:not(.co-view,.jp-view,.au-view,.et-view):not(.mx-view[data-stage=reveal],.mx-view[data-stage=complete]))){height:100vh;height:100dvh;overflow:hidden;display:flex;flex-direction:column;margin:0}
 FB:has(#main #scene:not([hidden],.scene-focus,.role-blocked):where(:not(.co-view,.jp-view,.au-view,.et-view):not(.mx-view[data-stage=reveal],.mx-view[data-stage=complete])))>footer,FB:has(#main #scene:not([hidden],.scene-focus,.role-blocked):where(:not(.co-view,.jp-view,.au-view,.et-view):not(.mx-view[data-stage=reveal],.mx-view[data-stage=complete])))>main>.statusbar{display:none}
 FB:has(#main #scene:not([hidden],.scene-focus,.role-blocked):where(:not(.co-view,.jp-view,.au-view,.et-view):not(.mx-view[data-stage=reveal],.mx-view[data-stage=complete])))>main{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column;padding-top:4px;padding-bottom:max(4px,env(safe-area-inset-bottom))}
 P:not([hidden],.scene-focus,.role-blocked):where(:not(.co-view,.jp-view,.au-view,.et-view):not(.mx-view[data-stage=reveal],.mx-view[data-stage=complete])){flex:1 1 auto;height:auto;min-height:0;display:flex;flex-direction:column;gap:4px;overflow:hidden;margin:0}
 P:not([hidden],.scene-focus,.role-blocked):where(:not(.co-view,.jp-view,.au-view,.et-view):not(.mx-view[data-stage=reveal],.mx-view[data-stage=complete]))>:is(.page-head,.ph-heading){flex:0 0 auto;margin:0;min-height:40px}
 P:not([hidden],.scene-focus,.role-blocked):where(:not(.co-view,.jp-view,.au-view,.et-view):not(.mx-view[data-stage=reveal],.mx-view[data-stage=complete]))>:is(.page-head,.ph-heading) h1{font-size:1rem;line-height:1.15}
 P:not([hidden],.scene-focus,.role-blocked):where(:not(.co-view,.jp-view,.au-view,.et-view):not(.mx-view[data-stage=reveal],.mx-view[data-stage=complete]))>:is(.page-head,.ph-heading) :is(button,.tag){min-height:40px}
 /* Iceland */
 IS:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) auto clamp(230px,44vw,340px);
  grid-template-rows:minmax(0,auto) auto minmax(0,1fr) minmax(0,auto) auto;grid-template-areas:"pic pic evid" "pic pic mhint" "pic pic inv" "task task inv" "tip access inv";gap:5px 8px;align-items:stretch}
 IS:not([hidden]):has(.hideout-evidence:not([hidden])){grid-template-rows:minmax(0,auto) minmax(0,auto) auto minmax(0,1fr) auto;grid-template-areas:"pic pic task" "pic pic evid" "pic pic mhint" "pic pic inv" "tip access inv"}
 IS>.page-head{grid-area:pic;align-self:start;justify-self:start;z-index:6;min-height:0;margin:6px;pointer-events:none}
 IS>.page-head .actions{pointer-events:auto}
 IS>.page-head #pause{min-height:40px;padding:4px 12px;background:#0d2529e6}
 IS>.page-head>:not(.actions),IS>.page-head .actions .tag{display:none}
 IS>.page-head .actions{margin:0}
 IS .scene-grid,IS .scene-grid>div:first-child{display:contents}
 IS .field-task{grid-area:task;margin:0;padding:4px 8px;min-height:0;overflow-y:auto;overscroll-behavior:contain}
 IS .field-task #fieldStep{font-size:.72rem}
 IS .field-task :is(#fieldTask,.is-task-copy){font-size:.74rem;line-height:1.3}
 IS #trailEvidenceSlot{grid-area:evid;min-width:0;min-height:0;overflow-y:auto}
 IS #trailEvidenceSlot:not(:has(#trailEvidence:not([hidden]))),IS #mobileHintSlot:empty{display:none}
 IS #mobileHintSlot{grid-area:mhint;margin:0;min-width:0}
 IS #mobileHintSlot #hint{width:100%;min-height:38px;margin:0}
 IS #trailEvidence{margin:0;padding:4px 6px}
 IS #trailEvidence h3{font-size:.7rem;margin:0 0 3px}
 IS #trailEvidence .trail-options{gap:4px}
 IS #trailEvidence .trail-marker{max-height:56px}
 IS .scene-stage{grid-area:pic;min-height:0;min-width:0;container-type:size;display:grid;place-items:center;align-self:stretch;width:100%}
 IS .scene-stage #sceneFrame{width:min(100%,calc(100cqh * 16 / 9));max-height:none;margin:auto}
 IS #isCameraTip{grid-area:tip;margin:0;font-size:.66rem;line-height:1.25}
 IS #accessAreas{grid-area:access;margin:0;min-width:0;align-self:end}
 IS #accessAreas>summary{padding:0 8px}
 IS #accessAreas>summary{min-height:36px;font-size:.74rem}
 IS #accessAreas[open]{position:fixed;left:8px;right:8px;bottom:max(6px,env(safe-area-inset-bottom));z-index:30;background:#102a2f;box-shadow:0 -6px 24px #0008;padding:0 10px 8px}
 IS #accessAreas[open] .camera-controls{flex-wrap:wrap;gap:4px}
 IS .investigation{grid-area:inv;min-height:0;max-height:none;overflow:hidden;contain:none;margin:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);
  grid-template-rows:minmax(0,auto) minmax(40px,1fr) auto auto;grid-template-areas:"notes notes" "north north" "prog prog" "hint vocab";align-content:startcolumn-gap:6px}
 IS .investigation>*,IS .investigation #investigationMain>*{min-width:0;min-height:0;margin:0}
 IS .investigation #investigationMain{display:contents}
 IS .investigation :is(#caseNotes,#inspection){grid-area:notes;overflow-y:auto;overscroll-behavior:contain}
 IS .investigation .north{grid-area:north;overflow-y:auto}
 IS .investigation #caseProgress{grid-area:prog;overflow-y:auto}
 IS .investigation #desktopEvidenceSlot:empty{display:none}
 IS .investigation:has(#caseNotes:not([hidden]),#inspection:not([hidden])) #caseProgress{display:none}
 IS .investigation #isLandscapeHint{grid-area:hint;padding:4px 0 4px 6px;align-self:end}
 IS .investigation #investigationMain>.actions.stack{grid-area:vocab;padding:4px 6px 4px 0;align-self:end}
 IS .investigation:has(#isLandscapeHint:empty) #investigationMain>.actions.stack{grid-area:auto;grid-row:4;grid-column:1/-1;padding-left:6px}
 IS .investigation #isLandscapeHint:empty{display:none}
 IS .investigation #isLandscapeHint #hint,IS .investigation #investigationMain>.actions.stack button{width:100%;min-height:40px;font-size:.72rem;padding:3px 6px;line-height:1.15}
 IS .investigation .north{padding:0 8px;gap:8px}
 IS .investigation #lumiText{margin:4px 0}
 IS .investigation .north{align-items:center}
 IS .investigation .north .lumi-portrait{flex:0 0 auto;width:clamp(56px,24vh,96px);height:auto;aspect-ratio:520/484;contain:size;overflow:hidden;margin:4px 0}
 IS .investigation .north .lumi-portrait :is(img,canvas){width:100%;height:100%;max-height:none;object-fit:contain}
 IS .investigation .north b{display:none}
 IS .investigation #lumiText{font-size:.76rem;line-height:1.3}
 IS .investigation #caseProgress{padding:3px 6px;gap:2px;grid-template-columns:repeat(5,minmax(0,1fr))}
 IS .investigation #caseProgress .chapter small{display:none}
 IS .investigation #caseProgress .chapter{min-height:0;padding:2px}
 IS .investigation #caseProgress .chapter small{font-size:.62rem}
 IS .investigation #inspection{padding:6px 8px}
 IS .investigation #inspection :is(#inspectImage,#inspectArt,.eyebrow){display:none}
 IS .investigation #inspection :is(h2,h3){font-size:.95rem;margin:2px 0}
 IS .investigation #inspection p{font-size:.76rem;margin:2px 0}
 IS .investigation:has(#inspection:not([hidden])) :is(.north,#isLandscapeHint){display:none}
 IS .investigation:has(#inspection:not([hidden])) #investigationMain>.actions.stack{grid-area:auto;grid-row:4;grid-column:1/-1;padding-left:6px}
 IS .investigation #caseNotes{padding:4px 8px}
 IS .investigation #caseNotes :is(h2,h3){font-size:.78rem;margin:0 0 2px}
 IS .investigation #caseNotes :is(p,li){font-size:.72rem;line-height:1.3;margin:2px 0}
 IS .field-task .hideout-evidence{gap:4px}
 IS .field-task .hideout-evidence>*{padding:3px 6px}
 IS .field-task .hideout-evidence :is(small,span){font-size:.66rem}
 IS .field-task .hideout-evidence :is(b,strong){font-size:.8rem}
 /* Mexico */
 MX:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) clamp(230px,44vw,340px);
  grid-template-rows:auto minmax(0,auto) minmax(0,auto) minmax(48px,1fr) auto;grid-template-areas:"pic head" "pic prompt" "pic ctrl" "pic side" "pic tools";gap:5px 8px;align-items:stretch}
 MX[data-stage=prepare]:not([hidden]),MX[data-stage=swing]:not([hidden]){grid-template-rows:auto auto minmax(0,1fr) minmax(48px,auto);grid-template-areas:"pic head" "pic ctrl" "below ctrl" "below side"}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSceneStage{container-type:normal;display:block;align-self:start}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSceneStage #mxScene{width:max(160px,min(100%,calc((100dvh - 165px) * 16 / 9)))}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSwingPrompt{grid-area:below;align-self:start}
 MX[data-stage=prepare] :is(#mxControl,#mxPrepare){display:contents}
 MX[data-stage=prepare] #mxSceneStage #mxScene{width:max(160px,min(100%,calc((100dvh - 180px) * 16 / 9)))}
 MX[data-stage=prepare] .mx-prep-top{grid-area:below;align-self:stretch;min-height:0;overflow-y:auto;padding:4px 8px;border:1px solid #bda36b55;border-radius:10px;background:#123236}
 MX[data-stage=prepare] .mx-prep-top p{font-size:.76rem;line-height:1.3;margin:2px 0}
 MX[data-stage=prepare] #mxPrepChoices{grid-area:ctrl;align-self:stretch;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:5px}
 MX[data-stage=prepare] #mxPrepChoices{gap:4px}
 MX[data-stage=prepare] #mxFeedback{display:none}
 MX[data-stage=prepare] #mxPrepChoices:has(img){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-content:start;gap:5px}
 MX[data-stage=prepare] #mxPrepChoices:has(img) button{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;padding:4px;min-height:44px;height:auto}
 MX[data-stage=prepare] #mxPrepChoices:has(img) button img{width:100%;height:auto;max-height:calc(100dvh - 200px);aspect-ratio:auto;object-fit:contain;margin:0;border-radius:6px}
 MX[data-stage=prepare] #mxPrepChoices:has(img) button span{font-size:.7rem;line-height:1.15;text-align:center}
 MX[data-stage=prepare] #mxPrepChoices button{width:100%;min-height:40px;height:auto;flex:0 0 auto;padding:3px 8px}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSide{max-height:100px;grid-template-rows:0 minmax(0,1fr) 0 0 auto;grid-template-areas:"clues clues" "lumi lumi" "prog prog" "access access" "hint btns"}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSide #mxLandscapeHint{padding:4px 0 4px 8px}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSide #mxLandscapeHint>button{max-width:none;width:100%}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSide #mxLandscapeHint .mx-feedback{display:none}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSide .mx-side-buttons{padding:4px 8px 4px 0}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSide #mxLumi{font-size:.72rem}
 MX :is(.mx-grid,.mx-main,#mxInline){display:contents}
 MX>.mx-head{grid-area:head;min-height:0;margin:0;justify-content:flex-end}
 MX>.mx-head>div:first-child{display:none}
 MX>.mx-head .mx-actions{width:100%;min-width:0;gap:5px;justify-content:flex-end}
 MX>.mx-head #mxCount{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;line-height:38px;padding:0 8px;font-size:.74rem}
 MX>.mx-head :is(#mxChecklist,#mxPause,#mxClues){min-height:40px;flex:0 0 auto;padding:4px 10px}
 MX #mxSwingPrompt{grid-area:prompt;margin:0;font-size:.78rem;line-height:1.3}
 MX #mxSceneStage{grid-area:pic;min-height:0;min-width:0;container-type:size;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
 MX #mxSceneStage #mxScene{width:min(100%,calc(100cqh * 16 / 9));max-height:none;margin:0 auto;flex:0 0 auto}
 MX #mxSceneStage:has(#mxCameraTip:not([hidden])) #mxScene{width:max(160px,min(100%,calc((100cqh - 34px) * 16 / 9)))}
 MX #mxCameraTip{margin:0;font-size:.66rem;line-height:1.25;align-self:stretch}
 MX #mxControl{grid-area:ctrl;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:6px 8px}
 MX #mxControl p{font-size:.78rem;line-height:1.35;margin:0 0 6px}
 MX #mxControl button{min-height:40px}
 MX #mxControl .mx-small{font-size:.68rem}
 MX #mxTargets:not([hidden]){grid-area:ctrl;min-height:0;overflow-y:auto;margin:0;padding:6px 8px}
 MX #mxSide{grid-area:side;min-height:0;max-height:none;overflow:hidden;margin:0;display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);
  grid-template-rows:minmax(0,auto) minmax(40px,1fr) auto auto auto auto;grid-template-areas:"clues clues" "lumi lumi" "prog prog" "access access" "hint hint" "btns btns";column-gap:5px}
 MX #mxSide>*{min-width:0;min-height:0;margin:0}
 MX #mxSide #mxSideClues{grid-area:clues;overflow-y:auto;overscroll-behavior:contain}
 MX #mxSide #mxSideClues:empty{display:none}
 MX #mxSide .mx-lumi{grid-area:lumi;overflow-y:auto;padding:0 8px;gap:8px;align-items:flex-start}
 MX #mxSide .mx-lumi b{display:none}
 MX #mxSide .mx-lumi{align-items:center}
 MX:is([data-stage=arrival],[data-stage=search]) #mxSide .mx-lumi{grid-area:btns;align-self:center;padding:0 8px;overflow:visible}
 MX:is([data-stage=arrival],[data-stage=search]) #mxSide .mx-lumi #mxLumi{display:none}
 MX:is([data-stage=arrival],[data-stage=search]) #mxSide .mx-lumi b{display:inline;font-size:.8rem;letter-spacing:.12em;color:var(--gold,#e7c784)}
 MX:is([data-stage=arrival],[data-stage=search]) #mxSide .mx-lumi :is(img,canvas){width:44px;height:42px;margin:0}
 MX #mxSide #mxSideClues:not(:has(*)){display:none}
 MX #mxSide .mx-lumi :is(img,canvas){flex:0 0 auto;width:44px;height:42px;contain:size;object-fit:contain;margin-top:4px}
 MX #mxSide #mxLumi{font-size:.76rem;line-height:1.3;margin:4px 0}
 MX #mxSide #mxProgress{grid-area:prog;overflow:hidden;padding:3px 6px;gap:2px;grid-template-columns:repeat(5,minmax(0,1fr))}
 MX #mxSide #mxProgress>*{min-height:0;padding:1px;gap:1px}
 MX #mxSide #mxProgress b{width:20px;height:20px;font-size:.62rem}
 MX:is([data-stage=prepare],[data-stage=swing]) #mxSide #mxProgress{display:none}
 MX #mxSide #mxProgress small{font-size:.55rem;line-height:1.1;overflow-wrap:normal;hyphens:none}
 MX #mxSide #mxAccess{grid-area:access;margin:0 8px 4px}
 MX #mxSide #mxAccess>summary{min-height:34px;font-size:.72rem;padding:0}
 MX #mxSide #mxAccess[open]{position:fixed;left:8px;right:8px;bottom:max(6px,env(safe-area-inset-bottom));z-index:30;background:#102a2f;box-shadow:0 -6px 24px #0008;padding:0 10px 8px;max-height:70dvh;overflow:auto;margin:0}
 MX #mxSide .mx-targets>p{display:none}
 MX #mxSide #mxList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:8px}
 MX #mxSide #mxList>*{font-size:.7rem}
 MX #mxSide :is(#mxLandscapeHint,.mx-side-buttons,#mxAccess){min-height:auto}
 MX #mxSide #mxLandscapeHint{grid-area:hint;padding:4px 8px 0;display:flex;gap:6px;align-items:center}
 MX #mxSide #mxLandscapeHint>button{flex:0 0 auto;width:auto;max-width:48%}
 MX #mxSide #mxLandscapeHint .mx-feedback{flex:1 1 auto;min-width:0;margin:0;font-size:.7rem;line-height:1.25;max-height:42px;overflow-y:auto}
 MX #mxSide #mxLandscapeHint .mx-feedback:empty{display:none}
 MX #mxSide #mxLandscapeHint:empty{display:none}
 MX #mxSide #mxLandscapeHint button{min-height:40px;font-size:.72rem;padding:3px 10px;line-height:1.15}
 MX #mxSide .mx-side-buttons{grid-area:btns;padding:4px 8px;gap:5px;display:flex}
 MX #mxSide .mx-side-buttons>button{flex:1 1 0}
 MX #mxSide .mx-side-buttons button{min-height:40px;padding:4px 6px;font-size:.72rem;line-height:1.15}
 MX #mxSide .mx-targets h2{font-size:.8rem;margin:0 0 2px}
 MX #mxSide .mx-targets p{font-size:.72rem;margin:0 0 4px}
 MX .mx-tools{grid-area:tools;margin:0}
 MX[data-stage=arrival] #mxSide #mxProgress{display:none}
 MX:is([data-stage=arrival],[data-stage=search]) #mxSide{grid-template-rows:minmax(0,1fr) 0 auto auto auto auto}
 MX[data-stage=search]:not([hidden]){grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-areas:"pic head" "pic side" "tools side" "ctrl side"}
 MX[data-stage=search] #mxControl{padding:4px 8px}
 MX[data-stage=search] #mxSearch{display:flex;gap:5px;align-items:flex-start}
 MX[data-stage=search] #mxSearch>*{flex:1 1 0;min-width:0;margin:0}
 MX[data-stage=search] #mxSearch .mx-tools button{min-height:40px;font-size:.72rem;padding:3px 6px;line-height:1.15}
 MX[data-stage=search] #mxSearch #mxAccess>summary{min-height:40px;font-size:.72rem;padding:0 6px}
 MX[data-stage=search] #mxSearch #mxAccess[open]{position:fixed;left:8px;right:8px;bottom:max(6px,env(safe-area-inset-bottom));z-index:30;background:#102a2f;box-shadow:0 -6px 24px #0008;padding:0 10px 8px;max-height:70dvh;overflow:auto}
 MX>.mx-head,MX>.mx-head .mx-actions{flex-wrap:nowrap}
 MX #mxList{gap:0}
 MX #mxList>*{min-height:0;padding-block:2px;font-size:.74rem;line-height:1.25}
 MX #mxListNote{font-size:.68rem;margin:2px 0 0}
 MX #mxControl h2,MX #mxControl h3{font-size:.86rem;margin:0 0 4px}
 MX #mxPrepChoices{gap:5px}
 MX #mxPrepChoices button{min-height:44px;height:auto;padding:4px 6px}
 MX #mxPrepChoices button span{font-size:.74rem;line-height:1.2}
 MX #mxPrepCount{font-size:.86rem}
 MX .mx-swing-tools button{min-height:44px;height:auto}
 MX .mx-tools button{min-height:40px;width:100%}
 /* Spain */
 ES:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) clamp(250px,48vw,360px);
  grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"task head" "pic ctrl" "lumi act";gap:5px 8px;align-items:stretch}
 ES .es-grid{display:contents}
 ES>.es-head{grid-area:head;min-height:0;margin:0;justify-content:flex-end;flex-wrap:nowrap}
 ES>.es-head>div:first-child{display:none}
 ES>.es-head .es-top{width:100%;min-width:0;gap:5px;justify-content:flex-end;flex-wrap:nowrap}
 ES>.es-head #esCount{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;line-height:38px;padding:0 8px;font-size:.74rem}
 ES>.es-head #esPause{min-height:40px;flex:0 0 auto;padding:4px 10px}
 ES>.es-task{grid-area:task;margin:0;padding:4px 8px;gap:6px;min-height:0;overflow-y:auto;flex-wrap:nowrap;align-items:center}
 ES>.es-task #esStageTask{font-size:.74rem;line-height:1.3;margin:0;flex:1 1 140px}
 ES>.es-task button{min-height:40px;padding:3px 8px;font-size:.7rem;line-height:1.15;flex:0 0 auto;max-width:42%;white-space:normal}
 ES #esMapSlot{grid-area:pic;min-height:0;min-width:0;display:grid;place-items:center;padding:0}
 ES #esMapSlot #esMap{width:max(160px,min(100%,calc((100dvh - 175px) * 16 / 9)));max-height:none;margin:auto}
 ES #esControls{grid-area:ctrl;min-height:0;max-height:none;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:6px 8px}
 ES #esControls :is(p,li,.es-stats){font-size:.76rem;line-height:1.3}
 ES #esControls .es-stats{gap:4px;margin:0 0 4px}
 ES #esControls button{min-height:40px}
 ES #esControls:has(#esArrival:not([hidden])),ES #esControls:has(#esReveal:not([hidden])){display:flex;flex-direction:column;align-items:stretch;padding:10px 14px}
 ES #esControls:has(#esArrival:not([hidden]))::before,ES #esControls:has(#esArrival:not([hidden]))::after,ES #esControls:has(#esReveal:not([hidden]))::before,ES #esControls:has(#esReveal:not([hidden]))::after{content:"";flex:1 1 0}
 ES #esControls :is(#esArrival,#esReveal):not([hidden]){display:flex;flex-direction:column;align-items:stretch;gap:10px;text-align:center}
 ES #esControls :is(#esBegin,#esClaim){width:100%;min-height:52px;font-size:1rem}
 ES #esControls #esFinishText{font-size:.9rem;margin:0}
 ES #esControls .es-buttons{margin-top:4px;gap:5px;display:flex;flex-wrap:nowrap}
 ES #esControls .es-buttons button{flex:1 1 0;min-width:0;padding:3px 6px;font-size:.72rem;line-height:1.15}
 ES #esControls .es-address-list>summary{min-height:36px;font-size:.72rem}
 ES #esControls .es-small{font-size:.68rem;margin:3px 0 0}
 ES #esControls .es-detour-preview{display:none}
 ES #esControls #esDetour{gap:5px}
 ES #esControls .es-detour-option{padding:5px 8px;min-height:44px}
 ES #esControls .es-detour-option :is(strong,span,small){font-size:.72rem;line-height:1.25}
 ES #esControls .es-detour-option small,ES #esControls:has(#esDetour:not([hidden])) .es-small{display:none}
 ES #esPrivate:not([hidden]){grid-area:ctrl;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:8px 10px}
 ES #esPrivate h2{font-size:1rem;margin:2px 0}
 ES #esPrivate p{font-size:.78rem;line-height:1.35;margin:2px 0 6px}
 ES #esPrivate button{min-height:40px}
 ES:not([hidden]):has(#esOpenedLetter:not([hidden])){grid-template-columns:minmax(0,1fr) clamp(190px,30vw,260px);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"pic head" "pic ctrl" "pic act"}
 ES:has(#esOpenedLetter:not([hidden]))>.es-task,ES:has(#esOpenedLetter:not([hidden])) .es-side .es-lumi,ES #esMap:has(#esOpenedLetter:not([hidden])) :is(#esArrivalArt,#esFocus){display:none}
 ES:has(#esOpenedLetter:not([hidden])) #esMapSlot{place-items:stretch;align-self:start;height:calc(100dvh - 62px);max-height:calc(100dvh - 62px);overflow:hidden}
 ES #esMapSlot #esMap:has(#esOpenedLetter:not([hidden])){width:100%;height:100%;aspect-ratio:auto;max-height:none;overflow:hidden;background:none;border:0;box-shadow:none}
 ES #esOpenedLetter:not([hidden]){position:static;inset:auto;width:100%;height:100%;max-height:calc(100dvh - 62px);box-sizing:border-box;margin:0;padding:10px 12px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);grid-template-rows:auto minmax(0,1fr);gap:4px 14px;overflow:hidden;transform:none}
 ES #esOpenedLetter>span[aria-hidden]{display:none}
 ES #esOpenedLetter>h2{grid-column:1;grid-row:1;margin:0;font-size:1.15rem;line-height:1.2}
 ES #esOpenedLetter>p{grid-column:1;grid-row:2;margin:0;min-height:0;overflow-y:auto;font-size:.92rem;line-height:1.4}
 ES #esOpenedLetter>#esLetterManifest{grid-column:2;grid-row:1/-1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:5px}
 ES #esOpenedLetter #esLetterManifest .es-letter{margin:0}
 ES:has(#esOpenedLetter:not([hidden])) .es-side .es-side-actions{display:grid;grid-template-columns:1fr 1fr;gap:4px}
 ES:has(#esOpenedLetter:not([hidden])) .es-side .es-side-actions #esHint{grid-column:1/-1}
 ES:has(#esOpenedLetter:not([hidden])) .es-side .es-side-actions button{min-height:40px;font-size:.7rem;padding:2px 6px;line-height:1.1}
 ES #esOpenedLetter #esLetterManifest small{display:none}
 ES #esOpenedLetter #esLetterManifest .es-letter :is(b,span){font-size:.86rem;line-height:1.25}
 ES .es-side{display:contents}
 ES .es-side .es-lumi{grid-area:lumi;margin:0;padding:3px 8px;gap:8px;min-height:0;max-height:48px;overflow-y:auto;overscroll-behavior:contain;border:1px solid #bda36b44;border-radius:10px;background:#123236}
 ES .es-side .es-lumi b{display:none}
 ES .es-side .es-lumi{align-items:center}
 ES .es-side .es-lumi :is(img,canvas){flex:0 0 auto;width:40px;height:38px;contain:size;object-fit:contain}
 ES .es-side #esLumi{font-size:.74rem;line-height:1.3}
 ES .es-side :is(#esSteps,#esDispatch){display:none}
 ES .es-side .es-side-actions{grid-area:act;display:flex;gap:5px;padding:0;margin:0}
 ES .es-side .es-side-actions button{flex:1 1 0;min-height:40px;padding:3px 6px;font-size:.72rem;line-height:1.15}
 /* Philippines: picture top-left, the task and workshop order under it; controls, LUMI and buttons on the right. */
 PH:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) clamp(250px,47vw,360px);
  grid-template-rows:auto auto minmax(0,1fr) minmax(0,auto) auto;grid-template-areas:"pic head" "pic ctrl" "task ctrl" "task lumi" "task act";gap:5px 8px;align-items:start}
 PH :is(.ph-grid,.ph-aside){display:contents}
 PH>.ph-heading{grid-area:head;min-height:0;margin:0;justify-content:flex-end;flex-wrap:nowrap}
 PH>.ph-heading>div:first-child{display:none}
 PH>.ph-heading .ph-top-actions{width:100%;min-width:0;gap:5px;justify-content:flex-end;flex-wrap:nowrap}
 PH>.ph-heading #phStageTag{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block;line-height:38px;padding:0 8px;font-size:.74rem}
 PH>.ph-heading #phPause{min-height:40px;flex:0 0 auto;padding:4px 10px}
 PH #phScene{grid-area:pic;justify-self:center;align-self:start;width:max(160px,min(100%,calc((100dvh - 151px) * 16 / 9)));max-height:none;margin:0}
 PH>.ph-task{grid-area:task;align-self:stretch;margin:0;padding:4px 8px;min-height:0;overflow-y:auto;overscroll-behavior:contain}
 PH>.ph-task #phTask{font-size:.74rem;line-height:1.3;margin:0}
 PH>.ph-task .ph-order{margin:4px 0 0;padding:4px 8px}
 PH>.ph-task .ph-order :is(b,p,li){font-size:.68rem;line-height:1.28}
 PH>.ph-task .ph-order ul{margin:2px 0 0;padding-left:16px}
 PH>.ph-task .ph-order li{margin:0}
 PH #phSteps{display:none}
 PH>.ph-task:has(#phOrder:not([hidden])) #phTask{display:none}
 PH:has(#phOrder:not([hidden])) #phScene{width:max(160px,min(100%,calc((100dvh - 205px) * 16 / 9)))}
 PH>.ph-task .ph-order{margin-top:0}
 PH #phDecorControls{display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start}
 PH #phDecorControls>*{flex:1 1 100%;min-width:0;margin:0}
 PH #phDecorControls>.ph-label{display:none}
 PH #phDecorControls>.ph-small-actions{flex:1 1 calc(50% - 2px);display:flex;gap:4px}
 PH #phDecorControls>.ph-small-actions button{flex:1 1 0;min-width:0}
 PH #phDecorControls>#phOrnaments{order:9}
 PH #phDecorControls>.ph-small-actions button{padding:3px 4px;font-size:.7rem;line-height:1.15}
 PH #phControls{grid-area:ctrl;align-self:stretch;min-height:0;max-height:none;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:6px 8px}
 PH #phControls button{min-height:40px}
 PH #phControls{display:flex;flex-direction:column}
 PH #phControls::before,PH #phControls::after{content:"";flex:1 1 0}
 PH #phControls>*{flex:0 0 auto}
 PH #phControls #phStart,PH #phControls .ph-wide{min-height:52px;font-size:1rem}
 PH #phControls .ph-count{font-size:.76rem;margin:0 0 3px}
 PH #phControls .ph-label{font-size:.7rem;margin:3px 0 2px}
 PH #phControls #phCompactStar{display:none}
 PH #phControls .ph-patterns{gap:4px}
 PH #phControls .ph-pattern{min-height:40px;height:auto;padding:3px 4px;display:flex;flex-direction:column;gap:2px}
 PH #phControls .ph-pattern .ph-swatch{height:14px}
 PH #phControls .ph-pattern span:not(.ph-swatch){font-size:.66rem;line-height:1.1}
 PH #phControls .ph-points{display:flex;flex-wrap:wrap;gap:4px}
 PH #phControls .ph-points>button{flex:1 1 40px;min-width:40px;width:auto;height:auto;min-height:40px;padding:2px 4px;font-size:.72rem}
 PH #phControls .ph-small-actions{gap:4px;margin-top:4px}
 PH #phControls .ph-small-actions button{min-height:40px;font-size:.74rem;padding:3px 6px}
 PH #phControls .ph-ornaments>summary{min-height:36px;font-size:.74rem}
 PH #phControls .ph-bamboo-piece{min-height:40px;height:auto;padding:3px 8px}
 PH #phControls .ph-wide{min-height:40px}
 PH .ph-lumi{grid-area:lumi;align-self:stretch;min-height:0;max-height:46px;overflow-y:auto;margin:0;padding:4px 8px;gap:8px}
 PH .ph-lumi b{display:none}
 PH .ph-lumi{align-items:center}
 PH .ph-lumi :is(img,canvas){flex:0 0 auto;width:38px;height:36px;contain:size;object-fit:contain}
 PH .ph-lumi #phLumi{font-size:.74rem;line-height:1.3}
 PH .ph-side-actions{grid-area:act;margin:0;padding:4px 8px;display:flex;gap:5px}
 PH .ph-side-actions button{flex:1 1 0;min-height:40px;padding:3px 6px;font-size:.72rem;line-height:1.15}
/* Pair role hand-over: the picture is only a blank placeholder there. */
 html body #main #scene.role-blocked:not(.scene-focus) .scene-stage{display:none}
 /* Royal dispatch: the three letters side by side over the whole screen. */
 html body dialog#esDispatchDialog[open]{position:fixed;inset:0;width:100dvw;height:100dvh;max-width:none;max-height:none;margin:0;border:0;border-radius:0;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;gap:8px;
  padding:max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
 html body #esDispatchDialog[open] .es-dialog-head{flex:0 0 auto;margin:0;align-items:center}
 html body #esDispatchDialog[open] #esDispatchTitle{font-size:1.15rem;margin:0}
 html body #esDispatchDialog[open] #esCloseDispatch{min-height:44px}
 html body #esDispatchDialog[open] #esDialogList{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;overflow:hidden;margin:0;align-items:stretch}
 html body #esDispatchDialog[open] .es-letter{margin:0;min-height:0;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:4px}
 html body #esDispatchDialog[open] .es-letter b{font-size:1.15rem;line-height:1.2}
 html body #esDispatchDialog[open] .es-letter span{font-size:1.02rem;line-height:1.3}
 html body #esDispatchDialog[open] .es-letter small{font-size:1rem;line-height:1.4;padding-top:6px}
}
@media (orientation:landscape) and (max-height:340px){
 ES #esOpenedLetter:not([hidden]){grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);padding:6px 8px;gap:3px 10px}
 ES #esOpenedLetter>h2{font-size:.98rem}
 ES #esOpenedLetter>p{font-size:.8rem;line-height:1.3}
 ES>.es-task:has(button:not([hidden])) #esStageTask{display:none}
 ES>.es-task button{max-width:none;flex:1 1 auto}
 html body #esDispatchDialog[open] .es-letter b{font-size:1rem}
 html body #esDispatchDialog[open] .es-letter span{font-size:.9rem}
 html body #esDispatchDialog[open] .es-letter small{font-size:.86rem}
 IS:not([hidden]){grid-template-rows:minmax(0,auto) minmax(0,auto) auto minmax(0,1fr) auto;grid-template-areas:"pic pic task" "pic pic evid" "pic pic mhint" "pic pic inv" "tip access inv"}
 MX #mxSide .mx-targets>p{display:none}
 MX #mxControl p{font-size:.72rem;margin:0 0 4px}
 IS .investigation .north .lumi-portrait{width:clamp(44px,18vh,60px)}
 IS .investigation{grid-template-rows:minmax(0,auto) minmax(0,1fr) auto auto}
 IS .investigation #caseProgress,MX #mxSide #mxProgress{display:none}
}
"""
import re
CSS=CSS.replace("FB:has",F+" body:has")
CSS=re.sub(r"(?<![A-Za-z#.\-])IS(?=[ :>\[])",lambda m:IS,CSS)
CSS=re.sub(r"(?<![A-Za-z#.\-])ES(?=[ :>\[])",lambda m:ES,CSS)
CSS=re.sub(r"(?<![A-Za-z#.\-])PH(?=[ :>\[])",lambda m:PH,CSS)
CSS=re.sub(r"(?<![A-Za-z#.\-])MX(?=[ :>\[])",lambda m:MX,CSS)
CSS=re.sub(r"(?<![A-Za-z#.\-])P(?=[ :>\[])",lambda m:P,CSS)
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'play landscape css')
