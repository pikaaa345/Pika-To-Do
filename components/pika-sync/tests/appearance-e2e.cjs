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
 await account.screenshot({path:'../local.png'});
 await page.click('#side .avatar');await page.waitForSelector('#appearance[open]');await page.click('[data-pick=cancel]');
 assert.equal(await page.locator('#sync-view[open]').count(),0);
 const menu=async()=>{await page.click('#side [data-act=settings]');await page.click('[data-act=sync-settings]')};
 const click=op=>page.click('#sync-view [data-d="'+op+'"]');
 await menu();assert.equal(await page.locator('.ds-body .ds-row').count(),2);await page.locator('#sync-view').screenshot({path:'../empty.png'});await click('close');
 await page.evaluate(async()=>{
  const image=document.createElement('canvas');image.width=image.height=72;
  const ctx=image.getContext('2d');ctx.fillStyle='#197aca';ctx.fillRect(0,0,72,72);
  const bytes=new Uint8Array(await (await new Promise(r=>image.toBlob(r,'image/webp'))).arrayBuffer());
  const set=(k,v)=>{if(!window.songjian.saveAppearance(k,v).ok)throw Error('fixture '+k)};
  set('avatar',{kind:'photo',picture:bytes,x:.31,y:.62,zoom:1.5,shade:0});
  set('global',{kind:'photo',picture:bytes,x:.2,y:.6,zoom:1.7,shade:.21});
  set('view:important',{kind:'builtin',theme:'pine'});
 });
 await page.evaluate(async cfg=>{await SyncIO.save(cfg);await PikaSync.reload()},c);
 const phase=async expected=>{await page.waitForFunction(x=>document.querySelector('#sync-entry')?.dataset.phase===x,expected,{timeout:6500})};
 await phase('pending');await page.click('#sync-entry');await phase('ok');
 const dot=()=>page.locator('#sync-entry .sub').evaluate(e=>getComputedStyle(e).color);
 assert.equal(await dot(),'rgb(8, 119, 71)');
 await account.screenshot({path:'../synced.png'});
 assert.equal(await account.locator('.sub').innerText(),'已同步');
 await page.evaluate(async()=>{const c=await SyncIO.load();c.last=Date.now()-2*60000;await SyncIO.save(c);await PikaSync.reload();update(data.tasks[0].id,{title:'Changed'})});
 await phase('pending');assert.equal(await dot(),'rgb(144, 96, 0)');
 await account.screenshot({path:'../pending.png'});
 assert.equal(await account.locator('.sub').textContent(),'2 分钟前同步');
 await page.evaluate(()=>{document.documentElement.dataset.mode='dark'});
 await account.screenshot({path:'../amber-dark.png'});
 await page.reload();await phase('pending');
 await page.evaluate(async()=>{const original=SyncIO.request;try{SyncIO.request=async()=>{throw Error('offline')};await PikaSync.sync(null,true)}finally{SyncIO.request=original}});
 await phase('pending');
 await page.evaluate(()=>update(data.tasks[0].id,{title:'SyntheticPrivateAlpha'}));
 await page.click('#sync-entry');await phase('ok');
 await page.click('#side [data-act=settings]');await page.click('[data-act=sync-settings]');
 await click('invite');await page.waitForSelector('#sync-qr svg');
 await page.click('#sync-view summary'); await page.click('[data-s=text]');const code=await page.inputValue('#sync-view textarea');
 const peerRoot=dir+'/device';fs.mkdirSync(peerRoot);
 let state={revision:0,lists:[{id:'in',name:'任务',color:'#3775ba',ico:'home'}],tasks:[]};
 global.SyncIO={request:(cfg,obj)=>new Promise((ok,bad)=>{
  const req=http.request({host,port,path:'/v1',method:'POST',ca:cert},r=>{let s='';r.on('data',b=>s+=b);r.on('end',()=>{try{let v=JSON.parse(s);ok(v)}catch(e){bad(e)}})});req.on('error',bad);req.end(JSON.stringify(obj))
 }),snapshot:()=>structuredClone(state),save:async()=>{},replace:(rev,v)=>{assert.equal(state.revision,rev);state={...v,revision:rev+1}},safe:rev=>state.revision===rev};
 const p=await P.join(code);
 await assert.rejects(P.send(p.cfg,'get'),/denied/);
 await page.waitForSelector('[data-s=grant]');assert.equal(await page.innerText('#sync-match h2'),p.verify);await page.click('[data-s=grant]');
 await page.waitForTimeout(850);await phase('ok');const phone=await P.collect(p);
 assert(phone.key===key);phone.pending=false;await P.sync(phone);
 assert.equal(state.tasks[0].title,'SyntheticPrivateAlpha');assert.equal(state.tasks[0].notes,'SensitiveSampleSecret');
 state.tasks[0].star=true;state.revision++;
 phone.pending=false;await P.sync(phone);
 await page.click('#sync-entry');await page.waitForFunction(()=>window.songjian.snapshot().tasks[0].star===true);
 const me=await E.sha(phone.auth);
 await P.send(phone,'rename',{hash:me,label:await E.box(phone.key,phone.space+'/name/'+me,{type:'phone',name:'Pixel 7'})});
 await menu();await page.waitForSelector('[data-d=device-1]');await page.locator('#sync-view').screenshot({path:'../connected.png'});
 assert((await page.locator('#sync-view').boundingBox()).height<600);await click('auto');assert.equal(await page.getAttribute('[data-d=auto]','aria-checked'),'true');await click('auto');
 await click('device-0');await page.fill('#ds-input','不保存');await click('back');
 await page.waitForSelector('[data-d=device-1]');assert(!(await page.innerText('[data-d=device-0]')).includes('不保存'));
 await click('device-0');await page.fill('#ds-input','书房电脑');await click('save');
 await page.waitForSelector('[data-d=device-1]');assert((await page.innerText('[data-d=device-0]')).includes('书房电脑'));
 const mine=await E.sha(c.auth),rd=(await P.send(phone,'devices')).devices.find(x=>x.hash===mine);
 assert.equal((await E.unlock(key,c.space+'/name/'+mine,rd.label)).name,'书房电脑');
 await P.send(phone,'rename',{hash:mine,label:await E.box(key,c.space+'/name/'+mine,{name:'工作电脑',type:'pc'})});
 await page.waitForFunction(()=>document.querySelector('[data-d=device-0]').textContent.includes('工作电脑'),null,{timeout:9000});
 await click('device-1');await click('rename');await page.fill('#ds-input','随身手机');await click('save');
 await page.waitForSelector('[data-d=device-1]');assert((await page.innerText('[data-d=device-1]')).includes('随身手机'));
 const list=(await P.send(phone,'devices')).devices;
 assert(!JSON.stringify(list).includes('随身手机'));assert.equal((await E.unlock(key,c.space+'/name/'+me,list.find(x=>x.hash===me).label)).name,'随身手机');
 await click('server');await click('ping');await page.waitForFunction(()=>document.querySelector('.ds-msg').innerText.includes('连接正常'));
 await click('back');await click('leave');await page.locator('#sync-view').screenshot({path:'../disconnect.png'});
 await click('back');await click('leave');await click('leave-now');await phase('local');
 assert.equal((await P.send(phone,'devices')).devices.length,1);
 assert.equal((await page.evaluate(()=>host.snapshot())).tasks.length,1);
 await click('resume');await page.waitForSelector('[data-d=device-1]');await phase('ok');await click('close');
 const wire=await P.send(phone,'get');
 assert(!wire.cipher.includes('SensitiveSampleSecret'));assert(!fs.readFileSync(dir+'/mail.db').includes('SyntheticPrivateAlpha'));
 const b=E.raw(wire.cipher);b[23]^=1;await assert.rejects(E.unlock(key,phone.space+'/tasks/'+wire.rev,E.b64(b)));
 await assert.rejects(P.send({...phone,auth:E.random()},'get'),/denied/);
 const l=E.project(state),r=structuredClone(l),x=structuredClone(l);r.tasks[0].notes='remote';x.tasks[0].notes='local';
 assert.throws(()=>E.merge(l,x,r),/conflict/);assert.equal(E.merge(l,x,r,'local').tasks[0].notes,'local');
 await menu();await page.waitForSelector('[data-d=device-1]');await click('device-1');await click('remove');await click('remove-now');await page.waitForSelector('[data-d=auto]');await assert.rejects(P.send(phone,'get'),/denied/);
 console.log('PASS TLS enrollment confirmation, device to device changes, ciphertext-only, tamper, conflict, revocation');
})().catch(e=>{console.error(e.name,e.message.substring(0,95),e.stack?.split('\n').filter(l=>l.includes('e2e.cjs')).slice(-1));process.exitCode=1}).finally(async()=>{proc?.kill();if(app)await app.close()});



