#!/usr/bin/env python3
import os,json,subprocess,hashlib,shutil,re,pathlib,zipfile,sys
from pathlib import Path
root=Path.cwd()
HEAD="4f2b25863632216e1d215bc09f71753429146e4f"
BASE="1f0d03c0e7bb71e1885c4e8a4d5c0100a6021c04"
REPO="ghrab-jazyky/ghrab-jazyky.github.io"
PACK=Path("/tmp/asteroids-handoff")
if PACK.exists():raise RuntimeError("stale pack")
PACK.mkdir()
def git(*args):return subprocess.check_output(["git",*args])
assert git("rev-parse","HEAD").decode().strip()==HEAD
def put(name,data):
    p=PACK/name;p.parent.mkdir(parents=True,exist_ok=True)
    p.write_bytes(data if isinstance(data,bytes) else data.encode("utf-8"))
def gtext(*args):return git(*args).decode("utf-8")
def tree(ref):
    out={}
    for row in git("ls-tree","-r","-z",ref).split(b"\0"):
        if not row:continue
        info,p=row.split(b"\t",1);mode,kind,oid=info.decode().split()
        out[p.decode("utf-8")]={"mode":mode,"kind":kind,"blob":oid}
    return out
prod,base=tree(HEAD),tree(BASE)
ls="language-skills-hub/"
prefixes=[".github/workflows/","tools/",ls+"cteni/",ls+"poslech/",ls+"self-check/",ls+"assets/",ls+"data/",ls+"tests/",ls+"scripts/",ls+"docs/",ls+"printouts/rl-asteroids/",ls+"slovnicek/"]
roots={ls+"version.json",ls+"index.html",ls+"sw.js",ls+"manifest.webmanifest","README.md",".gitignore"}
selected={p for p in prod if p in roots or any(p.startswith(pr) for pr in prefixes)}
# Include every changed path, even if a future source selection misses it.
changes={p for p in set(prod)|set(base) if prod.get(p)!=base.get(p)}
selected|=changes&set(prod)
assert all(prod[p]["kind"]=="blob" and prod[p]["mode"] in ("100644","100755") for p in selected)
inv=[]
for p in sorted(selected):
    data=git("show",HEAD+":"+p)
    assert hashlib.sha1(f"blob {len(data)}\0".encode()+data).hexdigest()==prod[p]["blob"]
    put("SOURCE/production/"+p,data)
    inv.append({"snapshot":"production","path":p,"git_blob":prod[p]["blob"],"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()})
for p in sorted(changes&set(base)):
    data=git("show",BASE+":"+p)
    assert hashlib.sha1(f"blob {len(data)}\0".encode()+data).hexdigest()==base[p]["blob"]
    put("SOURCE/baseline/"+p,data)
    inv.append({"snapshot":"baseline","path":p,"git_blob":base[p]["blob"],"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()})
put("DIFF/object_inventory.json",json.dumps(inv,indent=2,ensure_ascii=False)+"\n")
put("DIFF/name-status.tsv",git("diff","--name-status",BASE,HEAD))
put("DIFF/diff-stat.txt",git("diff","--stat",BASE,HEAD))
put("DIFF/textual.patch",git("diff","--no-ext-diff","--no-color",BASE,HEAD,"--",".",":(exclude)*.pdf"))
put("DIFF/commit_history.txt",git("log","--format=%H%x09%aI%x09%s",BASE+".."+HEAD))
put("DIFF/scope.json",json.dumps({"base":BASE,"production":HEAD,"production_tree":gtext("rev-parse",HEAD+"^{tree}").strip(),"all_production_paths":len(prod),"included_production_paths":len(selected),"changed_paths":len(changes),"changed_pdf_count":sum(p.endswith(".pdf") for p in changes),"omitted_production_paths":sorted(set(prod)-selected)},indent=2)+"\n")
for p in ["README.md","MASTER_PROMPT_CLAUDE.md","REPRODUKCE.md","verify_bundle.py"]:
    put(p,Path("/tmp/review-instructions",p).read_bytes())
# Exact published PDF bytes and current card.
pmanifest=json.loads((PACK/"SOURCE/production"/(ls+"printouts/rl-asteroids/manifest-all.json")).read_text())
assert len(pmanifest["files"])==96
for f in pmanifest["files"]:
    data=(PACK/"SOURCE/production"/(ls+f["path"])).read_bytes()
    assert len(data)==f["bytes"] and hashlib.sha256(data).hexdigest()==f["sha256"]
assert hashlib.sha256((PACK/"SOURCE/production"/(ls+"cteni/asteroids/index.html")).read_bytes()).hexdigest()=="b2f1e441f0fab4d55909b1ebf606f56dc2ba3a6ae5040ad3656b46826c087bd1"
# Collect only public CI metadata / relevant log lines, never credentials or env dumps.
runs=[46300204225,46303354914,46308550991,46309856352,46364160565,46366210016,46366498114,46366833676,46368523423,46369495351,46375398337,46406128439,46406448530,46425208692]
missing=[]
def api(endpoint):
    return json.loads(subprocess.check_output(["gh","api",endpoint],stderr=subprocess.DEVNULL,timeout=60))
for rid in runs:
    try:
        run=api(f"repos/{REPO}/actions/runs/{rid}")
        jobs=api(f"repos/{REPO}/actions/runs/{rid}/jobs?per_page=100")
        artifacts=api(f"repos/{REPO}/actions/runs/{rid}/artifacts?per_page=100")
        kept={k:run.get(k) for k in ("id","name","status","conclusion","head_sha","event","created_at","updated_at","html_url","run_attempt")}
        kept["jobs"]=[{k:j.get(k) for k in ("id","name","status","conclusion","html_url","started_at","completed_at","steps")} for j in jobs["jobs"]]
        kept["artifacts"]=[{k:j.get(k) for k in ("id","name","size_in_bytes","expired")} for j in artifacts["artifacts"]]
        put(f"EVIDENCE/runs/{rid}.json",json.dumps(kept,indent=2,ensure_ascii=False)+"\n")
    except Exception as e:missing.append({"run":rid,"error":str(e)})
for pr,sha in [(191,"69618bc97c091af6cf803c32c48ff06c38f2869d"),(193,"fe605508ff8b8de4013d7aa624f9934882df55eb")]:
    try:
        j=api(f"repos/{REPO}/pulls/{pr}")
        checks=api(f"repos/{REPO}/commits/{sha}/check-runs?per_page=100")
        kept={k:j.get(k) for k in ("number","title","html_url","merged","merged_at","merge_commit_sha","changed_files","commits")}
        kept["certified_head"]=sha
        kept["total_checks"]=checks["total_count"]
        kept["checks"]=[{k:c.get(k) for k in ("name","status","conclusion","details_url","completed_at")} for c in checks["check_runs"]]
        put(f"EVIDENCE/pr-{pr}-checks.json",json.dumps(kept,indent=2,ensure_ascii=False)+"\n")
    except Exception as e:missing.append({"pr":pr,"error":str(e)})
# Targeted log extracts (full raw runner logs remain linked).
jobs=[141701619758,141701702340,141701702361,141701702403,141679807876,141679807962,141682504372,141682857608,141804819305,141805935228,141870308576,141870600488]
for jid in jobs:
    try:
        raw=subprocess.check_output(["gh","api",f"repos/{REPO}/actions/jobs/{jid}/logs"],stderr=subprocess.DEVNULL,timeout=60).decode("utf-8",errors="replace")
        # Strip ANSI; include actual test results, assertions, relevant summary lines.
        raw=re.sub(r"\x1b\[[0-9;]*m","",raw)
        keep=[l[:3000] for l in raw.splitlines() if re.search(r"✔|✖|ℹ (tests|pass|fail|skipped)|\bPASS[: ]|AssertionError|expected|actual|[Dd]eployment status|Evaluated environment url|Blank or near-empty PDF|##\[error\]",l) and not re.search(r"(?i)authorization:|bearer |token=|password=|secret=",l)]
        put(f"EVIDENCE/log-extracts/{jid}.txt",f"Filtered job log; full source https://github.com/{REPO}/actions/runs/ (job ID {jid})\n"+"\n".join(keep)+"\n")
    except Exception as e:missing.append({"job":jid,"error":str(e)})
try:
    d=Path("/tmp/production-evidence");d.mkdir()
    subprocess.check_call(["gh","run","download","46425208692","-R",REPO,"-n","lsh-published-file-manifest","-D",str(d)],timeout=120)
    f=next(d.rglob("publication-manifest.json"))
    m=json.loads(f.read_text());assert m["sha"]==HEAD and m["asteroids"]["sha256"]=="b2f1e441f0fab4d55909b1ebf606f56dc2ba3a6ae5040ad3656b46826c087bd1"
    put("EVIDENCE/publication-manifest.json",f.read_bytes())
except Exception as e:missing.append({"artifact":"publication-manifest","error":str(e)})
put("EVIDENCE/retrieval-limitations.json",json.dumps(missing,indent=2,ensure_ascii=False)+"\n")
# Byte-for-byte integrity inventory for the final downloadable handoff.
sums=[]
for f in sorted(PACK.rglob("*")):
    if f.is_file():sums.append(hashlib.sha256(f.read_bytes()).hexdigest()+"  "+str(f.relative_to(PACK)))
put("SHA256SUMS.txt","\n".join(sums)+"\n")
subprocess.check_call(["python3",str(PACK/"verify_bundle.py")])
dest=Path("/tmp/LSH_ASTEROIDS_RA05_CLAUDE_REVIEW.zip")
with zipfile.ZipFile(dest,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for f in sorted(PACK.rglob("*")):
        if f.is_file():z.write(f,str(f.relative_to(PACK)))
print(json.dumps({"zip":str(dest),"bytes":dest.stat().st_size,"files":len(sums)+1,"prod":len(selected),"baseline":len(changes&set(base)),"missing_evidence":missing},ensure_ascii=False))
