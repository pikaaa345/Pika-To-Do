/* Pika Sync Server  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-AGPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/agplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),cryptoNode=require('node:crypto'),http=require('node:https');
const {_electron}=require('playwright-core');
const exe=path.resolve(process.argv[2]),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pikasim-'));
const cwd=process.cwd(),appPath=path.join(cwd,'../task-desktop/app');
const D=require(appPath+'/domain.js'),{Store}=require(appPath+'/store.cjs');
require(appPath+'/engine.js');require(appPath+'/protocol.js');
const E=PikaEngine,P=PikaProtocol;
const port=28743,host='127.0.0.1',auth=E.random();
const env={...process.env,PIKA_TEST_LOCALE:'zh-CN',PIKA_PORT:''+port,PIKA_ROOT:dir,PIKA_BIND:host,SONGJIAN_DATA_DIR:dir};
delete env.ELECTRON_RUN_AS_NODE;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const py=path.join(cwd,'server/service.py');
let proc,app;
(async()=>{
 cp.execFileSync('openssl',['req','-config','C:/Program Files/Git/usr/ssl/openssl.cnf','-x509','-newkey','rsa:2048','-sha256','-nodes','-days','2','-subj','/CN=Test','-addext','subjectAltName=IP:127.0.0.1','-keyout',dir+'/tls.key','-out',dir+'/tls.pem'],{stdio:'ignore',windowsHide:true});
 const cert=fs.readFileSync(dir+'/tls.pem');
 const pin=await E.sha(new cryptoNode.X509Certificate(cert).raw);
 cp.execFileSync('python',['-B',py,'init'],{input:await E.sha(auth),env,windowsHide:true});
 proc=cp.spawn('python',['-B',py],{env,windowsHide:true,stdio:'ignore'});await wait(900);
 const db=new Store(dir+'/tasks.sqlite3');db.mutate('add',{title:'SyntheticPrivateAlpha',fields:{day:D.today(),notes:'SensitiveSampleSecret'}},0);db.close();
 const key=E.random(),c={host,port,pin,auth,owner:true,trial:true,key,space:await E.sha(key),rev:0,auto:false};
 app=await _electron.launch({executablePath:exe,env,timeout:20000});
 const page=await app.firstWindow();page.setDefaultTimeout(8000);
 page.on('pageerror',e=>console.log('page error',e.name,e.message.substring(0,55)));
 await page.waitForSelector('#sync-entry');
 await page.waitForSelector('#sync-entry[data-phase=local]');
 const account=page.locator('#side .account');
 assert.equal(await page.locator('.sync-row').count(),0);
 assert.equal(await account.locator('.sub').textContent(),'本地账户');
 assert(await page.locator('#sync-entry').isDisabled());
 await account.screenshot({path:dir+'/local.png'});
 await page.click('#side .avatar');await page.waitForSelector('#appearance[open]');await page.click('[data-pick=cancel]');
 assert.equal(await page.locator('#sync-view[open]').count(),0);
 const menu=async()=>{await page.click('#side [data-act=settings]');await page.click('[data-act=sync-settings]')};
 const click=op=>page.click('#sync-view [data-d="'+op+'"]');
 await menu();assert.equal(await page.locator('.ds-body .ds-row').count(),2);await page.locator('#sync-view').screenshot({path:dir+'/empty.png'});await click('close');
 await page.evaluate(async cfg=>{await SyncIO.save(cfg);await PikaSync.reload()},c);
 const phase=async expected=>{await page.waitForFunction(x=>document.querySelector('#sync-entry')?.dataset.phase===x,expected,{timeout:6500})};
 await phase('pending');await page.click('#sync-entry');await phase('ok');
 await page.click('#side [data-act=settings]');
 await page.click('[data-act=legal]');
 const dlg=page.locator('#pika-legal');
 assert((await dlg.locator('pre').textContent()).includes('LicenseRef-PerryLink-GPLNC-1.0'));
 await dlg.locator('select').selectOption({index:2});assert((await dlg.locator('pre').textContent()).includes('LicenseRef-PerryLink-AGPLNC-1.0'));
 await dlg.locator('button').click();await dlg.waitFor({state:'hidden'});
 const dest=path.join(dir,'public.json');
 await app.evaluate(({dialog},f)=>{dialog.showSaveDialog=async()=>({filePath:f,canceled:false})},dest);
 await menu();await click('server');await click('source');await wait(1500);
 const files=JSON.parse(fs.readFileSync(dest,'utf8'));
 assert.deepEqual(Object.keys(files).sort(),['COPYRIGHT','LICENSE','NOTICE','install.py','service.py']);
 for(const [name,text] of Object.entries(files))assert.equal(text,fs.readFileSync(path.join(cwd,'server',name),'utf8'));
 console.log('PASS desktop UI offline terms, pinned source download and exact five-file readback');
})().catch(e=>{console.error(e.name,e.message.substring(0,95),e.stack?.split('\n').filter(l=>l.includes('legal-ui.cjs')).slice(-1));process.exitCode=1}).finally(async()=>{proc?.kill();if(app)await app.close()});



