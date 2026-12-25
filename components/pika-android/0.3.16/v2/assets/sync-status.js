/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
// Both clients render the account subtitle. A time stamp alone is not an acknowledgement.
globalThis.SyncStatus=(()=>{
 let memo={},last=null;
 function matches(cfg){
  if(!cfg?.base||!cfg.last||!data)return false;
  if(memo.rev!==data.revision||memo.base!==cfg.base||memo.rows!==data.tasks){
   const snap=PikaEngine.project(data);
   memo={rev:data.revision,base:cfg.base,rows:data.tasks,ok:PikaEngine.eq(snap.tasks,cfg.base.tasks)&&PikaEngine.eq(snap.lists,cfg.base.lists)}
  }
  return memo.ok
 }
 function draft(){
  const e=document.activeElement;
  if(!e?.matches('textarea[data-edit],input[data-edit],#note-editor'))return false;
  const item=get(e.dataset.id||sel);
  const value=e.dataset.edit==='title'?e.value.trim():e.value;
  return !!item&&(item[e.dataset.edit||'notes']||'')!==value
 }
 function relative(t,now=Date.now()){
  if(!Number.isFinite(t)||t<=0)return PikaLang.text('尚未同步');
  const n=Math.max(0,Math.floor((now-t)/60000));
  if(n<1)return PikaLang.text('刚刚同步过');
  if(PikaLang.english)return PikaLang.relative(t,now);
  if(n<60)return n+PikaLang.text(' 分钟前同步');
  if(n<1440)return Math.floor(n/60)+PikaLang.text(' 小时前同步');
  if(n<1440*100)return Math.floor(n/1440)+PikaLang.text(' 天前同步');
  const d=new Date(t);return d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()+PikaLang.text(' 同步')
 }
 function update(state){
  last=state;
  const b=document.querySelector('#sync-entry');if(!b)return;
  const {cfg,busy,ready,offline,conflict}=state;
  const linked=!!(ready&&cfg?.key&&!cfg.pending);
  const dirty=linked&&(!matches(cfg)||globalThis.PikaLookSync?.dirty()||draft()||offline||navigator.onLine===false||conflict);
  const phase=!linked?'local':dirty?'pending':'ok';
  const text=!ready?'':!linked?PikaLang.text('本地账户'):conflict?PikaLang.text('同步冲突'):dirty?relative(cfg.last):PikaLang.text('已同步');
  const sub=b.querySelector('.sub');
  if(sub.textContent!==text)sub.textContent=text;
  b.dataset.phase=phase;
  b.disabled=!linked;
  b.setAttribute('aria-busy',String(!!busy));
  const name=b.querySelector('.name').textContent;
  const action=!linked?'':conflict?PikaLang.text('处理同步冲突'):busy?PikaLang.text('同步中'):PikaLang.text('点按同步');
  const hint=!linked?PikaLang.text('在设置中配置同步'):conflict?PikaLang.text('有冲突，点击处理'):busy?PikaLang.text('正在同步'):PikaLang.text('点击同步');
  b.setAttribute('aria-label',[name,text,action].filter(Boolean).join('，'));
  b.title=hint+(linked&&cfg.last?PikaLang.text(' · 上次成功：')+new Date(cfg.last).toLocaleString(PikaLang.locale):'')
 }
 function mount(handler){
  const b=document.querySelector('#sync-entry');if(!b)return;
  b.onclick=()=>{if(!b.disabled&&!last?.busy)handler()}
 }
 setInterval(()=>{if(last&&document.querySelector('#sync-entry[data-phase=pending]'))update(last)},10000);
 for(const event of ['offline','online','input','focusout','visibilitychange'])window.addEventListener(event,()=>{if(last)update(last)},true);
 return {mount,update,relative,matches,draft}
})();

// One debounced queue for all visible edits. No persistent polling when auto-sync is off.
globalThis.PikaPulse=({enabled,blocked,dirty,run,clock=globalThis})=>{
 let work,poll,round=0,pending=false,running=false,generation=0;
 const clear=()=>{clock.clearTimeout(work);clock.clearTimeout(poll);work=poll=undefined};
 function schedule(ms=1700){
  clock.clearTimeout(work);work=clock.setTimeout(()=>{work=undefined;drain()},ms)
 }
 function arm(){
  clock.clearTimeout(poll);
  if(!enabled())return;
  const delay=[15000,30000,60000,120000][Math.min(round,3)];
  poll=clock.setTimeout(()=>{poll=undefined;drain()},delay)
 }
 async function drain(){
  if(!enabled()){clear();return}
  if(running||work!=null)return;
  if(blocked()){pending?schedule(2200):arm();return}
  running=true;pending=false;
  const token=generation;
  try{
   const outcome=await run(!dirty());
   if(token!==generation)return;
   if(outcome==='idle')round=Math.min(round+1,3);
   else if(outcome==='changed')round=0;
   else if(outcome==='busy')pending=true;
   else round=Math.min(round+1,3)
  }catch{round=Math.min(round+1,3)}
  finally{
   running=false;
   if(enabled()&&work==null){if(pending)schedule();else arm()}
  }
 }
 function start(){clear();generation++;pending=false;round=0;arm()}
 function edited(){
  if(!enabled())return;
  if(!dirty()&&!pending)return;
  pending=true;round=0;clock.clearTimeout(poll);schedule()
 }
 function wake(){
  if(!enabled())return;
  round=0;clock.clearTimeout(poll);
  if(work==null)schedule(450)
 }
 function manual(){clear();generation++;pending=false;round=0}
 function finish(){if(enabled()&&work==null&&!running)arm()}
 return {edited,start,wake,manual,finish}
};

