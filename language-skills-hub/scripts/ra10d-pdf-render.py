#!/usr/bin/env python3
"""RA10-D independent PDF geometry and rendered evidence; not human visual acceptance."""
import hashlib
import json
import re
import subprocess
import unicodedata
from pathlib import Path
import fitz

root=Path(__file__).resolve().parents[1]
repo=root.parent
baseline='11459aa5e6c89abfe9831fed795ffd74d8f3fc14'
manifest=json.loads((root/'printouts/rl-asteroids/manifest-all.json').read_text())
out=repo/'ra10d-visual'
out.mkdir(exist_ok=True)
rgb=tuple(int(x,16)/255 for x in ('82','95','a1'))
headings={'en':'Further reflection','es':'Reflexión adicional','de':'Zusätzliche Reflexion','fr':'Réflexion complémentaire'}
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKC',s).casefold() if c.isalnum())
def rule_color(c):
    return c is not None and len(c)==3 and max(abs(a-b) for a,b in zip(c,rgb))<.035
def old_bytes(path):
    return subprocess.check_output(['git','show',baseline+':language-skills-hub/'+path],cwd=repo)
def inspect(doc,path,level,lang,worksheet,new):
    lines=[]
    page_text=[]
    out_of_page=[]
    body_lines=[]
    for i,page in enumerate(doc):
        assert abs(page.rect.width-595)<2 and abs(page.rect.height-842)<2,(path,'A4',page.rect)
        page_text.append(norm(page.get_text()))
        for block in page.get_text('dict')['blocks']:
            if block['type']!=0:
                continue
            for line in block['lines']:
                box=fitz.Rect(line['bbox'])
                txt=''.join(span['text'] for span in line['spans'])
                if txt.strip():
                    body_lines.append((i,box,txt))
                    if box.x0 < -1 or box.y0 < -1 or box.x1 > page.rect.width+1 or box.y1 > page.rect.height+1:
                        out_of_page.append((i,tuple(box),txt[:100]))
        for drawing in page.get_drawings():
            rect=drawing['rect']
            if rect.width>=400 and rect.height<=1.5 and (rule_color(drawing.get('fill')) or rule_color(drawing.get('color'))):
                lines.append((i,round((rect.y0+rect.y1)/2,2),round(rect.x0,2),round(rect.x1,2)))
    assert not out_of_page,(path,out_of_page)
    lines=sorted(set(lines))
    expected=(6 if level=='C2' else 5 if level=='C1' else 3) if new else (5 if level=='C1' and lang in ('es','fr') else 3)
    if not worksheet:
        assert not lines,(path,'unexpected writing lines')
        return {'rules':0,'rulePositions':[]}
    assert len(lines)==expected,(path,'rule count',expected,lines)
    assert len({x[0] for x in lines})==1,(path,'split writing area',lines)
    assert all(abs((b[1]-a[1])-20)<.8 for a,b in zip(lines,lines[1:])),(path,'pitch',lines)
    i=lines[0][0]
    if new and level in ('C1','C2'):
        assert norm(headings[lang]) in page_text[i],(path,'reflection heading and writing area split',i)
        y0,y1=lines[0][1]-19,lines[-1][1]
        conflicts=[(tuple(box),txt[:100]) for j,box,txt in body_lines if j==i and box.y1>y0+1 and box.y0<y1-1 and box.x1>lines[0][2] and box.x0<lines[0][3]]
        assert not conflicts,(path,'text overlaps handwriting area',conflicts)
    return {'rules':len(lines),'rulePositions':lines}
rows=[]
for item in manifest['files']:
    path=item['path']
    lang,level,filename=path.split('/')[-3:]
    data=(root/path).read_bytes()
    assert hashlib.sha256(data).hexdigest()==item['sha256'],path
    previous=old_bytes(path)
    worksheet=filename.endswith('-all.pdf')
    changed=worksheet
    with fitz.open(stream=previous,filetype='pdf') as old, fitz.open(stream=data,filetype='pdf') as current:
        if not changed:
            assert data==previous,path
        else:
            assert len(current)==len(old),(path,len(old),len(current),'unexpected pagination change')
        prior=inspect(old,path,level,lang,worksheet,True)
        fresh=inspect(current,path,level,lang,worksheet,True)
        rows.append({'path':path,'changed':changed,'pagesBefore':len(old),'pagesAfter':len(current),'reflectionBefore':prior['rules'],'reflectionAfter':fresh['rules'],'rulePositions':fresh['rulePositions']})
        if changed and lang=='de' and level=='C2':
            folder=out/(lang+'-'+level+'-'+filename.removesuffix('.pdf'))
            folder.mkdir(exist_ok=True)
            (folder/'before.pdf').write_bytes(previous)
            (folder/'after.pdf').write_bytes(data)
            for tag,doc in [('before',old),('after',current)]:
                for i,page in enumerate(doc):
                    page.get_pixmap(matrix=fitz.Matrix(1.7,1.7),alpha=False).save(str(folder/f'{tag}-{i+1:02}.png'))
assert len(rows)==96
assert sum(r['pagesAfter'] for r in rows)==258
assert all(r['pagesBefore']==r['pagesAfter'] for r in rows)
assert sum(r['changed'] for r in rows)==48
assert sum(r['reflectionAfter']==6 for r in rows)==8
assert sum(r['reflectionAfter']==5 for r in rows)==8
assert sum(r['reflectionAfter']==3 for r in rows)==32
report={'status':'PASS: geometry and rendered evidence; human visual review pending','files':len(rows),'pagesBefore':sum(r['pagesBefore'] for r in rows),'pagesAfter':sum(r['pagesAfter'] for r in rows),'changedFiles':48,'retainedFiles':48,'renderedSinceC5':2,'changedPagesBefore':sum(r['pagesBefore'] for r in rows if r['changed']),'changedPagesAfter':sum(r['pagesAfter'] for r in rows if r['changed']),'pageCountChanges':[r for r in rows if r['pagesBefore']!=r['pagesAfter']],'records':rows}
(out/'GEOMETRY.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='records'},ensure_ascii=False))
