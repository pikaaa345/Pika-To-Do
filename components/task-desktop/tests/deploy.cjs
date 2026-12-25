/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const assert=require('node:assert/strict'),net=require('node:net'),os=require('node:os'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const {_electron}=require('playwright-core');
const {Server,utils}=require('../app/ssh-lib.cjs');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'pika-onboard-')),host='127.0.0.1',pkg=path.resolve(process.argv[2]),exe=path.join(pkg,'Pika To-Do.exe'),cli=path.join(pkg,'PikaCLI.exe');
const wait=n=>new Promise(r=>setTimeout(r,n));
const cred=crypto.randomBytes(24).toString('hex'),pinKey=utils.generateKeyPairSync('ed25519'),pair=utils.generateKeyPairSync('ed25519');
const fingerprint='SHA256:'+crypto.createHash('sha256').update(utils.parseKey(pinKey.private).getPublicSSH()).digest('base64').replace(/=+$/,'');
const env={...process.env,PIKA_ROOT:root,PIKA_BIND:host,PIKA_PORT:'8443',SONGJIAN_DATA_DIR:root};
delete env.ELECTRON_RUN_AS_NODE;
let app,svc,server,stage='init',authCount=0,installs=0,meta,passCount=0;
const saved=path.join(root,'recovery.pika');
async function run(){
 const port=net.createServer();await new Promise((ok,no)=>port.once('error',no).listen(8443,host,ok));port.close();
 cp.execFileSync('openssl',['req','-config','C:/Program Files/Git/usr/ssl/openssl.cnf','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=Test','-addext','subjectAltName=IP:127.0.0.1','-keyout',root+'/tls.key','-out',root+'/tls.pem'],{stdio:'ignore',windowsHide:true});
 const cert=fs.readFileSync(root+'/tls.pem','utf8'),py=path.join(pkg,'resources/app/app/service.py');
 server=new Server({hostKeys:[pinKey.private]},client=>{
  client.on('error',()=>{}).on('authentication',a=>{
   if(a.method==='password'){authCount++;if(a.password===cred){passCount++;return a.accept()}}
   if(a.method==='publickey'&&a.key.data.equals(utils.parseKey(pair.private).getPublicSSH()))return a.accept();
   a.reject(['publickey','password'])
  }).on('ready',()=>client.on('session',accept=>accept().on('exec',(accept,reject,info)=>{
   if(info.command!=='/usr/bin/python3 -IB -')return reject();
   const ch=accept();let src='';ch.on('data',b=>src+=b).on('end',()=>{
    let reply;
    if(src.includes('install({')){
     installs++;meta=JSON.parse(src.split('print(json.dumps(install(')[1].split(')))')[0]);
     assert(!src.includes(cred));reply={cert,digest:meta.digest}
    }else reply={status:'ready'};
    ch.write(JSON.stringify(reply));ch.exit(0);ch.end()
   })
  })))
 });
 await new Promise(ok=>server.listen(0,host,ok));
 const ssh=server.address().port;
 stage='launch';
 app=await _electron.launch({executablePath:exe,env,timeout:18000});
 const page=await app.firstWindow();page.setDefaultTimeout(13000);
 const problems=[];page.on('pageerror',e=>problems.push(e.name));
 await app.evaluate(({dialog},dest)=>{
  dialog.showMessageBox=async(_win,q)=>({response:q.buttons.indexOf('安装')});
  dialog.showSaveDialog=async()=>({filePath:dest,canceled:false});
  dialog.showOpenDialog=async()=>({filePaths:[dest],canceled:false})
 },saved);
 const ui=sel=>page.click(sel),d=k=>ui('[data-d="'+k+'"]'),z=k=>ui('[data-z="'+k+'"]');
 const view=()=>page.locator('#sync-view');
 const snap=n=>view().screenshot({path:path.resolve('../'+n+'.png')});
 const status=async str=>page.waitForFunction(x=>document.querySelector('#sync-view .sync-state')?.textContent.includes(x),str,{timeout:25000});
 stage='settings';await ui('#side [data-act=settings]');await ui('[data-act=sync-settings]');await d('setup');await snap('deploy-choices');
 await d('agent');const prompt=await page.inputValue('#zprompt');assert(prompt.includes('deploy plan')&&prompt.includes('Pika-Deploy.md')&&prompt.includes('PikaCLI.exe')&&!prompt.includes('SongjianCLI'));assert(prompt.includes(pkg)&&prompt.includes(cli)&&prompt.includes(path.join(pkg,'Pika-Deploy.md')));fs.writeFileSync('../prompt.txt',prompt);await snap('agent');await ui('[data-s=close]');
 await ui('#side [data-act=settings]');await ui('[data-act=sync-settings]');await d('setup');await d('deploy');await snap('deploy-form');
 await page.fill('#zhost',host);await page.getByText('高级设置',{exact:true}).click();await page.fill('#zport',String(ssh));
 stage='pin refusal';assert.equal(await page.locator('#zfp').count(),0);
 await page.fill('#zsecret',cred);await z('run');await page.waitForSelector('#zreply');
 await page.evaluate(()=>document.querySelector('#zsecret').value='');await snap('deploy-pair');
 await page.fill('#zsecret',cred);await page.fill('#zreply','PIKA-'+'a'.repeat(64));await z('run');await status('身份不匹配');assert.equal(authCount,0);
 stage='first pair';await page.fill('#zsecret','invalid-test-input');await z('run');await page.waitForSelector('#zreply');
 const cmd=await page.textContent('#zpair code');const nonce=cmd.match(/[a-f0-9]{48}/)[0];
 const reply='PIKA-'+crypto.createHash('sha256').update(nonce).update(utils.parseKey(pinKey.private).getPublicSSH()).digest('hex');
 fs.writeFileSync(root+'/fixture.pub',pinKey.public);
 const script=cmd.slice(12,-1).replace('/etc/ssh/ssh_host_ed25519_key.pub','fixture.pub');
 assert.equal(cp.execFileSync('python',['-c',script],{cwd:root,windowsHide:true,encoding:'utf8'}).trim(),reply);
 await page.fill('#zreply',reply);await z('run');await status('登录未通过');assert(!installs);
 assert.equal(await page.inputValue('#zsecret'),'');
 stage='test deployment';await page.fill('#zsecret',cred);await z('run');await status('防火墙');await snap('deploy-wait');assert.equal(installs,1);assert.equal(passCount,1);
 const pending=path.join(root,'deploy-v1','pending.dpapi');
 assert(!fs.readFileSync(pending).includes(cred));assert(!fs.readFileSync(pending).includes(meta.owner));
 stage='resume after blocked port';
 cp.execFileSync('python',['-B',py,'init'],{env,input:meta.owner,windowsHide:true});
 svc=cp.spawn('python',['-B',py],{env,windowsHide:true,stdio:'ignore'});await wait(900);
 await page.waitForSelector('[data-z=activate]',{timeout:40000});assert.equal(installs,1);assert(!fs.existsSync(pending));await snap('deploy-success');
 stage='activate';await z('activate');await page.waitForSelector('#sync-qr svg');await ui('[data-s=close]');
 const cfg=await page.evaluate(()=>SyncIO.load());assert(cfg.key&&cfg.last);assert(!fs.readFileSync(root+'/mail.db').includes(cfg.key));
 stage='recovery';await ui('#side [data-act=settings]');await ui('[data-act=sync-settings]');await d('server');await d('export');
 const phrase=crypto.randomBytes(24).toString('hex');
 await page.fill('#zsecret',phrase);await page.fill('#zrepeat',phrase);await z('save');await page.waitForSelector('[data-d=server]');
 const bytes=fs.readFileSync(saved);assert(!bytes.includes(cfg.key)&&!bytes.includes(cfg.auth)&&!bytes.includes(phrase));
 const wizard=require('../app/wizard.cjs');assert.equal((await wizard.unwrap(bytes,phrase)).key,cfg.key);await assert.rejects(wizard.unwrap(bytes,phrase+'x'));bytes[42]^=1;await assert.rejects(wizard.unwrap(bytes,phrase));
 const netApi=require('../app/transport.cjs');assert.equal((await netApi.request({...cfg,pin:'0'.repeat(64)},{op:'health'})).error,'pin');
 stage='agent plan';const identityFile=root+'/agent-test';fs.writeFileSync(identityFile,pair.private);
 const payload={host,ssh,user:'root',identityFile};
 const invoke=(args,v)=>new Promise((ok,no)=>{const p=cp.execFile(cli,args,{env,timeout:18000,windowsHide:true},(err,out)=>{try{ok(JSON.parse(out))}catch{no(Error('cli'))}});p.stdin.end(JSON.stringify(v))});
 assert.equal((await invoke(['deploy','plan','-'],payload)).stage,'ready');
 assert.equal((await invoke(['deploy','install','-'],payload)).error,'denied');
 assert.equal((await invoke(['deploy','plan','-'],{...payload,password:cred})).error,'format');
 stage='agent install and import';
 await app.close();app=null;
 const closed=new Promise(resolve=>svc.once('exit',resolve));svc.kill();await closed;svc=null;
 const second=fs.mkdtempSync(path.join(os.tmpdir(),'pika-agent-'));
 env.SONGJIAN_DATA_DIR=second;env.PIKA_ROOT=second;
 for(const filename of ['tls.key','tls.pem'])fs.copyFileSync(root+'/'+filename,second+'/'+filename);
 assert.equal((await invoke(['deploy','plan','-'],payload)).error,'format');
 fs.mkdirSync(second+'/deploy-v1',{recursive:true});
 for(const file of fs.readdirSync(root+'/deploy-v1'))if(file.startsWith('trust-'))fs.copyFileSync(root+'/deploy-v1/'+file,second+'/deploy-v1/'+file);
 const oldInstalls=installs;
 const pendingInstall=await invoke(['--write','deploy','install','-'],payload);
 assert.equal(pendingInstall.error,'offline');
 assert.equal(installs,oldInstalls+1);
 cp.execFileSync('python',['-B',py,'init'],{env,input:meta.owner,windowsHide:true});
 svc=cp.spawn('python',['-B',py],{env,windowsHide:true,stdio:'ignore'});await wait(900);
 const resume=await invoke(['--write','deploy','resume','-'],{});
 assert.equal(resume.stage,'verified');assert.equal(resume.handoff,'local-dpapi');assert(!JSON.stringify(resume).includes('auth'));
 app=await _electron.launch({executablePath:exe,env,timeout:18000});
 const page2=await app.firstWindow();page2.setDefaultTimeout(18000);
 await page2.click('#side [data-act=settings]');await page2.click('[data-act=sync-settings]');
 await page2.click('[data-d=setup]');await page2.click('[data-d=import]');await page2.click('[data-z=handoff]');await page2.waitForSelector('[data-z=activate]');
 assert(!fs.existsSync(second+'/deploy-v1/pending.dpapi'));
 assert.equal(installs,oldInstalls+1);console.log('PASS Agent install, interruption recovery, local import and handoff consumed');
 assert.deepEqual(problems,[]);console.log('PASS UI setup, SSH identity, isolated login, automatic resume, encrypted roundtrip, TLS pin, protected recovery, Agent key plan');
}
run().catch(e=>{console.error('FAILED',stage,e.name,e.code||'',String(e.message).split('\n')[0].substring(0,80));process.exitCode=1}).finally(async()=>{if(app)await app.close();if(svc)svc.kill();server?.close()});





