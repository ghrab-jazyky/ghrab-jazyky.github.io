# 15. 12. 2026 (classroom feedback): Iceland on landscape phones. The step list 01-05 and the
# investigation notes leave the right column (the task line and the evidence panels already say what
# matters), LUMI is smaller, the zoom tip and Alternative controls move to the right column, so the
# picture gets the whole left column above the task line. The snow samples get the room the notes had.
I=('html:not(.scene-focus-active,.mx-focus-active,.es-focus-active,.ph-focus-active) body #main '
   '#scene#scene#scene#scene:not(.scene-focus,.role-blocked,.mx-view,.es-view,.ph-view,[hidden]):has(>.scene-grid)')
CSS='''@media (orientation:landscape) and (max-height:500px){
 I{grid-template-columns:minmax(0,1fr) 0 clamp(210px,36vw,300px);grid-template-rows:minmax(0,auto) auto minmax(0,1fr) auto auto;
  grid-template-areas:"pic pic evid" "pic pic mhint" "pic pic inv" "pic pic tip" "task task access"}
 I:has(#trailEvidence:not([hidden])){grid-template-columns:minmax(0,1fr) 0 clamp(230px,44vw,340px)}
 I:has(.hideout-evidence:not([hidden])){grid-template-rows:auto auto auto minmax(0,1fr) auto;grid-template-areas:"pic pic task" "pic pic evid" "pic pic mhint" "pic pic inv" "pic pic access"}
 I:has(.hideout-evidence:not([hidden])) #isCameraTip{display:none}
 I .investigation #caseProgress,I .investigation #caseNotes{display:none!important}
 I .investigation .north{padding:4px 8px;gap:8px}
 I .investigation .north .lumi-portrait{width:44px;flex:0 0 44px}
 I .investigation .north{min-height:52px}
 I .investigation #lumiText{font-size:.72rem;line-height:1.3}
 I .field-task #trackEvidenceClue{font-size:.74rem;line-height:1.3;font-weight:inherit}
 I #trailEvidence .trail-marker{max-height:none}
 I #isCameraTip{font-size:.62rem;line-height:1.2;align-self:end}
 I #accessAreas{align-self:stretch}
}
@media (orientation:landscape) and (max-height:340px){
 I:has(.hideout-evidence:not([hidden])) .field-task :is(#fieldTask,.is-task-copy,#fieldStep){font-size:.66rem;line-height:1.25}
 I:has(.hideout-evidence:not([hidden])) .field-task .hideout-evidence>*{padding:2px 5px}
 I:has(.hideout-evidence:not([hidden])) .field-task .hideout-evidence :is(small,span){font-size:.6rem;line-height:1.15}
 I:has(.hideout-evidence:not([hidden])) .field-task .hideout-evidence :is(b,strong){font-size:.72rem}
 I:has(.hideout-evidence:not([hidden])) .investigation .north{display:none}
}
'''
import re
CSS=re.sub(r'(?<![A-Za-z#.\-])I(?=[ :{])',lambda m:I,CSS)
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'iceland phone layout')
