# 15. 12. 2026: Mexico "Prepare the pinata" on landscape phones. The picture takes the whole left
# column; the step and its clue move to the right column above the choices; the general sentence
# ("Choose the right supply for each of three steps") is left to LUMI, who already says it.
M=('html:not(.scene-focus-active,.mx-focus-active,.es-focus-active,.ph-focus-active) body #main '
   '#scene#scene#scene#scene.mx-view[data-stage=prepare]:not(.mx-focus,[hidden])')
CSS='''@media (orientation:landscape) and (max-height:500px){
 M{grid-template-rows:auto auto minmax(0,1fr) minmax(48px,auto);grid-template-areas:"pic head" "pic prep" "pic ctrl" "pic side"}
 M #mxSceneStage{grid-area:pic;align-self:center}
 M #mxSceneStage #mxScene{width:max(160px,min(100%,calc((100dvh - 64px) * 16 / 9)))}
 M .mx-prep-top{grid-area:prep;align-self:start;overflow:visible;padding:4px 8px;display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px}
 M .mx-prep-top [data-mx=prepareTask]{display:none}
 M .mx-prep-top #mxPrepCount{font-size:.76rem;white-space:nowrap}
 M .mx-prep-top #mxPrepClue{font-size:.76rem;line-height:1.3;margin:0;flex:1 1 12em}
 M #mxSide{max-height:none;grid-template-columns:auto minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto;grid-template-areas:"lumi hint btns"}
 M #mxSide>:not(.mx-lumi,#mxLandscapeHint,.mx-side-buttons){display:none}
 M #mxSide:not(:has(#mxLandscapeHint>*)){grid-template-columns:auto minmax(0,1fr);grid-template-areas:"lumi btns"}
 M #mxSide .mx-lumi{grid-area:lumi;width:46px;min-width:0;padding:0 0 0 6px;overflow:visible;align-self:center}
 M #mxSide .mx-lumi>div{display:none}
 M #mxSide .mx-lumi :is(img,canvas){width:40px;height:40px;margin:0}
}
@media (orientation:landscape) and (max-height:340px){
 M #mxSide:not(:has(#mxLandscapeHint>*)){grid-template-columns:auto minmax(0,1fr);grid-template-areas:"lumi btns"}
 M #mxSide :is(#mxLandscapeHint,.mx-side-buttons) button{min-height:36px;font-size:.68rem;padding:2px 4px}
 M #mxPrepChoices button{min-height:32px;padding:2px 6px}
 M .mx-prep-top{padding:2px 8px}
}
'''.replace('M ',M+' ').replace(' M{',' '+M+'{')
# Search stage: LUMI sits at the start of the button row; the buttons start after the avatar.
S=('html:not(.scene-focus-active,.mx-focus-active,.es-focus-active,.ph-focus-active) body #main '
   '#scene#scene#scene#scene.mx-view[data-stage=search]:not(.mx-focus,[hidden])')
CSS+='''@media (orientation:landscape) and (max-height:500px){
 S #mxSide .mx-lumi{justify-self:start;width:46px;padding:0 0 0 4px}
 S #mxSide .mx-lumi b{display:none}
 S #mxSide .mx-side-buttons{margin-inline-start:50px}
}
'''.replace('S #',S+' #')
# All Mexico stages on landscape phones: no 1-5 step list, the search list gets the room.
A=('html:not(.scene-focus-active,.mx-focus-active,.es-focus-active,.ph-focus-active) body #main '
   '#scene#scene#scene#scene.mx-view:not(.mx-focus,[hidden])')
CSS+='''@media (orientation:landscape) and (max-height:500px){
 A #mxSide #mxProgress{display:none}
}
'''.replace('A #',A+' #')
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'mexico prepare layout')
