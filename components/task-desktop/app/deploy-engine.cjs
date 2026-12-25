/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const fs=require('node:fs'),net=require('node:net'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const hex=x=>crypto.createHash('sha256').update(x).digest('hex');
const fail=code=>{throw new Error(code)};
const validate=x=>{
 if(!x||!net.isIPv4(x.host)||!Number.isInteger(x.ssh)||x.ssh<1||x.ssh>65535||!/^\w[\w-]{0,31}$/.test(x.user)||(typeof x.verify!=='function'&&!/^SHA256:[A-Za-z0-9+/]{43}$/.test(x.fingerprint)))fail('format')
};
const service=fs.readFileSync(path.join(__dirname,'service.py')),digest=hex(service);
function protect(b,open=false){
 const ps=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const code='Add-Type -AssemblyName System.Security;$ErrorActionPreference="Stop";$b=[Convert]::FromBase64String([Console]::In.ReadToEnd());[Console]::Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::'+(open?'Unprotect':'Protect')+'($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)))';
 const out=cp.execFileSync(ps,['-NoProfile','-NonInteractive','-Command',code],{input:b.toString('base64'),timeout:12000,windowsHide:true,stdio:['pipe','pipe','ignore']});
 return Buffer.from(out.toString(),'base64')
}
function store(file,value,replace=false){
 const data=protect(Buffer.from(JSON.stringify(value)));
 fs.mkdirSync(path.dirname(file),{recursive:true});
 if(!replace)return fs.writeFileSync(file,data,{flag:'wx',mode:0o600});
 const tmp=file+'.'+crypto.randomUUID();fs.writeFileSync(tmp,data,{flag:'wx'});fs.renameSync(tmp,file)
}
function read(file){
 if(!fs.existsSync(file))return null;
 if(!fs.lstatSync(file).isFile()||fs.statSync(file).size>16384)fail('local');
 return JSON.parse(protect(fs.readFileSync(file),true).toString('utf8'))
}
function base(){return path.join(process.env.SONGJIAN_DATA_DIR||path.join(process.env.LOCALAPPDATA,'Songjian'),'deploy-v1')}
const file=()=>path.join(base(),'pending.dpapi');
function take(filePath){
 const v=read(filePath);
 if(!v||v.kind!=='pika-setup-v1'||Date.now()>v.until||!v.verified||!net.isIPv4(v.host)||v.port!==8443||![v.auth,v.pin].every(x=>/^[0-9a-f]{64}$/.test(x)))fail('invalid');
 return {host:v.host,port:v.port,auth:v.auth,pin:v.pin,owner:true}
}
const preflight=`import os,json,socket,shutil,sqlite3,ssl,sys,pwd
from pathlib import Path
def end(code,**kw):
 print(json.dumps(dict(status=code,**kw)));sys.exit()
if os.geteuid()!=0:end('privilege')
if not os.path.isdir('/run/systemd/system') or sys.version_info<(3,9) or not all(shutil.which(x) for x in ('systemctl','runuser','openssl','useradd','chown')):end('tools')
if any(os.path.lexists(x) for x in ('/opt/pika-sync','/var/lib/pika-sync','/etc/systemd/system/pika-sync.service')):end('exists')
try:pwd.getpwnam('pika-sync');end('exists')
except KeyError:pass
if shutil.disk_usage('/var/lib').free<256*1024*1024:end('space')
try:
 with socket.socket() as s:s.bind(('',8443))
except OSError:end('port')
end('ready')`;
function existing(owner,extra,create=false){
 return 'EXPECTED='+JSON.stringify(owner)+'\nEXTRA='+(extra?'True':'False')+'\nCREATE='+(create?'True':'False')+'\nDIGEST='+JSON.stringify(digest)+'\nLEGACY='+JSON.stringify(['0ad671d7a5ec92a10e7877e89588e6f697e768085ebe682091530c3a3719dd68','2a95cd24282c7270e646bdf4f3dfd4749c8578274548ff2bf4fe7df25e10ecdc', '47e6762ab1366b8011c5cdff292f8ea95d2486d5c12b9c16ad0c3997ec4a042f'])+'\n'+"from pathlib import Path\nimport os,hashlib,json,sqlite3,subprocess,pwd,shutil,ssl,time\ndef report(status,**kw):\n print(json.dumps(dict(status=status,**kw)));raise SystemExit\napp=Path('/opt/pika-sync/service.py')\nroot=Path('/var/lib/pika-sync')\ndbpath=root/'mail.db'\nextra=root/'personal.db'\ndef run(*cmd,data=None):\n return subprocess.check_output(cmd,input=data,stderr=subprocess.DEVNULL,timeout=18).strip()\ndef owns(file):\n with sqlite3.connect(file.as_uri()+'?mode=ro',uri=True) as c:\n  c.execute('PRAGMA trusted_schema=OFF')\n  return bool(c.execute('SELECT 1 FROM devices WHERE owner=1 AND hash=?',(EXPECTED,)).fetchone())\ntry:\n if os.geteuid()!=0:report('privilege')\n for f in (app.parent,app,root,dbpath,extra,root/'tls.pem'):\n  if f.is_symlink():report('exists')\n for f in (app.parent,app):\n  if f.stat().st_uid or f.stat().st_mode & 0o022:report('exists')\n user=pwd.getpwnam('pika-sync')\n if not user.pw_uid or not dbpath.is_file() or not (root/'tls.pem').is_file():report('exists')\n if run('systemctl','is-active','pika-sync.service')!=b'active':report('inactive')\n if run('systemctl','show','pika-sync.service','--property=User','--value')!=b'pika-sync':report('exists')\n live=hashlib.sha256(app.read_bytes()).hexdigest()\n if live!=DIGEST:report('legacy' if live in LEGACY else 'exists')\n if shutil.disk_usage(root).free<256*1024*1024:report('space')\n if not shutil.which('runuser'):report('tools')\n cert=(root/'tls.pem').read_text()\n if owns(dbpath):\n  if EXTRA:report('identity')\n  report('resume',cert=cert,digest=live)\n if EXPECTED and not EXTRA:report('identity')\n if extra.exists():\n  if not extra.is_file() or not EXPECTED or not owns(extra):report('personalExists')\n  report('resume',cert=cert,digest=live)\n if CREATE:\n  if not EXTRA or not EXPECTED:report('identity')\n  run('runuser','-u','pika-sync','--','/usr/bin/python3','-IB',str(app),'add-personal',data=EXPECTED.encode())\n  if extra.is_symlink() or not owns(extra):report('identity')\n  report('created',cert=cert,digest=live)\n report('shared',cert=cert,digest=live)\nexcept (FileNotFoundError,KeyError,sqlite3.Error,PermissionError):report('exists')\nexcept subprocess.CalledProcessError:report('inactive')\n\n"
}
function checkedPin(result,x,v){
 if(result.digest!==digest)fail('identity');
 const cert=new crypto.X509Certificate(result.cert);
 if(!cert.checkIP(x.host)||Date.parse(cert.validTo)<=Date.now()||Date.parse(cert.validFrom)>Date.now()+300000)fail('pin');
 const pin=hex(cert.raw);if(v?.pin&&v.pin!==pin)fail('pin');return pin
}
function checkExisting(result){
 if(!['resume','shared','created'].includes(result.status))fail(['legacy','inactive','personalExists','space','tools','identity','privilege'].includes(result.status)?result.status:'exists')
}
function trusted(host,port){
 if(!net.isIPv4(host)||!Number.isInteger(port)||port<1||port>65535)return '';
 try{
  const exe=path.join(process.env.SystemRoot,'System32','OpenSSH','ssh-keygen.exe');
  const rows=cp.execFileSync(exe,['-F',port===22?host:'['+host+']:'+port,'-f',path.join(require('node:os').homedir(),'.ssh','known_hosts')],{windowsHide:true,timeout:4000,encoding:'utf8',stdio:['ignore','pipe','ignore']}).split(/\r?\n/);
  if(rows.some(x=>x.startsWith('@')))return '';
  const keys=rows.map(x=>x.split(/\s+/)).filter(x=>x[1]==='ssh-ed25519');
  if(keys.length!==1)return '';
  return 'SHA256:'+crypto.createHash('sha256').update(Buffer.from(keys[0][2],'base64')).digest('base64').replace(/=+$/,'')
 }catch{return ''}
}
function session(params,credentials){
 const {Client}=require('./ssh-lib.cjs');
 const client=new Client();
 return new Promise((resolve,reject)=>{
  let matched=false,wrong=false;
  const timer=setTimeout(()=>{client.destroy();reject(Error('timeout'))},18000);
  client.on('error',err=>{clearTimeout(timer);reject(Error(wrong?'identity':err.level==='client-authentication'?'login':'network'))});
  client.once('ready',()=>{clearTimeout(timer);if(!matched){client.end();reject(Error('identity'));return}
   resolve({end:()=>client.end(),run:source=>new Promise((ok,bad)=>{
    const timeout=setTimeout(()=>{client.destroy();bad(Error('timeout'))},90000);
    client.exec(params.user==='root'?'/usr/bin/python3 -IB -':'sudo -n /usr/bin/python3 -IB -',(err,ch)=>{
     if(err){clearTimeout(timeout);bad(Error('network'));return}
     let data='',denied=false;
     ch.on('data',b=>{if(data.length<65536)data+=b.toString('utf8')});
     ch.stderr.on('data',b=>{if(/sudo/i.test(b.toString()))denied=true});
     ch.on('error',()=>{clearTimeout(timeout);bad(Error('network'))});
     ch.on('close',code=>{clearTimeout(timeout);if(code!==0)return bad(Error(denied?'privilege':code===127?'tools':'remote'));
      try{ok(JSON.parse(data))}catch{bad(Error('remote'))}});
     ch.end(source+'\n')
    })
   })})
  });
  try{client.connect({host:params.host,port:params.ssh,username:params.user,readyTimeout:16000,tryKeyboard:false,algorithms:{serverHostKey:['ssh-ed25519']},...credentials,
   hostVerifier:key=>{
    const pin='SHA256:'+crypto.createHash('sha256').update(key).digest('base64').replace(/=+$/,'');
    matched=params.fingerprint?params.fingerprint===pin:!!params.verify?.(key);
    if(matched)params.fingerprint=pin;
    wrong=!matched;return matched
   }})
  }catch{clearTimeout(timer);client.destroy();reject(Error('login'))}
 })
}
async function verify(v,request){
 const rpc=async(op,fields={})=>{
  const r=await request(v,{op,auth:v.auth,...fields});if(r?.error)fail(r.error);if(!r)fail('offline');return r
 };
 const state=await rpc('get',{since:0});
 if(state.rev!==0)fail('occupied');
 const blob=v.probe;
 if(!blob)fail('local');
 const id=hex(blob);
 await rpc('put-blob',{id,cipher:blob});
 const response=await rpc('get-blob',{id});
 if(response.cipher!==blob)fail('invalid');
 return true
}
function probe(){
 const key=crypto.randomBytes(32),iv=crypto.randomBytes(12),g=crypto.createCipheriv('aes-256-gcm',key,iv);
 const data=Buffer.concat([iv,g.update(crypto.randomBytes(32)),g.final(),g.getAuthTag()]);key.fill(0);return data.toString('base64')
}
async function deploy(x,credentials,{confirm,request,plan=false}){
 validate(x);
 let v=read(file());
 if(v&&(v.host!==x.host||(x.fingerprint&&v.fingerprint!==x.fingerprint)))fail('pendingOther');
 const cli=await session(x,credentials);
 try{
  if(v&&v.fingerprint!==x.fingerprint)fail('identity');
  const r=await cli.run(preflight);
  if(!['ready','exists'].includes(r.status))fail(['tools','space','port','privilege'].includes(r.status)?r.status:'remote');
  let prior=null,pin;
  if(r.status==='exists'){
   prior=await cli.run(existing(v?hex(v.auth):'',!!v?.extra));
   checkExisting(prior);pin=checkedPin(prior,x,v);
   if(prior.status==='resume'&&!v)fail('identity')
  }else if(v?.extra||v?.pin)fail('identity');
  const stage=prior?.status||'ready';
  if(plan)return {ok:true,stage,port:8443};
  if(!await confirm(stage))fail('cancelled');
  if(!v){
   v={kind:'pika-setup-v1',host:x.host,port:8443,auth:crypto.randomBytes(32).toString('hex'),owner:true,fingerprint:x.fingerprint,probe:probe(),extra:stage==='shared'};
   if(pin)v.pin=pin;
   store(file(),v)
  }
  const sourceFiles=Object.fromEntries(['install.py','LICENSE','NOTICE','COPYRIGHT'].map(n=>[n,fs.readFileSync(path.join(__dirname,n==='install.py'?n:'server-'+n),'base64')]));
  const input={sourceFiles,service:service.toString('base64'),digest,host:x.host,owner:hex(v.auth)};
  let result=prior;
  if(!prior){
   const script=fs.readFileSync(path.join(__dirname,'install.py'),'utf8')+'\nprint(json.dumps(install('+JSON.stringify(input)+')))';
   result=await cli.run(script)
  }else if(stage==='shared'){
   result=await cli.run(existing(input.owner,true,true));checkExisting(result);
   if(!['created','resume'].includes(result.status))fail('remote')
  }
  v.pin=checkedPin(result,x,v);store(file(),v,true)
 }finally{cli.end()}
 return finish(v,request)
}
async function finish(v,request){
 if(!v?.pin)fail('noPending');
 await verify(v,request);
 v.verified=true;v.until=Date.now()+24*3600*1000;store(file(),v,true);
 return {ok:true,stage:'verified',port:8443}
}
function keyFile(f){
 if(!path.isAbsolute(f)||!/^\w:[\\/]/.test(f)||f.slice(2).includes(':')||!fs.lstatSync(f).isFile()||fs.statSync(f).size>65536)fail('key');
 const key=fs.readFileSync(f);
 if(!key.toString('ascii',0,120).includes('PRIVATE KEY-----'))fail('key');
 return key
}
const safeError=e=>({error:['pair','login','format','key','identity','network','timeout','tools','privilege','port','space','exists','offline','denied','pin','invalid','occupied','pendingOther','legacy','inactive','personalExists','noPending','cancelled','remote'].includes(e.message)?e.message:'local'});
async function agent(argv){
 const send=v=>process.stdout.write(JSON.stringify(v)+'\n');
 try{
  const write=argv[0]==='--write';if(write)argv=argv.slice(1);
  const op=argv[1];
  if(!['plan','install','resume'].includes(op)){send({usage:'[--write] deploy plan|install|resume -',required:['host','user','ssh','identityFile'],trust:'known host or previously confirmed identity',noPasswords:true});return}
  if(argv[2]!=='-'||argv.length!==3||(!write&&op!=='plan'))fail('denied');
  const args=JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''));
  if(!args||Object.keys(args).some(k=>!['host','ssh','user','identityFile','fingerprint'].includes(k)))fail('format');
  const request=require('./transport.cjs').request;
  if(op!=='resume'){
   const known=require('./trust.cjs').lookup(args);
   if(known&&args.fingerprint&&known!==args.fingerprint)fail('identity');
   if(known)args.fingerprint=known
  }
  const r=op==='resume'?await finish(read(file()),request):await deploy(args,{privateKey:keyFile(args.identityFile)},{plan:op==='plan',request,confirm:async()=>true});
  send({...r,...(r.stage==='verified'?{handoff:'local-dpapi',expiresHours:24}:{})})
 }catch(e){send({ok:false,...safeError(e)});process.exitCode=1}
}
module.exports={protect,trusted,agent,read,file,finish,take,deploy,safeError,keyFile,verify,store,base};
