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

_joy_patch=patch
# 15. 12. 2026 (phone test 800x360): joystick bottom right, health above it, Wait removed,
# Freeze and Briefing to the left of the joystick so nothing covers it.
EXPLORER_CSS=r"""
/* Wait is hidden in real time (it only said "keep moving"); step mode keeps it, as it passes a turn on touch screens. */
body:not(.et-step) #wait{display:none!important}
@media(max-height:500px) and (orientation:landscape) and (min-width:480px){
 .side{column-gap:6px;row-gap:0;
  grid-template-columns:minmax(0,1fr) calc(var(--cq-joy) + 12px);
  grid-template-rows:minmax(0,1fr) 30px calc(var(--cq-joy) + 8px)}
 .side::before{content:"";grid-column:1/-1;grid-row:2/4;margin-top:4px;border:1px solid var(--line);border-radius:13px;
  background:radial-gradient(ellipse at 100% 0%,#31514c70,transparent 65%),linear-gradient(150deg,#183d43,#102830);
  box-shadow:0 4px 18px #0003,inset 0 1px #e8c99316}
 .side>.panel:first-child{grid-column:1/-1;grid-row:1;position:static}
 .side>.panel:nth-child(2),.side>.panel:nth-child(2) .controls{display:contents}
 .side>.panel:nth-child(2)>.eyebrow{display:none}
 #directionPad{grid-column:2;grid-row:3;justify-self:center;align-self:start;margin:0}
 .act,.act:not(#x){grid-column:1;grid-row:2/4;align-self:start;display:grid;grid-template-columns:minmax(0,1fr);gap:0;margin:10px 0 0 8px}
 .actions{grid-column:1;grid-row:2/4;align-self:end;display:grid;grid-template-columns:minmax(0,1fr);margin:0 0 8px 8px}
 .side>.panel:first-child .statusline{position:absolute;inset-inline-end:6px;bottom:calc(var(--cq-joy) + 8px);
  width:var(--cq-joy);height:30px;margin:0;padding-top:4px;display:flex;flex-direction:row;justify-content:center;align-items:center;gap:6px}
 body.et-step .act:not(#x){grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
 .side>.panel:first-child .statusline #hearts{font-size:1.05rem;line-height:1}
 .side>.panel:first-child .statusline small{font-size:.56rem;letter-spacing:.04em}
}
"""
def patch(s,once):
    s=_joy_patch(s,once)
    i=s.rfind('</style>');s=s[:i]+EXPLORER_CSS+s[i:]
    a="setText($('modeLabel'),mode.toUpperCase()+' / '+(step?'STEP MODE':'REAL TIME'));"
    s=once(s,a,a+"document.body.classList.toggle('et-step',!!step);",'ET step class')
    return s
