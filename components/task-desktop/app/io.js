/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
globalThis.SyncIO=(()=>{
 const mobile=typeof PikaPrivate!=='undefined',background=typeof PikaBackground!=='undefined';
 const native=async m=>{const r=await window.songjian.private(m);if(r.error)throw Error(r.error);return r};
 let seq=0;const pending=new Map();
 window.syncResponse=(id,str)=>{let resolve=pending.get(id);pending.delete(id);if(resolve)try{resolve(JSON.parse(str))}catch{resolve({error:'invalid'})}};
 const load=async()=>mobile?JSON.parse(PikaPrivate.load()):(await native({kind:'load'})).value;
 const save=async value=>{
  if(mobile){if(!PikaPrivate.save(JSON.stringify(value)))throw Error('local')}
  else await native({kind:'save',value})
 };
 const request=(cfg,obj)=>mobile?new Promise(resolve=>{
  const id=++seq;pending.set(id,resolve);PikaPrivate.post(id,JSON.stringify(cfg),JSON.stringify(obj))
 }):native({kind:'request',cfg,obj});
 function snapshot(){return background?JSON.parse(PikaBackground.snapshot()):window.songjian.snapshot()}
 function safe(rev,replacing=false){
  if(background)return PikaBackground.idle()&&snapshot().revision===rev;
  // The empty composer stays focused after an insert. Only protect actual drafts.
  if(globalThis.SyncStatus?.draft?.() || document.querySelector('#modal[open],#appearance[open],#file-reader[open],#merge-review[open]')||
      TaskOrder.busy()||StepOrder.busy()||dragging||TaskMenu.open())return false;
  const note=document.querySelector('#note-reader[open]');
  if(note&&(replacing||NoteReader.dirty()))return false;
  if(replacing&&[...document.querySelectorAll('#quick,#step-input')].some(x=>x.value))return false;
  return window.songjian.revision()===rev&&data.revision===rev
 }
 async function replace(rev,value){
  if(!safe(rev,true))throw Error('busy');
  if(background){if(!PikaBackground.replace(rev,JSON.stringify({...value,revision:rev+1})))throw Error('busy');return}
  const focus=document.activeElement;
  const restoreFocus=focus?.matches('input,textarea')?{id:focus.id,task:focus.dataset.id,field:focus.dataset.edit,start:focus.selectionStart,end:focus.selectionEnd}:null;
  if(mobile){if(!window.songjian.merge(rev,value))throw Error('busy')}
  else await native({kind:'replace',rev,value});
  data=window.songjian.snapshot();undo=null;if(sel&&!findDeep(sel))sel=null;if(!active()&&!smart.some(x=>x[0]===view))view='day';paint();
  if(restoreFocus){
   const f=restoreFocus;
   const el=f.id?document.getElementById(f.id):[...document.querySelectorAll('[data-edit]')].find(v=>v.dataset.id===f.task&&v.dataset.edit===f.field);
   if(el&&(!f.task||el.dataset.id===f.task)){el.focus({preventScroll:true});try{el.setSelectionRange(f.start,f.end)}catch{}}
  }
 }
 return {load,save,mobile,native,request,snapshot,replace,safe,background}
})();
