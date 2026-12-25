/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
globalThis.PikaResolution=(()=>{
 const en=PikaLang.english;
 const t=(a,b)=>en?b:a;
 const fields={title:['标题','Title'],notes:['备注','Note'],name:['清单名','List name'],list:['所属清单','List'],
  item:['内容','Item'],order:['排列顺序','Order'],appearance:['外观','Appearance'],star:['重要','Important'],
  due:['截止日期','Due date'],scheduled:['计划日期','Planned date'],day:['我的一天','My Day'],
  done:['完成状态','Completion'],agent:['委派','Delegate'],repeat:['重复规则','Repeat'],reminder:['提醒','Reminder'],
  color:['颜色','Color'],ico:['图标','Icon'],avatar:['头像','Profile picture'],global:['全局背景','Default background']};
 const title=f=>fields[f]?.[+en]||t('其他属性','Other details');
 const say=(value,entry)=>{
  if(value===undefined&&entry.field==='item')return t('已删除','Deleted');
  if(value===null||value===undefined||value==='')return t('未设置','Not set');
  if(Array.isArray(value))return value.map((id,i)=>(i+1)+'. '+(entry.labels?.[id]||id)).join('\n');
  if(typeof value==='boolean')return value?t('是','Yes'):t('否','No');
  if(entry.field==='appearance'){
   if(value.kind==='photo')return t('自选图片','Custom image')+' · '+Math.ceil(value.size/1024)+' KB · '+Number(value.zoom).toFixed(1)+'×';
   return ({lake:['湖畔晨光','Morning lake'],evening:['暮色山谷','Evening valley'],pine:['松林薄雾','Misty pines'],blue:['静谧蓝','Quiet blue']})[value.theme]?.[+en]||t('默认','Default')
  }
  if(typeof value==='object'){
   if(entry.field==='item')return [value.title??value.name,value.notes, value.steps?.length?t('含步骤 ','Steps: ')+value.steps.length:''].filter(Boolean).join('\n');
   if(entry.field==='done')return value.done?t('已完成','Completed'):t('未完成','Open');
   if(entry.field==='day')return value.day||t('已移除','Removed');
   if(entry.field==='reminder')return [value.reminderDate,value.reminder].filter(Boolean).join(' ')||t('不提醒','No reminder');
   if(entry.field==='repeat')return value.rule||({daily:['每天','Daily'],weekdays:['工作日','Weekdays'],weekly:['每周','Weekly'],monthly:['每月','Monthly'],yearly:['每年','Yearly']})[value.repeat]?.[+en]||t('不重复','Never');
   return JSON.stringify(value)
  }
  if(entry.field==='list')return PikaLang.list(data.lists.find(l=>l.id===value))||String(value);
  return String(value)
 };
 const dialog=document.createElement('dialog');
 dialog.id='merge-review';dialog.setAttribute('aria-labelledby','merge-heading');document.body.append(dialog);
 function close(){if(!dialog.open)return false;dialog.close();dialog.replaceChildren();return true}
 function el(name,cls,value){
  const node=document.createElement(name);node.className=cls;
  if(value!=null)node.textContent=value;
  return node
 }
 function button(cls,label,fn){
  const b=el('button',cls,label);b.type='button';b.onclick=fn;return b
 }
 function show(review,submit,settings){
  if(dialog.open)return;
  if(!review?.items?.length){submit(null);return}
  const items=review.items,answers=new Array(items.length);
  let index=0;
  function draw(){
   dialog.replaceChildren();
   const entry=items[index];
   const top=el('header','merge-head');
   const h=el('h2','',t('处理同步冲突','Review changes'));h.id='merge-heading';
   const dismiss=button('merge-close','×',close);dismiss.setAttribute('aria-label',t('稍后处理','Decide later'));
   top.append(h,el('span','merge-index',(index+1)+' / '+items.length),dismiss);
   const name=entry.field==='appearance'?(entry.id==='avatar'||entry.id==='global'?title(entry.id):nameOf(entry.id.slice(5))):entry.label;
   const legend=[entry.field==='order'&&entry.id?t('步骤顺序','Step order'):title(entry.field),name].filter(Boolean).join(' · ');
   dialog.append(top,el('h3','merge-name',legend));
   if(review.stale)dialog.append(el('p','merge-notice',t('内容又有变化，请核对最新版本。','The task changed again. Review the latest versions.')));
   const hint=entry.occurrences?
    t('两台设备都生成了下一期。请选择继续重复的那一份，另一份会保留为不重复、无提醒的副本。','Both devices created the next occurrence. Choose which one repeats. The other stays as a copy without a reminder.') :
    entry.field==='item'&&(entry.remote===undefined||entry.local===undefined)?
    t('一边删除了这项内容，另一边修改了它。选择删除会同时移除它的步骤。','One device deleted this item and the other edited it. Deleting it removes its steps too.'):
    t('选择要保留的内容，其他修改会自动合并。','Choose what to keep. Other changes merge automatically.');
   dialog.append(el('p','merge-hint',hint));
   const pair=el('div','merge-options');
   const buttons=[],choose=value=>{
    answers[index]=value;
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.keep===value));
    next.disabled=false
   };
   for(const [key,label]of [['local',t('这台设备','This device')],['remote',t('另一台设备','Other device')]]){
    const b=button('merge-choice',null,()=>choose(key));b.dataset.keep=key;
    const occurrence=entry.occurrences?.[key];
    const text=el('span','merge-text',occurrence?
     [occurrence.title,occurrence.notes,occurrence.due,occurrence.scheduled,occurrence.reminderDate,occurrence.reminder,...occurrence.steps.map(x=>x.title)].filter(Boolean).join('\n'):
     say(entry[key],entry));text.dir='auto';
    b.append(el('strong','',label),text);
    b.setAttribute('aria-pressed',String(answers[index]===key));
    buttons.push(b);pair.append(b)
   }
   dialog.append(pair);
   if(entry.allowCopy){
    const b=button('merge-copy',t('保留两份文字','Keep both texts'),()=>choose('both'));
    b.dataset.keep='both';b.setAttribute('aria-pressed',String(answers[index]==='both'));buttons.push(b);
    dialog.append(b,el('p','merge-footnote',t('原任务保留本机版本，另一份标题和备注另存为同级副本，不复制附件、提醒或步骤。','Keep this version and save the other text in a sibling copy. Attachments, reminders and steps stay on the original.')))
   }
   if(entry.base!==undefined){
    const old=el('details','merge-original');
    old.append(el('summary','',t('查看上次同步的内容','Last synced version')),el('p','merge-text',say(entry.base,entry)));
    dialog.append(old);
   }
   const last=index===items.length-1;
   const actions=el('div','merge-actions');
   if(index>0)actions.append(button('',t('上一步','Back'),()=>{index--;draw()}));
   else if(settings)actions.append(button('',t('同步设置','Settings'),()=>{close();settings()}));
   const next=button('merge-next',last?t('合并并同步','Merge and sync'):t('下一步','Next'),()=>{
    if(!answers[index])return;
    if(!last){index++;draw();return}
    next.disabled=true;
    const decisions=[...review.decisions,...items.map((item,i)=>({item,value:answers[i]}))];
    close();submit({stamp:review.stamp,decisions})
   });
   next.disabled=!answers[index];
   actions.append(button('',t('稍后','Later'),close),next);
   dialog.append(actions);dialog.scrollTop=0;
   if(dialog.open)buttons[0].focus({preventScroll:true})
  }
  draw();dialog.showModal()
 }
 dialog.oncancel=e=>{e.preventDefault();close()};
 return {show,close,busy:()=>dialog.open}
})();

