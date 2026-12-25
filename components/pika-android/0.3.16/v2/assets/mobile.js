/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
window.persistEdits=()=>{
 const el=document.activeElement;
 if($('#note-reader').open){
  const note=$('#note-editor');
  if(selected()&&note.value!==selected().notes)update(sel,{notes:note.value},'',false);
 }else flushEdit(el);
};
window.mobileBack=()=>{
 if(globalThis.PikaSync?.close())return true;
 if(TaskOrder.busy()){TaskOrder.reset();return true}
 if(document.querySelector('#file-reader').open){document.querySelector('#file-reader').close();return true}
 if(TaskMenu.open()){TaskMenu.dismiss();return true}
 if($('#note-reader').open){NoteReader.finish();return true}
 if(PikaLook.isOpen()){$('#appearance [data-pick="cancel"]')?.click();return true}
 if($('#modal').open){$('#modal').close();return true}
 if(!$('#float').hidden){hideFloat();return true}
 if($('#shell').classList.contains('show-side')){$('#shell').classList.remove('show-side');return true}
 if(sel||panel){flushEdit(document.activeElement);openTask(findDeep(sel)?.p?.id||null);return true}
 if(query){query='';paint(true);return true}
 if(view!=='day'){navigate('day');return true}
 return false;
};
function shiftMobile(id,up,isList=false){
 let rows;
 if(isList)rows=data.lists.filter(l=>l.id!=='in');
 else{
  if(!manualOrder()||pins().has(id)||query){toast(PikaLang.text('请先退出搜索、取消置顶并选择默认顺序'));return}
  rows=visible().filter(t=>!pins().has(t.id)&&t.done===get(id).done&&findDeep(t.id)?.p===findDeep(id)?.p);
 }
 const i=rows.findIndex(t=>t.id===id),dst=rows[i+(up?-1:1)];
 if(i<0||!dst){toast(PikaLang.text('已到边界'));return}
 commit(isList?'reorderList':'reorder',{id,[up?'before':'after']:dst.id},PikaLang.text('已调整顺序'));
}
document.addEventListener('contextmenu',e=>{
 const row=e.target.closest('.navitem[draggable=true]');
 if(!row)return;
 e.preventDefault();
 pop(row,opt('list-up','list',PikaLang.text('上移清单'),row.dataset.id)+opt('list-down','list',PikaLang.text('下移清单'),row.dataset.id));
});
document.addEventListener('focusin',e=>{
 if(e.target.matches('input,textarea'))setTimeout(()=>e.target.isConnected&&e.target.scrollIntoView({block:'nearest'}),350);
});

new ResizeObserver(entries=>{
 if(entries.some(e=>e.contentRect.width>0))PikaLook.showAvatar();
}).observe(document.querySelector('#side'));

window.resumePika=async()=>{
 if(window.songjian.reload()){data=window.songjian.snapshot();undo=null;if(!findDeep(sel))sel=null;paint()}
 if(!document.querySelector('#sync-view')?.open&&!PikaResolution.busy()){await PikaSync.reload();if(!PikaLook.isOpen())PikaLook.refresh(true);PikaSync.auto()}
};
