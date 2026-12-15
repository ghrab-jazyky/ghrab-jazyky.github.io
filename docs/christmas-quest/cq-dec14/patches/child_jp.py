import os
import json
def patch(s,once):
    easy=json.load(open(os.path.join(os.environ['CQ_DEC14_DIR'],'cefr-jp.json'),encoding='utf8'))
    lines=s.split('\n');i=next(n for n,l in enumerate(lines) if l.startswith('const UI='))
    l=lines[i];j=l[len('const UI='):]
    dec=json.JSONDecoder();UI,end=dec.raw_decode(j);rest=j[end:]
    for k,v in easy.items():
        for lang in UI:
            assert k not in UI[lang],k
            UI[lang][k]=v[lang]
    lines[i]='const UI='+json.dumps(UI,ensure_ascii=False,separators=(',',':'))+rest
    s='\n'.join(lines)
    # A-level players get the approved "...Easy" wording wherever it exists (existing JP convention).
    return once(s,"function t(key,values={}){return UI[lang][key].replace(","function t(key,values={}){if(String(level).startsWith('A')&&typeof UI[lang][key+'Easy']==='string')key+='Easy';return UI[lang][key].replace(",'JP t')

COVER_CSS="""
/* Landscape phones 560-640 px wide (iPhone SE 1st gen) keep the side-by-side landscape layout instead of the stacked phone one. */
@media (orientation:landscape) and (max-height:500px) and (min-width:560px) and (max-width:640px){
.shell{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;padding:5px 8px}
.shell>.top{padding:0}.shell>.layout{grid-column:1/-1}.shell .foot{display:none}
#jpCampaignNav{margin:0;align-self:center}
.top-actions button,.jp-campaign-nav button{min-height:40px;padding:4px 8px}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 214px;gap:6px}
.left{grid-row:auto;width:auto;min-width:0}
.side{display:flex;flex-direction:column;width:auto;max-height:calc(100dvh - 55px);overflow:auto;overscroll-behavior:contain;gap:5px}
.order{grid-row:auto;grid-column:auto}.side>.panel:not(.order){grid-column:auto}
.order-clues{display:block}.panel{padding:8px}.panel h2{margin:2px 0;font-size:16px}.clue p{font-size:12px;margin:3px 0}
.hud{margin-bottom:4px}.stat{padding:4px 6px}
.arena,.immersive .arena,.in-play .arena,.immersive.in-play .arena{height:calc(100dvh - 112px);min-height:135px}
.mobile-tools{display:none}
}
/* Landscape phones: start, briefing and result cards cover the whole game in one wide panel, so no text is cut or scrolled. */
@media (orientation:landscape) and (max-height:500px){
html body main.shell{padding-bottom:2px}
html body .cover:not([hidden]){position:fixed;inset:0;z-index:60;padding:max(6px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));place-items:center}
html body .cover:not([hidden]) .cover-panel,html body .cover:not([hidden]) #coverContent:has(#start){width:min(100%,600px);max-height:calc(100dvh - 12px);margin:auto;box-sizing:border-box}
}
@media (orientation:landscape) and (max-height:340px){
html body .cover:not([hidden]) .cover-panel{padding:8px 12px}
html body .cover:not([hidden]) .cover-panel h2{font-size:22px;margin:2px 0 4px}
html body .cover:not([hidden]) .cover-panel p{font-size:11.5px;line-height:1.3;margin:3px 0}
html body .cover:not([hidden]) .cover-panel .culture{font-size:10.5px;padding:3px 8px}
html body .cover:not([hidden]) .cover-panel>svg{width:70px;height:auto}
html body .cover:not([hidden]) .cover-panel .actions{margin-top:4px}
}
"""
_cefr_patch=patch
def patch(s,once):
    s=_cefr_patch(s,once)
    i=s.rfind('</style>');return s[:i]+COVER_CSS+s[i:]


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
