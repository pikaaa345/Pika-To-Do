/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
// Read-only bridge. Only the current, explicitly bound vault and task notes are eligible.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {Store,hash,filename,asTree,basePrefs,validateState}=require('../app/store.cjs');
const {ensure,validDay,today}=require('../app/domain.js');
const palette=['#3976c7','#338a9d','#976ac1','#3978cf','#cf774a','#4b9b7c','#c98b37','#c75b7c','#5085cb','#9a6eae','#3e8e76','#6683bd'];
const icons={'Tasks':'home','主线任务':'flag','数学视频自媒体':'video','软件开发与编程':'code','写作与语言':'text','财务':'wallet','Health':'heart','家务':'house','娱乐与爱好':'cup','time':'clock','数据与数据安全':'layers','info':'book'};
function datestr(s){
 if(!s)return '';
 return validDay(String(s).slice(0,10))
}
function notes(raw){
 const a=raw.replace(/^\uFEFF/,'').match(/^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?(?:\n|$)/);
 ensure(a,'任务缺少属性头');
 const content=raw.slice(a[0].length).replace(/^\r?\n/,'').replace(/\r?\n$/,'');
 const block=content.match(/^(~{3,})text\r?\n([\s\S]*)\r?\n\1$/);
 return block?block[2]:content
}
function recurrence(s){
 if(!s)return {};
 const m=s.match(/(?:^|;|\n)FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(?:;|$)/);
 ensure(m&&!/(UNTIL|COUNT|BYMONTH|BYSETPOS)=/.test(s),'有未支持的自定义重复规则');
 return {repeat:/BYDAY=/.test(s)||Number(s.match(/INTERVAL=(\d+)/)?.[1]||1)>1?'custom':m[1].toLowerCase(),rule:s}
}
function transform(bundle){
 const {folders,records}=bundle;
 ensure(records.length>0&&Array.isArray(folders),'未读到任务，禁止建立空副本');
 const defaultName=folders.includes('原有任务')?'TaskNotes 原有任务':'原有任务';
 const useLegacy=records.some(x=>!x.list);
 const names=Array.from(new Set([...folders,...records.map(r=>r.list).filter(Boolean)]));
 if(useLegacy)names.push(defaultName);
 const lists=names.map((name,i)=>({id:'l'+hash(name).slice(0,20),name,ico:icons[name]||'list',color:palette[i%palette.length]}));
 const listId=name=>lists.find(l=>l.name===name)?.id;
 const ids=new Map(records.map(x=>[x.meta.id,x]));
 const todoKeys=new Map(records.filter(r=>r.meta.msTodoKey).map(x=>[x.meta.msTodoKey,x.meta.id]));
 ensure(ids.size===records.length&&todoKeys.size===records.filter(r=>r.meta.msTodoKey).length,'源标识冲突');
 const originals=[],rows=[];
 for(const r of records){
  const m=r.meta,id=m.id;
  ensure(typeof id==='string'&&/^[a-zA-Z0-9_-]+$/.test(id)&&m.taskType==='tasknotes','源标识无效');
  ensure(!r.parent||ids.has(r.parent),'找不到上级任务');
  ensure(!m.msParent||(r.parent&&r.parent===todoKeys.get(m.msParent)),'父子记录不一致');
  ensure(!m.msList||m.msList===r.list,'来源清单不一致');
  ensure(['done','open','in-progress','none'].includes(m.status),'未知任务状态');
  const rem=m.msReminder?new Date(m.msReminder):null;
  const reminder=rem&&!isNaN(+rem)?[rem.getHours(),rem.getMinutes()].map(i=>String(i).padStart(2,'0')).join(':'):'';

  const toLocal=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const attachments=[...[m.msAttachments||[]].flat(),...[m.attachments||[]].flat()].map(a=>typeof a==='string'?a:JSON.stringify(a));
  const t={id,list:listId(r.list||defaultName),title:r.title,created:datestr(m.dateCreated)||datestr(r.created),
   completed:datestr(m.completedDate),done:m.status==='done',star:m.priority==='high',day:datestr(m.msMyDay),
   due:datestr(m.due),scheduled:datestr(m.scheduled),notes:notes(r.markdown),agent:false,repeat:'',...recurrence(m.recurrence),
   reminder,reminderDate:reminder?toLocal(rem):'',attachments,source:'tasknotes'};
  originals.push({id,path:r.path,hash:hash(r.markdown),markdown:r.markdown,metadata:m});
  rows.push({id,parent:r.parent||null,fields:t,order:m.msPosition||r.created||'',sourcePath:r.path})
 }
 rows.sort((a,b)=>a.order===b.order?a.sourcePath.localeCompare(b.sourcePath,'zh-CN'):a.order<b.order?-1:1);
 const state={...basePrefs(),lists,tasks:asTree(rows)};
 const check=validateState(state);
 ensure(check.length===records.length&&check.every(x=>ids.has(x.id)),'任务总数不一致');
 const summary={lists:lists.length,originalLists:folders.length,legacy:records.filter(r=>!r.meta.msTodoKey).length,
  total:records.length,roots:state.tasks.length,steps:rows.filter(r=>r.parent).length,
  completed:rows.filter(r=>r.fields.done).length,notes:rows.filter(r=>r.fields.notes).length,
  recurring:rows.filter(r=>r.fields.repeat).length,attachments:rows.filter(r=>r.fields.attachments.length).length,
  datedSteps:rows.filter(r=>r.parent&&(r.fields.due||r.fields.scheduled)).length,
  tree:hash(JSON.stringify(originals.map(r=>[r.id,r.hash]).sort()))};
 return {state,originals,summary}
}
const query=`(async()=>{
 const v=app.vault,mc=app.metadataCache,plugin=app.plugins.plugins.tasknotes;
 if(!plugin||plugin.manifest.version!=="5.2.0"||plugin.settings.tasksFolder!=="TaskNotes/Tasks")throw Error("source_requirements");
 const folder=v.getAbstractFileByPath("TaskNotes/Tasks"),folders=folder.children.filter(x=>x.children).map(x=>x.name);
 const meta=f=>mc.getFileCache(f)?.frontmatter;
 const files=v.getMarkdownFiles().filter(f=>meta(f)?.taskType==="tasknotes"), by=new Map(files.map(f=>[f.path,meta(f).id]));
 let records=[];
 for(let i=0;i<files.length;i+=40){
 const block=await Promise.all(files.slice(i,i+40).map(async f=>{
  const m=meta(f),t=await plugin.api.tasks.getByPath(f.path);
  if(!m.id||!t||typeof t.title!=="string"||t.id!==m.id||m.projects?.length>1)throw Error("source_identity");
  let parent=null;
  if(m.projects?.length){
    const ref=m.projects[0].replace(/^\\[\\[/,"").split(/\\||\\]\\]/)[0],p=mc.getFirstLinkpathDest(ref,f.path);
    if(!p||!by.has(p.path))throw Error("unresolved_parent");
    parent=by.get(p.path)
  }
  let a=f.path.split("/"),list=f.path.startsWith("TaskNotes/Tasks/")&&a.length>3?a[2]:null;
  return {meta:m,title:t.title,path:f.path,parent,list,created:new Date(f.stat.ctime).toISOString(),mtime:f.stat.mtime,size:f.stat.size}
 }));records.push(...block)
 }
 return JSON.stringify({folders,records})})()`.replace(/\n/g,' ');
function readSnapshot(){
 const obs=path.join(process.env.LOCALAPPDATA,'Programs','Obsidian','Obsidian.com');
 function run(exe,args){return execFileSync(exe,args,{encoding:'utf8',maxBuffer:64*1024*1024,windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:180000}).trim()}
 const selected=process.env.PIKA_IMPORT_VAULT;
 ensure(selected&&path.isAbsolute(selected),'请显式指定 PIKA_IMPORT_VAULT 的绝对路径');
 const vault=fs.realpathSync(selected),param='vault='+path.basename(vault);
 ensure(fs.realpathSync(run(obs,[param,'vault','info=path']))===vault,'库绑定与活动库不符');
 const output=run(obs,[param,'eval','code='+query]);
 ensure(output.startsWith('=> {'),'TaskNotes 版本或元数据异常');
 const a=JSON.parse(output.slice(3));
 for(const r of a.records){
  const file=fs.realpathSync(path.join(vault,r.path));
  ensure(file.startsWith(vault+path.sep)&&file.endsWith('.md'),'路径不在指定库中');
  const st=fs.statSync(file),raw=fs.readFileSync(file);
  ensure(st.size===r.size&&Math.abs(st.mtimeMs-r.mtime)<3&&raw.length===r.size&&Buffer.from(raw.toString('utf8'),'utf8').equals(raw),'源记录正在变化或无法精确读取');
  r.markdown=raw.toString('utf8')
 }
 return transform(a)
}
function createVerified(target,snapshot){
  ensure(!fs.existsSync(target),'目标文件已存在，禁止覆盖');
  const stage=target+'.'+require('node:crypto').randomUUID()+'.importing';
  const db=new Store(stage);
  try{db.importSnapshot(snapshot);db.db.exec('PRAGMA wal_checkpoint(TRUNCATE)')}finally{db.close()}
  const verify=new Store(stage,{readOnly:true});
  try{verify.audit();verify.compare(snapshot)}finally{verify.close()}
  // Atomic create without overwriting a DB created in the intervening time.
  fs.linkSync(stage,target);
  fs.unlinkSync(stage);
  for(const suffix of ['-shm','-wal'])if(fs.existsSync(stage+suffix))fs.unlinkSync(stage+suffix);
}
if(require.main===module){
 try{
  const mode=process.argv[2]||'preview';
  ensure(['preview','import','verify'].includes(mode),'仅可预览、首次复制或核验');
  const snapshot=readSnapshot();
  if(mode==='preview')console.log(JSON.stringify(snapshot.summary));
  else{
   if(mode==='import'){
    ensure(process.argv[3]==='--confirm-new'&&!fs.existsSync(filename()),'必须确认新建且目标数据库不存在');
    ensure(process.argv[4]===snapshot.summary.tree,'源数据已变化，请重新核验');
   }
   if(mode==='import')createVerified(filename(),snapshot);
   const db=new Store(filename(),{readOnly:true});
   try{
    const result=db.tx(()=>db.compare(snapshot));
    console.log(JSON.stringify(result))
   }finally{db.close()}
  }
 }catch(e){
  console.error(JSON.stringify({ok:false,reason:/^[\u4e00-\u9fff]/.test(e.message)?e.message:'无法完成读取或导入',code:e.code||e.name,at:(e.stack||'').match(/(?:import-tasknotes|store|domain)\.(?:cjs|js):(\d+)/)?.[1]}));process.exitCode=1
 }
}
module.exports={transform,readSnapshot,createVerified};
