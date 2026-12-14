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
