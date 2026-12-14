import os
# Central CEFR instruction resolver for the host-rendered chapters (IS, MX, ES, PH).
import json
W=os.environ['CQ_DEC14_DIR']
def patch(s,once):
    data={}
    for f in ['cefr-is-mx.json','cefr-es-ph.json']: data.update(json.load(open(f'{W}/{f}',encoding='utf8')))
    keys=json.load(open(f'{W}/keys.json'))
    required={ch:keys[ch]['low'] for ch in keys}
    core={ch:keys[ch]['high'] for ch in keys}
    js=('window.CQ_CEFR=(function(){\'use strict\';'
        '/* Approved instruction wording per CEFR band. B1-B2 ("mid") is the chapter\'s own authored text. '
        'A1-A2 ("low") is mandatory for every listed instruction key; C1-C2 ("high") is provided for core task statements '
        'and otherwise keeps the B1-B2 wording. Never machine-shortened, never translated at runtime, never an English fallback. */'
        'const D='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';'
        'const REQUIRED='+json.dumps(required,separators=(',',':'))+',CORE='+json.dumps(core,separators=(',',':'))+';'
        'const missing=new Set();'
        'function text(chapter,lang,band,key){if(band!==\'low\'&&band!==\'high\')return undefined;const v=D[chapter]?.[lang]?.[band]?.[key];if(typeof v===\'string\')return v;'
        'const list=band===\'low\'?REQUIRED[chapter]:CORE[chapter];if(list&&list.includes(key)){const id=chapter+\':\'+lang+\':\'+band+\':\'+key;if(!missing.has(id)){missing.add(id);console.warn(\'CQ CEFR: missing approved text \'+id)}}return undefined}'
        'return Object.freeze({text,required:REQUIRED,core:CORE,data:D,missing:()=>[...missing]})})();\n')
    s=once(s,'\nwindow.CQ_COMMON=','\n'+js+'window.CQ_COMMON=','cefr insert')
    s=once(s,"t=k=>interpolate(rawPack()[k]??L[lang][k]??","t=k=>interpolate(rawPack()[k]??window.CQ_CEFR.text('IS',lang,C.band(level),k)??L[lang][k]??",'IS t')
    s=once(s,",t=k=>k==='access'?window.CQ_LOCALES[host.lang()].accessAreas:L()[k]",",t=k=>k==='access'?window.CQ_LOCALES[host.lang()].accessAreas:(window.CQ_CEFR.text('MX',host.lang(),host.engine.band(host.level()),k)??L()[k])",'MX t')
    s=once(s,",t=k=>locales[host.lang()][k]",",t=k=>window.CQ_CEFR.text('ES',host.lang(),host.engine.band(host.level()),k)??locales[host.lang()][k]",'ES t')
    s=once(s,",t=k=>L[host.lang()][k]",",t=k=>window.CQ_CEFR.text('PH',host.lang(),host.engine.band(host.level()),k)??L[host.lang()][k]",'PH t')
    return s
