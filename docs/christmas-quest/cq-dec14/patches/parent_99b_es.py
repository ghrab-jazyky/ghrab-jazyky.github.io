# 16. 12. 2026 (classroom feedback): Spain on landscape phones. The map and the door pictures fill
# the left column under the task line; LUMI joins the button row (her line repeats the task), and
# on touch screens the list alternative for choosing addresses goes, as the other alternative
# controls did on 15 Dec.
E=('html:not(.scene-focus-active,.mx-focus-active,.es-focus-active,.ph-focus-active) body #main '
   '#scene#scene#scene#scene.es-view:not(.es-focus,.mx-focus,[hidden]):not(:has(#esOpenedLetter:not([hidden])))')
CSS='''@media (orientation:landscape) and (max-height:500px){
 E{grid-template-columns:minmax(0,1fr) clamp(250px,40vw,330px);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"task head" "pic ctrl" "pic act"}
 E #esMapSlot #esMap{width:max(160px,min(100%,calc((100dvh - 112px) * 16 / 9)))}
 E .es-side .es-lumi{grid-area:act;justify-self:start;align-self:center;width:44px;max-height:none;padding:0;border:0;background:none;overflow:visible;z-index:1}
 E .es-side #esLumi{display:none}
 E .es-side .es-side-actions{margin-inline-start:50px}
}
@media (any-pointer:coarse),(orientation:landscape) and (max-height:500px){
 #esControls .es-address-list{display:none!important}
}
'''
import re
CSS=re.sub(r'(?<![A-Za-z#.\\-])E(?=[ :{])',lambda m:E,CSS)
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'spain phone layout')
