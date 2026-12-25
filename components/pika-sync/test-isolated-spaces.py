# Pika Sync Server  Copyright (C) 2026 Pika To-Do contributors
# SPDX-License-Identifier: LicenseRef-PerryLink-AGPLNC-1.0
# PerryLink edition, revised 2026-12-21, version 1.0 only.
# https://github.com/PerryLink/agplnc/blob/main/LICENSE
# See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY.
import os,tempfile,pathlib,hashlib,sys,secrets,base64,json,sqlite3,subprocess
from pathlib import Path
tmp=tempfile.TemporaryDirectory()
os.environ['PIKA_ROOT']=tmp.name
sys.path.insert(0,'server')
import service as s
def token():return secrets.token_hex(32)
def body():return base64.b64encode(os.urandom(100)).decode()
a,b=token(),token()
def provision(k,op='add-personal',ok=True):
 r=subprocess.run([sys.executable,'-B','server/service.py',op],input=s.digest(k).encode(),capture_output=True)
 assert (r.returncode==0)==ok,r.stderr.decode(errors="replace")
def call(t,op,**data):return s.execute(dict(auth=t,op=op,**data))
def deny(t,op,**data):
 try:call(t,op,**data)
 except (ValueError,PermissionError):return
 raise AssertionError('unexpected access')
provision(a,'init')
old=body();call(a,'put',base=0,cipher=old)
file=body();call(a,'put-blob',id=s.digest(file),cipher=file)
initial=s.DB.read_bytes()
provision(a,ok=False)
provision(b);provision(b);provision(token(),ok=False)
assert s.DB.read_bytes()==initial
assert call(b,'get')['rev']==0
deny(b,'get-blob',id=s.digest(file));deny(token(),'get')
new=body();assert call(b,'put',base=0,cipher=new)['rev']==1
assert call(a,'get')['cipher']==old and call(b,'get')['cipher']==new
def join(owner,other):
 ident=token();mobile=token()
 call(owner,'invite',id=ident)
 s.execute(dict(op='request',id=ident,hash=s.digest(mobile),box=body()))
 deny(other,'grant',id=ident,hash=s.digest(mobile),box=body())
 answer=body();call(owner,'grant',id=ident,hash=s.digest(mobile),box=answer)
 assert call(mobile,'collect',id=ident)['box']==answer
 assert call(mobile,'get')==call(owner,'get')
 assert call(mobile,'get')!=call(other,'get')
 return mobile
phone=join(b,a);testphone=join(a,b)
assert call(phone,'put',base=1,cipher=body())['rev']==2
assert call(testphone,'get')['cipher']==old
assert call(a,'get')['rev']==1
assert call(b,'get')['rev']==2
assert {d['hash'] for d in call(a,'devices')['devices']}.isdisjoint(d['hash'] for d in call(b,'devices')['devices'])
call(b,'revoke',hash=s.digest(phone));deny(phone,'get')
assert call(testphone,'get')['cipher']==old
deny(a,'add-personal')
print('PASS isolated provisioning, resume, occupied rejection, invitation routing, independent revisions, devices, revocation and attachment isolation')
tmp.cleanup()

