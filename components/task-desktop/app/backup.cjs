/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
// Windows per-user envelope. The clear SQLite snapshot exists only in a short-lived staging directory.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const protect=require('./deploy-engine.cjs').protect;
const magic=Buffer.from('PIKAWB1\n');
function info(store){
 if(!store.stmt("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pika_files'").get())return {count:0,bytes:0};
 const row=store.stmt('SELECT count(*) AS count,coalesce(sum(length(body)),0) AS bytes FROM pika_files WHERE NOT EXISTS (SELECT 1 FROM tasks WHERE id=pika_files.task)').get();
 return {count:row.count,bytes:row.bytes}
}
function transfer(file,out,open){
 const fd=fs.openSync(file,'r'),size=fs.fstatSync(fd).size;
 let key,writer,created=false,ok=false;
 try{
  function read(n){const b=Buffer.alloc(n);if(fs.readSync(fd,b,0,n,null)!==n)throw Error('备份不完整');return b}
  let head,iv,left,mac;
  if(open){
   const start=read(12);if(!start.subarray(0,8).equals(magic))throw Error('无效备份');
   const n=start.readUInt32BE(8);if(n<1||n>4096||size<40+n)throw Error('备份不完整');
   const wrapped=read(n);iv=read(12);head=Buffer.concat([start,wrapped,iv]);key=protect(wrapped,true);left=size-head.length-16
  }else{
   key=crypto.randomBytes(32);iv=crypto.randomBytes(12);
   const w=protect(key),n=Buffer.alloc(4);n.writeUInt32BE(w.length);head=Buffer.concat([magic,n,w,iv]);left=size
  }
  const c=open?crypto.createDecipheriv('aes-256-gcm',key,iv):crypto.createCipheriv('aes-256-gcm',key,iv);c.setAAD(head);
  if(out){writer=fs.openSync(out,'wx',0o600);created=true}
  const digest=crypto.createHash('sha256');
  const write=x=>{if(out){let j=0;while(j<x.length){const n=fs.writeSync(writer,x,j,x.length-j);if(!n)throw Error('写入失败');j+=n}}};
  if(!open)write(head);
  while(left){const n=Math.min(left,262144),part=read(n);left-=n;const next=c.update(part);digest.update(open?next:part);write(next)}
  if(open)c.setAuthTag(read(16));
  const end=c.final();if(open)digest.update(end);write(end);if(!open)write(c.getAuthTag());
  if(out)fs.fsyncSync(writer);ok=true;return digest.digest('hex')
 }finally{if(key)key.fill(0);fs.closeSync(fd);if(created){fs.closeSync(writer);if(!ok)fs.unlinkSync(out)}}
}
function create(store,dir=path.join(path.dirname(store.file),'backups')){
 const {Store}=require('./store.cjs');fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const tmp=fs.mkdtempSync(path.join(dir,'.stage-'));
 const name='tasks-'+new Date().toISOString().replace(/[.:]/g,'-')+'.pikabackup';
 const final=path.join(dir,name),part=path.join(tmp,'archive'),src=path.join(tmp,'snapshot.sqlite3');
 try{
  store.db.prepare('VACUUM INTO ?').run(src);
  const copy=new Store(src);
  try{
   if(info(copy).count){
    copy.db.exec('PRAGMA secure_delete=ON; DELETE FROM pika_files WHERE NOT EXISTS (SELECT 1 FROM tasks WHERE id=pika_files.task);VACUUM;')
   }
   copy.audit();copy.db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  }finally{copy.close()}
  const source=transfer(src,part,false);
  if(source!==transfer(part,null,true))throw Error('备份校验失败');
  fs.linkSync(part,final);return final
 }finally{
  for(const n of ['snapshot.sqlite3','snapshot.sqlite3-wal','snapshot.sqlite3-shm','snapshot.sqlite3-journal','archive']){
   const p=path.join(tmp,n);if(fs.existsSync(p))fs.unlinkSync(p)
  }
  fs.rmdirSync(tmp)
 }
}
function restore(file,dest){
 if(!path.isAbsolute(file)||!path.isAbsolute(dest)||!dest.endsWith('.sqlite3')||fs.existsSync(dest)||['-shm','-wal','-journal'].some(x=>fs.existsSync(dest+x)))throw Error('请指定未占用的新数据库路径');
 const verified=transfer(file,null,true),tmp=path.join(path.dirname(dest),'.restore-'+crypto.randomUUID());
 try{
  if(verified!==transfer(file,tmp,true))throw Error('备份已变化');
  const check=new (require('./store.cjs').Store)(tmp,{readOnly:true});
  try{check.audit()}finally{check.close()}
  fs.linkSync(tmp,dest);return true
 }finally{for(const x of ['','-shm','-wal'])if(fs.existsSync(tmp+x))fs.unlinkSync(tmp+x)}
}
module.exports={create,restore,info,verify:file=>!!transfer(file,null,true)};
