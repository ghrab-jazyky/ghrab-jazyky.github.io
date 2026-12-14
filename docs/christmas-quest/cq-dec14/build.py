#!/usr/bin/env python3
"""Rebuild CQ index.html from the pristine dev-branch base: apply patches, re-encode
child documents, and update CSP sha256 tokens for every changed inline block."""
import base64, hashlib, json, re, sys, importlib.util, os
import os
W=os.path.dirname(os.path.abspath(__file__))
os.environ['CQ_DEC14_DIR']=W
BASE=f'{W}/base-index.html'
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(W,'../../../language-skills-hub/konverzace/christmas-quest/index.html')

def h(s): return "'sha256-"+base64.b64encode(hashlib.sha256(s.encode('utf8')).digest()).decode()+"'"
BLOCK=re.compile(r'<(script|style)(\s[^>]*)?>([\s\S]*?)</\1>')
def blocks(html):
    return [(m.group(1),m.group(2) or '',m.group(3)) for m in BLOCK.finditer(html)]
PAIRS=[]
def rehash(old,new,label):
    a,b=blocks(old),blocks(new)
    assert len(a)==len(b),(label,'block count changed',len(a),len(b))
    for (k1,at1,x),(k2,at2,y) in zip(a,b):
        assert k1==k2
        if x==y or 'src=' in at1: continue
        ho,hn=h(x),h(y)
        n=new.count(ho)
        assert n==1,(label,'expected one CSP token for changed block',k1,at1[:60],n)
        new=new.replace(ho,hn);PAIRS.append((label,ho,hn))
        print(f'  {label}: rehashed <{k1}{at1[:40]}> {ho[8:20]}… -> {hn[8:20]}…')
    return new

def once(s,old,new,label):
    c=s.count(old)
    assert c==1,(label,'anchor count',c,old[:80])
    return s.replace(old,new)

def load(name):
    spec=importlib.util.spec_from_file_location(name,f'{W}/patches/{name}.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

src=open(BASE,encoding='utf8').read()
html=src
# --- child documents -------------------------------------------------------
DOC=re.compile(r'^window\.(CQ_(CO|JP|AU|ET)_DOCUMENT)="([A-Za-z0-9+/=]+)";?\s*$',re.M)
children={}
for m in DOC.finditer(src): children[m.group(2)]=base64.b64decode(m.group(3)).decode('utf8')
patched={}
for cid,doc in children.items():
    p=f'{W}/patches/child_{cid.lower()}.py'
    new=doc
    if os.path.exists(p):
        new=load('child_'+cid.lower()).patch(doc,once)
        new=rehash(doc,new,'child '+cid)
    patched[cid]=new
def redoc(m):
    cid=m.group(2);new=patched[cid]
    if new==children[cid]: return m.group(0)
    return f'window.{m.group(1)}="{base64.b64encode(new.encode("utf8")).decode()}";'
html=DOC.sub(redoc,html)
# srcdoc children inherit the parent CSP: the parent must list the new child hashes too.
for label,ho,hn in list(PAIRS):
    n=html.count(ho);assert n==1,(label,'parent CSP token for child block',n)
    html=html.replace(ho,hn);print(f'  parent CSP: {label} {ho[8:20]}… -> {hn[8:20]}…')
# --- parent patches (ordered) ----------------------------------------------
for name in sorted(f[:-3] for f in os.listdir(f'{W}/patches') if f.startswith('parent_') and f.endswith('.py')):
    html=load(name).patch(html,once); print('  applied',name)
html=rehash(src,html,'parent')
open(OUT,'w',encoding='utf8').write(html)
pass
print('written',OUT,hashlib.sha256(html.encode()).hexdigest())
