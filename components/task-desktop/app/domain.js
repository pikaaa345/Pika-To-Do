/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
// Identical commands for the UI, command line and agent tools.
(function(root){
'use strict';
const pad=n=>String(n).padStart(2,'0');
const date=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const today=()=>date(new Date());
const uid=()=>globalThis.crypto.randomUUID();
function ensure(value,msg){if(!value)throw new Error(msg)}
function text(x,max,empty=false){
 ensure(typeof x==='string'&&x.length<=max&&!x.includes('\0')&&(empty||x.trim()),'内容为空或过长');
 return empty?x:x.trim()
}
function validDay(x){
 ensure(typeof x==='string'&&(!x||(/^\d{4}-\d\d-\d\d$/.test(x)&&date(new Date(x+'T12:00:00'))===x)),'无效日期');
 return x
}
function each(tasks,fn,p=null){
 for(const t of tasks){fn(t,p);if(t.steps?.length)each(t.steps,fn,t)}
}
function locate(data,id){
 let hit;each(data.tasks,(t,p)=>{if(t.id===id)hit={t,p}});ensure(hit,'未找到任务');return hit
}
function findList(data,id){const l=data.lists.find(l=>l.id===id);ensure(l,'未找到清单');return l}
function nextDate(start,kind,rule=''){
 const d=new Date((start||today())+'T12:00:00'), z=d.getDate();
 ensure(isFinite(+d),'重复日期无效');
 const k=kind==='custom'?(rule.match(/FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)/)?.[1]||'').toLowerCase():kind;
 const n=kind==='custom'?Number(rule.match(/INTERVAL=(\d+)/)?.[1]||1):1;
 ensure(n>=1&&n<=1000,'重复间隔无效');
 if(k==='daily')d.setDate(z+n);
 else if(k==='weekdays'){do{d.setDate(d.getDate()+1)}while([0,6].includes(d.getDay()))}
 else if(k==='weekly'){
  const by=kind==='custom'&&rule.match(/BYDAY=([A-Z,]+)/)?.[1];
  if(!by)d.setDate(z+7*n);
  else{
   const days=by.split(',').map(s=>['MO','TU','WE','TH','FR','SA','SU'].indexOf(s)).sort((a,b)=>a-b);
   ensure(days.every(i=>i>=0),'不支持此重复规则');
   const j=(d.getDay()+6)%7;d.setDate(z+(days.find(i=>i>j)??(days[0]+7*n))-j)
  }
 }else if(k==='monthly'||k==='yearly'){
  d.setDate(1);d.setMonth(d.getMonth()+(k==='yearly'?12:1)*n);
  d.setDate(Math.min(z,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))
 }else throw Error('不支持此重复规则，请先修改');
 return validDay(date(d))
}
function newTask(list,title){
 return {id:uid(),title:text(title,4096),list,created:today(),day:'',due:'',scheduled:'',done:false,star:false,notes:'',steps:[],agent:false,repeat:'',reminder:'',reminderDate:''}
}
function patch(data,t,fields,child){
 ensure(fields&&typeof fields==='object'&&!Array.isArray(fields)&&Object.keys(fields).length,'缺少要修改的字段');
 for(const [k,v] of Object.entries(fields)){
  if(k==='title')t.title=text(v,4096);
  else if(k==='notes')t.notes=text(v,1048576,true);
  else if(['star','agent'].includes(k)){ensure(typeof v==='boolean','需要布尔值');t[k]=v}
  else if(['day','due','scheduled','reminderDate'].includes(k)){t[k]=validDay(v);if(k==='day'){t.notToday=v?'':today()}}
  else if(k==='reminder'){ensure(typeof v==='string'&&(!v||/^([01]\d|2[0-3]):[0-5]\d$/.test(v)),'提醒时间无效');t[k]=v}
  else if(k==='repeat'){ensure(['','daily','weekdays','weekly','monthly','yearly'].includes(v),'无效的重复规则');t[k]=v;t.rule=''}
  else if(k==='list'){
   ensure(!child,'请在上级任务中移动整个任务');findList(data,v);t.list=v;each(t.steps,s=>s.list=v)
  }else throw Error('不支持的字段')
 }
 if(!t.reminder)t.reminderDate='';
 else if(!t.reminderDate)t.reminderDate=t.due||today();
 t.updated=new Date().toISOString()
}
function moveRow(rows,item,args){
 const target=rows.find(x=>x.id===(args.after??args.before));
 ensure(target&&target!==item,'只能调整同一级项目的顺序');
 rows.splice(rows.indexOf(item),1);
 rows.splice(rows.indexOf(target)+(args.after!=null?1:0),0,item)
}
function apply(data,op,args={}){
 let id=args.id, result={};
 if(op==='add'){
  let parent=args.parent?locate(data,args.parent).t:null;
  const list=parent?.list||args.list||data.lists[0]?.id;
  findList(data,list);
  const t=newTask(list,args.title);
  if(args.fields)patch(data,t,args.fields,!!parent);
  if(args.steps){
    ensure(Array.isArray(args.steps)&&args.steps.length<=1000,'步骤格式不正确');
    t.steps=args.steps.map(s=>newTask(t.list,s))
  }
  if(parent)parent.steps.push(t);else data.tasks.unshift(t);
  result.id=t.id
 }else if(['edit','complete','remove','reorder'].includes(op)){
  const {t,p}=locate(data,id),siblings=p?p.steps:data.tasks;
  result.id=id;
  if(op==='edit')patch(data,t,args.fields,!!p);
  if(op==='remove'){siblings.splice(siblings.indexOf(t),1)}
  if(op==='reorder')moveRow(siblings,t,args);
  if(op==='complete'){
   const done=args.done??true;ensure(typeof done==='boolean','无效的完成状态');
   if(!!t.done===done)return {id,unchanged:true};
   if(done&&t.repeat&&!t.next){
    const next=JSON.parse(JSON.stringify(t));
    const base=t.due||t.scheduled||today(),nd=nextDate(base,t.repeat,t.rule);
    const offset=Math.round((new Date(nd+'T12:00')-new Date(base+'T12:00'))/86400000);
    const shifted=s=>{let d=new Date(s+'T12:00');d.setDate(d.getDate()+offset);return date(d)};
    each([next],s=>{s.id=uid();s.created=today();s.done=false;s.completed='';s.day='';s.notToday='';s.agent=false;delete s.next;delete s.source;delete s.updated;
     for(const k of ['due','scheduled','reminderDate'])if(s[k])s[k]=shifted(s[k])});
    if(!next.scheduled&&!next.due)next.due=nd;
    next.previous=t.id;t.next=next.id;siblings.splice(siblings.indexOf(t)+1,0,next);result.next=next.id
   }
   t.done=done;t.completed=done?today():'';t.updated=new Date().toISOString()
  }
 }else if(op==='reorderList'){
  ensure(id!=='in'&&(args.after??args.before)!=='in','默认清单位置固定');
  moveRow(data.lists,findList(data,id),args);result.id=id
 }else if(op==='newList'||op==='renameList'){
  let name=text(args.name,100);
  ensure(!data.lists.some(l=>l.name.toLowerCase()===name.toLowerCase()&&(op==='newList'||l.id!==id)),'已有同名清单');
  if(op==='newList'){id=uid();data.lists.push({id,name,ico:'list',color:'#4780bd'})}
  else findList(data,id).name=name;
  result.id=id
 }else if(op==='removeList'){
  findList(data,id);ensure(data.lists.length>1&&!data.tasks.some(t=>t.list===id),'仅可移除空清单，并至少保留一个清单');
  data.lists=data.lists.filter(l=>l.id!==id)
 }else if(op==='plan'){
  ensure(Array.isArray(args.ids)&&args.ids.length>0&&args.ids.length<=200,'一次可安排 1 至 200 个任务');
  const day=validDay(args.day??today());
  for(const t of args.ids.map(k=>locate(data,k).t)){ensure(!t.done,'请先重新打开已完成项');t.day=day}
  result.count=args.ids.length
 }else if(op==='prefs'){
  const v=args.view;
  if(args.mode){ensure(['dark','light'].includes(args.mode),'无效模式');data.mode=args.mode}
  if(args.theme||args.sort){
   ensure(data.lists.some(l=>l.id===v)||['day','important','planned','all','done','agent','in'].includes(v),'无效视图');
   if(args.theme){ensure(['lake','evening','pine','blue'].includes(args.theme),'无效背景');data.backgrounds[v]=args.theme}
   if(args.sort){ensure(['manual','star','alpha','due','recent'].includes(args.sort),'无效顺序');data.sorts[v]=args.sort}
  }
  if(typeof args.showDone==='boolean')data.showDone=args.showDone;
  if(typeof args.sound==='boolean')data.sound=args.sound
 }else throw Error('未知操作');
 return result
}
const myDay=(t,d=today())=>t.day===d||(!t.day&&t.notToday!==d&&(t.scheduled===d||t.due===d));
const domain={myDay,apply,each,locate,today,nextDate,newTask,validDay,ensure};
if(typeof module!=='undefined')module.exports=domain;else root.Domain=domain
})(globalThis);
