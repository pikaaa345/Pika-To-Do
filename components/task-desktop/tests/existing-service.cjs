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
 const old=crypto.randomBytes(32).toString('hex'),digest=crypto.createHash('sha256').update(fs.readFileSync(py)).digest('hex');
 cp.execFileSync('python',['-B',py,'init'],{env,input:crypto.createHash('sha256').update(old).digest('hex'),windowsHide:true});
 svc=cp.spawn('python',['-B',py],{env,windowsHide:true,stdio:'ignore'});await wait(800);
 server=new Server({hostKeys:[pinKey.private]},client=>{
  client.on('error',()=>{}).on('authentication',a=>{
   if(a.method==='password'){authCount++;if(a.password===cred){passCount++;return a.accept()}}
   if(a.method==='publickey'&&a.key.data.equals(utils.parseKey(pair.private).getPublicSSH()))return a.accept();
   a.reject(['publickey','password'])
  }).on('ready',()=>client.on('session',accept=>accept().on('exec',(accept,reject,info)=>{
   if(info.command!=='/usr/bin/python3 -IB -')return reject();
   const ch=accept();let src='';ch.on('data',b=>src+=b).on('end',()=>{
    let reply;
    if(src.startsWith('EXPECTED=')){
     assert(!src.includes(cred));
     if(src.includes('CREATE=True')){
      const h=JSON.parse(src.split('\n')[0].slice('EXPECTED='.length));assert(/^[0-9a-f]{64}$/.test(h));
      cp.execFileSync('python',['-B',py,'add-personal'],{env,input:h,windowsHide:true});installs++;reply={status:'created',cert,digest}
     }else reply={status:'shared',cert,digest};
    }else if(src.includes('install({')){
     installs++;meta=JSON.parse(src.split('print(json.dumps(install(')[1].split(')))')[0]);
     assert(!src.includes(cred));reply={cert,digest:meta.digest}
    }else reply={status:'exists'};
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
  dialog.showMessageBox=async(_win,q)=>({response:q.buttons.indexOf('创建独立空间')});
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
 stage='existing Pika';
 await page.fill('#zsecret',cred);await z('run');
 await page.waitForSelector('[data-z=activate]',{timeout:35000});assert.equal(installs,1);
 const api=require('../app/transport.cjs');
 const cfg=await page.evaluate(()=>SyncIO.load());
 assert.equal((await api.request(cfg,{op:'get',auth:cfg.auth})).rev,0);
 assert(!cfg.key);
 await z('back');await page.waitForSelector('[data-d=create]');
 assert.equal((await api.request(cfg,{op:'get',auth:cfg.auth})).rev,0);
 stage='activate';await d('create');await page.waitForSelector('#sync-qr svg');
 assert.equal((await api.request(cfg,{op:'get',auth:cfg.auth})).rev,1);
 assert.equal((await api.request(cfg,{op:'get',auth:old})).rev,0);
 assert.deepEqual(problems,[]);
 console.log('PASS existing-server confirmation, no upload before activation, later enable and QR. Old mailbox remained at rev 0.');
}
run().catch(e=>{console.error('FAILED',stage,e.name,e.code||'',String(e.message).split('\n')[0].substring(0,80));process.exitCode=1}).finally(async()=>{if(app)await app.close();if(svc)svc.kill();server?.close()});





