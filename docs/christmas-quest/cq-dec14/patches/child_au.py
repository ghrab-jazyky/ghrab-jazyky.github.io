import os
import json
def patch(s,once):
    d=json.load(open(os.path.join(os.environ['CQ_DEC14_DIR'],'cefr-au.json'),encoding='utf8'))
    s=once(s,"const qt=k=>QUIZ_TEXT[language][k];","const AU_LOW="+json.dumps(d['ui'],ensure_ascii=False,separators=(',',':'))+",AU_QLOW="+json.dumps(d['quiz'],ensure_ascii=False,separators=(',',':'))+";const lowBand=()=>LEVELS.indexOf(level)<2;\nconst qt=k=>(lowBand()&&AU_QLOW[k]?.[language])||QUIZ_TEXT[language][k];",'AU qt')
    s=once(s,"const text=Object.hasOwn(AU_UI[language]||{},key)?AU_UI[language][key]:key;","const low=lowBand()?AU_LOW[key]?.[language]:undefined;\n  const text=low??(Object.hasOwn(AU_UI[language]||{},key)?AU_UI[language][key]:key);",'AU text')
    return s
