#!/usr/bin/env python3
from pathlib import Path
import hashlib,sys
root=Path(__file__).resolve().parent
items=[line.split("  ",1) for line in (root/"SHA256SUMS.txt").read_text(encoding="utf-8").splitlines() if line]
errors=[]
for expected,rel in items:
    p=root/rel
    if not p.is_file(): errors.append("missing: "+rel);continue
    actual=hashlib.sha256(p.read_bytes()).hexdigest()
    if expected!=actual:errors.append("hash mismatch: "+rel)
expected_paths={rel for _,rel in items}
actual_paths={str(p.relative_to(root)) for p in root.rglob("*") if p.is_file() and p.name!="SHA256SUMS.txt"}
for rel in sorted(actual_paths-expected_paths):errors.append("unexpected: "+rel)
print(f"Verified {len(items)} files; {len(errors)} errors")
for err in errors:print(err)
sys.exit(bool(errors))
