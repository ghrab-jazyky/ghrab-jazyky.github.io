#!/usr/bin/env python3
"""Check page counts and actual reflection-rule geometry against RA04D.
No student data, no network. Run after canonical PDF parity and verification."""
import hashlib
import json
import subprocess
from pathlib import Path
import fitz

root=Path(__file__).resolve().parents[1]
repo=root.parent
baseline='e9aeeec712d26793af6fbd70285b6228e2dee5e2'
manifest=json.loads((root/'printouts/rl-asteroids/manifest-all.json').read_text())
assert len(manifest['files'])==96
expected_rgb=tuple(int(x,16)/255 for x in ('82','95','a1'))
def rule_color(c):
    return c is not None and len(c)==3 and max(abs(a-b) for a,b in zip(c,expected_rgb))<.035
def old_bytes(path):
    return subprocess.check_output(['git','show',baseline+':language-skills-hub/'+path],cwd=repo)
rows=[]
for item in manifest['files']:
    path=item['path']
    lang,level,filename=path.split('/')[-3:]
    data=(root/path).read_bytes()
    assert hashlib.sha256(data).hexdigest()==item['sha256'],path
    previous=old_bytes(path)
    with fitz.open(stream=previous,filetype='pdf') as old, fitz.open(stream=data,filetype='pdf') as current:
        assert len(current)<=len(old),(path,len(old),len(current),'unexpected additional page')
        if level!='C2' or filename.endswith('-text.pdf'):
            assert data==previous,path
        if filename.endswith('-text.pdf'):
            rows.append({'path':path,'pages':len(current),'rules':0})
            continue
        expected=5 if lang in ('es','fr') and level=='C1' else 3
        lines=[]
        for i,page in enumerate(current):
            for d in page.get_drawings():
                r=d['rect']
                if r.width<400 or r.height>1.5:
                    continue
                if rule_color(d.get('fill')) or rule_color(d.get('color')):
                    lines.append((i,round((r.y0+r.y1)/2,2)))
        lines=sorted(set(lines))
        assert len(lines)==expected,(path,expected,lines)
        assert len({i for i,_ in lines})==1,(path,'reflection area split',lines)
        assert all(abs((b[1]-a[1])-20)<.8 for a,b in zip(lines,lines[1:])),(path,'rule spacing',lines)
        rows.append({'path':path,'pages':len(current),'rules':len(lines),'ruleY':lines})
assert sum(r['rules']==5 for r in rows)==4
assert sum(r['rules']==3 for r in rows)==44
print(json.dumps({'status':'PASS','files':len(rows),'pages':sum(r['pages'] for r in rows),'records':rows},indent=2))
