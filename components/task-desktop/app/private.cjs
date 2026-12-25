/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {safeStorage,dialog,ipcMain}=require('electron'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),https=require('node:https'),net=require('node:net'),cp=require('node:child_process');
const {request}=require('./transport.cjs'),D=require('./deploy-engine.cjs'),W=require('./wizard.cjs');
function attach({win,db,trusted,reset,production,trial}){
 const dir=path.join(path.dirname(db.file),'pika-private'),config=path.join(dir,'device.bin');
 function read(){
  if(fs.existsSync(config))return JSON.parse(safeStorage.decryptString(fs.readFileSync(config)));
  if(!production&&!trial)return null;
  if(production&&fs.existsSync(path.join(process.env.LOCALAPPDATA,'Songjian','trial','pika-private','device.bin')))return {trialAvailable:true};
  if(!trial)return null; // The legacy bootstrap belongs exclusively to the test account.
  const boot=path.join(process.env.LOCALAPPDATA,'Songjian','sync','initial.dpapi');
  if(!fs.existsSync(boot))return null;
  const code='[Console]::Write([Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($env:PIKA_INIT),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)))';
  const exe=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  return JSON.parse(cp.execFileSync(exe,['-NoProfile','-NonInteractive','-Command','Add-Type -AssemblyName System.Security;'+code],{env:{...process.env,PIKA_INIT:boot},timeout:12000,windowsHide:true,stdio:['ignore','pipe','ignore']}))
 }
 ipcMain.handle('tasks:private',async(e,msg)=>{
  if(!trusted(e))return {error:'denied'};
  try{
   if(msg.kind==='trial'){
    if(!production||!read()?.trialAvailable)throw Error();
    cp.spawn(process.execPath,['--pika-sync-test'],{detached:true,stdio:'ignore'}).unref();return {ok:true}
   }
   if(msg.kind==='identify'){try{return require('./trust.cjs').begin(msg.input)}catch(err){return D.safeError(err)}}
   if(msg.kind==='deploy'||msg.kind==='handoff'){
    const existing=read();
    if(trial||existing&&!existing.trialAvailable)return {error:'denied'};
    if(msg.kind==='deploy')return await W.deploy(win,dialog,msg.input,request);
    try{
     const v=D.read(D.file());
     if(!v?.pin)throw Error('noPending');
     if(v.verified&&Date.now()>v.until)throw Error('invalid');
     await D.finish(v,request);
     const cfg=D.take(D.file());
     if(!safeStorage.isEncryptionAvailable())throw Error('local');
     fs.mkdirSync(dir,{recursive:true});
     fs.writeFileSync(config,safeStorage.encryptString(JSON.stringify(cfg)),{flag:'wx'});
     fs.unlinkSync(D.file());
     return {ok:true}
    }catch(e){return D.safeError(e)}
   }
   if(msg.kind==='load')return {value:read()};
   if(msg.kind==='save'){
    if(!safeStorage.isEncryptionAvailable())throw Error();
    fs.mkdirSync(dir,{recursive:true});
    const tmp=config+'.'+crypto.randomUUID();
    fs.writeFileSync(tmp,safeStorage.encryptString(JSON.stringify(msg.value)),{flag:'wx'});fs.renameSync(tmp,config);return {ok:true}
   }
   if(msg.kind==='recover'){
    const result=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Pika',extensions:['pika']}]});
    if(result.canceled)return {error:'cancelled'};
    const f=result.filePaths[0];if(fs.statSync(f).size>4096)throw Error();
    const raw=fs.readFileSync(f);
    if(raw.subarray(0,5).toString()==='PIKA2')return {value:await W.unwrap(raw,msg.secret)};
    const prompt=await dialog.showMessageBox(win,{type:'warning',message:require('./language.js').text('这是未加密的旧恢复文件。确认来源可信并导入？'),buttons:[require('./language.js').text('取消'),require('./language.js').text('导入')],defaultId:0,cancelId:0});
    if(prompt.response!==1)return {error:'cancelled'};
    return {value:W.check(JSON.parse(raw.toString('utf8')))}
   }
   if(msg.kind==='export'){
    const result=await dialog.showSaveDialog(win,{title:require('./language.js').text('保存恢复文件，请离线保管'),defaultPath:'Pika-recovery.pika'});
    if(result.canceled)return {error:'cancelled'};
    const {host,port,pin,key,space,auth,owner}=msg.value;
    fs.writeFileSync(result.filePath,await W.wrap({host,port,pin,key,space,auth,owner},msg.secret),{flag:'wx',mode:0o600});return {ok:true}
   }
   if(msg.kind==='save-source'){
    if(typeof msg.text!=='string'||msg.text.length>4000000)throw Error('local');
    const x=await dialog.showSaveDialog(win,{defaultPath:'Pika-Sync-source.json',title:require('./language.js').text('保存服务器源码与许可')});
    if(x.canceled)return {error:'cancelled'};
    if(!/\.json$/i.test(x.filePath))throw Error('local');
    fs.writeFileSync(x.filePath,msg.text,{flag:'wx',mode:0o600});return {ok:true}
   }
   if(msg.kind==='request')return await request(msg.cfg,msg.obj);
   if(msg.kind==='replace'){
    const ok=db.tx(()=>{
     const state=db.load();if(state.revision!==msg.rev)return false;
     state.tasks=msg.value.tasks;state.lists=msg.value.lists;
     db.write(state,'private-sync','device',null,msg.rev);return true
    },true);
    if(ok)reset();return ok?{ok:true}:{error:'busy'}
   }
   return {error:'invalid'}
  }catch(e){return D.safeError(e)}
 })
}
module.exports={attach,request};
