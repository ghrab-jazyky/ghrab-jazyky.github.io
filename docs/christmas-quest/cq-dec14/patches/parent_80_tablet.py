# 15. 12. 2026: tablets held landscape (touch, taller than 500 px, up to 1400 px wide).
# Iceland, Mexico, Spain and the Philippines: the 16:9 picture is limited by width, so the side
# column is narrower and the page margins smaller; the picture gets the space. Full screen and the
# focus views keep their own rules. (The phone fit-to-screen layout does not suit tablet heights.)
TABLET='(orientation:landscape) and (pointer:coarse) and (min-height:501px) and (max-width:1400px)'
H='html:not(.is-fullscreen,.scene-focus-active,.mx-focus-active,.es-focus-active,.ph-focus-active)'
CSS='@media '+TABLET+'''{
 H body main#main:has(>#missionMount>#scene:is(.mx-view,.es-view,.ph-view):not([hidden])),H body main#main:has(>#missionMount>#scene:not([hidden])>.scene-grid){padding-inline:14px}
 H #scene#scene:not(.scene-focus,.picture-only)>.scene-grid{grid-template-columns:minmax(0,1fr) 272px;gap:12px}
 H #scene#scene.mx-view:not(.mx-focus,.mx-picture) .mx-grid{grid-template-columns:minmax(0,1fr) 262px}
 H #scene#scene.es-view:not(.es-focus) .es-grid{grid-template-columns:minmax(0,1fr) 262px}
 H #scene#scene.ph-view:not(.ph-focus) .ph-grid{grid-template-columns:minmax(0,1fr) 284px}
}
'''.replace('H ',H+' ')
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'tablet scene layout')
