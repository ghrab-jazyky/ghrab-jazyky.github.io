# Traveller's passport on landscape phones: the whole view fits below the top bar without page
# scrolling. Artifact page (picture left, story right) and stamp page sit side by side; the
# optional culture journal scrolls inside its own box only when the player opens it.
CSS=r"""
@media (orientation:landscape) and (max-height:500px){
 html body:has(#passport:not([hidden])){height:100vh;height:100dvh;overflow:hidden;display:flex;flex-direction:column}
 html body:has(#passport:not([hidden]))>footer,html body:has(#passport:not([hidden]))>main>.statusbar{display:none}
 html body:has(#passport:not([hidden]))>main{flex:1 1 auto;min-height:0;padding-bottom:max(6px,env(safe-area-inset-bottom))}
 html body #passport:not([hidden]){height:100%;min-height:0;display:flex;flex-direction:column;gap:6px;overflow:hidden}
 html body #passport>*{flex:0 0 auto;margin:0}
 html body #passport .page-head{display:flex;flex-wrap:nowrap;align-items:center;gap:10px;margin:4px 0 0}
 html body #passport:has(#passportChapters:not([hidden])) .page-head{display:contents}
 html body #passport:has(#passportChapters:not([hidden])) .page-head>div{display:none}
 html body #passport:has(#passportChapters:not([hidden])){display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto minmax(0,1fr) auto;align-items:center;row-gap:6px}
 html body #passport:has(#passportChapters:not([hidden])):has(#parolContinueSlot[hidden]){grid-template-rows:auto 0 minmax(0,1fr) auto;row-gap:3px}
 html body #passport:has(#passportChapters:not([hidden]))>#passportChapters{grid-column:1;grid-row:1;margin-top:4px}
 html body #passport:has(#passportChapters:not([hidden])) .page-head .tag{grid-column:2;grid-row:1;align-self:start;margin-top:4px}
 html body #passport:has(#passportChapters:not([hidden]))>:is(#parolContinueSlot,.book,.actions){grid-column:1/-1}
 html body #passport:has(#passportChapters:not([hidden]))>#parolContinueSlot{grid-row:2}
 html body #passport:has(#passportChapters:not([hidden]))>.book{grid-row:3;height:100%;align-self:stretch}
 html body #passport:has(#passportChapters:not([hidden]))>.actions{grid-row:4}
 html body #passport .page-head>div{display:flex;align-items:baseline;gap:10px;min-width:0;flex:1 1 auto}
 html body #passport .page-head .eyebrow{display:none}
 html body #passport .page-head h1{font-size:1.15rem;line-height:1.2;margin:0;white-space:nowrap}
 html body #passport .page-head p{font-size:.74rem;margin:0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 html body #passport .page-head .tag{flex:0 0 auto;font-size:.7rem;padding:3px 8px}
 html body #passport #passportChapters:not([hidden]){display:flex;flex-wrap:wrap;gap:4px 5px}
 html body #passport #passportChapters button{flex:0 0 auto;min-height:30px;padding:2px 9px;font-size:.72rem;line-height:1.1;white-space:nowrap}
 html body #passport .book{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:8px;padding:6px}
 html body #passport .book>.paper:first-child:has(#earned:not([hidden]))>:is(.eyebrow,h2){display:none}
 html body #passport .book>.paper{min-height:0;padding:8px 12px;overflow:hidden;display:flex;flex-direction:column}
 html body #passport .book>.paper>.eyebrow{font-size:.62rem;margin:0}
 html body #passport .book>.paper>h2{font-size:.95rem;line-height:1.2;margin:0 0 4px}
 html body #passport #earned:not([hidden]){flex:1 1 auto;min-height:0;display:grid;grid-template-columns:clamp(64px,19%,130px) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;column-gap:12px;row-gap:4px}
 html body #passport #earned>*{grid-column:2;min-width:0;margin:0}
 html body #passport #earned>#passportArtifact{grid-column:1;grid-row:1/-1;width:100%;height:100%;max-height:100%;object-fit:contain;align-self:center;margin:0}
 html body #passport #passportArtifactName{grid-row:1;font-size:.9rem}
 html body #passport #passportReveal{grid-row:2;font-size:.76rem;line-height:1.35;overflow-y:auto;min-height:0}
 html body #passport #cultureDetails{grid-row:3;padding-top:4px}
 html body #passport #cultureDetails summary{padding:8px 0;font-size:.8rem;line-height:1.25}
 html body #passport #earned:has(#cultureDetails[open]) #passportReveal{display:none}
 html body #passport #earned:has(#cultureDetails[open]){grid-template-rows:auto 0 minmax(0,1fr)}
 html body #passport #cultureDetails[open]{min-height:0;overflow-y:auto;overscroll-behavior:contain}
 html body #passport #cultureBody{font-size:.76rem;line-height:1.35}
 html body #passport #cultureBody :is(p,li){font-size:.76rem;line-height:1.4}
 html body #passport #cultureBody h3{font-size:.86rem;line-height:1.2;margin:0 0 2px}
 html body #passport #cultureBody img{max-width:72px;max-height:52px}
 html body #passport #earned:has(#cultureDetails[open]){grid-template-columns:minmax(0,1fr)}
 html body #passport #earned:has(#cultureDetails[open])>#passportArtifact{display:none}
 html body #passport #earned:has(#cultureDetails[open])>*{grid-column:1}
 html body #passport .book:has(#cultureDetails[open]){grid-template-columns:minmax(0,1fr)}
 html body #passport .book:has(#cultureDetails[open])>.stamp-page{display:none}
 html body #passport #emptyPass{font-size:.8rem;margin:0}
 html body #passport .stamp-page{align-items:center;justify-content:center;text-align:center;gap:2px}
 html body #passport .stamp-page>*{margin:0}
 html body #passport #stampArt:not([hidden]){display:flex;flex-direction:column;align-items:center;min-height:0;flex:0 1 auto}
 html body #passport #passportStamp{height:clamp(44px,20vh,100px);width:auto;max-width:100%;margin:2px 0}
 html body #passport #stampCountry{font-size:1rem;margin:0}
 html body #passport #passportNext:not([hidden]){margin:4px 0 0;padding-top:4px}
 html body #passport #passportNext small{font-size:.6rem}
 html body #passport #passportNextTitle{font-size:.95rem;margin:0}
 html body #passport #passportNextStatus{font-size:.72rem;margin:0}
 html body #passport #secret:not([hidden]){min-height:0;overflow-y:auto;margin-top:4px}
 html body #passport #secret h3{font-size:.8rem;margin:0}
 html body #passport #secret img{max-height:56px;width:auto}
 html body #passport #secret p{font-size:.72rem;margin:0}
 html body #passport .actions:not([hidden]){display:flex;flex-wrap:nowrap;gap:8px;margin:0}
 html body #passport .actions button{flex:1 1 0;min-height:44px;padding:4px 10px;font-size:.82rem;line-height:1.15;white-space:normal}
}
@media (orientation:landscape) and (max-height:340px){
 html body #passport .page-head p{display:none}
 html body #passport:not(:has(#passportChapters:not([hidden]))) .page-head{display:none}
 html body #passport .book{grid-template-columns:minmax(0,2.1fr) minmax(0,1fr)}
 html body #passport .book{padding:4px;gap:6px}
 html body #passport .book>.paper{padding:6px 10px}
 html body #passport #passportReveal{font-size:.72rem}
 html body #passport #passportStamp{height:clamp(40px,17vh,80px)}
 html body #passport #stampArt:not([hidden]){flex-direction:row;gap:8px}
 html body #passport .stamp-page>.eyebrow{display:none}
 html body #passport #cultureDetails summary{padding:5px 0;font-size:.74rem}
 html body #passport:has(#passportChapters:not([hidden])){row-gap:4px}
 html body #passport .actions button{min-height:40px;font-size:.76rem}
}
"""
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'passport landscape css')
