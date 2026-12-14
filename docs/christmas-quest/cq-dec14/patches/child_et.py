import os
import json
def patch(s,once):
    d=json.load(open(os.path.join(os.environ['CQ_DEC14_DIR'],'cefr-et.json'),encoding='utf8'))
    s=once(s," let v=String(value),d=ET4_UI[locale];if(!d)return v;"," let v=String(value),d=ET4_UI[locale];if(['A1','A2'].includes(level)&&typeof ET_LOW[v]?.[locale]==='string')return ET_LOW[v][locale];if(!d)return v;",'ET T4')
    s=once(s,"const R3_TOUCH=","const ET_LOW="+json.dumps(d['t4'],ensure_ascii=False,separators=(',',':'))+",ET_LOW_TOUCH="+json.dumps(d['touch'],ensure_ascii=False,separators=(',',':'))+";\nconst R3_TOUCH=",'ET low tables')
    s=once(s,"+' '+R3_TOUCH[locale]);","+' '+((['A1','A2'].includes(level)&&ET_LOW_TOUCH[locale])||R3_TOUCH[locale]));",'ET touch')
    old="return {lang,level,mode,title:['A1','A2'].includes(level)?ui[lang].title:ui[lang].relations,lines,relations,wrong:ui[lang].wrong,hidden:ui[lang].hidden,pair:mode==='pair'?ui[lang].pair:null};"
    new="const u=['A1','A2'].includes(level)?uiLow[lang]:ui[lang];\n  return {lang,level,mode,title:['A1','A2'].includes(level)?u.title:u.relations,lines,relations,wrong:u.wrong,hidden:u.hidden,pair:mode==='pair'?u.pair:null};"
    s=once(s,old,new,'ET briefing')
    s=once(s," function simple(lang,s,index,last){"," // A1-A2 briefing wording: same rules, shorter sentences.\n const uiLow="+json.dumps(d['briefing'],ensure_ascii=False,separators=(',',':'))+";\n function simple(lang,s,index,last){",'ET uiLow')
    return s

_base_patch=patch
def patch(s,once):
    s=_base_patch(s,once)
    d=json.load(open(os.path.join(os.environ['CQ_DEC14_DIR'],'cefr-et.json'),encoding='utf8'))
    s=once(s,"function missionInstructions(){const copy=introCopy[locale];","const introCopyLow="+json.dumps(d['intro'],ensure_ascii=False,separators=(',',':'))+";\nfunction missionInstructions(){const copy=['A1','A2'].includes(level)?{...introCopy[locale],...introCopyLow[locale]}:introCopy[locale];",'ET intro low')
    return s

_intro_patch=patch
JOY_CSS=r"""
/* Adaptive joystick: never below the approved 108 px; grows with free space on tablets, desktops and boards. */
:root{--cq-joy:clamp(108px,min(30vh,24vw),160px)}
.controls{grid-template-columns:minmax(44px,1fr) var(--cq-joy)}
#directionPad{width:var(--cq-joy);height:var(--cq-joy)}
#directionPad button{width:max(44px,calc(var(--cq-joy) * .4));height:max(44px,calc(var(--cq-joy) * .4))}
"""
def patch(s,once):
    s=_intro_patch(s,once)
    i=s.rfind('</style>');s=s[:i]+JOY_CSS+s[i:]
    return s
