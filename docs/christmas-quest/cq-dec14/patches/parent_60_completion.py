# Landscape phones: chapter completion moments fill the screen without page scrolling.
# - Chapter bridge ("Chapter complete", every destination): keepsake left, story and actions right,
#   the atlas route stays behind as the background (map and route share one box, so they stay aligned).
# - Grand finale: title and actions on one line, map + totals + reflection left, eight keepsakes right.
# - Mexico reveal: the scene picture left, the reward card right (like the Iceland reward dialog).
CSS=r"""
@media (orientation:landscape) and (max-height:500px){
 html body:has(#finale:not([hidden])){height:100vh;height:100dvh;overflow:hidden;display:flex;flex-direction:column}
 html body:has(#finale:not([hidden]))>footer,html body:has(#finale:not([hidden]))>main>.statusbar{display:none}
 html body:has(#finale:not([hidden]))>main{flex:1 1 auto;min-height:0;padding-top:6px;padding-bottom:max(6px,env(safe-area-inset-bottom))}
 html body #finale:not([hidden]){height:100%;min-height:0;overflow:hidden}
 /* Chapter bridge */
 html body #finale #cqChapterBridge:not([hidden]){height:100%;min-height:0}
 html body #cqChapterBridge .final-content{width:100%;max-width:none;height:100%;box-sizing:border-box;padding:10px 18px;display:grid;
  grid-template-columns:clamp(100px,25%,190px) minmax(0,1fr);grid-auto-rows:auto;align-content:center;column-gap:18px;row-gap:5px;text-align:left}
 html body #cqChapterBridge .final-content>*{grid-column:2;min-width:0;margin:0}
 html body #cqChapterBridge #bridgeArtifact{grid-column:1;grid-row:1/span 6;align-self:center;justify-self:center;width:100%;height:auto;max-height:min(150px,calc(100dvh - 120px));object-fit:contain;margin:0}
 html body #cqChapterBridge .final-content .eyebrow{font-size:.66rem}
 html body #cqChapterBridge .final-content h1{font-size:1.35rem;line-height:1.15}
 html body #cqChapterBridge #bridgeText{font-size:.84rem;line-height:1.38}
 html body #cqChapterBridge #bridgePending{font-size:.76rem}
 html body #cqChapterBridge #skipFinal{justify-self:start;min-height:40px}
 html body #cqChapterBridge .final-content .actions{display:flex;flex-wrap:nowrap;gap:8px;justify-content:flex-start;margin-top:4px}
 html body #cqChapterBridge .final-content .actions button{flex:1 1 0;min-width:0;min-height:44px;padding:4px 8px;font-size:.8rem;line-height:1.15;white-space:normal}
 html body #cqChapterBridge .final-content .actions button[hidden]{display:none}
 /* Grand finale */
 html body #finale #grandFinale:not([hidden]){height:100%;min-height:0;box-sizing:border-box;overflow:hidden;display:grid;
  grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);grid-template-rows:auto minmax(0,1fr) auto;
  grid-template-areas:"head head" "stage gallery" "refl gallery";gap:6px 10px;padding:6px 10px}
 html body #grandFinale>*{min-width:0;min-height:0;margin:0}
 html body #grandFinale .grand-heading{grid-area:head;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;column-gap:12px;row-gap:0;text-align:left}
 html body #grandFinale .grand-kicker,html body #grandFinale .grand-heading>p{display:none}
 html body #grandFinale .grand-heading h1{grid-column:1;font-size:1.12rem;line-height:1.15;margin:0;white-space:nowrap}
 html body #grandFinale .grand-actions{grid-column:2;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:0}
 html body #grandFinale .grand-actions button{min-height:40px;padding:3px 5px;font-size:.7rem;line-height:1.1;white-space:normal;overflow-wrap:normal;word-break:normal;hyphens:auto}
 html body #grandFinale .grand-actions button[hidden]{display:none}
 html body #grandFinale .grand-stage{grid-area:stage;display:flex;flex-direction:column;gap:5px;justify-content:flex-start}
 html body #grandFinale .grand-map{width:min(100%,calc((100dvh - 210px) * 1000 / 403));align-self:center;flex:0 0 auto;margin:0}
 html body #grandFinale #grandRouteLabel{font-size:.62rem;padding:2px 6px}
 html body #grandFinale .grand-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:0}
 html body #grandFinale .grand-metrics>div{padding:3px 6px;min-height:0}
 html body #grandFinale .grand-metrics strong{font-size:.9rem;line-height:1.1}
 html body #grandFinale .grand-metrics span{font-size:.64rem;line-height:1.1}
 html body #grandFinale .grand-metrics .grand-seal{display:none}
 html body #grandFinale .grand-reflection{grid-area:refl;display:flex;flex-wrap:nowrap;align-items:flex-end;gap:6px;padding:4px 0 0;margin:0}
 html body #grandFinale .grand-reflection>div{min-width:0}
 html body #grandFinale .grand-reflection .eyebrow{font-size:.56rem;line-height:1.2}
 html body #grandFinale .grand-reflection h2{font-size:.86rem;line-height:1.15;margin:1px 0}
 html body #grandFinale .grand-reflection p{font-size:.7rem;line-height:1.3;margin:0}
 html body #grandFinale .grand-band{flex:0 0 auto;font-size:.62rem;padding:2px 6px}
 html body #grandFinale .grand-gallery{grid-area:gallery;display:flex;flex-direction:column;gap:3px}
 html body #grandFinale .grand-gallery h2{font-size:.86rem;line-height:1.15;margin:0}
 html body #grandFinale .grand-gallery>p{display:none}
 html body #grandFinale #grandArtifacts{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:5px;margin:0;padding:0}
 html body #grandFinale #grandArtifacts li{min-width:0;min-height:0}
 html body #grandFinale .grand-artifact{width:100%;height:100%;min-height:0;box-sizing:border-box;padding:3px 3px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;overflow:hidden}
 html body #grandFinale .grand-artifact .grand-num{font-size:.52rem;line-height:1.1;align-self:flex-start}
 html body #grandFinale .grand-artifact img{flex:1 1 auto;min-height:0;height:auto;max-height:52px;width:auto;max-width:100%;object-fit:contain;margin:0}
 html body #grandFinale .grand-artifact b{font-size:.68rem;line-height:1.1;overflow-wrap:normal;word-break:normal;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 html body #grandFinale .grand-artifact small{font-size:.58rem;line-height:1.1;text-align:center}
 /* Mexico reveal */
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]):not([hidden]){position:fixed;inset:0;z-index:40;margin:0;background:var(--bg,#0d2529);display:grid;
  grid-template-columns:minmax(0,1fr) clamp(230px,40vw,330px);grid-template-rows:minmax(0,1fr);gap:12px;
  padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left))}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) .mx-head,html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxSide{display:none}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) :is(.mx-grid,.mx-main){display:contents}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxSceneStage{grid-column:1;grid-row:1;min-height:0;height:100%;container-type:size;display:grid;place-items:center}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxScene{width:min(100%,calc(100cqh * 16 / 9));max-height:none;margin:auto}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxControl{grid-column:2;grid-row:1;min-height:0;margin:0;overflow-y:auto;display:flex;flex-direction:column;justify-content:center;padding:10px 12px}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxReward{grid-template-columns:minmax(0,1fr) 64px;gap:6px 10px}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxReward h2{font-size:1.1rem;line-height:1.2}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxReward p{font-size:.82rem;line-height:1.38}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxReward p.mx-small{font-size:.7rem}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxReward>img{width:64px;height:auto}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxClaim{min-height:44px}
}
@media (orientation:landscape) and (max-height:340px){
 html body #cqChapterBridge .final-content{padding:6px 12px;row-gap:3px}
 html body #cqChapterBridge .final-content h1{font-size:1.15rem}
 html body #cqChapterBridge #bridgeText{font-size:.76rem;line-height:1.32}
 html body #cqChapterBridge .final-content .actions button{min-height:40px;font-size:.74rem}
 html body #grandFinale .grand-reflection p{display:none}
 html body #grandFinale .grand-artifact small{display:none}
 html body #grandFinale .grand-artifact b{font-size:.62rem}
 html body #grandFinale .grand-reflection .eyebrow{display:none}
 html body #grandFinale .grand-map{width:min(100%,calc((100dvh - 170px) * 1000 / 403))}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxReward p{font-size:.74rem;line-height:1.3}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]){grid-template-columns:minmax(0,1fr) clamp(230px,47vw,330px)}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxReward :is(.eyebrow,p.mx-small){display:none}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxReward{grid-template-columns:minmax(0,1fr) 48px}
 html:root body #scene.mx-view:is([data-stage=reveal],[data-stage=complete]) #mxReward>img{width:48px}
 html body #grandFinale .grand-actions button{font-size:.64rem}
}
"""
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'completion landscape css')
