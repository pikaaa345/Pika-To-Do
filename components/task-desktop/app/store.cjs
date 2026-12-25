/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {DatabaseSync}=require('node:sqlite');
const {join,dirname}=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {createHash}=require('node:crypto'), D=require('./domain.js');
const {ensure}=D;
const VERSION='0.2.16';
const hash=x=>createHash('sha256').update(x).digest('hex');
function dataDir(){
 const home=os.homedir();
 return process.env.SONGJIAN_DATA_DIR||join(process.platform==='win32'?process.env.LOCALAPPDATA:
 process.platform==='darwin'?join(home,'Library','Application Support'):(process.env.XDG_DATA_HOME||join(home,'.local','share')),'Songjian','data')
}
function filename(){return join(dataDir(),'tasks.sqlite3')}
const baseLists=[{id:'in',name:'任务',ico:'home',color:'#3775ba'}];
const basePrefs=()=>({mode:'light',backgrounds:{},sorts:{},showDone:false,sound:true});
function flatten(tree,lists){
 let out=[],ids=new Set(),listIds=new Set(lists.map(l=>l.id));
 ensure(lists.length>0&&listIds.size===lists.length,'清单标识冲突');
 function visit(tasks,parent=null,depth=0){
  ensure(depth<80,'层级过深');
  tasks.forEach((t,seq)=>{
    const {steps,...fields}=t;
    ensure(!ids.has(t.id)&&/^[a-zA-Z0-9_-]+$/.test(t.id),'任务标识重复或无效');
    ensure(listIds.has(t.list)&&(!parent||parent.list===t.list),'任务不在所属清单');
    ensure(typeof t.title==='string'&&t.title.trim().length,'空任务标题');
    ids.add(t.id);out.push({id:t.id,parent:parent?.id??null,seq,fields});visit(steps||[],t,depth+1)
  })
 }
 visit(tree);return out
}
function asTree(rows){
 const byId=new Map(),tops=[];
 for(const r of rows){ensure(!byId.has(r.id),'重复标识');byId.set(r.id,{...r.fields,steps:[]})}
 for(const r of rows){
  if(r.parent)ensure(byId.has(r.parent),'找不到上级任务');
  (r.parent?byId.get(r.parent).steps:tops).push(byId.get(r.id))
 }
 let count=0;
 D.each(tops,()=>count++);
 ensure(count===rows.length,'任务层级成环');
 return tops
}
function validateState(data){return flatten(data.tasks,data.lists)}
const DT=()=>new Date().toISOString();
class Store{
 constructor(file=filename(),{readOnly=false}={}){
  this.file=file;
  if(!readOnly)fs.mkdirSync(dirname(file),{recursive:true,mode:0o700});
  if(readOnly&&!fs.existsSync(file))throw Error('请先初始化本机数据库');
  this.db=new DatabaseSync(file,{readOnly,timeout:5000});
  const db=this.db;db.exec('PRAGMA busy_timeout=5000;PRAGMA foreign_keys=ON;PRAGMA trusted_schema=OFF');
  const ver=db.prepare('pragma user_version').get().user_version;
  ensure(ver===1||(!readOnly&&ver===0),'数据库版本不兼容');
  if(!readOnly){
    db.exec('PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;');
    if(ver===0){
      db.exec(`BEGIN IMMEDIATE;
       CREATE TABLE IF NOT EXISTS app(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,prefs TEXT NOT NULL,imported TEXT);
       CREATE TABLE IF NOT EXISTS lists(id TEXT PRIMARY KEY,seq INTEGER NOT NULL,value TEXT NOT NULL);
       CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY,parent TEXT REFERENCES tasks(id) DEFERRABLE INITIALLY DEFERRED,list_id TEXT NOT NULL REFERENCES lists(id) DEFERRABLE INITIALLY DEFERRED,seq INTEGER NOT NULL,value TEXT NOT NULL);
       CREATE INDEX IF NOT EXISTS children ON tasks(parent,seq);
       CREATE INDEX IF NOT EXISTS grouped ON tasks(list_id,parent);
       CREATE TABLE IF NOT EXISTS originals(id TEXT PRIMARY KEY,source_path TEXT NOT NULL,source_hash TEXT NOT NULL,markdown TEXT NOT NULL,metadata TEXT NOT NULL);
       CREATE TABLE IF NOT EXISTS changes(revision INTEGER PRIMARY KEY,time TEXT NOT NULL,actor TEXT NOT NULL,action TEXT NOT NULL,task_id TEXT);
       CREATE TABLE IF NOT EXISTS notices(id TEXT PRIMARY KEY,seen TEXT NOT NULL);
       PRAGMA user_version=1;`);
      db.prepare('INSERT OR IGNORE INTO app VALUES (1,0,?,NULL)').run(JSON.stringify(basePrefs()));
      db.prepare('INSERT OR IGNORE INTO lists VALUES (?,0,?)').run('in',JSON.stringify(baseLists[0]));
      db.exec('COMMIT')
    }
  }
  this.statements=new Map()
 }
 stmt(sql){if(!this.statements.has(sql))this.statements.set(sql,this.db.prepare(sql));return this.statements.get(sql)}
 close(){this.db.close()}
 tx(fn,write=false){
   this.db.exec(write?'BEGIN IMMEDIATE':'BEGIN');
   try{const result=fn();this.db.exec('COMMIT');return result}catch(err){try{this.db.exec('ROLLBACK')}catch{}throw err}
 }
 revision(){return this.stmt('SELECT revision FROM app').get().revision}
 load(){
   const {revision,prefs}=this.stmt('SELECT revision,prefs FROM app').get();
   const lists=this.stmt('SELECT value FROM lists ORDER BY seq').all().map(l=>JSON.parse(l.value));
   const tasks=asTree(this.stmt('SELECT id,parent,value FROM tasks ORDER BY seq').all().map(r=>({id:r.id,parent:r.parent,fields:JSON.parse(r.value)})));
   return {...JSON.parse(prefs),revision,lists,tasks}
 }
 snapshot(){return this.tx(()=>this.load())}
 write(state,action,actor,taskid,revision){
  const rows=validateState(state);
  const old=new Map(this.stmt('SELECT id,seq,parent,value FROM tasks').all().map(x=>[x.id,x]));
  const lists=new Set(this.stmt('SELECT id FROM lists').all().map(x=>x.id));
  state.lists.forEach((l,i)=>{
    this.stmt('INSERT INTO lists VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET seq=excluded.seq,value=excluded.value WHERE seq!=excluded.seq OR value!=excluded.value').run(l.id,i,JSON.stringify(l));lists.delete(l.id)
  });
  for(const r of rows){
    const was=old.get(r.id),str=JSON.stringify(r.fields);
    if(!was||was.parent!==r.parent||was.seq!==r.seq||str!==was.value)
     this.stmt('INSERT INTO tasks VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET seq=excluded.seq,parent=excluded.parent,list_id=excluded.list_id,value=excluded.value').run(r.id,r.parent,r.fields.list,r.seq,str);
    old.delete(r.id)
  }
  for(const id of old.keys())this.stmt('DELETE FROM tasks WHERE id=?').run(id);
  for(const id of lists)this.stmt('DELETE FROM lists WHERE id=?').run(id);
  const {tasks,lists:omitted,revision:rev,...prefs}=state;
  const n=revision+1;
  this.stmt('UPDATE app SET revision=?,prefs=? WHERE id=1').run(n,JSON.stringify(prefs));
  this.stmt('INSERT INTO changes VALUES(?,?,?,?,?)').run(n,DT(),actor,action,taskid||null);
  state.revision=n
 }
 mutate(op,args,rev,actor='ui',savePrevious=false){
  return this.tx(()=>{
    const state=this.load();
    ensure(state.revision===rev,'版本冲突，请刷新后再试');
    const previous=savePrevious?structuredClone(state):undefined;
    const result=D.apply(state,op,args);
    if(!result.unchanged)this.write(state,op,actor,result.id,state.revision);
    return {data:state,result,previous}
  },true)
 }
 restore(previous,rev){
  return this.tx(()=>{
    ensure(previous&&this.revision()===rev&&previous.revision===rev-1,'无法撤销，期间已有新修改');
    this.write(previous,'undo','ui',null,rev);return {data:previous,result:{}}
  },true)
 }
 importSnapshot(snapshot){
  return this.tx(()=>{
   const info=this.stmt('SELECT * FROM app').get();
   ensure(!info.imported&&!info.revision&&this.stmt('SELECT count(*) AS n FROM tasks').get().n===0,'目标数据库已使用，禁止覆盖');
   const {state,originals,summary}=snapshot;
   ensure(originals.length===validateState(state).length,'原件数量不一致');
   for(const x of originals)this.stmt('INSERT INTO originals VALUES(?,?,?,?,?)').run(x.id,x.path,x.hash,x.markdown,JSON.stringify(x.metadata));
   this.write(state,'import','migration',null,0);
   this.stmt('UPDATE app SET imported=?').run(JSON.stringify(summary));
   return this.compare(snapshot)
  },true)
 }
 compare(snapshot){
   const rows=this.stmt('SELECT * FROM originals').all(), source=new Map(snapshot.originals.map(x=>[x.id,x]));
   ensure(rows.length===source.size&&rows.length===snapshot.originals.length,'源记录数不一致');
   for(const row of rows){
     const x=source.get(row.id);
     ensure(x&&row.source_path===x.path&&row.source_hash===x.hash&&hash(row.markdown)===x.hash&&row.markdown===x.markdown&&row.metadata===JSON.stringify(x.metadata),'原件校验失败')
   }
   const state=this.load();
   const normalize=s=>JSON.stringify([s.lists,validateState(s).sort((a,b)=>a.id.localeCompare(b.id))]);
   ensure(normalize(state)===normalize(snapshot.state),'任务或父子关系校验失败');
   return {...snapshot.summary,exact:true}
 }
 audit(){
   const ok=this.stmt('PRAGMA quick_check').get().quick_check==='ok'&&!this.stmt('PRAGMA foreign_key_check').all().length;
   require('./files.cjs').verify(this);
   const state=this.snapshot(), rows=validateState(state), imported=this.stmt('SELECT imported FROM app').get().imported;
   ensure(ok,'本地数据库检查未通过');
   return {version:VERSION,revision:state.revision,lists:state.lists.length,tasks:state.tasks.length,children:rows.length-state.tasks.length,done:rows.filter(r=>r.fields.done).length,imported:imported?JSON.parse(imported):null,ok}
 }
 history(limit){return this.stmt('SELECT * FROM changes ORDER BY revision DESC LIMIT ?').all(limit)}
 backup(dir=join(dirname(this.file),'backups')){
   fs.mkdirSync(dir,{recursive:true,mode:0o700});
   const path=join(dir,'tasks-'+DT().replace(/[.:]/g,'-')+'.sqlite3');
   ensure(!fs.existsSync(path),'备份文件已存在');
   this.db.prepare('VACUUM INTO ?').run(path);
   const copy=new Store(path,{readOnly:true});try{copy.audit()}finally{copy.close()}
   return path
 }
}
module.exports={Store,VERSION,filename,dataDir,hash,validateState,flatten,asTree,basePrefs,baseLists};
