/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const PikaFiles=(()=>{
 const reader=document.createElement('dialog');
 reader.id='file-reader';
 reader.innerHTML=PikaLang.text('<header><strong></strong><button data-f="less">A−</button><button data-f="more">A＋</button><button data-f="export">导出</button><button data-f="close">关闭</button></header><nav hidden><button data-f="prev">上一页</button><span></span><button data-f="next">下一页</button></nav><article tabindex="0"></article>');
 document.body.appendChild(reader);
 const article=reader.querySelector('article'),bar=reader.querySelector('nav');
 let activeFile=null,job,num=1,zoom=1,serial=0;
 const bridge=p=>host.files(p);
 const say=m=>{article.replaceChildren();article.textContent=m};
 function cleanup(){
  serial++;activeFile=null;job?.destroy();job=null;bar.hidden=true;article.replaceChildren()
 }
 reader.onclose=cleanup;
 async function showPage(){
  const stamp=++serial,doc=await job.promise;
  if(stamp!==serial)return;
  num=Math.max(1,Math.min(doc.numPages,num));
  const page=await doc.getPage(num);
  if(stamp!==serial)return;
  const v=page.getViewport({scale:1});
  const width=(article.clientWidth-36)*zoom;
  const scale=Math.min(width*devicePixelRatio/v.width,Math.sqrt(10000000/(v.width*v.height)),8192/Math.max(v.width,v.height));
  const viewport=page.getViewport({scale});
  const canvas=document.createElement('canvas');
  canvas.width=viewport.width;canvas.height=viewport.height;canvas.style.width=width+'px';
  bar.hidden=false;bar.querySelector('span').textContent=num+' / '+doc.numPages;
  bar.querySelector('[data-f=prev]').disabled=num===1;bar.querySelector('[data-f=next]').disabled=num===doc.numPages;
  await page.render({canvasContext:canvas.getContext('2d'),viewport,annotationMode:0}).promise;
  if(stamp===serial){article.replaceChildren(canvas);article.scrollTop=0;page.cleanup()}
 }
 async function open(id,fid){
  if(reader.open)return;
  cleanup();const stamp=serial;
  activeFile={id,fid};zoom=1;num=1;
  reader.querySelector('strong').textContent=PikaLang.text('本地附件');article.style.fontSize='17px';
  say(PikaLang.text('正在校验附件…'));reader.showModal();
  try{
   const res=await bridge({op:'read',id,fid});if(stamp!==serial)return;
   if(!res.ok){say(res.error||PikaLang.text('读取失败'));return}
   const {name,body}=res.file;
   reader.querySelector('strong').textContent=name;
   const bytes=new Uint8Array(body);
   if(/\.pdf$/i.test(name)){
    const pdf=await import('./pdf.mjs');if(stamp!==serial)return;
    pdf.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.mjs',location.href).href;
    job=pdf.getDocument({data:bytes,isEvalSupported:false,useWasm:false,enableXfa:false,disableAutoFetch:true,useSystemFonts:true});
    await showPage();return
   }
   if(bytes.length>4194304){say(PikaLang.text('文件超过 4 MB 文本预览上限，可导出原件。'));return}
   const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   if(text.includes('\0'))throw Error();
   if(/\.(md|markdown|mdown)$/i.test(name)&&bytes.length<=1048576){
    await PikaExtra('math');if(stamp!==serial)return;
    article.innerHTML=renderNote(text);
   }else{
    const pre=document.createElement('pre');pre.textContent=text;article.replaceChildren(pre)
   }
   article.scrollTop=0;article.focus()
  }catch{if(reader.open)say(PikaLang.text('无法预览此格式或文件已损坏，可导出原件。'))}
 }
 reader.onclick=async e=>{
  const cmd=e.target.dataset.f;if(!cmd||!activeFile)return;
  if(cmd==='close'){reader.close();return}
  if(cmd==='export'){
   const r=await bridge({op:'export',...activeFile});
   if(!r.ok)window.alert(r.error||PikaLang.text('导出失败'));return
  }
  if(cmd==='prev')num--;if(cmd==='next')num++;
  if(cmd==='more'||cmd==='less')zoom=Math.min(2.5,Math.max(.7,zoom+(cmd==='more'?.15:-.15)));
  if(job)showPage().catch(()=>say(PikaLang.text('无法显示此页')));else article.style.fontSize=Math.round(17*zoom)+'px'
 };
 function mount(id){
  const block=document.querySelector('#managed-files');if(!block)return;
  const list=block.querySelector('.managed-items'),btn=block.querySelector('button'),input=block.querySelector('input');
  function draw(rows){
   list.replaceChildren();
   for(const f of rows){
    const b=document.createElement('button');b.type='button';b.textContent=f.name;
    b.title=f.name+' · '+f.size+' B';b.onclick=()=>open(id,f.fid);list.appendChild(b)
   }
   globalThis.PikaSync?.files(id,rows,list)
  }
  bridge({op:'list',id}).then(r=>{if(r.ok)draw(r.files);else list.textContent=PikaLang.text('附件列表读取失败')});
  async function save(files){
   if(!files.length||btn.disabled)return;
   if(files.length>1||files.reduce((n,f)=>n+f.size,0)>8388608){toast(PikaLang.text('每次选择一个文件，最大 8 MB'));return}
   flushEdit(document.activeElement);
   const revision=data.revision;btn.disabled=true;
   try{
    const payload=await Promise.all(files.map(async f=>({name:f.name,bytes:new Uint8Array(await f.arrayBuffer())})));
    if(!block.isConnected||sel!==id||revision!==data.revision){toast(PikaLang.text('任务已变化，请重新选择'));return}
    const res=await bridge({op:'attach',id,revision,files:payload});
    if(!res.ok){toast(res.error||PikaLang.text('保存失败'));return}
    if(data.revision===revision){data.revision=res.revision;undo=null}
    draw(res.files);toast(res.changed?PikaLang.text('已保存到本地账户'):PikaLang.text('此文件已添加'))
   }catch{toast(PikaLang.text('保存失败，请检查文件与可用空间'))}finally{btn.disabled=false;input.value=''}
  }
  btn.onclick=()=>input.click();input.onchange=()=>save([...input.files]);
  for(const el of [block,document.querySelector('#details .block.note')].filter(Boolean)){
   el.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();e.stopPropagation();block.classList.add('file-drop')}});
   el.addEventListener('dragleave',()=>block.classList.remove('file-drop'));
   el.addEventListener('drop',e=>{block.classList.remove('file-drop');if(e.dataTransfer.types.includes('Files')){e.preventDefault();e.stopPropagation();save([...e.dataTransfer.files])}})
  }
 }
 return {mount}
})();
