/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {ensure}=require('./domain.js');
const {checkSaved}=require('./photo-format.js');
const Motion=require('./motion.js');
const builtin=['lake','evening','pine','blue'];
const slots=['day','important','planned','all','done','agent'];
const hasStore=store=>!!store.stmt("SELECT 1 FROM sqlite_master WHERE type='table' AND name='pika_appearance'").get();
function valid(store,key){
 if(key==='avatar'||key==='global')return;
 ensure(typeof key==='string'&&/^view:[A-Za-z0-9_-]{1,128}$/.test(key),'无效的清单。');
 const id=key.slice(5);
 ensure(slots.includes(id)||store.stmt('SELECT 1 FROM lists WHERE id=?').get(id),'此清单已不存在。')
}
function sanitize(key,input) {
 ensure(input&&typeof input==='object'&&!Array.isArray(input),'未提供有效设置。');
 const avatar=key==='avatar';
 const {kind}=input;
 const fields=Object.keys(input);
 if(kind==='default'||(kind==='inherit'&&key.startsWith('view:'))){
  ensure(fields.length===1,'外观设置无效。');return {settings:{kind},picture:null}
 }
 if(kind==='builtin'){
  ensure(!avatar&&fields.length===2&&builtin.includes(input.theme),'未知背景。');
  return {settings:{kind,theme:input.theme},picture:null}
 }
 ensure(kind==='photo'&&fields.length===6&&fields.every(k=>['kind','x','y','zoom','shade','picture'].includes(k)),'请选择本地照片。');
 const {x,y,zoom,shade,picture}=input;
 ensure([x,y,zoom,shade].every(Number.isFinite)&&x>=0&&x<=1&&y>=0&&y<=1&&zoom>=1&&zoom<=4&&shade>=0&&shade<=0.7,'图片位置或缩放超出范围。');
 const motion=Motion.parse(picture);
 if(motion){ensure(avatar,'动图只可用于头像。');ensure(Buffer.from(picture).equals(Buffer.from(motion.bytes)),'动图包含非显示信息。')}else checkSaved(picture,avatar);
 return {settings:{kind,x,y,zoom,shade:avatar?0:shade},picture:Buffer.from(picture)}
}
function read(store,key){
 valid(store,key);
 if(!hasStore(store))return {kind:'legacy'};
 const load=k=>store.stmt('SELECT settings,picture FROM pika_appearance WHERE slot=?').get(k);
 let record=load(key),inherited=false;
 if(key.startsWith('view:')&&(!record||JSON.parse(record.settings).kind==='inherit')){
  inherited=true;
  const global=load('global');
  if(!global&&!record)return {kind:'legacy'};
  record=global
 }
 if(!record)return {kind:key==='avatar'?'default':'legacy'};
 const settings=JSON.parse(record.settings);
 return {...settings,inherited,...(record.picture?{picture:record.picture}:{})}
}
function write(store,key,input) {
 valid(store,key);
 const {settings,picture}=sanitize(key,input);
 return store.tx(()=>{
  store.db.exec('CREATE TABLE IF NOT EXISTS pika_appearance(slot TEXT PRIMARY KEY,settings TEXT NOT NULL,picture BLOB)');
  if(key==='global')store.stmt("DELETE FROM pika_appearance WHERE slot LIKE 'view:%'").run();
  if(key==='avatar'&&settings.kind==='default')store.stmt('DELETE FROM pika_appearance WHERE slot=?').run(key);
  else store.stmt('INSERT INTO pika_appearance(slot,settings,picture) VALUES(?,?,?) ON CONFLICT(slot) DO UPDATE SET settings=excluded.settings,picture=excluded.picture').run(key,JSON.stringify(settings),picture);
  return true
 },true)
}
function keys(store){
 return hasStore(store)?store.stmt('SELECT slot FROM pika_appearance').all().map(r=>r.slot):[]
}
function apply(store,patch){
 const rows=Object.entries(patch).map(([k,v])=>{
  valid(store,k);
  if(v.kind==='photo')v={...v,picture:new Uint8Array(Buffer.from(v.picture,'base64'))};
  const {settings,picture}=sanitize(k,v);return [k,JSON.stringify(settings),picture]
 });
 return store.tx(()=>{
  store.db.exec('CREATE TABLE IF NOT EXISTS pika_appearance(slot TEXT PRIMARY KEY,settings TEXT NOT NULL,picture BLOB)');
  for(const row of rows)store.stmt('INSERT OR REPLACE INTO pika_appearance VALUES(?,?,?)').run(...row);
  return true
 },true)
}
module.exports={read,write,sanitize,keys,apply};
