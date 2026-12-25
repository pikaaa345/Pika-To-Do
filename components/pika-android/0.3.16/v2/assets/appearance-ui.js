/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
// The file picker is confined to the sandboxed renderer. Only re-encoded pixels
// and a validated crop cross the IPC boundary; never the original path or EXIF.
const PikaLook=(()=>{
 const picker=document.getElementById('appearance');
 const one=sel=>picker.querySelector(sel);
 const clamp=(n,min,max)=>Math.min(max,Math.max(n,min));
 const host=window.songjian;
 let avatar=null,wall=null,session=null;
 const stamp=()=>window.PikaAndroid?.styleStamp?.()??null;
 let lastStamp=stamp();
 const defaults=()=>({kind:'builtin',theme:'lake'});
 const keyOf=id=>'view:'+id;
 function load(slot,fallback){
  const res=host.readAppearance(slot);
  if(!res?.ok||res.value.kind==='legacy')return fallback;
  return res.value
 }
 function styleFor(id){
  if(!wall||wall.id!==id){
   const state=load(keyOf(id),{kind:'builtin',theme:data.backgrounds[id]||'lake'});
   wall?.bitmap?.close();
   wall={id,state};
   if(state.kind==='photo')decodeInto(wall)
  }
  return wall.state.theme||'lake'
 }
 async function decode(bytes){
  const motion=PikaMotion.parse(bytes);
  if(motion){
   const img=new Image(),url=URL.createObjectURL(new Blob([motion.bytes],{type:motion.mime}));
   img.alt='';img.draggable=false;img.src=url;
   try{await img.decode()}catch{URL.revokeObjectURL(url);throw Error(PikaLang.text('无法打开动图，请选择其他文件。'))}
   return {animated:true,img,width:img.naturalWidth,height:img.naturalHeight,close(){img.remove();URL.revokeObjectURL(url)}}
  }
  PhotoFormat.checkSaved(bytes,false);
  return createImageBitmap(new Blob([bytes],{type:'image/webp'}))
 }
 async function decodeInto(entry){
  try{
   const bitmap=await decode(entry.state.picture);
   if(entry!==wall&&entry!==avatar){bitmap.close();return}
   entry.bitmap=bitmap;
   if(entry===wall)drawWall();else showAvatar()
  }catch{
   if(entry===wall||entry===avatar)toast(PikaLang.text('这张图片无法显示，请重新选择。'))
  }
 }
 function crop(image,w,h,s){
  const scale=Math.max(w/image.width,h/image.height)*s.zoom;
  const width=image.width*scale,height=image.height*scale;
  return {width,height,left:(w-width)*s.x,top:(h-height)*s.y}
 }
 function render(c,img,s,rounded=false){
  const w=c.clientWidth,h=c.clientHeight;
  if(!w||!h)return;
  const old=c.parentElement.querySelector('.pika-motion');
  if(img.animated){
   const holder=old||document.createElement('span');holder.className='pika-motion';
   if(!old)c.parentElement.insertBefore(holder,c);
   if(holder.firstChild!==img.img)holder.replaceChildren(img.img);
   const {width,height,left,top}=crop(img,w,h,s);
   Object.assign(img.img.style,{width:width+'px',height:height+'px',left:left+'px',top:top+'px'});
   c.style.opacity='0';return
  }
  if(old)old.remove();c.style.opacity='';const d=Math.min(2,window.devicePixelRatio||1);
  const signature=[w,h,d,s.x,s.y,s.zoom,s.shade].join('/');
  if(c._bitmap===img&&c.dataset.render===signature)return;
  c.dataset.render=signature;c._bitmap=img;
  c.width=Math.round(w*d);c.height=Math.round(h*d);
  const g=c.getContext('2d');g.scale(d,d);
  g.fillStyle=rounded?'#e1ecff':'#284765';g.fillRect(0,0,w,h);
  const {left,top,width,height}=crop(img,w,h,s);
  g.imageSmoothingQuality='high';g.drawImage(img,left,top,width,height);
  if(!rounded&&s.shade){g.fillStyle='rgba(4,14,25,'+s.shade+')';g.fillRect(0,0,w,h)}
 }
 function showAvatar(force=false){
  const a=document.querySelector('#side .avatar');
  // A closed mobile drawer has no layout. Don't read or decode its photo.
  if(!a||(!force&&!a.getClientRects().length))return;
  if(!avatar){
   avatar={state:load('avatar',{kind:'default'})};
   if(avatar.state.kind==='photo')decodeInto(avatar)
  }
  let canvas=a.querySelector('canvas');
  if(!canvas){canvas=document.createElement('canvas');canvas.width=112;canvas.height=112;a.appendChild(canvas)}
  const custom=!!avatar.bitmap;
  a.querySelector('.default-mark').hidden=custom;
  canvas.hidden=!custom;
  if(!custom)a.querySelector('.pika-motion')?.remove();
  if(custom)render(canvas,avatar.bitmap,avatar.state,true)
 }
 // Let the first interactive list reach the display before painting the landscape.
 let waitingForList=typeof window.PikaAndroid?.listReady==='function';
 window.pikaFirstFrame=()=>{
  if(!waitingForList)return;
  waitingForList=false;
  requestAnimationFrame(drawWall)
 };
 function drawWall(){
  if(waitingForList)return;
  const theme=styleFor(view);
  const canvas=document.getElementById('scene');
  canvas.classList.toggle('photo-wall',!!wall.bitmap);
  if(wall.bitmap)render(canvas,wall.bitmap,wall.state);
  else{canvas._bitmap=null;landscape(theme,canvas)}
 }
 function destroy(){
  if(session?.loaded)session.loaded.close();
  session?.observer?.disconnect();session=null;
  picker.replaceChildren();picker.close()
 }
 async function prepare(file,isAvatar){
  if(!file||file.size>PhotoFormat.LIMIT)throw Error(PikaLang.text('请选择不超过 24 MB 的图片。'));
  const source=new Uint8Array(await file.arrayBuffer());
  const motion=PikaMotion.parse(source);
  if(motion){
   if(!isAvatar)throw Error(PikaLang.text('背景请选择静态图片，动图只可用于头像。'));
   return {kind:'photo',picture:motion.bytes,x:.5,y:.5,zoom:1,shade:0}
  }
  const dims=PhotoFormat.dimensions(source);
  const factor=Math.min(1,(isAvatar?1280:3200)/Math.max(dims.w,dims.h));
  const image=await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>{throw Error(PikaLang.text('图片无法打开。请选择其他 JPG、PNG 或 WebP 图片。'))});
  const output=document.createElement('canvas');
  try{
   output.width=Math.max(1,Math.round(image.width*factor));output.height=Math.max(1,Math.round(image.height*factor));
   const g=output.getContext('2d');g.imageSmoothingQuality='high';
   g.drawImage(image,0,0,output.width,output.height)
  }finally{image.close()}
  const blob=await new Promise(resolve=>output.toBlob(resolve,'image/webp',.92));
  if(!blob)throw Error(PikaLang.text('无法处理图片，请换一张较小的图片。'));
  const bytes=new Uint8Array(await blob.arrayBuffer());
  PhotoFormat.checkSaved(bytes,isAvatar);
  return {kind:'photo',picture:bytes,x:.5,y:.5,zoom:1,shade:isAvatar?0:.12}
 }
 function busy(on){
  const s=session;if(!s)return;
  s.busy=on;
  for(const n of picker.querySelectorAll('input,button:not([data-pick="cancel"])'))n.disabled=on;
  one('#look-feedback').textContent=on?PikaLang.text('正在处理图片…'):'';
 }
 function display(){
  const s=session;if(!s||!picker.open)return;
  const c=one('#look-image'),cropBox=one('#look-stage');
  const usePhoto=s.draft.kind==='photo'&&!!s.loaded;
  const builtin=s.draft.kind==='builtin';
  c.hidden=s.avatar&&!usePhoto;
  if(!usePhoto){cropBox.querySelector('.pika-motion')?.remove();c.style.opacity=''}
  cropBox.classList.toggle('adjustable',usePhoto);
  c.tabIndex=usePhoto?0:-1;
  if(usePhoto)render(c,s.loaded,s.draft,s.avatar);
  else if(!s.avatar)landscape(builtin?s.draft.theme:'lake',c);
  if(s.avatar){
   one('.look-mark').hidden=!!usePhoto;
   one('#look-format').textContent=usePhoto?(s.loaded.animated?PikaLang.text('动图会循环播放。拖动可调整位置。'):PikaLang.text('拖动圆形区域可调整头像位置。')):PikaLang.text('选择照片，或使用会动的 GIF 和 WebP。')
  }else{
   for(const item of picker.querySelectorAll('[data-theme]'))item.setAttribute('aria-pressed',String(builtin&&item.dataset.theme===s.draft.theme));
   for(const item of picker.querySelectorAll('[data-scope]'))item.setAttribute('aria-pressed',String(s.global===(item.dataset.scope==='global')));
   one('#look-scope-hint').textContent=s.global?PikaLang.text('将替换全部清单各自的背景，新清单也会沿用。'):PikaLang.text('仅更改「')+nameOf(s.view)+PikaLang.text('」的背景。');
   one('#look-save').textContent=s.global?PikaLang.text('应用到全部清单'):PikaLang.text('保存');
  }
  one('#look-adjust').hidden=!usePhoto;
  one('#look-choose-label').textContent=usePhoto?PikaLang.text('重新选择图片'):PikaLang.text('从本机选择图片');
  one('#look-previous').hidden=!s.loaded||usePhoto;
  one('#look-hint').textContent=usePhoto?PikaLang.text('拖动图片调整位置，滚轮缩放'):s.avatar?PikaLang.text('圆形头像预览'):PikaLang.text('清单预览');
  for(const k of ['zoom','shade']){
   const input=one('#look-'+k);if(!input)continue;
   input.value=Math.round((s.draft[k]??(k==='zoom'?1:0))*100);
   one('#look-'+k+'-value').textContent=input.value+'%'
  }
 }
 function setBuiltin(key){
  const s=session;
  if(s.draft.kind==='photo')s.photo=s.draft;
  s.draft=key?{kind:'builtin',theme:key}:{kind:'default'};
  one('#look-feedback').textContent='';
  display()
 }
 async function selectFile(file){
  const s=session;if(!s||!file||s.busy)return;
  busy(true);
  try{
   const next=await prepare(file,s.avatar);
   const bitmap=await decode(next.picture);
   if(s!==session){bitmap.close();return}
   s.loaded?.close();s.loaded=bitmap;s.draft=next;s.photo=next;
   busy(false);display()
  }catch(e){
   if(s===session){busy(false);one('#look-feedback').textContent=e.message;display()}
  }
 }
 function move(dx,dy){
  const s=session;
  if(!s||!s.loaded||s.draft.kind!=='photo')return;
  const c=one('#look-image'),w=c.clientWidth,h=c.clientHeight,fit=crop(s.loaded,w,h,s.draft);
  if(fit.width-w>.1)s.draft.x=clamp(s.draft.x-dx/(fit.width-w),0,1);
  if(fit.height-h>.1)s.draft.y=clamp(s.draft.y-dy/(fit.height-h),0,1);
  display()
 }
 function save(){
  const s=session;if(!s||s.busy)return;
  const slot=s.avatar?'avatar':s.global?'global':keyOf(s.view);
  const result=host.saveAppearance(slot,s.draft);
  if(!result?.ok){one('#look-feedback').textContent=result?.error||PikaLang.text('保存失败，已保留之前的设置。');return}
  globalThis.PikaLookSync?.edited();
  lastStamp=stamp();
  if(s.avatar){avatar?.bitmap?.close();avatar=null;showAvatar()}
  else{wall?.bitmap?.close();wall=null;header();drawWall()}
  const message=s.avatar?PikaLang.text('头像已更新'):s.global?PikaLang.text('所有清单的背景已更新'):PikaLang.text('当前清单的背景已更新');
  destroy();toast(message)
 }
 const slider=(key,label,min,max,step)=>`<label class="look-range"><span>${label}</span><input type="range" min="${min}" max="${max}" step="${step}" id="look-${key}" aria-label="${label}"><output id="look-${key}-value"></output></label>`;
 function open(avatarMode=false){
  if(picker.open)return;
  hideFloat();$('#toast').hidden=true;
  if(avatarMode)showAvatar(true);
  styleFor(view);
  const current=avatarMode?avatar.state:wall.state;
  const {inherited,...original}=current;
  const draft=original.kind==='legacy'||original.kind==='default'?(avatarMode?{kind:'default'}:defaults()):{...original};
  const s=session={avatar:avatarMode,view,draft,global:false,busy:false,loaded:null,photo:null};
  const title=avatarMode?PikaLang.text('更换头像'):PikaLang.text('更换背景');
  const mark=document.querySelector('.avatar .default-mark').innerHTML;
  const gallery=Object.entries(themes).map(([k,t])=>`<button type="button" class="look-tile" data-theme="${k}" aria-label="${t.name}" aria-pressed="false"><canvas aria-hidden="true"></canvas><span>${t.name}</span><i>${icon('tick',13)}</i></button>`).join('');
  picker.className=avatarMode?'profile-look':'wall-look';
  picker.innerHTML=PikaLang.html`<div class="look-heading"><h2 id="look-title">${title}</h2><button type="button" class="i" data-pick="cancel" aria-label="关闭">${icon('close',18)}</button></div>
  <div class="look-grid">
   <div class="look-left"><div id="look-stage">
    <canvas id="look-image" aria-label="图片预览，拖动或按方向键调整位置" role="img"></canvas>
    ${avatarMode?`<div class="look-mark">${mark}</div>`:PikaLang.html`<div class="look-sample"><strong class="truncate">${esc(nameOf(s.view))}</strong><span>${icon('plus',14)}添加任务</span></div>`}
   </div><div id="look-hint"></div></div>
   <div class="look-options">
    ${avatarMode?PikaLang.text('<h3>个人头像</h3><p id="look-format"></p>'):`<div class="look-gallery">${gallery}</div>`}
    <button class="look-upload" type="button" data-pick="select">${icon('photo',18)}<span id="look-choose-label">从本机选择图片</span></button>
    <input type="file" id="look-file" hidden accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp${avatarMode?',image/gif,.gif':''}">
    <p class="look-formats">JPG、PNG、WebP · 最大 24 MB${avatarMode?PikaLang.text('<br>动态 GIF、WebP · 最大 16 MB'):''}</p>
    <button type="button" id="look-previous" data-pick="previous" hidden>使用刚才的图片</button>
    <div id="look-adjust" hidden>${slider('zoom',PikaLang.text('缩放'),100,400,1)}${avatarMode?'':slider('shade',PikaLang.text('暗度'),0,70,1)}<button type="button" data-pick="center" class="look-recenter">${icon('undo',14)}重置构图</button></div>
    ${avatarMode?'':PikaLang.html`<div class="look-scope" role="group" aria-label="背景应用范围"><button data-scope="single" aria-pressed="true">当前清单</button><button data-scope="global" aria-pressed="false">全部清单</button></div><p id="look-scope-hint"></p>`}
    <div id="look-feedback" role="status"></div>
   </div>
  </div>
  <div class="look-bottom"><button class="look-reset" type="button" data-pick="reset">恢复默认</button><span class="spacer"></span><button class="secondary" data-pick="cancel">取消</button><button class="primary" id="look-save" data-pick="save">保存</button></div>`;
  picker.showModal();
  const canvas=one('#look-image');
  if(!s.avatar){
   const stage=one('#look-stage'),main=document.getElementById('main');
   stage.style.aspectRatio=clamp(main.clientWidth/main.clientHeight,.65,1.85);
   for(const option of picker.querySelectorAll('[data-theme]'))landscape(option.dataset.theme,option.querySelector('canvas'))
  }
  s.observer=new ResizeObserver(()=>{if(s===session)display()});s.observer.observe(one('#look-stage'));
  one('#look-file').onchange=e=>{const f=e.target.files[0];e.target.value='';selectFile(f)};
  function zoom(v){if(s.draft.kind==='photo'){s.draft.zoom=clamp(v,1,4);display()}}
  let drag=null;
  canvas.onpointerdown=e=>{if(!s.loaded||s.draft.kind!=='photo')return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];canvas.focus()};
  canvas.onpointermove=e=>{if(drag&&canvas.hasPointerCapture(e.pointerId)){move(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]}};
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwheel=e=>{if(s.draft.kind==='photo'){e.preventDefault();zoom(s.draft.zoom-Math.sign(e.deltaY)*.08)}};
  canvas.onkeydown=e=>{const xy={ArrowUp:[0,-5],ArrowDown:[0,5],ArrowLeft:[-5,0],ArrowRight:[5,0]}[e.key];if(xy){e.preventDefault();move(...xy)}};
  if(draft.kind==='photo'){
   busy(true);decode(draft.picture).then(bitmap=>{
    if(s!==session){bitmap.close();return}
    s.loaded=bitmap;s.photo=draft;busy(false);display()
   }).catch(()=>{if(s===session){busy(false);setBuiltin(s.avatar?null:'lake');one('#look-feedback').textContent=PikaLang.text('已保存的图片无法加载，请重新选择。')}})
  }
  display()
 }
 picker.addEventListener('cancel',e=>{e.preventDefault();destroy()});
 picker.addEventListener('keydown',e=>e.stopPropagation());
 picker.addEventListener('input',e=>{
  e.stopPropagation();if(!session||session.draft.kind!=='photo')return;
  if(e.target.id==='look-zoom')session.draft.zoom=Number(e.target.value)/100;
  if(e.target.id==='look-shade')session.draft.shade=Number(e.target.value)/100;
  display()
 });
 picker.addEventListener('click',e=>{
  e.stopPropagation();const b=e.target.closest('button'),s=session;
  if(!b||!s)return;
  if(b.dataset.theme){setBuiltin(b.dataset.theme);return}
  if(b.dataset.scope){s.global=b.dataset.scope==='global';display();return}
  switch(b.dataset.pick){
   case 'cancel':destroy();break;
   case 'reset':setBuiltin(s.avatar?null:'lake');break;
   case 'select':one('#look-file').click();break;
   case 'previous':s.draft=s.photo;display();break;
   case 'center':Object.assign(s.draft,{x:.5,y:.5,zoom:1,shade:s.avatar?0:.12});display();break;
   case 'save':save();break
  }
 });
 function refresh(onlyChanged=false){
  const current=stamp();
  if(onlyChanged===true&&current!==null&&current===lastStamp)return;
  lastStamp=current;
  avatar?.bitmap?.close();wall?.bitmap?.close();avatar=wall=null;showAvatar();header();drawWall()
 }
 return {open,refresh,showAvatar,drawWall,styleFor,isOpen:()=>picker.open}
})();
