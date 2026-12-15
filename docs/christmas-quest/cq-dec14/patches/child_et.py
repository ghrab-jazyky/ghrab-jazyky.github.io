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
/* Pressed arrow: a disc inside the button, so it never spills over the joystick ring. */
#directionPad button.is-active{background:radial-gradient(circle,#edc58a 0 15px,transparent 16px)}
@media(max-height:500px) and (orientation:landscape) and (min-width:480px){
 /* Bottom of the side column: Freeze and the joystick only. */
 .side{column-gap:6px;row-gap:0;
  grid-template-columns:minmax(0,1fr) calc(var(--cq-joy) + 12px);
  grid-template-rows:minmax(0,1fr) calc(var(--cq-joy) + 14px)}
 .side::before{content:"";grid-column:1/-1;grid-row:2;margin-top:4px;border:1px solid var(--line);border-radius:13px;
  background:radial-gradient(ellipse at 100% 0%,#31514c70,transparent 65%),linear-gradient(150deg,#183d43,#102830);
  box-shadow:0 4px 18px #0003,inset 0 1px #e8c99316}
 .side>.panel:nth-child(2),.side>.panel:nth-child(2) .controls{display:contents}
 .side>.panel:nth-child(2)>.eyebrow{display:none}
 #directionPad{grid-column:2;grid-row:2;justify-self:center;align-self:center;margin:4px 0 0}
 .act,.act:not(#x){grid-column:1;grid-row:2;align-self:center;display:grid;grid-template-columns:minmax(0,1fr);gap:4px;margin:4px 10px 0 10px}
 body.et-step .act:not(#x){grid-template-columns:repeat(2,minmax(0,1fr))}
 /* Briefing leaves the thumb zone: top-left corner of the board, above Light pulse. */
 .layout{position:relative}
 .layout>.side>.actions{position:absolute;z-index:2;grid-row:auto;grid-column:auto;top:auto;left:auto;bottom:7px;right:calc(clamp(250px,36vw,326px) + 13px);margin:0;display:block}
 .actions #hint{min-height:44px;padding:4px 8px;font-size:.73rem;line-height:1.15;white-space:normal}
 /* Dossier: health is the first value of the top row; power-ups on one line; objective always in view. */
 .side>.panel:first-child{grid-column:1/-1;grid-row:1;display:grid;grid-template-columns:auto minmax(0,1fr);
  align-content:start;column-gap:10px;row-gap:3px;grid-template-rows:none;grid-auto-rows:max-content;grid-template-areas:none}
 .side>.panel:first-child>*{grid-column:1/-1}
 .side>#r9Dossier.panel>*{min-height:min-content}
 .side>.panel:first-child .statusline{grid-column:1;grid-row:1;display:flex;flex-direction:column-reverse;align-items:flex-start;justify-content:center;margin:0;gap:2px}
 .side>.panel:first-child .statusline #hearts{font-size:1rem;line-height:1.05}
 .side>.panel:first-child .statusline small{font-size:.6rem;letter-spacing:0}
 .side>.panel:first-child .meters{grid-column:2;grid-row:1;border-top:0;padding:0;margin:0}
 .side>.panel:first-child .objective{grid-row:2}
 .side>.panel:first-child .msg{grid-row:3;margin:0;height:auto;min-height:0;max-height:none;overflow:visible;-webkit-line-clamp:unset;display:block}
 .side>.panel:first-child .powers{grid-row:4;margin:0}
 .side>.panel:first-child .fragments{grid-row:5;margin:0}
 .side>.panel:first-child .powers div{display:flex;justify-content:center;align-items:baseline;gap:5px;padding:2px 4px}
 .side>.panel:first-child .powers small{display:inline}
}
@media(max-height:500px) and (orientation:landscape) and (min-width:640px){
 .layout>.side>.actions{top:7px;bottom:auto;right:auto;left:7px;width:63px}
 .actions #hint{width:63px;padding:4px 3px}
}
"""
def patch(s,once):
    s=_joy_patch(s,once)
    i=s.rfind('</style>');s=s[:i]+EXPLORER_CSS+s[i:]
    a="setText($('modeLabel'),mode.toUpperCase()+' / '+(step?'STEP MODE':'REAL TIME'));"
    s=once(s,a,a+"document.body.classList.toggle('et-step',!!step);",'ET step class')
    return s

_tablet_prev=patch
# 15. 12. 2026: tablets held landscape use the phone landscape arrangement (joystick bottom right,
# health in the dossier, Briefing and Light pulse beside the board, board as large as the height allows).
TABLET_LANDSCAPE='(orientation:landscape) and (pointer:coarse) and (min-height:501px) and (max-width:1400px)'
TABLET_CSS='''
/* Tablets: there is height to spare, so Light pulse and Briefing go under the board instead of
   taking width beside it, the side column is narrower and the board fills the stage. */
@media'''+TABLET_LANDSCAPE+'''{
 html{font-size:17px}
 .layout{grid-template-columns:minmax(0,1fr) 272px}
 .layout>.side{max-height:none}
 .stage #board{max-height:none}
 .stage,.stage:not(#x){padding:5px 5px 64px 5px}
 #pulse,#pulse:not(#x){width:128px;inset-inline-start:10px;inset-block-end:10px;font-size:.85rem}
 .layout>.side>.actions,.layout>.side>.actions:not(#x){top:auto;bottom:10px;right:auto;left:148px;width:128px}
 .layout>.side>.actions #hint{width:128px;font-size:.85rem}
}
'''
def patch(s,once):
    s=_tablet_prev(s,once)
    import re as _re
    def widen(m):
        rest=m.group(1)
        return '@media(max-height:500px) and (orientation:landscape)'+rest+','+TABLET_LANDSCAPE+rest+'{'
    s,n=_re.subn(r'@media\(max-height:500px\) and \(orientation:landscape\)((?: and \(min-width:\d+px\))?)\{',widen,s)
    if n<9: raise SystemExit('ET tablet: expected 9 landscape phone media blocks, found %d'%n)
    i=s.rfind('</style>');s=s[:i]+TABLET_CSS+s[i:]
    return s
