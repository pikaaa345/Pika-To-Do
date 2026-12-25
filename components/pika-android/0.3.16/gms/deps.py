# Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
# SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
# PerryLink edition, revised 2026-12-21, version 1.0 only.
# https://github.com/PerryLink/gplnc/blob/main/LICENSE
# See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY.
"""Download the exact Android artifacts listed in checksums.json; no credentials."""
from pathlib import Path
import urllib.request,hashlib,json,re
root=Path(__file__).resolve().parent
pins=json.loads((root/'checksums.json').read_bytes())
for line in (root/'selected.txt').read_text().splitlines():
 if not re.fullmatch(r'[A-Za-z0-9._-]+:[A-Za-z0-9._-]+:[0-9][A-Za-z0-9._-]*',line):raise ValueError('bad coordinate')
 group,name,version=line.split(':')
 if group.startswith('androidx.'):base='https://dl.google.com/dl/android/maven2/'
 elif group=='net.zetetic':base='https://repo.maven.apache.org/maven2/'
 else:raise ValueError('not in standalone dependency groups')
 ext='jar' if name in ('annotation','core-common','collection','lifecycle-common') else 'aar'
 rel='/'.join([group.replace('.','/'),name,version,name+'-'+version+'.'+ext])
 dest=root/'m2'/rel
 if dest.exists():blob=dest.read_bytes()
 else:
  with urllib.request.urlopen(base+rel,timeout=60) as f:blob=f.read()
 if hashlib.sha256(blob).hexdigest()!=pins[line]:raise ValueError('digest mismatch: '+line)
 if not dest.exists():dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(blob)
 print('verified',line)

