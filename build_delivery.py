from pathlib import Path
import argparse,base64,json,re,subprocess,os,tempfile
root=Path(__file__).resolve().parent
d=root/'site'
parser=argparse.ArgumentParser()
parser.add_argument('--check',action='store_true')
parser.add_argument('--offline',type=Path,help='Output HTML alongside Pika-Release-<tag>/')
parser.add_argument('--probe',type=Path,help='Explicitly trusted local PikaCLI.exe')
args=parser.parse_args()
meta=json.loads((root/'release-info.json').read_bytes())
for key in ('android','windows','tag'):
 if not re.fullmatch(r'[0-9a-zA-Z.-]+',meta[key]) or '..' in meta[key]:raise ValueError(key)
def render(name):
 text=(d/name).read_text('utf8')
 for key in ('android','windows','tag'):text=text.replace('{{'+key+'}}',meta[key])
 return text
def emit(path,text):
 data=text.encode('utf8')
 if args.check:
  if path.read_bytes()!=data:raise ValueError('Stale file '+path.name)
 else:path.write_bytes(data)
for lang in ('zh','en'):
 for kind in ('webp','png'):
  asset=d/'assets'/('sync-'+lang+'.'+kind)
  if not asset.is_file() or asset.stat().st_size<1024:raise ValueError('Missing sync illustration')
docs={'zh':render('AGENT.md.in'),'en':render('AGENT.en.md.in')}
read=set('task_lists task_list task_today task_search task_get task_children task_history'.split())
write=set('task_add task_edit task_plan task_newList task_complete'.split())
for doc in docs.values():
 if set(re.findall(r'task_[a-zA-Z]+',doc))!=read|write:raise ValueError('MCP guide drift')
if args.probe:
 exe=args.probe.resolve(strict=True)
 if exe.name.lower()!='pikacli.exe':raise ValueError('Expected PikaCLI.exe')
 with tempfile.TemporaryDirectory(prefix='PikaDemo-') as tmp:
  def run(argv,body=''):
   p=subprocess.run([str(exe),*argv],input=body.encode(),cwd=tmp,env={**os.environ,'SONGJIAN_DATA_DIR':tmp},check=True,capture_output=True,timeout=20)
   return [json.loads(x) for x in p.stdout.splitlines()]
  if run(['--version'])[0]['version']!=meta['windows']:raise ValueError('CLI version')
  run(['--write','add','-'],json.dumps(dict(revision=0,title='Temporary MCP test',fields={'day':__import__('datetime').date.today().isoformat()})))
  for argv,want in [(['mcp'],read),(['--write','mcp'],read|write)]:
   request={'jsonrpc':'2.0','id':1,'method':'tools/list','params':{}}
   init=dict(jsonrpc='2.0',id=0,method='initialize',params=dict(protocolVersion='2025-06-18',capabilities={},clientInfo=dict(name='release-check',version='1')))
   result=run(argv,json.dumps(init)+'\n'+json.dumps(request)+'\n')
   if {i['name'] for i in result[-1]['result']['tools']}!=want:raise ValueError('Tool permission drift')
if (root/'components').is_dir():
 if json.loads((root/'components/task-desktop/package.json').read_bytes())['version']!=meta['windows'] or not (root/'components/pika-android'/meta['android']/'README.md').is_file():raise ValueError('Project version drift')
t=render('index.template.html').replace('@@story',render('sync.html'))
icons={'code':'M8 6l-6 6 6 6m8-12 6 6-6 6m-2-15-4 18','globe':'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c5.4 4.6 5.4 15.4 0 20C6.6 17.4 6.6 6.6 12 2','arrow':'M4 12h16m-6-6 6 6-6 6','next':'m9 5 7 7-7 7','prev':'m15 5-7 7 7 7','down':'M5 8l7 7 7-7','menu':'M3 6h18M3 12h18M3 18h18','expand':'M8 3H3v5m13-5h5v5M8 21H3v-5m13 5h5v-5','download':'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4','steps':'M3 6l2 2 4-5M3 16l2 2 4-5m4-7h8m-8 10h8','book':'M12 5Q7 2 2 4v16q5-2 10 1 5-3 10-1V4q-5-2-10 1v16','sun':'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2','list':'M8 3H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-8M7 11l5 5 9-13','laptop':'M4 17V6q0-1 1-1h14q1 0 1 1v11M2 17h20l-2 3H4Z','phone':'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2M11 19h2','shield':'M12 2Q6 5 3 5v6c0 5 4 9 9 11 5-2 9-6 9-11V5Q17 5 12 2M8 12l3 3 5-6','cloud':'M7 19a5 5 0 0 1-1-10 6.6 6.6 0 0 1 13 1 4.6 4.6 0 0 1-1 9Z','lock':'M7 10V7a5 5 0 1 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M12 14v3','help':'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2m0 3h.01','plus':'M4 12h16M12 4v16','close':'M6 6l12 12M6 18 18 6'}
special={'windows':'<path d="M3 4H21V16H3ZM9 20H15M12 16V20M6 12H18"/>','android':'<path d="M8 2.5H16Q19 2.5 19 6V18Q19 21.5 16 21.5H8Q5 21.5 5 18V6Q5 2.5 8 2.5ZM10 18H14"/>'}
icons['spark']='M10 3c-.8 6-2.2 7.8-8 9 5.8 1.2 7.2 3 8 9 .8-6 2.2-7.8 8-9-5.8-1.2-7.2-3-8-9M19 2v6M16 5h6'
syms='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+''.join('<symbol id="i-'+k+'" viewBox="0 0 24 24">'+(v if k in special else '<path d="'+v+'"/>')+'</symbol>'for k,v in {**icons,**special}.items())+'</defs></svg>'
t=t.replace('@@symbols',syms)
t=re.sub(r'\[\[([^|]+)\|([^\]]+)\]\]',lambda m:'<span class="zh">'+m[1]+'</span><span class="en">'+m[2]+'</span>',t)
def inline(p,mime):return 'data:image/'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()
t=t.replace('@@logo',inline(d/'assets/logo.png','png'))
t=re.sub(r'@@([a-z]+)',lambda m:'<svg aria-hidden="true" class="ic"><use href="#i-'+m[1]+'"/></svg>' if m[1] in {**icons,**special} else m[0],t)
pics={p.stem:inline(p,'jpeg')for p in (d/'assets').glob('??-*.jpg')}
assert len(pics)==20,len(pics)

app=render('app.js').replace('DOCUMENTATION',json.dumps(docs).replace('</','<\\/')).replace('SHOTS',json.dumps(pics))
t=t.replace('@@css',render('style.css')+'\n'+render('sync.css')).replace('@@js',render('landscape.js')+'\n'+app+'\n'+render('sync.js'))
if '@@' in t or t.count('DOWNLOAD_BASE')!=1:raise ValueError('Unresolved template')
for lang,suffix in [('zh',''),('en','.en')]:
 for name,body in [('AGENT',docs[lang]),('README',render('README'+suffix+'.md.in'))]:
  emit(root/(name+suffix+'.md'),body)
emit(d/'index.html',t.replace('DOWNLOAD_BASE',json.dumps('https://github.com/pikaaa345/Pika-To-Do/releases/download/'+meta['tag']+'/')))
if args.offline:
 base='Pika-Release-'+meta['tag']+'/'
 names=re.findall(r"'(Pika-[A-Za-z0-9.-]+\.(?:zip|apk)|SHA256SUMS\.txt)",app)
 if len(set(names))!=4:raise ValueError("Expected four links")
 for name in names:
  if not (args.offline.parent/base/name).is_file():raise ValueError('Missing '+name)
 emit(args.offline,t.replace('DOWNLOAD_BASE',json.dumps(base)))
if (root/'components').is_dir():
 for lang,suffix in [('zh',''),('en','.en')]:
  emit(root/('components/task-desktop/app/AGENT'+suffix+'.md'),docs[lang])
 emit(root/'components/task-desktop/app/Agent.txt',docs['zh']+'\n'+docs['en'])
print('PASS',meta,len(pics),'screens', 'live MCP verified' if args.probe else 'static docs')



