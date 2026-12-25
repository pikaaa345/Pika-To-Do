/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const D=require('./deploy-engine.cjs');
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
function check(v){
 if(!v?.owner||!hex(v.key)||!hex(v.auth)||!hex(v.pin)||!hex(v.space)||!require('node:net').isIPv4(v.host)||!Number.isInteger(v.port)||v.port<1||v.port>65535||crypto.createHash('sha256').update(v.key).digest('hex')!==v.space)throw Error('format');
 const {host,port,pin,key,space,auth}=v;return {host,port,pin,key,space,auth,owner:true}
}
function derive(secret,salt){
 if(typeof secret!=='string'||secret.length<12||secret.length>512)throw Error('format');
 return new Promise((ok,no)=>crypto.scrypt(secret,salt,32,{N:65536,r:8,p:2,maxmem:128*1024*1024},(err,k)=>err?no(err):ok(k)))
}
async function wrap(value,secret){
 const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12),k=await derive(secret,salt);
 try{
  const c=crypto.createCipheriv('aes-256-gcm',k,iv);c.setAAD(Buffer.from('Pika recovery v2'));
  return Buffer.concat([Buffer.from('PIKA2'),salt,iv,c.update(JSON.stringify(check(value)),'utf8'),c.final(),c.getAuthTag()])
 }finally{k.fill(0)}
}
async function unwrap(b,secret){
 if(b.length>4096||b.length<50||b.subarray(0,5).toString()!=='PIKA2')throw Error('format');
 const k=await derive(secret,b.subarray(5,21));
 try{
  const c=crypto.createDecipheriv('aes-256-gcm',k,b.subarray(21,33));c.setAAD(Buffer.from('Pika recovery v2'));c.setAuthTag(b.subarray(-16));
  return check(JSON.parse(Buffer.concat([c.update(b.subarray(33,-16)),c.final()]).toString('utf8')))
 }catch{throw Error('invalid')}finally{k.fill(0)}
}
async function deploy(win,dialog,input,request){
 const {host,user,ssh,mode}=input;
 let creds,privateKey;
 try{
  const trust=require('./trust.cjs').check(input);
  if(mode==='key'){
   const pick=await dialog.showOpenDialog(win,{title:require('./language.js').text('选择本机 SSH 私钥'),properties:['openFile']});
   if(pick.canceled)return {error:'cancelled'};
   privateKey=D.keyFile(pick.filePaths[0]);creds={privateKey,passphrase:input.password||undefined}
  }else{
   if(mode!=='password'||!input.password||input.password.length>1024)return {error:'format'};
   creds={password:input.password}
  }
  return await D.deploy({host,user,ssh,fingerprint:trust.pin,verify:trust.verify},creds,{request,confirm:async stage=>{
   const reuse=stage==='shared',resume=stage==='resume';
   const r=await dialog.showMessageBox(win,reuse||resume?{title:require('./language.js').text('私人同步'),type:'question',message:reuse?require('./language.js').text('在现有服务器上创建独立同步空间？'):require('./language.js').text('继续上次未完成的部署？'),detail:reuse?require('./language.js').text('原空间和设备保持不变。继续使用 8443 端口，启用同步后才会上传本机任务。'):require('./language.js').text('将核验上次的设备授权和连接，不会覆盖已有任务。'),buttons:[require('./language.js').text('取消'),reuse?require('./language.js').text('创建独立空间'):require('./language.js').text('继续部署')],defaultId:0,cancelId:0}:{title:require('./language.js').text('确认部署'),type:'question',message:require('./language.js').english?'Install private sync on '+host+'?':require('./language.js').text('在 ')+host+require('./language.js').text(' 安装私人同步服务？'),detail:require('./language.js').text('检查通过。将创建专用账户、数据目录和开机服务，使用 TCP 8443。不会改动现有防火墙或覆盖其他服务。'),buttons:[require('./language.js').text('取消'),require('./language.js').text('安装')],defaultId:0,cancelId:0});
   return r.response===1
  }})
 }catch(e){return D.safeError(e)}finally{if(privateKey)privateKey.fill(0);input.password='';creds=null}
}
module.exports={deploy,wrap,unwrap,check};
