import os
import json
def patch(s,once):
    low=json.load(open(os.path.join(os.environ['CQ_DEC14_DIR'],'cefr-co.json'),encoding='utf8'))
    js='// A1-A2 instruction wording (approved texts); B1+ keeps the authored wording above.\nconst CEFR_LOW='+json.dumps(low,ensure_ascii=False,separators=(',',':'))+';\n'
    old="function tr(k,v={}){let s=lang==='en'?k:D[k]?.[LANGS.indexOf(lang)-1];"
    new=js+"function lowBand(){try{return LEVELS.indexOf(level)<2}catch(_){return false}}\nfunction tr(k,v={}){let s=(lowBand()?CEFR_LOW[k]?.[lang]:undefined)??(lang==='en'?k:D[k]?.[LANGS.indexOf(lang)-1]);"
    return once(s,old,new,'CO tr')

_cefr_patch=patch
def patch(s,once):
    s=_cefr_patch(s,once)
    # Landscape phones from 560 px wide (iPhone SE: 568x320) use the compact landscape layout instead of the stacked portrait one.
    for old,new in [("@media (min-width:640px) and (max-width:999px) and (orientation:landscape) and (max-height:500px)","@media (min-width:560px) and (max-width:999px) and (orientation:landscape) and (max-height:500px)"),
                    ("@media (min-width:640px) and (orientation:landscape) and (max-height:500px)","@media (min-width:560px) and (orientation:landscape) and (max-height:500px)"),
                    ("@media(min-width:600px) and (max-height:500px)","@media(min-width:560px) and (max-height:500px)"),
                    ("@media(min-width:600px) and (max-width:900px) and (max-height:500px)","@media(min-width:560px) and (max-width:900px) and (max-height:500px)")]:
        s=once(s,old,new,'CO media '+old[:40])
    n=s.count("@media(min-width:640px) and (max-width:999px) and (max-height:500px)");assert n==2,n
    s=s.replace("@media(min-width:640px) and (max-width:999px) and (max-height:500px)","@media(min-width:560px) and (max-width:999px) and (max-height:500px)")
    return s

_media_patch=patch
JOY_CSS=r"""
/* Adaptive joystick: never below the approved 108 px; grows with free space on tablets, desktops and boards. */
:root{--cq-joy:clamp(112px,min(32vh,26vw),150px)}
@media (orientation:portrait){:root{--cq-joy:clamp(108px,14vw,112px)}}
/* Desktop and board: the footer grows with the joystick and the town canvas follows its row (object-fit keeps the drawing whole). */
@media (min-width:1001px){:root{--cq-joy:clamp(120px,min(17vh,11vw),156px)}body:not(.immersive) .mapCard>#board{height:100%;min-height:0;max-height:100%;aspect-ratio:auto}#board #city{aspect-ratio:auto;height:100%;width:100%}}
.mapFoot .directions,body.immersive .mapFoot .directions{width:var(--cq-joy);height:var(--cq-joy)}
.mapFoot .directions button{width:max(44px,calc(var(--cq-joy) * .4));height:max(44px,calc(var(--cq-joy) * .4))}
/* Tablet portrait: burst left, legend centre, joystick right in one row, so the joystick stays on screen. */
@media (orientation:portrait) and (min-width:600px){body:not(.immersive) .mapFoot{flex-wrap:nowrap;justify-content:space-between;align-items:center;padding-block:3px}body:not(.immersive) .mapFoot .legend{flex:1 1 auto;justify-content:center}body:not(.immersive) .mapFoot #burst{width:auto;flex:0 0 auto}}
"""
def patch(s,once):
    s=_media_patch(s,once)
    # From a standstill the first step starts immediately; the cadence of later steps is unchanged.
    s=once(s,"if($('pace').value==='step'){worldTime+=220;if(playerStep(d)&&phase==='run'&&++stepCount%4===0)enemyStep();}else{desired=d;}}",
             "if($('pace').value==='step'){worldTime+=220;if(playerStep(d)&&phase==='run'&&++stepCount%4===0)enemyStep();}else{desired=d;if(!moveDir&&can(player.x,player.y,d)){moveDir=d;pAcc=0;if(!playerStep(d))moveDir=0;}}}",'CO immediate first step')
    s=once(s,"directionPad.addEventListener('pointermove',steerPad);","directionPad.addEventListener('pointermove',steerPad);\naddEventListener('blur',()=>releaseDirectionPad());",'CO blur release')
    i=s.rfind('</style>');s=s[:i]+JOY_CSS+s[i:]
    return s
