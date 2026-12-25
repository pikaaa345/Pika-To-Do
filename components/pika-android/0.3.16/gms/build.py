# Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
# SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
# PerryLink edition, revised 2026-12-21, version 1.0 only.
# https://github.com/PerryLink/gplnc/blob/main/LICENSE
# See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY.
import re,sys,os,subprocess as sp,zipfile,io,hashlib,shutil,json,xml.etree.ElementTree as ET
from pathlib import Path
base=Path(__file__).resolve().parent
src=Path(sys.argv[1]).resolve()
sdk=Path(os.environ['LOCALAPPDATA'])/'Android/Sdk'
bt=sdk/'build-tools/35.0.0'; jbr=Path('C:/Program Files/Android/Android Studio/jbr')
os.environ['JAVA_HOME']=str(jbr)
os.environ['PATH']=str(jbr/'bin')+';'+os.environ['PATH']
jar=str(sdk/'platforms/android-36/android.jar')
b=base/('work-'+os.urandom(4).hex())
b.mkdir();os.chdir(b);Path('classes').mkdir();Path('gen').mkdir()
def run(*args):
 r=sp.run(list(map(str,args)),stdout=sp.PIPE,stderr=sp.STDOUT)
 if r.returncode:
  print(r.stdout.decode('utf8','replace')[:1800]);raise RuntimeError(str(args[0]))
ns='http://schemas.android.com/apk/res/android'
ET.register_namespace('android',ns)
main=ET.parse(src/'AndroidManifest.xml')
app=main.find('application')
names=[];libs=[];res=[];hashes={}
def compileRes(folder,k):
 if not folder.exists():return
 out=str(k)+'.zip';run(bt/'aapt2.exe','compile','--dir',folder,'-o',out);res.append(out)
for i,line in enumerate((base/'selected.txt').read_text().splitlines()):
 g,a,v=line.split(':');p=base/'m2'/g.replace('.','/')/a/v
 lib=p/(a+'-'+v+'.aar')
 target='lib'+str(i)+'.jar'
 if lib.exists():
  z=zipfile.ZipFile(lib)
  root=ET.fromstring(z.read('AndroidManifest.xml'))
  if 'classes.jar' in z.namelist():
   Path(target).write_bytes(z.read('classes.jar'));libs.append(target)
  if 'R.txt' in z.namelist() and z.read('R.txt'):names.append(root.get('package'))
  folder=Path('r'+str(i))
  for n in z.namelist():
   if n.startswith('jni/') and n.endswith('/libsqlcipher.so'):
    so=Path('lib')/n.split('/')[1]/'libsqlcipher.so';so.parent.mkdir(parents=True,exist_ok=True);so.write_bytes(z.read(n))
   if n.startswith('res/') and not n.endswith('/'):z.extract(n,folder)
  compileRes(folder/'res','compiled'+str(i))
  for x in root.findall('./application/*'):
   attr='{'+ns+'}name'
   old=next((e for e in app if e.get(attr)==x.get(attr)),None)
   if old is not None:old.extend(list(x))
   else:app.append(x)
 else:
  lib=p/(a+'-'+v+'.jar')
  assert lib.exists(),a
  shutil.copyfile(lib,target);libs.append(target)
 hashes[line]=hashlib.sha256(lib.read_bytes()).hexdigest()
lock=base/'checksums.json'
if json.loads(lock.read_text())!=hashes:raise RuntimeError('unverified dependencies')
xml=ET.tostring(main.getroot(),encoding='unicode').replace('${applicationId}',main.getroot().get('package'))
Path('AndroidManifest.xml').write_text(xml,encoding='utf-8')
compileRes(src/'res','main')
opts=[]
for r in res:opts.extend(['-R',r])
# Keep source files available for the job WebView. Group the foreground
# parser-blocking requests without relaxing CSP or using inline scripts.
assets=src/'assets'
if (assets/'index.html').is_file() and (assets/'host.js').is_file():
 staged=b/'app-assets'
 shutil.copytree(assets,staged)
 html=(assets/'index.html').read_text(encoding='utf-8')
 for ext,pat,replacement in [
    ('css',r'<link rel="stylesheet" href="([a-z-]+[.]css)">','<link rel="stylesheet" href="start.css">'),
    ('js',r'<script src="([a-z-]+[.]js)"></script>','<script src="start.js"></script>')]:
  files=re.findall(pat,html)
  if not files or len(set(files))!=len(files):raise ValueError('Unexpected entry resources')
  sep=b'\n;\n' if ext=='js' else b'\n'
  (staged/('start.'+ext)).write_bytes(sep.join((assets/name).read_bytes()for name in files))
  html=re.sub(pat,'',html)
  end='</body>' if ext=='js' else '</head>'
  html=html.replace(end,replacement+end)
 (staged/'index.html').write_bytes(html.encode('utf8'))
 assets=staged
run(bt/'aapt2.exe','link','--auto-add-overlay','--java','gen','--extra-packages',':'.join(set(names)),'-A',assets,'-I',jar,'--manifest','AndroidManifest.xml','-o','base.apk',*opts)
sources=[*src.glob('*.java'),*Path('gen').rglob('*.java')]
run(jbr/'bin/javac.exe','-encoding','UTF-8','--release','8','-classpath',';'.join([jar]+libs),'-d','classes',*sources)
run(jbr/'bin/jar.exe','cf','code.jar','-C','classes','.')
run(bt/'d8.bat','--lib',jar,'--min-api','28','--output','.', 'code.jar',*libs)
run(bt/'aapt.exe','add','base.apk',*Path('.').glob('classes*.dex'),*[f.as_posix() for f in Path('lib').rglob('*.so')])
run(bt/'zipalign.exe','-f','4','base.apk','aligned.apk')
if '--unsigned' in sys.argv:
 if '--release' in sys.argv or src.name!='v2' or main.getroot().get('package')!='local.pika.todo':raise ValueError('Expected the release application')
 run(bt/'zipalign.exe','-c','4','aligned.apk')
 target=src/'Pika-unsigned.apk'
 if target.exists():raise ValueError('Use a new output folder')
 shutil.copyfile('aligned.apk',target)
 print('Prepared for independent signing',hashlib.sha256(target.read_bytes()).hexdigest())
 sys.exit(0)
release='--release' in sys.argv
if release:
 if src.name!='v2' or main.getroot().get('package')!='local.pika.todo':raise ValueError('Unexpected release application')
 keystore=Path(os.environ['PIKA_SIGN_STORE']).resolve(strict=True)
 if keystore.name.lower()=='debug.keystore' or not os.environ.get('PIKA_SIGN_PASS'):raise ValueError('Release credentials required')
 run(bt/'apksigner.bat','sign','--ks',keystore,'--ks-key-alias',os.environ['PIKA_SIGN_ALIAS'],'--ks-pass','env:PIKA_SIGN_PASS','--out',src/'Pika-release.apk','aligned.apk')
 run(bt/'apksigner.bat','verify','--verbose',src/'Pika-release.apk')
 print('release',hashlib.sha256((src/'Pika-release.apk').read_bytes()).hexdigest())
 sys.exit(0)
run(bt/'apksigner.bat','sign','--ks',Path.home()/'.android/debug.keystore','--ks-key-alias','androiddebugkey','--ks-pass','pass:android','--out',src/'Pika.apk','aligned.apk')
run(bt/'apksigner.bat','verify',src/'Pika.apk')
print('verified',hashlib.sha256((src/'Pika.apk').read_bytes()).hexdigest())
sp.run([str(bt/'aapt.exe'),'dump','permissions',str(src/'Pika.apk')])
