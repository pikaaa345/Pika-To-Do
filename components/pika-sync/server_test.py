# Pika Sync Server  Copyright (C) 2026 Pika To-Do contributors
# SPDX-License-Identifier: LicenseRef-PerryLink-AGPLNC-1.0
# PerryLink edition, revised 2026-12-21, version 1.0 only.
# https://github.com/PerryLink/agplnc/blob/main/LICENSE
# See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY.
import sys,os,tempfile,json,secrets,base64
tmp=tempfile.TemporaryDirectory();os.environ['PIKA_ROOT']=tmp.name
sys.path.insert(0,'server')
import service as s
s.init();db=s.db()
owner=secrets.token_hex(32);tok=secrets.token_hex(32);i=secrets.token_hex(32)
db.execute("INSERT INTO devices VALUES(?,1,0)",(s.digest(owner),))
def call(op,auth=owner,**kw):return s.api(db,dict(op=op,auth=auth,**kw))
def deny(op,**kw):
 try:call(op,**kw)
 except PermissionError:return
 raise Exception('unexpected access')
box=base64.b64encode(secrets.token_bytes(70)).decode()
deny('get',auth=tok);call('invite',id=i);call('request',id=i,hash=s.digest(tok),box=box)
deny('request',id=i,hash=s.digest(tok),box=box)
assert call('check',id=i)['box']==box
deny('get',auth=tok);call('grant',id=i,hash=s.digest(tok),box=box)
assert call('collect',auth=tok,id=i)['box']==box
assert call('put',auth=tok,base=0,cipher=box)['rev']==1
assert call('put',base=0,cipher=box)['error']=='stale'
assert call('get')['cipher']==box
deny('invite',auth=tok,id=i)
ticket=secrets.token_hex(32)
call('ask',auth=tok,ticket=ticket)
assert not call('permitted',auth=tok,ticket=ticket)['approved']
deny('permit',auth=tok,hash=s.digest(tok),ticket=ticket,allow=True)
call('permit',hash=s.digest(tok),ticket=ticket,allow=True)
assert call('permitted',auth=tok,ticket=ticket)['approved']
call('invite',auth=tok,id=secrets.token_hex(32))
deny('invite',auth=tok,id=secrets.token_hex(32))
call('leave',auth=tok);deny('get',auth=tok)
assert call('get')['cipher']==box
call('leave');deny('get');call('resume');assert call('get')['cipher']==box
deny('revoke',hash=s.digest(owner))
db.close();tmp.cleanup();print('PASS auth, enrollment, replay rejection, concurrent writes, revocation')
