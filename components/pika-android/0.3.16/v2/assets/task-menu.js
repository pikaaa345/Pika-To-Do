/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
// Actions always refer to the row that opened the menu. The details pane can
// remain on another task, including another task with exactly the same title.
const TaskMenu=(()=>{
 const root=$('#task-menu'), fly=$('#task-move-menu');
 const rowSelector='.task[data-key],.suggest[data-key],.step[data-key],.titleline[data-key]';
 const editable='input,textarea,select,[contenteditable]:not([contenteditable=false])';
 const mac=/Mac/.test(navigator.platform),mod=mac?'⌘':'Ctrl+';
 const margin=8;
 let state=null,hoverTimer=0,held=false;
 const pic={
  done:'M4 5H14M20 13V18Q20 21 17 21H6Q3 21 3 18V8M7 12L11 16L21 5',
  reopen:'M20 10A8.5 8.5 0 1 1 8 4M4 3L4 9L10 9',
  today:'M4 5H20V19Q20 21 18 21H6Q4 21 4 19ZM7 3V7M17 3V7M4 10H20M9 15H15',
  tomorrow:'M3 5H20V20H3ZM7 3V7M16 3V7M3 10H20M8 15H15L13 13M15 15L13 17',
  moveTo:'M4 3V14H18L14 10M18 14L14 18M20 5V9M20 19V21'
 };
 function glyph(name){
  return pic[name]?`<svg class="ico" width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="${pic[name]}"/></svg>`:icon(name,19)
 }
 function item(cmd,shape,label,shortcut='',on=false,attrs=''){
  const hint=shortcut?`<kbd aria-hidden="true">${shortcut}</kbd>`:cmd==='move'?icon('right',16):'';
  return `<button type="button" role="menuitem" tabindex="-1" data-cmd="${cmd}" class="${on?'cm-on':''}" ${attrs}>${glyph(shape)}<span class="cm-text">${esc(label)}</span>${hint}</button>`
 }
 function mainItems(t){
  const day=Domain.myDay(t),sep='<div role="separator"></div>';
  return [
   item('day','sun',day?PikaLang.text('从“我的一天”移除'):PikaLang.text('添加到“我的一天”'),mod+'T',day),
   item('star','star',t.star?PikaLang.text('取消重要标记'):PikaLang.text('标记为重要'),'',t.star),
   state.row.matches('.task')?item('pin','pin',pins().has(t.id)?PikaLang.text('取消置顶'):PikaLang.text('置顶'),'',pins().has(t.id)):'',
   item('complete',t.done?'reopen':'done',t.done?PikaLang.text('标记为未完成'):PikaLang.text('标记为已完成'),mod+'D'),
   sep,
   item('today','today',PikaLang.text('今天到期')),
   item('tomorrow','tomorrow',PikaLang.text('明天到期')),
   item('pick','cal',PikaLang.text('选择日期…')),
   sep,
   state.row.matches('.task')?item('up','list',PikaLang.text('上移任务'))+item('down','list',PikaLang.text('下移任务')):'',item('move','moveTo',PikaLang.text('移动任务到…'),'',false,'aria-haspopup="menu" aria-controls="task-move-menu" aria-expanded="false"'),
   sep,item('remove','trash',PikaLang.text('删除任务'),'Delete')
  ].join('')
 }
 function canShow(){return !document.querySelector('#file-reader')?.open&&!$('#note-reader').open&&!$('#modal').open&&!PikaLook.isOpen()}
 function rowAt(element){
  if(!element?.closest)return null;
  if(element.closest(editable)&&document.activeElement===element)return null;
  return element.closest(rowSelector)
 }
 const contains=el=>root.contains(el)||fly.contains(el);
 const fit=(n,len,bound)=>Math.max(margin,Math.min(n,bound-len-margin));
 function place(menu,x,y){
  menu.style.left=fit(x,menu.offsetWidth,innerWidth)+'px';
  menu.style.top=fit(y,menu.offsetHeight,innerHeight)+'px';
 }
 function focusItem(el){
  if(!el)return;
  el.focus({preventScroll:true});
  const box=el.parentElement.getBoundingClientRect(),r=el.getBoundingClientRect();
  if(r.top<box.top+2)el.parentElement.scrollTop+=r.top-box.top-4;
  if(r.bottom>box.bottom-2)el.parentElement.scrollTop+=r.bottom-box.bottom+4
 }
 function stopTimer(){clearTimeout(hoverTimer);hoverTimer=0}
 function closeFly(back=false){
  stopTimer();
  const move=root.querySelector('[data-cmd=move]');
  fly.hidden=true;fly.replaceChildren();move?.setAttribute('aria-expanded','false');
  if(back)focusItem(move)
 }
 function dismiss(refocus=false){
  if(!state)return;
  const anchor=state.row;state=null;
  closeFly();root.hidden=true;root.replaceChildren();
  anchor.classList.remove('cm-target');
  if(refocus&&anchor.isConnected){
   anchor.querySelector('.taskbtn,button[data-act=open],button.check')?.focus({preventScroll:true})
  }
 }
 function ready(){
  return state&&canShow()&&state.revision===data.revision&&state.row.isConnected&&state.row.dataset.key===state.id&&findDeep(state.id)
 }
 function openFly(keyboard=false){
  stopTimer();
  if(!ready()){dismiss();return}
  const {t,p}=findDeep(state.id),btn=root.querySelector('[data-cmd=move]');
  if(!fly.hidden){if(keyboard)focusItem(fly.querySelector('button'));return}
  if(p){
   fly.innerHTML=PikaLang.html`<p class="cm-reason">步骤跟随上级任务。请从上级任务移动整个任务。</p><button role="menuitem" tabindex="-1" data-cmd="parent">${icon('step',18)}<span class="cm-text">查看上级任务</span></button>`
  }else{
   fly.innerHTML=data.lists.map(l=>`<button type="button" role="menuitem" tabindex="-1" data-dest="${esc(l.id)}" title="${esc(PikaLang.list(l))}" ${l.id===t.list?'aria-current="true" aria-disabled="true"':''}>${icon(l.ico,17,l.color)}<span class="cm-text">${esc(PikaLang.list(l))}</span>${l.id===t.list?icon('tick',16):''}</button>`).join('')
  }
  btn.setAttribute('aria-expanded','true');
  fly.hidden=false;fly.scrollTop=0;
  const r=root.getBoundingClientRect(),b=btn.getBoundingClientRect();
  const right=r.right+fly.offsetWidth+margin<=innerWidth;
  if(!right&&r.left<fly.offsetWidth+margin&&innerWidth>=root.offsetWidth+fly.offsetWidth+2*margin){
   place(root,innerWidth-margin-root.offsetWidth-fly.offsetWidth,r.top)
  }
  const bounds=root.getBoundingClientRect();
  const preferLeft=!right&&bounds.left>=fly.offsetWidth+margin;
  place(fly,preferLeft?bounds.left-fly.offsetWidth+1:bounds.right-1,b.top-4);
  if(keyboard)focusItem(fly.querySelector('button:not([aria-disabled=true])')||fly.querySelector('button'))
 }
 function show(row,x,y,keyboard=false){
  const id=row.dataset.key;
  if(!canShow()||!findDeep(id))return;
  dismiss();hideFloat();
  if(document.activeElement?.matches(editable))document.activeElement.blur();
  const hit=findDeep(id);
  if(!hit||!canShow()||!row.isConnected)return;
  state={id,row,revision:data.revision,anchor:row.getBoundingClientRect()};
  row.classList.add('cm-target');
  root.innerHTML=mainItems(hit.t);root.hidden=false;root.scrollTop=0;
  const left=x+root.offsetWidth+margin>innerWidth?x-root.offsetWidth:x;
  const top=y+root.offsetHeight+margin>innerHeight?y-root.offsetHeight:y;
  place(root,left,top);
  if(keyboard)focusItem(root.querySelector('button'));else root.focus({preventScroll:true})
 }
 function confirmDelete(id){
  const node=findDeep(id);if(!node)return;
  const {t,p}=node;let children=0;Domain.each(t.steps,()=>children++);
  const where=[PikaLang.list(list(t.list)),p?.title].filter(Boolean).join(' / ');
  modal(p?PikaLang.text('删除这个步骤？'):PikaLang.text('删除任务？'),
   `<p class="cm-info">${esc(where)}</p><div class="cm-title">${esc(t.title)}</div>${children?(PikaLang.english?'<p>This also deletes '+PikaLang.count(children,'nested step')+'.</p>':PikaLang.text('<p>还会同时删除 ')+children+PikaLang.text(' 个下级步骤。</p>')):''}`,
   PikaLang.text('删除'),()=>commit('remove',{id},p?PikaLang.text('步骤已删除'):PikaLang.text('任务已删除')),true)
 }
 function pickDate(t){
  const id=t.id;
  modal(PikaLang.text('选择截止日期'),
    PikaLang.html`<p class="cm-title">${esc(t.title)}</p><input type="date" name="date" aria-label="截止日期" min="0001-01-01" max="9999-12-31" required value="${esc(t.due||when())}">${t.due?PikaLang.text('<div class="cm-extra"><button type="button" class="link" id="cm-clear-date">移除截止日期</button></div>'):''}`,
    PikaLang.text('确定'),form=>update(id,{due:form.get('date')},PikaLang.text('已设置截止日期')));
  const clear=$('#cm-clear-date');
  if(clear)clear.onclick=()=>{$('#modal').close();update(id,{due:''},PikaLang.text('已移除截止日期'))};
  $('#modal input[type=date]')?.focus()
 }
 function perform(id,cmd,dest){
  const node=findDeep(id);
  if(!node)return;
  const {t,p}=node;
  switch(cmd){
   case 'up':case 'down':shiftMobile(id,cmd==='up');break;case 'pin':togglePin(id);break;
   case 'day':{
    const remove=Domain.myDay(t);
    update(id,{day:remove?'':when()},remove?PikaLang.text('已从今天移除'):PikaLang.text('已加入我的一天'));break
   }
   case 'star':update(id,{star:!t.star},t.star?PikaLang.text('已取消重要标记'):PikaLang.text('已标记为重要'));break;
   case 'complete':toggleDone(t);break;
   case 'today':case 'tomorrow':{
    const date=when(cmd==='today'?0:1);
    if(t.due!==date)update(id,{due:date},cmd==='today'?PikaLang.text('已设为今天到期'):PikaLang.text('已设为明天到期'));
    break
   }
   case 'pick':pickDate(t);break;
   case 'remove':confirmDelete(id);break;
   case 'parent':if(p)openTask(p.id);break;
   case 'destination':if(!p&&dest!==t.list&&list(dest))update(id,{list:dest},PikaLang.text('已移动至「')+PikaLang.list(list(dest))+PikaLang.text('」'));break
  }
 }
 function invoke(button){
  if(!ready()){dismiss();return}
  if(button.getAttribute('aria-disabled')==='true')return;
  const cmd=button.dataset.cmd;
  if(cmd==='move'){openFly(true);return}
  const {id}=state;
  dismiss();perform(id,cmd||'destination',button.dataset.dest)
 }
 for(const menu of [root,fly]){
  menu.addEventListener('click',e=>{
   e.stopPropagation();
   const b=e.target.closest('button');
   if(b&&e.button===0)invoke(b)
  });
  menu.addEventListener('pointerover',e=>{
   if(e.pointerType==='touch')return;
   stopTimer();if(menu===fly)return;
   const button=e.target.closest('button');if(!button)return;
   if(button.dataset.cmd==='move')hoverTimer=setTimeout(()=>openFly(false),110);
   else if(!fly.hidden)hoverTimer=setTimeout(()=>closeFly(),145)
  });
  menu.addEventListener('pointerleave',()=>{if(fly.hidden)stopTimer()})
 }
 root.addEventListener('scroll',()=>{if(!fly.hidden)closeFly()});
 document.addEventListener('pointerdown',e=>{
  if(contains(e.target))return;
  if(e.button!==2||!canShow()){dismiss();return}
  const row=rowAt(e.target);
  if(!row){dismiss();return}
  e.preventDefault();e.stopPropagation();held=true;
  show(row,e.clientX,e.clientY)
 },true);
 document.addEventListener('pointerup',e=>{if(e.button===2)held=false},true);
 document.addEventListener('contextmenu',e=>{
  if(contains(e.target)||held){e.preventDefault();return}
  if(!canShow())return;
  const row=rowAt(e.target);
  if(!row)return;
  e.preventDefault();
  if(state?.row!==row)show(row,e.clientX,e.clientY)
 },true);
 window.addEventListener('blur',()=>{held=false;dismiss()});
 window.addEventListener('resize',()=>dismiss());
 document.addEventListener('scroll',e=>{if(!state||contains(e.target))return;const r=state.row.getBoundingClientRect();if(!state.row.isConnected||Math.abs(r.top-state.anchor.top)>0.5||Math.abs(r.left-state.anchor.left)>0.5)dismiss()},true);
 document.addEventListener('dragstart',()=>dismiss(),true);
 function selectedRow(){
  const a=document.activeElement;
  if(a?.closest(editable))return null;
  if(a===document.body||a===document.documentElement){
   return sel?document.querySelector('.task.focused[data-key]')||document.querySelector('.titleline[data-key]'):null
  }
  return rowAt(a)
 }
 document.addEventListener('keydown',e=>{
  if(!canShow()||e.isComposing||e.key==='Process'||e.target.closest?.(editable))return;
  const handled=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(state&&!ready()){dismiss();return}
  const key=e.key;
  if(key==='ContextMenu'||(key==='F10'&&e.shiftKey)){
   const row=state?.row||selectedRow();if(!row)return;
   handled();const r=row.getBoundingClientRect();show(row,r.left+38,r.bottom-6,true);return
  }
  if(!e.altKey&&!e.shiftKey){
   const cmd=key==='Delete'&&!e.ctrlKey&&!e.metaKey?'remove':(e.ctrlKey||e.metaKey)?({t:'day',d:'complete'})[key.toLowerCase()]:null;
   if(cmd){
    const id=state?.id||selectedRow()?.dataset.key;
    if(!id)return;
    handled();if(e.repeat)return;
    dismiss();perform(id,cmd);return
   }
  }
  if(!state)return;
  if(key==='Escape'||key==='ArrowLeft'){
   handled();if(!fly.hidden)closeFly(true);else dismiss(true);return
  }
  if(key==='Tab'){dismiss(true);return}
  const current=document.activeElement;
  if(key==='ArrowRight'&&current.dataset.cmd==='move'){handled();openFly(true);return}
  if(key==='Enter'||key===' '){
   handled();if(!e.repeat&&current.matches('button')&&contains(current))invoke(current);
   return
  }
  if(['ArrowDown','ArrowUp','Home','End'].includes(key)){
   handled();const menu=fly.contains(current)?fly:root;
   const items=Array.from(menu.querySelectorAll('button:not([aria-disabled=true])'));
   if(!items.length)return;
   if(menu===root&&!fly.hidden)closeFly();
   const i=items.indexOf(current),n=items.length;
   const next=key==='Home'?0:key==='End'?n-1:i===-1?(key==='ArrowDown'?0:n-1):(i+(key==='ArrowDown'?1:-1)+n)%n;
   focusItem(items[next]);return
  }
  if((e.ctrlKey||e.metaKey)&&!['Control','Meta'].includes(key))dismiss()
 },true);
 return {show,dismiss,confirmDelete,open:()=>!!state};
})();


