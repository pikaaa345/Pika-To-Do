/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
// One task order shared by pointer drag, touch hold and the step menu.
const TaskOrder=(()=>{
 const area=$('#tasks');
 let press=null,frame=0,ghost=null,line=null,marker=null,quiet=0,ignore=null;
 const nodeAt=e=>e.target?.closest?.('#tasks .task[data-key]');
 const sameLevel=(a,b)=>{
  const left=findDeep(a),right=findDeep(b);
  return left&&right&&left.p===right.p&&!!left.t.done===!!right.t.done
 };
 function reason(a,b){
  if(pins().has(a)||pins().has(b))return PikaLang.text('请先取消置顶再调整顺序');
  if(!manualOrder())return PikaLang.text('请在排序菜单中切换到默认顺序');
  if(!sameLevel(a,b))return PikaLang.text('只能在同一级、相同完成状态的任务之间移动');
  return ''
 }
 function place(id,target,side){
  const why=reason(id,target);if(why){toast(why);return}
  if(id===target)return;
  const group=visible().filter(t=>sameLevel(id,t.id)&&!pins().has(t.id));
  const i=group.findIndex(t=>t.id===id),j=group.findIndex(t=>t.id===target);
  if(i<0||j<0||i===j+(side==='after'?1:-1))return;
  commit('reorder',{id,[side]:target},PikaLang.text('已调整顺序'))
 }
 function position(row,x,y){
  const group=row.parentElement,box=area.getBoundingClientRect(),bounds=group.getBoundingClientRect();
  if(x<bounds.left-6||x>bounds.right+6||y<box.top||y>box.bottom||y<bounds.top-32||y>bounds.bottom+32)return null;
  let dest=null;
  for(const item of group.children){
   const r=item.getBoundingClientRect();
   if(y<r.top+r.height/2){dest={node:item,side:'before'};break}
   dest={node:item,side:'after'}
  }
  if(!dest||dest.node===row)return null;
  dest.target=dest.node.dataset.key;return dest
 }
 function reset(){
  if(!press)return;
  clearTimeout(press.timer);cancelAnimationFrame(frame);
  press.row.classList.remove('order-hold','order-source');
  marker?.classList.remove('insert-before','insert-after');marker=null;
  line?.remove();line=null;ghost?.remove();ghost=null;press=null;
 }
 function mute(p){ignore=p.row;quiet=performance.now()+600}
 function update(){
  const p=press;if(!p||!p.moving)return;
  if(!p.row.isConnected||p.rev!==data.revision){reset();return}
  const a=area.getBoundingClientRect(),margin=Math.min(62,a.height/4);
  if(p.y>=a.top&&p.y<=a.bottom&&p.x>=a.left&&p.x<=a.right){
   const dy=Math.max(0,p.y-a.bottom+margin)-Math.max(0,a.top+margin-p.y);
   if(dy)area.scrollTop+=Math.sign(dy)*Math.ceil(11*Math.abs(dy)/margin)
  }
    // Raise the preview clear of the drop line and keep the title on screen.
  const top=Math.max(4,Math.min(a.bottom-p.height,p.y-p.height-36));
  ghost.style.transform='translateY('+(top-p.origin)+'px)';
  const d=position(p.row,p.x,p.y);
  marker?.classList.remove('insert-before','insert-after');marker=null;
  line.hidden=true;
  if(d&&!reason(p.id,d.target)){
   marker=d.node;
   const rect=marker.getBoundingClientRect(),edge=d.side==='after'?rect.bottom:rect.top;
   if(edge>=a.top&&edge<=a.bottom){
    Object.assign(line.style,{left:rect.left+'px',width:rect.width+'px',top:(edge-1.5)+'px'});
    line.hidden=false
   }
  }
  frame=requestAnimationFrame(update);
 }
 function beginMove(p){
  const r=p.row.getBoundingClientRect();p.height=r.height;p.origin=r.top;
  ghost=p.row.cloneNode(true);
  ghost.removeAttribute('data-key');ghost.setAttribute('aria-hidden','true');ghost.inert=true;
  ghost.classList.add('order-ghost');ghost.classList.remove('focused','cm-target');
  Object.assign(ghost.style,{top:r.top+'px',left:r.left+'px',width:r.width+'px',height:r.height+'px'});
  line=document.createElement('div');line.className='order-line';line.setAttribute('aria-hidden','true');
  document.body.append(ghost,line);p.row.classList.add('order-source');p.moving=true;TaskMenu.dismiss();update()
 }
 document.addEventListener('touchstart',e=>{
  reset();ignore=null;
  const row=nodeAt(e);
  if(!row||e.touches.length!==1||e.target.closest('.star,.check')||document.querySelector('dialog[open]'))return;
  const t=e.touches[0];
  const p=press={row,id:row.dataset.key,rev:data.revision,x:t.clientX,y:t.clientY,startX:t.clientX,startY:t.clientY};
  p.timer=setTimeout(()=>{
   if(press!==p||!row.isConnected||p.rev!==data.revision){reset();return}
   p.held=true;hideFloat();TaskMenu.dismiss();row.classList.add('order-hold')
  },330)
 },{capture:true,passive:true});
 document.addEventListener('touchmove',e=>{
  const p=press;if(!p)return;
  if(e.touches.length!==1){reset();return}
  const t=e.touches[0];p.x=t.clientX;p.y=t.clientY;
  const moved=Math.hypot(p.x-p.startX,p.y-p.startY)>8;
  if(!p.held){if(moved)reset();return}
  if(e.cancelable)e.preventDefault();
  if(moved&&!p.moving&&p.row.isConnected)beginMove(p);
 },{capture:true,passive:false});
 document.addEventListener('touchend',e=>{
  const p=press;if(!p)return;
  if(!p.held){reset();return}
  if(e.cancelable)e.preventDefault();
  mute(p);const t=e.changedTouches[0],d=p.moving?position(p.row,t.clientX,t.clientY):null;
  reset();
  if(!p.row.isConnected||p.rev!==data.revision)return;
  if(!p.moving){TaskMenu.show(p.row,p.startX,p.startY);return}
  if(d)place(p.id,d.target,d.side);
 },{capture:true,passive:false});
 document.addEventListener('contextmenu',e=>{
  const row=nodeAt(e);if(!row||!(press?.row===row||(ignore===row&&performance.now()<quiet)))return;
  e.preventDefault();e.stopImmediatePropagation()
 },true);
 document.addEventListener('click',e=>{
  if(ignore&&performance.now()<quiet&&nodeAt(e)===ignore){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')ignore=null},true);
 document.addEventListener('touchcancel',reset,true);
 window.addEventListener('blur',reset);window.addEventListener('resize',reset);
 document.addEventListener('visibilitychange',reset);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')reset()},true);
 return {place,reason,position,busy:()=>!!press,reset}
})();



// The handle owns reordering, leaving the title and checkbox available for direct editing.
const StepOrder=(()=>{
 const details=document.querySelector('#details');
 let drag=null,frame=0;
 function handle(id){
  const label=PikaLang.english?'Drag to reorder. Use Up or Down to move.':'拖动调整步骤顺序，也可按上下方向键';
  return '<button type="button" class="step-grip" aria-label="'+label+'" aria-keyshortcuts="ArrowUp ArrowDown" title="'+label+'" data-grip="'+esc(id)+'"><svg viewBox="0 0 18 20" width="17" height="20" aria-hidden="true" fill="currentColor">'+[4,10,16].map(y=>[6,12].map(x=>'<circle cx="'+x+'" cy="'+y+'" r="1.6"/>').join('')).join('')+'</svg></button>'
 }
 function clear(){
  const p=drag;if(!p)return;
  drag=null;cancelAnimationFrame(frame);
  p.row.classList.remove('step-current');p.line.remove();p.ghost.remove();
  if(p.el.hasPointerCapture?.(p.pointer))p.el.releasePointerCapture(p.pointer)
 }
 function siblings(){return [...details.querySelectorAll('.step[data-key]')]}
 function move(id,target,after,keyboard){
  const a=findDeep(id),b=findDeep(target);
  if(!a?.p||a.p.id!==sel||a.p!==b?.p||id===target)return;
  const list=a.p.steps.map(s=>s.id),i=list.indexOf(id),j=list.indexOf(target);
  if(i===j+(after?1:-1))return;
  const top=details.querySelector('.scroll-detail')?.scrollTop||0;
  if(!commit('reorder',{id,[after?'after':'before']:target},PikaLang.text('已调整顺序')))return;
  const pane=details.querySelector('.scroll-detail');if(pane)pane.scrollTop=top;
  const node=siblings().find(x=>x.dataset.key===id);
  if(keyboard)node?.querySelector('.step-grip')?.focus({preventScroll:true});
  node?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function update(last=false){
  const p=drag;if(!p||!p.moving)return;
  if(!p.row.isConnected||p.parent!==sel||p.rev!==data.revision){clear();return}
  const rect=p.pane.getBoundingClientRect();
  if(!last&&p.x>=rect.left&&p.x<=rect.right){
   const edge=Math.min(54,rect.height/5);
   const amount=Math.max(0,p.y-rect.bottom+edge)-Math.max(0,rect.top+edge-p.y);
   if(amount)p.pane.scrollTop+=Math.min(14,Math.ceil(Math.abs(amount)/3))*Math.sign(amount);
  }
  p.ghost.style.top=Math.max(rect.top,Math.min(rect.bottom-p.height,p.y-p.offset))+'px';
  p.dest=null;p.line.hidden=true;
  if(p.x>=rect.left-5&&p.x<=rect.right+5&&p.y>=rect.top&&p.y<=rect.bottom){
   const rows=siblings();
   if(rows.length&&p.y>=rows[0].getBoundingClientRect().top-30&&p.y<=rows.at(-1).getBoundingClientRect().bottom+35){
    for(const row of rows){
     if(row===p.row)continue;
     const r=row.getBoundingClientRect();
     const after=p.y>=r.top+r.height/2;
     const y=after?r.bottom:r.top;
     p.dest={id:row.dataset.key,after};
     Object.assign(p.line.style,{left:r.left+'px',width:r.width+'px',top:(y-1.5)+'px'});
     p.line.hidden=y<rect.top||y>rect.bottom;
     if(!after)break
    }
   }
  }
  if(!last)frame=requestAnimationFrame(()=>update())
 }
 details.addEventListener('pointerdown',e=>{
  const el=e.target.closest('.step-grip');
  if(!el||drag||e.button!==0||e.isPrimary===false||document.querySelector('dialog[open]'))return;
  const row=el.closest('.step[data-key]'),pane=row?.closest('.scroll-detail');
  if(!row||!pane)return;
  e.preventDefault();e.stopPropagation();
  flushEdit(document.activeElement);
  if(!row.isConnected||document.querySelector('dialog[open]'))return;
  document.activeElement?.blur();
  const r=row.getBoundingClientRect(),line=document.createElement('div'),ghost=document.createElement('div');
  el.setPointerCapture(e.pointerId);
  drag={row,pane,el,pointer:e.pointerId,parent:sel,rev:data.revision,y:e.clientY,x:e.clientX,initial:e.clientY,offset:e.clientY-r.top,height:r.height,ghost,line,box:r}
 },true);
 details.addEventListener('pointermove',e=>{
  const p=drag;if(!p||p.pointer!==e.pointerId)return;
  p.y=e.clientY;p.x=e.clientX;
  if(!p.moving&&Math.abs(p.y-p.initial)>4){
   p.moving=true;p.row.classList.add('step-current');
   p.line.className='order-line';p.ghost.className='step-float';p.ghost.setAttribute('aria-hidden','true');
   p.ghost.textContent=p.row.querySelector('input')?.value||'';
   Object.assign(p.ghost.style,{left:p.box.left+'px',height:p.height+'px',width:p.box.width+'px'});
   document.body.append(p.ghost,p.line);update()
  }
 },true);
 details.addEventListener('pointerup',e=>{
  const p=drag;if(!p||p.pointer!==e.pointerId)return;
  if(p.moving){p.x=e.clientX;p.y=e.clientY;update(true)}
  if(drag!==p)return;
  clear();
  if(p.dest)move(p.row.dataset.key,p.dest.id,p.dest.after,false)
 },true);
 details.addEventListener('keydown',e=>{
  const grip=e.target.closest('.step-grip');
  if(!grip||!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();e.stopImmediatePropagation();
  const rows=siblings(),i=rows.indexOf(grip.closest('.step')),after=e.key==='ArrowDown',target=rows[i+(after?1:-1)];
  if(target)move(grip.dataset.grip,target.dataset.key,after,true)
 },true);
 for(const type of ['pointercancel','lostpointercapture'])details.addEventListener(type,e=>{if(drag?.pointer===e.pointerId)clear()},true);
 window.addEventListener('blur',clear);window.addEventListener('resize',clear);
 document.addEventListener('visibilitychange',clear);
 window.addEventListener('keydown',e=>{if(drag&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();clear()}},true);
 return {handle,busy:()=>!!drag,clear}
})();
