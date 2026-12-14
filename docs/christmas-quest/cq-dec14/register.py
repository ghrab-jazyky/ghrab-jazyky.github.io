#!/usr/bin/env python3
"""Register the current CQ build as a new release that extends the previous one.
Usage: register.py NEW_NAME PREV_NAME   (re-running with the same NEW_NAME updates its hashes)."""
import hashlib,re,base64,sys,os
NEW,PREV=sys.argv[1],sys.argv[2]
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..')) if 'docs/christmas-quest' in os.path.abspath(__file__) else '/home/claude/repo'
sha=lambda b:hashlib.sha256(b).hexdigest()
game_p=f'{R}/language-skills-hub/konverzace/christmas-quest/index.html';ver_p=f'{R}/language-skills-hub/version.json'
game=open(game_p,'rb').read();g=game.decode()
docs={k:sha(base64.b64decode(re.search(rf'window\.CQ_{k}_DOCUMENT="([^"]+)"',g).group(1))) for k in ['CO','JP','AU','ET']}
v=open(ver_p,encoding='utf8').read();old=re.search(r'"cl-christmas-quest": "([0-9a-f]{64})"',v).group(1)
open(ver_p,'w',encoding='utf8').write(v.replace(f'"cl-christmas-quest": "{old}"',f'"cl-christmas-quest": "{sha(game)}"'))
ver=sha(open(ver_p,'rb').read())
t=open(f'{R}/tools/cq-intro-release.cjs',encoding='utf8').read()
block=f"""const {NEW}=Object.freeze({{
  ...{PREV},
  game:'{sha(game)}',
  version:'{ver}',
  colombiaDocument:'{docs['CO']}',
  japanDocument:'{docs['JP']}',
  australiaDocument:'{docs['AU']}',
  ethiopiaDocument:'{docs['ET']}'
}});
"""
if f'const {NEW}=' in t: t=re.sub(rf"const {NEW}=Object\.freeze\(\{{[\s\S]*?\n\}}\);\n",block,t)
else:
    t=t.replace("const currentSha256=",block+"const currentSha256=",1)
    a=f"game:{PREV}.game,version:{PREV}.version,player:{PREV}.player";assert t.count(a)==1,a
    t=t.replace(a,f"game:{NEW}.game,version:{NEW}.version,player:{NEW}.player")
    a=f",{PREV},sha256,currentSha256";assert t.count(a)==1,a
    t=t.replace(a,f",{PREV},{NEW},sha256,currentSha256")
open(f'{R}/tools/cq-intro-release.cjs','w',encoding='utf8').write(t)
p=f'{R}/language-skills-hub/tests/cq-r9-exact-successor.cjs';s=open(p,encoding='utf8').read()
if NEW not in s:
    for a,b in [("intro.currentSha256.game]",f"intro.{PREV}.game,intro.currentSha256.game]"),
                (f"intro.{PREV}.game].includes(gamePin)){{",f"intro.{PREV}.game,intro.{NEW}.game].includes(gamePin)){{"),
                (f"intro.{PREV}].find(",f"intro.{PREV},intro.{NEW}].find(")]:
        assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
open(p,'w',encoding='utf8').write(s)
p=f'{R}/tools/lsh-crisis-release.cjs';c=open(p,encoding='utf8').read()
if NEW not in c:
    for a,b in [(f", {PREV}}} = require('./cq-intro-release.cjs');",f", {PREV}, {NEW}}} = require('./cq-intro-release.cjs');"),(f", {PREV}].find(({{version}}) => version === digest);",f", {PREV}, {NEW}].find(({{version}}) => version === digest);")]:
        assert c.count(a)==1,(a,c.count(a));c=c.replace(a,b)
open(p,'w',encoding='utf8').write(c)
print(NEW,sha(game),ver)
