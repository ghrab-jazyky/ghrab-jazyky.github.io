import os
import json
def patch(s,once):
    d=json.load(open(os.path.join(os.environ['CQ_DEC14_DIR'],'cefr-au.json'),encoding='utf8'))
    s=once(s,"const qt=k=>QUIZ_TEXT[language][k];","const AU_LOW="+json.dumps(d['ui'],ensure_ascii=False,separators=(',',':'))+",AU_QLOW="+json.dumps(d['quiz'],ensure_ascii=False,separators=(',',':'))+";const lowBand=()=>LEVELS.indexOf(level)<2;\nconst qt=k=>(lowBand()&&AU_QLOW[k]?.[language])||QUIZ_TEXT[language][k];",'AU qt')
    s=once(s,"const text=Object.hasOwn(AU_UI[language]||{},key)?AU_UI[language][key]:key;","const low=lowBand()?AU_LOW[key]?.[language]:undefined;\n  const text=low??(Object.hasOwn(AU_UI[language]||{},key)?AU_UI[language][key]:key);",'AU text')
    return s

_cefr_patch=patch
def patch(s,once):
    s=_cefr_patch(s,once)
    # Landscape phones from 560 px wide (iPhone SE 1st gen: 568x320) also get the side-by-side landscape layout.
    old="@media (min-width:640px) and (orientation:landscape) and (max-height:520px)"
    assert s.count(old)==2,s.count(old)
    s=s.replace(old,"@media (min-width:560px) and (orientation:landscape) and (max-height:520px)")
    i=s.rfind('</style>')
    return s[:i]+DIALOG_CSS+s[i:]

DIALOG_CSS="""
@media (orientation:landscape) and (max-height:500px){.wrap{padding-block:5px}}
/* Short landscape phones: the start and result card fits inside the game area without scrolling. */
@media (orientation:landscape) and (max-height:360px){

.stage .dialog{padding:10px 14px;max-height:calc(100% - 8px)}
.stage .dialog .eyebrow{font-size:10px;margin:0}
.stage .dialog h2{font-size:22px;line-height:1.1;margin:4px 0}
.stage .dialog p{font-size:12.5px;line-height:1.3;margin:4px 0 6px}
.stage .dialog button{min-height:44px;padding:6px 12px}
}
"""
