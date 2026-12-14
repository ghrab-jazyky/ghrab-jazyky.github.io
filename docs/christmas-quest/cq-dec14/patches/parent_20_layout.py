import os
# Landscape-phone layout: Spain scene priority, Iceland auto-focus without hiding native fullscreen.
ES_CSS = r"""
/* Landscape phones: the map owns the full height on the left; title, task and controls scroll in a slim column. */
@media (orientation:landscape) and (max-height:560px) and (max-width:1000px){
 .es-focus-active #scene.es-view:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) clamp(184px,31vw,272px);grid-auto-rows:min-content;align-content:start;gap:6px 8px;height:100dvh;overflow-y:auto;overscroll-behavior:contain;
  padding:max(5px,env(safe-area-inset-top)) max(6px,env(safe-area-inset-right)) max(5px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left))}
 .es-focus-active #scene.es-view .es-grid,.es-focus-active #scene.es-view .es-main{display:contents}
 .es-focus-active #scene.es-view .es-map-slot{grid-column:1;grid-row:1/span 30;position:sticky;top:0;align-self:start;height:calc(100dvh - max(10px,env(safe-area-inset-top) + env(safe-area-inset-bottom)));min-height:0;min-width:0;container-type:size;display:grid;place-items:center;overflow:hidden}
 .es-focus-active #scene.es-view .es-map-slot .es-map{width:min(100cqw,177.777777cqh);height:auto;aspect-ratio:1000/560;max-height:100cqh;margin:0}
 .es-focus-active #scene.es-view .es-map-slot .es-map:has(#esOpenedLetter:not([hidden])){aspect-ratio:auto;height:100cqh;width:100cqw;overflow-y:auto;overscroll-behavior:contain}
 .es-focus-active #scene#scene.es-view :is(.es-head,.es-current-task,#esPrivate,#esControls,.es-side){grid-column:2;min-width:0;margin:0;align-self:start}
 .es-focus-active #scene#scene.es-view .es-head{grid-row:1}
 .es-focus-active #scene#scene.es-view .es-current-task{grid-row:2}
 .es-focus-active #scene#scene.es-view #esPrivate{grid-row:3}
 .es-focus-active #scene#scene.es-view #esControls{grid-row:4}
 .es-focus-active #scene#scene.es-view .es-side{grid-row:5}
 .es-focus-active #scene.es-view .es-head{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;padding:0}
 .es-focus-active #scene.es-view .es-head>div:first-child{flex:1 1 100%;min-width:0}
 .es-focus-active #scene.es-view .es-head .eyebrow{display:none}
 .es-focus-active #scene#scene.es-view .es-head{position:sticky;top:0;z-index:3;background:#0d2629;padding-bottom:4px}
 .es-focus-active #scene.es-view .es-head h1{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0}
 .es-focus-active #scene.es-view .es-head>div:first-child{display:contents}
 .es-focus-active #scene.es-view #esDetourOptions{display:grid;grid-template-columns:1fr;gap:6px}
 .es-focus-active #scene.es-view #esDetourOptions>*{min-width:0;width:100%;overflow-wrap:break-word;word-break:normal;hyphens:auto}
 .es-focus-active #scene.es-view .es-top{display:flex;flex-wrap:nowrap;align-items:stretch;gap:4px;width:100%}
 .es-focus-active #scene.es-view .es-top>.tag{flex:1 1 0;min-width:0;min-height:44px;display:flex;align-items:center;font-size:.72rem;line-height:1.2;overflow-wrap:anywhere}
 .es-focus-active #scene.es-view .es-top>button{flex:0 0 auto;min-height:44px;min-width:44px}
 .es-focus-active #scene.es-view .es-current-task{display:grid;gap:5px;padding:6px 8px;font-size:.8rem;line-height:1.3}
 .es-focus-active #scene.es-view .es-current-task p{margin:0;overflow-wrap:anywhere}
 .es-focus-active #scene.es-view .es-current-task button{min-height:44px;width:100%;white-space:normal}
 .es-focus-active #scene.es-view :is(#esControls,.es-side){padding:7px 8px}
 .es-focus-active #scene.es-view .es-side .es-lumi img{width:40px;height:auto}
 .es-focus-active #scene.es-view .es-buttons{display:grid;grid-template-columns:1fr;gap:5px}
 .es-focus-active #scene.es-view .es-buttons button,.es-focus-active #scene.es-view .es-side-actions button{min-height:44px;white-space:normal}
 .es-focus-active #scene.es-view #esFocus{min-width:44px;min-height:44px}
}
@media (orientation:landscape) and (max-height:560px) and (max-width:1000px){
 /* Without scene view (e.g. native full screen): keep two columns and size the map by the remaining height. */
 html:not(.es-focus-active) #scene.es-view .es-head{margin-bottom:4px}
 html:not(.es-focus-active) #scene.es-view .es-head .eyebrow{display:none}
 html:not(.es-focus-active) #scene.es-view .es-head h1{font-size:1.1rem;margin:0}
 html:not(.es-focus-active) #scene.es-view .es-current-task{margin-bottom:6px;padding:5px 8px;font-size:.82rem}
 html:not(.es-focus-active) #scene.es-view .es-grid{display:grid;grid-template-columns:minmax(0,1fr) clamp(184px,31vw,272px);gap:8px;align-items:start}
 html:not(.es-focus-active) #scene.es-view .es-main{display:contents}
 html:not(.es-focus-active) #scene.es-view .es-map-slot{grid-column:1;grid-row:1/span 20;min-width:0}
 html:not(.es-focus-active) #scene.es-view .es-map-slot .es-map:not(:has(#esOpenedLetter:not([hidden]))){width:min(100%,calc((100dvh - 172px) * 1000 / 560));height:auto;aspect-ratio:1000/560;max-height:none;margin-inline:auto}
 html:not(.es-focus-active) #scene#scene.es-view :is(#esPrivate,#esControls,.es-side){grid-column:2;grid-row:auto;min-width:0;margin:0}
}
@media (orientation:landscape) and (max-height:340px){html:not(.es-focus-active) #scene.es-view .es-map-slot .es-map:not(:has(#esOpenedLetter:not([hidden]))){width:100%}}
"""
def patch(s,once):
    tail="border-left:3px solid #9c752f}\n</style><style id=\"cq-mission-css-ph\" media=\"not all\">"
    s=once(s,tail,"border-left:3px solid #9c752f}\n"+ES_CSS.strip()+"\n</style><style id=\"cq-mission-css-ph\" media=\"not all\">",'ES css')
    # Spain: scene view stays on request (Expand scene), like the approved Iceland and Mexico views; no automatic switch.
    s=once(s,"function enter(){entered=true;paused=false;resetRole();refresh()}",
      "function enter(){entered=true;paused=false;resetRole();refresh()}",'ES auto focus')
    # Iceland: no automatic scene view. The approved landscape view keeps the camera tip, steps and hint visible;
    # the enlarged scene view (from 1eda4b5) stays one tap away via Expand scene.
    s=once(s," if(matchMedia('(orientation:landscape) and (max-height:560px) and (pointer:coarse)').matches&&!roleNeeded()&&['frost','sled','hideout'].includes(chapter()))enterSceneFocus();",
      " /* Scene view on request only: the approved landscape grid shows the camera tip, steps and hint. */",'IS auto focus')
    return s

_layout_patch=patch
def patch(s,once):
    s=_layout_patch(s,once)
    # Mexico: no automatic scene view; the approved landscape view keeps steps and hint visible (enlarged scene view on request).
    s=once(s,"if(!focused&&!pair()&&stage()==='search'&&matchMedia('(orientation:landscape) and (max-height:560px) and (pointer:coarse)').matches)focus(true);",
             "/* Scene view stays one tap away (Expand scene): the default landscape view keeps the five steps and the hint visible. */",'MX auto focus')
    return s
