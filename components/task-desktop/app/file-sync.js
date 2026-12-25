/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
globalThis.PikaFileSync=(()=>{
 const E=PikaEngine,P=PikaProtocol;
 function item(meta){return meta.sha256+'|'+meta.name}
 async function push(c,id,f){
  const r=await host.files({op:'read',id,fid:f.fid});
  if(!r.ok)throw Error('local');
  const bytes=new Uint8Array(r.file.body),hash=await E.sha(bytes);
  if(hash!==f.sha256)throw Error('format');
  const chunks=[];
  for(let start=0;start<bytes.length;start+=524288){
   const body=await E.box(c.key,c.space+'/file/'+hash+'/'+chunks.length,E.b64(bytes.subarray(start,start+524288)));
   const key=await E.sha(body);
   await P.send(c,'put-blob',{id:key,cipher:body});chunks.push(key)
  }
  const uid=await E.sha(JSON.stringify([id,f.name,hash]));
  const pending={id:uid,task:id,name:f.name,size:bytes.length,sha256:hash,chunks};
  await P.sync(c,null,pending);
 }
 async function pull(c,id,f){
  if(!Number.isInteger(f.size)||f.size<0||f.size>(SyncIO.mobile?8388608:33554432))throw Error('tooLarge');
  if(!Array.isArray(f.chunks)||f.chunks.length!==Math.ceil(f.size/524288))throw Error('format');
  const bytes=new Uint8Array(f.size);let offset=0;
  for(let i=0;i<f.chunks.length;i++){
   const key=f.chunks[i],r=await P.send(c,'get-blob',{id:key});
   if(await E.sha(r.cipher)!==key)throw Error('format');
   const chunk=E.raw(await E.unlock(c.key,c.space+'/file/'+f.sha256+'/'+i,r.cipher));
   bytes.set(chunk,offset);offset+=chunk.length
  }
  if(offset!==f.size||await E.sha(bytes)!==f.sha256)throw Error('format');
  const res=await host.files({op:'attach',id,revision:data.revision,files:[{name:f.name,bytes}]});
  if(!res.ok)throw Error('local');
  if(host.revision()===res.revision){data=host.snapshot();undo=null}
 }
 function decorate(c,id,rows,list,execute){
  if(!c?.key||c.pending)return;
  const online=(c.base?.files||[]).filter(f=>f.task===id);
  const local=new Set(rows.map(item)),remote=new Set(online.map(item));
  function action(text,f,fn){
   const button=document.createElement('button');button.className='cloud-file';button.textContent=text;
   button.onclick=async()=>{button.disabled=true;button.textContent=PikaLang.text('传输中…');await execute(()=>fn(c,id,f));if(button.isConnected){button.disabled=false;button.textContent=text}};
   return button
  }
  for(const [i,b] of Array.from(list.children).entries()){
   const f=rows[i];if(remote.has(item(f)))continue;
   const row=document.createElement('div');row.className='cloud-row';b.replaceWith(row);row.append(b,action(PikaLang.text('加密上传'),f,push))
  }
  for(const f of online)if(!local.has(item(f)))list.appendChild(action(PikaLang.text('↓ 下载 ')+f.name,f,pull))
 }
 return {decorate,push,pull}
})();
