# Pika Sync Server  Copyright (C) 2026 Pika To-Do contributors
# SPDX-License-Identifier: LicenseRef-PerryLink-AGPLNC-1.0
# PerryLink edition, revised 2026-12-21, version 1.0 only.
# https://github.com/PerryLink/agplnc/blob/main/LICENSE
# See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY.
"""Pika private mailbox. Legacy and independent personal mailboxes. No request logging."""
import os,sys,ssl,sqlite3,json,re,hashlib,time,threading,contextlib,collections,base64
import shutil
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
ROOT=Path(os.environ.get("PIKA_ROOT","/var/lib/pika-sync"))
DB=ROOT/'mail.db'
def db(file=DB,existing=False):
 c=sqlite3.connect(file.as_uri()+'?mode=rw' if existing else file,uri=existing,timeout=8,isolation_level=None)
 c.row_factory=sqlite3.Row
 c.execute('PRAGMA trusted_schema=OFF')
 return c
def init(file=DB):
 with contextlib.closing(db(file)) as c:
  c.executescript("""
  CREATE TABLE IF NOT EXISTS devices(hash TEXT PRIMARY KEY, owner INTEGER, added INTEGER);
  CREATE TABLE IF NOT EXISTS profiles(hash TEXT PRIMARY KEY, label TEXT, synced INTEGER, active INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE IF NOT EXISTS permits(hash TEXT PRIMARY KEY, ticket TEXT NOT NULL, until INTEGER NOT NULL, approved INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS entries(rev INTEGER PRIMARY KEY,cipher TEXT,at INTEGER);
  CREATE TABLE IF NOT EXISTS invitations(id TEXT PRIMARY KEY,creator TEXT,expiry INTEGER,token TEXT,request TEXT,reply TEXT);
  CREATE TABLE IF NOT EXISTS visual(singleton INTEGER PRIMARY KEY CHECK(singleton=1),rev INTEGER NOT NULL,cipher TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS staged(id TEXT PRIMARY KEY,cipher TEXT);
  CREATE TABLE IF NOT EXISTS payloads(id TEXT PRIMARY KEY,cipher TEXT);
  """)
def digest(s):return hashlib.sha256(s.encode('ascii')).hexdigest()
def key(x):
 if not isinstance(x,str) or not re.fullmatch('[a-f0-9]{64}',x):raise ValueError()
 return x
def blob(x,limit):
 if not isinstance(x,str) or not 36<=len(x)<=limit or not re.fullmatch('[a-zA-Z0-9+/=]+',x):raise ValueError()
 if len(base64.b64decode(x,validate=True))<28:raise ValueError()
 return x
def api(c,r):
 op=r['op'];now=int(time.time())
 if op=='health':return {'v':1}
 q=c.execute
 q('DELETE FROM invitations WHERE expiry<=?',(now,))
 if op=='request':
  row=q('UPDATE invitations SET request=?,token=? WHERE id=? AND request IS NULL',(blob(r['box'],4096),key(r['hash']),key(r['id'])))
  if not row.rowcount:raise PermissionError()
  return {}
 auth=digest(key(r['auth']))
 if op=='collect':
  v=q('SELECT reply FROM invitations WHERE id=? AND token=?',(key(r['id']),auth)).fetchone()
  if not v:raise PermissionError()
  return {'box':v[0]}
 acc=q('SELECT owner FROM devices WHERE hash=?',(auth,)).fetchone()
 if not acc:raise PermissionError()
 q('DELETE FROM permits WHERE until<=?',(now,))
 def remove(k):
  q('DELETE FROM invitations WHERE creator=? OR token=?',(k,k))
  q('DELETE FROM permits WHERE hash=?',(k,))
  q('DELETE FROM profiles WHERE hash=?',(k,))
  q('DELETE FROM devices WHERE hash=? AND owner=0',(k,))
 if op=='leave':
  if not acc[0]:remove(auth)
  else:
   q('UPDATE profiles SET active=0 WHERE hash=?',(auth,))
   q('INSERT OR IGNORE INTO profiles(hash,active) VALUES(?,0)',(auth,))
   q('DELETE FROM invitations');q('DELETE FROM permits')
  return {}
 if op=='resume' and acc[0]:
  q('UPDATE profiles SET active=1 WHERE hash=?',(auth,));return {}
 if q('SELECT 1 FROM profiles WHERE hash=? AND active=0',(auth,)).fetchone():raise PermissionError()
 if op=='source':
  folder=Path(__file__).resolve().parent
  names=('service.py','install.py','LICENSE','NOTICE','COPYRIGHT')
  files={}
  for name in names:
   p=folder/name
   if p.is_symlink() or not p.is_file() or p.stat().st_size>512000:raise ValueError()
   files[name]=p.read_bytes().decode('utf8')
  return dict(files=files)
 if op in ('profile','ack'):
  q('INSERT OR IGNORE INTO profiles(hash) VALUES(?)',(auth,))
  if 'label' in r:q('UPDATE profiles SET label=COALESCE(label,?) WHERE hash=?',(blob(r['label'],2048),auth))
  if op=='ack':q('UPDATE profiles SET synced=? WHERE hash=?',(now,auth))
  return {}
 if op=='rename':
  k=key(r['hash'])
  if not q('SELECT 1 FROM devices WHERE hash=?',(k,)).fetchone():raise PermissionError()
  q('INSERT INTO profiles(hash,label) VALUES(?,?) ON CONFLICT(hash) DO UPDATE SET label=excluded.label',(k,blob(r['label'],2048)))
  return {}
 if op=='ask':
  if acc[0]:raise ValueError()
  q('INSERT OR REPLACE INTO permits VALUES(?,?,?,0)',(auth,key(r['ticket']),now+300));return {}
 if op=='permit':
  if not acc[0]:raise PermissionError()
  k=key(r['hash']);ticket=key(r['ticket'])
  if r.get('allow') is True:
   if not q('UPDATE permits SET approved=1 WHERE hash=? AND ticket=? AND approved=0',(k,ticket)).rowcount:raise PermissionError()
  else:q('DELETE FROM permits WHERE hash=? AND ticket=?',(k,ticket))
  return {}
 if op=='withdraw':
  q('DELETE FROM permits WHERE hash=? AND ticket=?',(auth,key(r['ticket'])));return {}
 if op=='permitted':
  z=q('SELECT approved FROM permits WHERE hash=? AND ticket=?',(auth,key(r['ticket']))).fetchone()
  if not z:raise PermissionError()
  return {'approved':bool(z[0])}
 if op=='invite':
  if not acc[0] and not q('DELETE FROM permits WHERE hash=? AND approved=1',(auth,)).rowcount:raise PermissionError()
  q('DELETE FROM invitations WHERE creator=?',(auth,))
  q("INSERT INTO invitations VALUES(?,?,?,NULL,NULL,NULL)",(key(r['id']),auth,now+300));return {}
 if op in ('check','grant','cancel'):
  v=q('SELECT * FROM invitations WHERE id=? AND creator=?',(key(r['id']),auth)).fetchone()
  if not v:raise PermissionError()
  if op=='check':return {'box':v['request'],'hash':v['token']}
  if op=='cancel':
   q('DELETE FROM invitations WHERE id=?',(r['id'],));return {}
  if v['reply'] or v['token']!=key(r['hash']):raise PermissionError()
  if q('SELECT count(*) FROM devices').fetchone()[0]>=16:raise ValueError()
  q('INSERT INTO devices VALUES(?,0,?)',(v['token'],now))
  q('UPDATE invitations SET reply=? WHERE id=?',(blob(r['box'],4096),r['id']));return {}
 if op=='devices':
  return {'devices':[dict(x) for x in q('SELECT d.hash,d.owner,d.added,p.label,p.synced FROM devices d LEFT JOIN profiles p ON d.hash=p.hash WHERE COALESCE(p.active,1)=1 ORDER BY d.owner DESC,d.added,d.hash')], 'requests':[dict(x) for x in q('SELECT hash,ticket FROM permits WHERE approved=0')] if acc[0] else []}
 if op in ('stage','rotate'):
  if not acc[0]:raise PermissionError()
  last=q('SELECT COALESCE(max(rev),0) FROM entries').fetchone()[0]
  if last!=r['base']:return {'error':'stale'}
  if op=='stage':
   body=blob(r['cipher'],1600000)
   if key(r['id'])!=digest(body):raise ValueError()
   if r.get('first'):q('DELETE FROM staged')
   count,size=q('SELECT count(*),COALESCE(sum(length(cipher)),0) FROM staged').fetchone()
   if count>=16384 or size+len(body)>1024**3:raise OverflowError()
   q('INSERT OR IGNORE INTO staged VALUES(?,?)',(r['id'],body));return {}
  if not q('SELECT 1 FROM devices WHERE hash=? AND owner=0',(key(r['hash']),)).fetchone():raise PermissionError()
  if sorted(x[0] for x in q('SELECT id FROM staged'))!=sorted(r['ids']) and r['ids']:return {'error':'stale'}
  new=key(r['newOwner'])
  if q('SELECT 1 FROM devices WHERE hash=?',(new,)).fetchone():raise ValueError()
  body=blob(r['cipher'],12000000)
  if q('SELECT 1 FROM visual').fetchone():
   if 'look' not in r:raise ValueError()
   q('UPDATE visual SET rev=?,cipher=? WHERE singleton=1',(last+1,blob(r['look'],2000000)))
  for table in ('profiles','invitations','permits','devices','entries','payloads'):q('DELETE FROM '+table)
  if r['ids']:q('INSERT INTO payloads SELECT id,cipher FROM staged')
  q('DELETE FROM staged')
  q('INSERT INTO entries VALUES(?,?,?)',(last+1,body,now))
  q('INSERT INTO devices VALUES(?,1,?)',(new,now))
  return {'rev':last+1}
 if op=='revoke':
  if not acc[0]:raise PermissionError()
  k=key(r['hash'])
  if not q('SELECT 1 FROM devices WHERE hash=? AND owner=0',(k,)).fetchone():raise PermissionError()
  remove(k);return {}
 if op=='get-blob':
  x=q('SELECT cipher FROM payloads WHERE id=?',(key(r['id']),)).fetchone()
  if not x:raise ValueError()
  return {'cipher':x[0]}
 if op=='put-blob':
  cipher=blob(r['cipher'],1600000)
  if digest(cipher)!=key(r['id']):raise ValueError()
  if q('SELECT 1 FROM payloads WHERE id=?',(r['id'],)).fetchone():return {}
  if q('SELECT count(*) FROM payloads').fetchone()[0]>=16384 or q('SELECT COALESCE(sum(length(cipher)),0) FROM payloads').fetchone()[0]+len(cipher)>1024**3:raise OverflowError()
  q('INSERT OR IGNORE INTO payloads VALUES(?,?)',(r['id'],cipher));return {}
 last=q('SELECT COALESCE(max(rev),0) FROM entries').fetchone()[0]
 if op=='get':
  extra={}
  if r.get('visual')==1:
   v=q('SELECT rev,cipher FROM visual WHERE singleton=1').fetchone()
   extra={'lookRev':v[0] if v else 0,'look':v[1] if v else None}
  return {**extra,'rev':last,'cipher':q('SELECT cipher FROM entries WHERE rev=?',(last,)).fetchone()[0] if last and r.get('since')!=last else None}
 if op=='put':
  if r.get('base')!=last:return {'error':'stale'}
  if 'look' in r:
   q('INSERT OR REPLACE INTO visual VALUES(1,?,?)',(last+1,blob(r['look'],2000000)))
  q('INSERT INTO entries VALUES(?,?,?)',(last+1,blob(r['cipher'],12000000),now))
  q('DELETE FROM entries WHERE rev<=?',(last-7,));return {'rev':last+1}
 raise ValueError()
# Bounded, memory-only admission budget. Never log source addresses.
_gate=threading.Lock()
_buckets=collections.OrderedDict()
def admit(source):
 with _gate:
  now=time.monotonic()
  tokens,ts=_buckets.pop(source,(75,now))
  tokens=min(75,tokens+12*max(0,now-ts))
  _buckets[source]=(max(0,tokens-1),now)
  if len(_buckets)>2048:_buckets.popitem(last=False)
  return tokens>=1
PERSONAL=ROOT/'personal.db'
def owner_ok(file,owner):
 with contextlib.closing(sqlite3.connect(file.as_uri()+'?mode=ro',uri=True)) as c:
  return bool(c.execute('SELECT 1 FROM devices WHERE owner=1 AND hash=?',(owner,)).fetchone())

def provision_personal(owner):
 # Local SSH administrator operation only. Never accept database paths over HTTP.
 import tempfile
 key(owner)
 if DB.is_symlink() or not DB.is_file() or PERSONAL.is_symlink():raise PermissionError()
 if owner_ok(DB,owner):raise PermissionError()
 if not PERSONAL.exists():
  with tempfile.TemporaryDirectory(dir=ROOT,prefix='.provision-') as folder:
   scratch=Path(folder)/'new.db'
   init(scratch)
   with contextlib.closing(db(scratch)) as c:
    c.execute('INSERT INTO devices VALUES(?,1,?)',(owner,int(time.time())))
    if c.execute('PRAGMA quick_check').fetchone()[0]!='ok':raise ValueError()
   scratch.chmod(0o600)
   try:os.link(scratch,PERSONAL)
   except FileExistsError:pass
 if PERSONAL.is_symlink() or not owner_ok(PERSONAL,owner):raise PermissionError()

def mailbox(r):
 # Older clients send only a random credential or one-time pairing id.
 # Locate the unique matching mailbox. api() rechecks rights inside the transaction.
 if r.get('op')=='health':return DB
 if PERSONAL.is_symlink() or DB.is_symlink():raise PermissionError()
 if not PERSONAL.exists():return DB
 if r.get('op') in ('request','collect'):
  query='SELECT 1 FROM invitations WHERE id=? AND expiry>?'
  args=(key(r['id']),int(time.time()))
 else:
  query='SELECT 1 FROM devices WHERE hash=?'
  args=(digest(key(r['auth'])),)
 matches=[]
 for f in (DB,PERSONAL):
  with contextlib.closing(sqlite3.connect(f.as_uri()+'?mode=ro',uri=True,timeout=8)) as c:
   c.execute('PRAGMA trusted_schema=OFF')
   if c.execute(query,args).fetchone():matches.append(f)
 if len(matches)!=1:raise PermissionError()
 return matches[0]

def execute(r):
 if r.get('op')=='health':return {'v':1}
 with contextlib.closing(db(mailbox(r),existing=True)) as c:
  c.execute('BEGIN IMMEDIATE')
  result=api(c,r)
  c.commit()
  return result


class Handler(BaseHTTPRequestHandler):
 def log_error(self,*args):pass
 def version_string(self):return 'Pika'
 def log_message(self,*a):pass
 def do_POST(self):
  try:
   if self.path!='/v1' or self.headers.get('Transfer-Encoding'):raise ValueError()
   n=int(self.headers['Content-Length'])
   if not 1<=n<=12100000:raise ValueError()
   raw_body=self.rfile.read(n)
   if len(raw_body)!=n:raise ValueError()
   obj=json.loads(raw_body)
   if not isinstance(obj,dict):raise ValueError()
   if obj.get('op') in ('put','put-blob','stage','rotate') and shutil.disk_usage(ROOT).free<256*1024*1024:raise OverflowError()
   out=execute(obj)
  except PermissionError:out={'error':'denied'}
  except OverflowError:out={'error':'quota'}
  except Exception:out={'error':'invalid'}
  raw=json.dumps(out,separators=(',',':')).encode('ascii')
  self.send_response(200);self.send_header('Connection','close');self.send_header('Cache-Control','no-store');self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw)
class Server(ThreadingHTTPServer):
 def server_bind(self):
  # Keep large TLS handshakes and encrypted payloads portable on paths with
  # a smaller effective MTU. Only this listener is affected. No TLS downgrade.
  if sys.platform.startswith('linux'):
   import socket
   self.socket.setsockopt(socket.IPPROTO_TCP,socket.TCP_MAXSEG,1200)
  super().server_bind()
 allow_reuse_address=True
 daemon_threads=True
 slots=threading.BoundedSemaphore(5)
 def process_request(self,s,addr):
  if not admit(addr[0]) or not self.slots.acquire(False):s.close();return
  super().process_request(s,addr)
 def process_request_thread(self,s,addr):
  try:
   s.settimeout(14)
   with ctx.wrap_socket(s,server_side=True) as client:
    self.finish_request(client,addr)
    client.settimeout(0.08)
    try:
     plain=client.unwrap()
     plain.close()
    except (ssl.SSLError, OSError):pass
  except Exception:pass
  finally:s.close();self.slots.release()
if __name__=='__main__':
 os.umask(0o077)
 if sys.argv[1:]==['add-personal']:
  provision_personal(sys.stdin.readline().strip());sys.exit()
 init()
 if sys.argv[1:]==['init']:
  with contextlib.closing(db()) as c:
   c.execute('BEGIN IMMEDIATE')
   if c.execute('SELECT count(*) FROM devices').fetchone()[0]:raise SystemExit('already initialized')
   c.execute('INSERT INTO devices VALUES(?,1,?)',(key(sys.stdin.readline().strip()),int(time.time())));c.commit()
  sys.exit()
 if PERSONAL.is_file() and not PERSONAL.is_symlink():init(PERSONAL)
 ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER);ctx.minimum_version=ssl.TLSVersion.TLSv1_2
 ctx.load_cert_chain(ROOT/'tls.pem',ROOT/'tls.key')
 Server((os.environ.get('PIKA_BIND','0.0.0.0'),int(os.environ.get('PIKA_PORT','8443'))),Handler).serve_forever()


