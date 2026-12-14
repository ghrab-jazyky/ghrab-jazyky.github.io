#!/usr/bin/env python3
"""Register the new CQ build as `mobileInstructionsRelease`, following the #242-#244 pattern."""
import hashlib,json,re,base64,subprocess
import os
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'))
sha=lambda b:hashlib.sha256(b).hexdigest()
game_p=f'{R}/language-skills-hub/konverzace/christmas-quest/index.html'
ver_p=f'{R}/language-skills-hub/version.json'
game=open(game_p,'rb').read();g=game.decode()
docs={k:sha(base64.b64decode(re.search(rf'window\.CQ_{k}_DOCUMENT="([^"]+)"',g).group(1))) for k in ['CO','JP','AU','ET']}
# version.json: replace the CQ hash (structure kept byte-for-byte otherwise)
v=open(ver_p,encoding='utf8').read()
old=re.search(r'"cl-christmas-quest": "([0-9a-f]{64})"',v).group(1)
v=v.replace(f'"cl-christmas-quest": "{old}"',f'"cl-christmas-quest": "{sha(game)}"');open(ver_p,'w',encoding='utf8').write(v)
ver=sha(open(ver_p,'rb').read())
t=open(f'{R}/tools/cq-intro-release.cjs',encoding='utf8').read()
block=f"""const mobileInstructionsRelease=Object.freeze({{
  ...classroomRelease,
  game:'{sha(game)}',
  version:'{ver}',
  colombiaDocument:'{docs['CO']}',
  japanDocument:'{docs['JP']}',
  australiaDocument:'{docs['AU']}',
  ethiopiaDocument:'{docs['ET']}'
}});
"""
if 'const mobileInstructionsRelease' in t:
    t=re.sub(r"const mobileInstructionsRelease=Object\.freeze\(\{[\s\S]*?\n\}\);\n",block,t)
else:
    t=t.replace("const currentSha256=",block+"const currentSha256=",1)
    t=t.replace("game:classroomRelease.game,version:classroomRelease.version,player:classroomRelease.player","game:mobileInstructionsRelease.game,version:mobileInstructionsRelease.version,player:mobileInstructionsRelease.player")
    t=t.replace("sceneZoomRelease,classroomRelease,sha256,currentSha256","sceneZoomRelease,classroomRelease,mobileInstructionsRelease,sha256,currentSha256")
open(f'{R}/tools/cq-intro-release.cjs','w',encoding='utf8').write(t)
s=open(f'{R}/language-skills-hub/tests/cq-r9-exact-successor.cjs',encoding='utf8').read()
if 'mobileInstructionsRelease' not in s:
    s=s.replace("intro.sceneZoomRelease.game,intro.currentSha256.game]","intro.sceneZoomRelease.game,intro.classroomRelease.game,intro.currentSha256.game]",1)
    s=s.replace("intro.sceneZoomRelease.game,intro.classroomRelease.game].includes(gamePin)){","intro.sceneZoomRelease.game,intro.classroomRelease.game,intro.mobileInstructionsRelease.game].includes(gamePin)){",1)
    s=s.replace("intro.sceneZoomRelease,intro.classroomRelease].find(","intro.sceneZoomRelease,intro.classroomRelease,intro.mobileInstructionsRelease].find(",1)
    assert s.count('mobileInstructionsRelease')==2 and s.count('intro.classroomRelease.game,intro.currentSha256.game]')==1,'successor test anchors'
open(f'{R}/language-skills-hub/tests/cq-r9-exact-successor.cjs','w',encoding='utf8').write(s)
c=open(f'{R}/tools/lsh-crisis-release.cjs',encoding='utf8').read()
if 'mobileInstructionsRelease' not in c:
    c=c.replace("sceneZoomRelease, classroomRelease} = require('./cq-intro-release.cjs');","sceneZoomRelease, classroomRelease, mobileInstructionsRelease} = require('./cq-intro-release.cjs');",1)
    c=c.replace("sceneZoomRelease, classroomRelease].find(({version}) => version === digest);","sceneZoomRelease, classroomRelease, mobileInstructionsRelease].find(({version}) => version === digest);",1)
    assert c.count('mobileInstructionsRelease')==2,'crisis anchors'
open(f'{R}/tools/lsh-crisis-release.cjs','w',encoding='utf8').write(c)
print(json.dumps({'game':sha(game),'version':ver,**docs},indent=1))
