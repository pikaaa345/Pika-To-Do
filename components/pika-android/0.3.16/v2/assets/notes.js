/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const NoteReader=(()=>{
 const dialog=document.querySelector('#note-reader');
 const get=id=>dialog.querySelector('#note-'+id);
 const editor=get('editor'),preview=get('preview');
 let size=18,taskId,initial,editScroll;
 try{size=Math.max(14,Math.min(32,Number(localStorage.noteSize)||18))}catch{}
 function zoom(delta){
  size=Math.max(14,Math.min(32,size+delta));
  dialog.style.setProperty('--reading',size+'px');
  get('size').textContent=size+' px';
  get('less').disabled=size===14;get('more').disabled=size===32;
  try{localStorage.noteSize=size}catch{}
 }
 const pendingRenders=new WeakMap();
 function render(target,text){
  pendingRenders.delete(target);
  if(typeof renderNote!=='function'){
   target.textContent=text;
   const token={};pendingRenders.set(target,token);
   PikaExtra('math').then(()=>{
    if(typeof renderNote==='function'&&target.isConnected&&!target.hidden&&pendingRenders.get(target)===token&&target.textContent===text)render(target,text)
   }).catch(()=>{});
   return
  }
  try{target.innerHTML=renderNote(text)}
  catch{target.textContent=text}
 }
 function mount(input,value){
  const output=document.querySelector('#compact-preview'),edit=document.querySelector('#edit-small');
  let timer,last;
  function refresh(){
   clearTimeout(timer);
   if(!input.isConnected)return;
   const editing=document.activeElement===input;
   output.hidden=!input.value.trim();
   input.hidden=!editing&&!output.hidden;
   edit.hidden=!input.hidden;
   if(input.value!==last){
    last=input.value;
    if(output.hidden)output.replaceChildren();
    else render(output,last)
   }
  }
  function start(){
   input.hidden=false;input.focus();
  }
  edit.onclick=start;
  output.onclick=()=>{if(input.hidden&&window.getSelection().isCollapsed)start()};
  input.onfocus=input.onblur=input.oncompositionend=refresh;
  input.oninput=e=>{
   clearTimeout(timer);
   if(!e.isComposing)timer=setTimeout(refresh,100)
  };
  input.onkeydown=e=>{
   if(!e.isComposing&&e.key==='Escape'){e.stopPropagation();input.blur()}
  };
  input.value=value;refresh()
 }
 function mode(read){
  if(!editor.hidden)editScroll=editor.scrollTop;
  editor.hidden=read;preview.hidden=!read;
  get('edit').setAttribute('aria-pressed',String(!read));
  get('read').setAttribute('aria-pressed',String(read));
  if(read){
   render(preview,editor.value);
   if(!editor.value.trim())preview.textContent=PikaLang.text('暂无备注，切换到编辑即可添加。');
   preview.focus();preview.scrollTop=0;
  }else{editor.focus();editor.scrollTop=editScroll}
 }
 function finish(){
  if(!dialog.open)return true;
  if(initial!==editor.value){
   const result=update(taskId,{notes:editor.value},'',false);
   if(!result){
    if(document.querySelector('#modal').open)dialog.close();
    else get('status').textContent=PikaLang.text('未保存，请复制草稿后重试');
    return false
   }
   const small=document.querySelector('#notes');
   if(small?.dataset.id===taskId)mount(small,editor.value);
  }
  dialog.close();return true
 }
 get('less').onclick=()=>zoom(-2);get('more').onclick=()=>zoom(2);
 get('edit').onclick=()=>mode(false);get('read').onclick=()=>mode(true);
 get('done').onclick=finish;
 dialog.oncancel=e=>{e.preventDefault();finish()};
 dialog.onkeydown=e=>{
  if(!e.isComposing&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){
   e.preventDefault();mode(preview.hidden)
  }
 };
 function saveIdle(){
  if(!dialog.open||editor.hidden||editor.value===initial||!taskId)return;
  if(update(taskId,{notes:editor.value},'',false)){
   initial=editor.value;
   const small=document.querySelector('#notes');if(small?.dataset.id===taskId)mount(small,initial)
  }
 }
 return {mount,finish,saveIdle,dirty:()=>dialog.open&&editor.value!==initial,open(t){
  if(!t||document.querySelector('#modal').open)return;
  taskId=t.id;initial=editor.value=t.notes;editScroll=0;
  get('heading').textContent=t.title;get('status').textContent='';
  editor.hidden=true;zoom(0);dialog.showModal();mode(!!initial.trim());
 }};
})();
