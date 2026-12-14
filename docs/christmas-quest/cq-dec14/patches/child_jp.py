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
/* Landscape phones: start, briefing and result cards cover the whole game in one wide panel, so no text is cut or scrolled. */
@media (orientation:landscape) and (max-height:500px){
html body main.shell{padding-bottom:2px}
html body .cover:not([hidden]){position:fixed;inset:0;z-index:60;padding:max(6px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));place-items:center}
html body .cover:not([hidden]) .cover-panel,html body .cover:not([hidden]) #coverContent:has(#start){width:min(100%,800px);max-height:calc(100dvh - 12px);box-sizing:border-box}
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
