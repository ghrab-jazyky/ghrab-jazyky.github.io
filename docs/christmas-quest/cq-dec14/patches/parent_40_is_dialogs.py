# Iceland on landscape phones: the sample, inspection (frost/sled) and reward dialogs fill the screen
# in two columns (visual left at full height, text and actions right) so nothing needs scrolling.
CSS=r"""
@media (orientation:landscape) and (max-height:500px){
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open]{position:fixed;inset:0;width:100vw;width:100dvw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;border:0;border-radius:0;overflow:hidden;
  display:grid;grid-template-columns:minmax(0,1fr) clamp(200px,34vw,300px);column-gap:12px;row-gap:6px;align-content:stretch;text-align:left;
  padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left))}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open]>*{grid-column:2;min-width:0;margin:0}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open] .detail-head{align-items:flex-start;gap:8px}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open] .detail-head h2{font-size:1.15rem;line-height:1.2;overflow-wrap:anywhere}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open] .detail-head .eyebrow{font-size:.66rem}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open] .detail-head button{min-height:44px;padding:6px 10px}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open]>p,html :is(#sampleDialog,#detailDialog,#rewardDialog)[open] #rewardText{font-size:.8rem;line-height:1.35}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open] :is(#dialNote,#trackSampleClue){padding:5px 8px}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open] :is(.actions,.sample-actions,.manip-actions){display:grid;grid-template-columns:1fr;gap:6px;margin:0}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open] :is(.actions,.sample-actions,.manip-actions) button{width:100%;min-height:44px;white-space:normal}
 /* Examine sample */
 html #sampleDialog[open]{grid-template-rows:auto auto minmax(0,1fr) auto}
 html #sampleDialog[open] .detail-head{grid-row:1}
 html #sampleDialog[open]>p[data-t]{grid-row:2}
 html #sampleDialog[open] #trackSampleClue{grid-row:3;align-self:start;max-height:100%;overflow-y:auto}
 html #sampleDialog[open] .sample-actions{grid-row:4}
 html #sampleDialog[open] #sampleImage{grid-column:1;grid-row:1/-1;width:100%;height:100%;max-width:none;max-height:none;min-height:0;object-fit:contain;margin:0}
 /* Frozen window and hidden symbol */
 html #detailDialog[open]{grid-template-rows:auto minmax(0,1fr) auto auto auto}
 html #detailDialog[open] .detail-head{grid-row:1}
 html #detailDialog[open] #detailInstruction{grid-row:2;align-self:start;max-height:100%;overflow-y:auto}
 html #detailDialog[open] #dialNote{grid-row:3}
 html #detailDialog[open] :is(#frostGame,#sledGame):not([hidden]){display:contents}
 html #detailDialog[open] :is(.manip-actions,.detail-meter){grid-column:2;grid-row:4;margin:0}
 html #detailDialog[open] .detail-actions{grid-row:5}
 html #detailDialog[open] :is(.sled-detail,.frost-window){grid-column:1;grid-row:1/-1;align-self:center;justify-self:center;min-height:0;margin:0}
 html #detailDialog[open] .sled-detail{width:100%;height:100%;container-type:size}
 html #detailDialog[open] .sled-detail .dial-assembly{width:min(64cqh,56cqw)}
 html #detailDialog[open] .frost-window{height:auto;width:auto;max-width:100%;max-height:100%;aspect-ratio:720/440;block-size:min(100%,calc((100vw - 290px) * 440 / 720))}
 /* Mystery solved */
 html #rewardDialog[open]{grid-template-rows:auto minmax(0,1fr) auto auto}
 html #rewardDialog[open] .detail-head{grid-row:1}
 html #rewardDialog[open] #rewardText{grid-row:2;align-self:start;max-height:100%;overflow-y:auto}
 html #rewardDialog[open] .reward-stamp{grid-row:3;justify-content:flex-start}
 html #rewardDialog[open] .reward-stamp img{width:44px}
 html #rewardDialog[open]>.actions{grid-row:4}
 html #rewardDialog[open] :is(.reward-art,.peeper-reveal){grid-column:1;grid-row:1/-1;height:100%;min-height:0;margin:0}
 html #rewardDialog[open].is-collected .reward-art{display:none}
 html #rewardDialog[open] .peeper-reveal img{width:100%;height:100%;max-height:none;aspect-ratio:auto;object-fit:cover;object-position:50% 40%}
 /* C1-C2 bonus question: collapsed under the picture; opened, it takes the picture's place */
 html #rewardDialog[open]:has(#bonusDeduction:not([hidden])) .peeper-reveal{grid-row:1/4}
 html #rewardDialog[open] #bonusDeduction:not([hidden]){display:block;grid-column:1;grid-row:4;align-self:end;font-size:.76rem;line-height:1.3}
 html #rewardDialog[open]:has(#bonusDeduction[open]) .peeper-reveal{display:none}
 html #rewardDialog[open] #bonusDeduction[open]{grid-row:1/-1;align-self:center;max-height:100%;overflow-y:auto}
 html #rewardDialog[open] #bonusDeduction p{margin:6px 0}
 html #rewardDialog[open] #bonusDeduction button{display:inline-flex;align-items:center;justify-content:center;vertical-align:top;width:calc((100% - 12px) / 3);min-height:44px;margin:0 6px 0 0;padding:4px 6px;font-size:.74rem;line-height:1.15;white-space:normal;overflow-wrap:anywhere}
 html #rewardDialog[open] #bonusDeduction #bonusRibbon{margin-right:0}
}
@media (orientation:landscape) and (max-height:340px){
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open] .detail-head .eyebrow{display:none}
 html :is(#sampleDialog,#detailDialog,#rewardDialog)[open]>p,html #rewardDialog[open] #rewardText{font-size:.74rem;line-height:1.3}
 /* After the ribbon is off, the note and the status line say what to do; the general instruction gives way. */
 html #detailDialog[open]:has(#ribbonAction[hidden]) #detailInstruction{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 html #detailDialog[open] .manip-actions output{font-size:.74rem;line-height:1.25}
 html #rewardDialog[open]{grid-template-columns:minmax(0,1fr) clamp(220px,41vw,300px);row-gap:4px;padding-top:max(5px,env(safe-area-inset-top));padding-bottom:max(5px,env(safe-area-inset-bottom))}
 html #rewardDialog[open] #rewardText{font-size:.71rem;line-height:1.25}
 html #rewardDialog[open] .reward-stamp img{width:32px}
 html #rewardDialog[open] .reward-stamp span{font-size:.8rem}
 html #sampleDialog[open]{grid-template-columns:minmax(0,1fr) clamp(220px,41vw,300px)}
}
"""
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'IS dialogs css')
