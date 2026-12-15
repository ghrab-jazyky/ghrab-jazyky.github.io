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
/* Landscape phones: all three route clues fit above the joystick. */
@media (orientation:landscape) and (max-height:500px) and (min-width:560px){
 html body section.objective{padding-top:3px;padding-bottom:3px}
 html body section.objective #roundText,html body section.objective #goalCount{font-size:8px;line-height:1.25;letter-spacing:-.01em;min-width:0;overflow-wrap:anywhere}
 html body section.objective #liveGoal#liveGoal{font-size:10.5px;line-height:1.18;margin:1px 0}
 html body section.objective #liveRoute{margin:1px 0;padding-inline-start:14px}
 html body section.objective #liveRoute li{font-size:10px;line-height:1.18;margin:0;padding:0}
}
@media (orientation:landscape) and (max-height:340px) and (min-width:560px){
 html body section.objective{padding-top:1px;padding-bottom:1px}
 html body section.objective #roundText,html body section.objective #goalCount{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 html body section.objective #liveRoute li{font-size:9.5px;line-height:1.1}
 :root{--cq-joy:108px}
}
/* Set by fitObjective(): the clue list would not fit, so the duplicate goal sentence gives way (it stays readable to screen readers). */
@media (orientation:landscape) and (max-height:500px){html body section.objective.cq-tight #liveGoal#liveGoal{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0}
 html body section.objective.cq-tighter #liveRoute li{font-size:9px;line-height:1.08}
 html body section.objective.cq-tightest #liveRoute{padding-inline-start:11px}
 html body section.objective.cq-tightest #liveRoute li{font-size:8.5px;line-height:1.05;letter-spacing:-.01em}}
/* Tablet portrait: burst left, legend centre, joystick right in one row, so the joystick stays on screen. */
@media (orientation:portrait) and (min-width:600px){body:not(.immersive) .mapFoot{flex-wrap:nowrap;justify-content:space-between;align-items:center;padding-block:3px}body:not(.immersive) .mapFoot .legend{flex:1 1 auto;justify-content:center}body:not(.immersive) .mapFoot #burst{width:auto;flex:0 0 auto}}
"""
FIT_JS=r"""
/* Landscape phones: keep all three route clues visible above the joystick. */
(()=>{const box=document.querySelector('section.objective'),list=document.getElementById('liveRoute');if(!box||!list||typeof ResizeObserver!=='function')return;
 const narrow=matchMedia('(orientation:landscape) and (max-height:500px)');let busy=false;
 const over=()=>list.getBoundingClientRect().bottom>box.getBoundingClientRect().bottom+1;
 const fit=()=>{if(busy)return;busy=true;box.classList.remove('cq-tight','cq-tighter','cq-tightest');
  if(narrow.matches&&list.offsetParent){if(over())box.classList.add('cq-tight');if(over())box.classList.add('cq-tighter');if(over())box.classList.add('cq-tightest')}busy=false};
 const ro=new ResizeObserver(fit);ro.observe(box);box.querySelectorAll('*').forEach(el=>{if(el.children.length===0||el===list)ro.observe(el)});if(document.fonts)document.fonts.addEventListener('loadingdone',fit);new MutationObserver(fit).observe(list,{childList:true,subtree:true,characterData:true});narrow.addEventListener('change',fit);fit();})();
"""
def patch(s,once):
    s=_media_patch(s,once)
    # From a standstill the first step starts immediately; the cadence of later steps is unchanged.
    s=once(s,"if($('pace').value==='step'){worldTime+=220;if(playerStep(d)&&phase==='run'&&++stepCount%4===0)enemyStep();}else{desired=d;}}",
             "if($('pace').value==='step'){worldTime+=220;if(playerStep(d)&&phase==='run'&&++stepCount%4===0)enemyStep();}else{desired=d;if(!moveDir&&can(player.x,player.y,d)){moveDir=d;pAcc=0;if(!playerStep(d))moveDir=0;}}}",'CO immediate first step')
    s=once(s,"directionPad.addEventListener('pointermove',steerPad);","directionPad.addEventListener('pointermove',steerPad);\naddEventListener('blur',()=>releaseDirectionPad());",'CO blur release')
    i=s.rfind('</style>');s=s[:i]+JOY_CSS+s[i:]
    j=s.rfind('</script>');s=s[:j]+FIT_JS+s[j:]
    return s

MODAL_CSS="""
/* Landscape phones: the start, discovery and completion card uses the full width in two columns (story left, actions right) so nothing scrolls. */
@media (orientation:landscape) and (max-height:500px) and (min-width:480px){
html body .veil:not([hidden]) #modal{width:min(calc(100vw - 16px),820px);max-height:calc(100dvh - 12px);box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);column-gap:14px;row-gap:0;align-content:start;align-items:start}
html body .veil:not([hidden]) #modal>*{grid-column:1;min-width:0}
html body .veil:not([hidden]) #modalKicker{grid-row:1}
html body .veil:not([hidden]) #modalTitle{grid-row:2;margin:2px 0 6px}
html body .veil:not([hidden]) #modalBody{grid-row:3;margin:0 0 6px}
html body .veil:not([hidden]) #souvenir{grid-row:4;margin:0}
html body .veil:not([hidden]) #modal>:is(#advance,.modalOptions){grid-column:2;grid-row:1/3;margin:0;align-self:start}
html body .veil:not([hidden]) #modalPace{grid-column:2;grid-row:3;margin:6px 0 0}
html body .veil:not([hidden]) #modalUtilities{grid-column:2;grid-row:4;margin:6px 0 0}
html body .veil:not([hidden]) #modalUtilities button{flex:1 1 43%}
}
@media (orientation:landscape) and (max-height:340px) and (min-width:480px){
html body .veil:not([hidden]) #modal{padding:8px 10px}
html body .veil:not([hidden]) #modalTitle{font-size:19px;margin:1px 0 4px}
html body .veil:not([hidden]) #modalBody{font-size:11.5px;line-height:1.3}
html body .veil:not([hidden]) #souvenir{padding:6px 8px}
html body .veil:not([hidden]) #souvenir svg{width:44px;height:auto}
html body .veil:not([hidden]) #modalUtilities{gap:3px}
html body .veil:not([hidden]) #modalUtilities button{min-height:40px}
}
"""
_fit_patch=patch
def patch(s,once):
    s=_fit_patch(s,once)
    i=s.rfind('</style>');return s[:i]+MODAL_CSS+s[i:]

_tablet_prev=patch
TABLET_LANDSCAPE='(orientation:landscape) and (pointer:coarse) and (min-height:501px) and (max-width:1400px)'
def patch(s,once):
    s=_tablet_prev(s,once)
    import re as _re
    def widen(m):
        cond=m.group(1)
        if 'max-height:500px' not in cond: return m.group(0)
        parts=[p.strip() for p in cond.split(',')]
        extra=[]
        for p in parts:
            if 'max-height:500px' in p:
                q=_re.sub(r'\s*and\s*\(max-height:500px\)|\(max-height:500px\)\s*and\s*','',p)
                q=_re.sub(r'\s*and\s*\(max-width:\d+px\)|\(max-width:\d+px\)\s*and\s*','',q)
                q=q.replace('(max-height:500px)','').strip()
                extra.append((q+' and ' if q else '')+TABLET_LANDSCAPE)
        return '@media'+cond+','+','.join(extra)+'{'
    s,n=_re.subn(r'@media([^{]*)\{',widen,s)
    return s

_novocab_prev=patch
def patch(s,once):
    s=_novocab_prev(s,once)
    i=s.rfind('</style>');return s[:i]+'#coVocab{display:none!important}\n'+s[i:]
