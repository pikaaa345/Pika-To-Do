/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {ensure}=require('./domain.js');
const limit=32*1024*1024;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function source(file,expected){
 ensure(typeof file==='string'&&path.isAbsolute(file)&&!/^[/\\]{2}/.test(file)&&!file.slice(2).includes(':'),'仅接受本地普通文件');
 ensure(typeof expected==='string'&&/^[a-fA-F0-9]{64}$/.test(expected),'请提供校验摘要');
 const st=fs.lstatSync(file);
 ensure(st.isFile()&&st.size<=limit,'只支持不超过 32 MB 的普通文件');
 const fd=fs.openSync(file,'r');
 try{
  const size=fs.fstatSync(fd).size;ensure(size===st.size,'文件已变更');
  const bytes=Buffer.alloc(size);let n=0;
  while(n<size){let k=fs.readSync(fd,bytes,n,size-n,n);ensure(k,'读取失败');n+=k}
  ensure(fs.fstatSync(fd).size===n&&sha(bytes)===expected.toLowerCase(),'原件摘要不一致');
  return {name:path.basename(file),bytes};
 }finally{fs.closeSync(fd)}
}
function has(db){return !!db.stmt("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pika_files'").get()}
function exists(db,id){ensure(typeof id==='string'&&db.stmt('SELECT 1 FROM tasks WHERE id=?').get(id),'未找到任务')}
const meta='fid,name,sha256,length(body) AS size,created';
function list(db,id){
 exists(db,id);
 return has(db)?db.stmt('SELECT '+meta+' FROM pika_files WHERE task=? ORDER BY created,fid').all(id):[]
}
function read(db,id,fid){
 exists(db,id);
 const f=has(db)&&db.stmt('SELECT '+meta+',body FROM pika_files WHERE task=? AND fid=?').get(id,fid);
 ensure(f&&sha(f.body)===f.sha256,'附件不存在或校验失败');return f
}
function add(db,id,revision,files,actor){
 ensure(Array.isArray(files)&&files.length>=1&&files.length<=12,'每次最多选择 12 个文件');
 let total=0;
 const rows=files.map(({name,bytes})=>{
  ensure(typeof name==='string'&&name.trim()&&name.length<=255&&!/[\x00-\x1f\\/:*?"<>|\u202a-\u202e\u2066-\u2069]/.test(name)&&!/[. ]$/.test(name),'无效文件名');
  ensure(ArrayBuffer.isView(bytes)&&(total+=bytes.byteLength)<=limit,'一次最多添加 32 MB');
  const body=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  return {name,body,hash:sha(body)}
 });
 return db.tx(()=>{
  ensure(Number.isSafeInteger(revision)&&db.revision()===revision,'版本冲突，请刷新后再试');
  exists(db,id);
  db.db.exec('CREATE TABLE IF NOT EXISTS pika_files(fid TEXT PRIMARY KEY,task TEXT NOT NULL,name TEXT NOT NULL,sha256 TEXT NOT NULL,body BLOB NOT NULL,created TEXT NOT NULL,UNIQUE(task,name,sha256))');
  let changed=0;
  for(const r of rows)changed+=db.stmt('INSERT INTO pika_files VALUES(?,?,?,?,?,?) ON CONFLICT(task,name,sha256) DO NOTHING').run(crypto.randomUUID(),id,r.name,r.hash,r.body,new Date().toISOString()).changes;
  if(changed){
   db.stmt('UPDATE app SET revision=revision+1 WHERE id=1').run();
   db.stmt('INSERT INTO changes VALUES(?,?,?,?,?)').run(revision+1,new Date().toISOString(),actor,'attach',id)
  }
  return {revision:db.revision(),files:list(db,id),changed}
 },true)
}
function verify(db){
 if(has(db))for(const f of db.stmt('SELECT body,sha256 FROM pika_files').iterate())ensure(sha(f.body)===f.sha256,'托管附件校验失败')
}
function cli(db,op,p,write){
 if(op==='attach'){
  ensure(write,'请显式启用 --write');
  return add(db,p.id,p.revision,[source(p.file,p.sha256)],'cli');
 }
 if(op==='backup'){ensure(write,'请显式启用 --write');return {ok:true,file:require('./backup.cjs').create(db)}}
 return db.tx(()=>{
  if(op==='files')return {revision:db.revision(),files:list(db,p.id)};
  ensure(op==='file-verify','操作无效');
  const {body,...info}=read(db,p.id,p.fid);
  return {revision:db.revision(),verified:true,...info}
 })
}
function register({ipcMain,dialog,win,db,trusted,reset}){
 ipcMain.handle('tasks:files',async(e,p)=>{
  if(!trusted(e))return {ok:false};
  try{
   const {op,id,fid}=p;
   if(op==='list')return {ok:true,files:db.tx(()=>list(db,id))};
   if(op==='attach'){
    const r=add(db,id,p.revision,p.files,'ui');
    if(r.changed)reset();
    return {ok:true,...r}
   }
   ensure(op==='read'||op==='export','无效操作');
   const f=db.tx(()=>read(db,id,fid));
   if(op==='read')return {ok:true,file:f};
   const name=f.name.replace(/[^a-zA-Z0-9. _\u4e00-\u9fff-]/g,'_');
   const dest=await dialog.showSaveDialog(win,{title:require('./language.js').text('导出附件副本'),defaultPath:name,properties:['showOverwriteConfirmation']});
   if(dest.canceled)return {ok:true,canceled:true};
   ensure(path.isAbsolute(dest.filePath)&&!dest.filePath.slice(2).includes(':'),'导出位置无效');
   fs.writeFileSync(dest.filePath,f.body,{flag:'wx',mode:0o600});
   return {ok:true}
  }catch(e){return {ok:false,error:e.code==='EEXIST'?'请使用尚不存在的文件名':/^[\u4e00-\u9fff]/.test(e.message)?e.message:'附件操作失败'}}
 })
}
module.exports={add,read,list,verify,cli,register};
