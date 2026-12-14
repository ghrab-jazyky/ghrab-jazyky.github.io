import os
# Small landscape phones (e.g. 568x320): one-row header so the scene and the Travel button stay above the fold.
CSS=r"""
@media (orientation:landscape) and (max-height:500px) and (max-width:680px){
 html header.top{flex-wrap:nowrap;align-items:center;gap:6px;padding:3px max(8px,env(safe-area-inset-right)) 3px max(8px,env(safe-area-inset-left))}
 html header.top .brand{width:auto;flex:0 1 auto;min-width:0;gap:6px}
 html header.top .brand small{display:none}
 html header.top .brand strong{font-size:.74rem;white-space:nowrap}
 html header.top .brand-icon img{width:28px}
 html header.top nav{width:auto;flex:1 1 auto;min-width:0;display:flex;flex-wrap:nowrap;justify-content:flex-end;gap:2px;margin:0}
 html header.top nav button{min-height:44px;min-width:44px;padding:4px 7px;font-size:.78rem;white-space:nowrap}
 html header.top .top-tools{display:flex;flex:0 0 auto;align-items:center;gap:4px;width:auto;margin:0}
 html header.top .variant{position:static;font-size:.68rem;padding:5px}
 html header.top #fullscreenToggle{width:auto;min-height:44px;padding:4px 8px;font-size:.76rem}
 html #atlas .atlas-grid{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:10px}
 html #atlas .page-head{margin:4px 0 8px}
 html #atlas .page-head h1{font-size:1.25rem}
 html #atlas .page-head p{display:none}
}
"""
FIT=r"""
/* Iceland default landscape view: size the scene from the real space below the title and task (about 190 px),
   so the whole picture is visible before expanding. Very low phones keep the full column width (scrolling). */
@media (orientation:landscape) and (max-height:560px){html:not(.is-fullscreen) #scene:not(.scene-focus,.role-blocked) .scene-grid #sceneFrame{width:min(100%,calc((100dvh - 190px) * 16 / 9))}}
@media (orientation:landscape) and (max-height:340px){html:not(.is-fullscreen) #scene:not(.scene-focus,.role-blocked) .scene-grid #sceneFrame{width:100%}}
"""
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n"+FIT.strip()+"\n</style><style id=\"cqSessionCss\">",'header css')
