/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
// Keep animated frames local. Strip comments and unrelated extension blocks.
// The display interval of each frame is retained; the avatar repeats indefinitely.
(function(root){
 'use strict';
 const PikaLang=root.PikaLang||(typeof module!=='undefined'?require('./language.js'):{text:value=>value});
 const check=condition=>{if(!condition)throw Error(PikaLang.text('动图不完整或格式不受支持，请重新选择。'))};
 function limit(w,h,n){
  check(w>0&&h>0);
  if(Math.max(w,h)>2048||n>600||w*h*n>160000000)
   throw Error(PikaLang.text('动图过大，请缩小到 2048 像素以内并减少帧数。'))
 }
 const text=(a,p,n=4)=>String.fromCharCode(...a.subarray(p,p+n));
 function join(parts){
  const data=new Uint8Array(parts.reduce((s,v)=>s+v.length,0));let pos=0;
  for(const part of parts){data.set(part,pos);pos+=part.length}
  return data
 }
 function gif(a){
  const d=new DataView(a.buffer,a.byteOffset,a.byteLength);
  check(a.length>=14&&['GIF87a','GIF89a'].includes(text(a,0,6)));
  const w=d.getUint16(6,true),h=d.getUint16(8,true);
  limit(w,h,1);
  const colors=f=>f&128?3*(2<<(f&7)):0;
  let i=13+colors(a[10]),frames=0,extensions=0;
  check(i<a.length);
  const parts=[Uint8Array.from([71,73,70,56,57,97]),a.subarray(6,i),
    Uint8Array.from([33,255,11,78,69,84,83,67,65,80,69,50,46,48,3,1,0,0,0])];
  function blocks(){
   while(i<a.length){
    const len=a[i++];if(!len)return;
    i+=len;check(i<=a.length)
   }
   check(false)
  }
  while(i<a.length){
   const start=i,kind=a[i++];
   if(kind===59){
    check(frames>0);parts.push(Uint8Array.of(59));
    return {format:'gif',mime:'image/gif',w,h,frames,bytes:join(parts)}
   }
   if(kind===33){
    check(i<a.length&&++extensions<=5000);
    const label=a[i++];
    if(label===249){
     check(a[i]===4&&i+6<=a.length&&a[i+5]===0);
     i+=6;parts.push(a.subarray(start,i))
    }else blocks();
   }else if(kind===44){
    check(i+10<=a.length);
    const left=d.getUint16(i,true),top=d.getUint16(i+2,true),fw=d.getUint16(i+4,true),fh=d.getUint16(i+6,true);
    check(fw>0&&fh>0&&left+fw<=w&&top+fh<=h);
    i+=9+colors(a[i+8]);check(i+1<a.length&&a[i]>=2&&a[i]<=8);
    i++;check(a[i]>0);blocks();limit(w,h,++frames);
    parts.push(a.subarray(start,i))
   }else check(false)
  }
  check(false)
 }
 function webp(a){
  const d=new DataView(a.buffer,a.byteOffset,a.byteLength);
  const u24=i=>a[i]+(a[i+1]<<8)+(a[i+2]<<16);
  check(a.length>=30&&text(a,0)==='RIFF'&&text(a,8)==='WEBP'&&d.getUint32(4,true)+8===a.length);
  const w=u24(24)+1,h=u24(27)+1;
  limit(w,h,1);
  const header=a.slice(0,12),parts=[header];
  let anim=false,frames=0;
  for(let i=12;i<a.length;){
   check(i+8<=a.length);
   const tag=text(a,i),len=d.getUint32(i+4,true),end=i+8+len+(len%2);
   check(end<=a.length);
   if(tag==='VP8X'){
    check(i===12&&len===10);const chunk=a.slice(i,end);chunk[8]&=0x12;parts.push(chunk)
   }else if(tag==='ANIM'){
    check(!anim&&len===6);const chunk=a.slice(i,end);
    chunk[12]=chunk[13]=0;parts.push(chunk);anim=true
   }else if(tag==='ANMF'){
    check(anim&&len>=24);
    const j=i+8;
    check(2*u24(j)+u24(j+6)+1<=w&&2*u24(j+3)+u24(j+9)+1<=h);
    let image=false;
    for(let k=j+16;k<j+len;){
     check(k+8<=j+len);const code=text(a,k),size=d.getUint32(k+4,true);
     check(['VP8 ','VP8L','ALPH'].includes(code)&&size>0);k+=8+size+(size%2);check(k<=j+len);
     if(code!=='ALPH'){check(!image);image=true}
    }
    check(image);limit(w,h,++frames);parts.push(a.subarray(i,end))
   }else check(['ICCP','EXIF','XMP '].includes(tag));
   i=end
  }
  check(anim&&frames>0);
  const bytes=join(parts);new DataView(bytes.buffer).setUint32(4,bytes.length-8,true);
  return {format:'webp',mime:'image/webp',w,h,frames,bytes}
 }
 function parse(a){
  if(!(a instanceof Uint8Array))return null;
  const isGif=text(a,0,3)==='GIF',isWebp=text(a,0)==='RIFF'&&text(a,12)==='VP8X'&&(a[20]&2);
  if(!isGif&&!isWebp)return null;
  if(a.length>16*1024*1024)throw Error(PikaLang.text('请选择不超过 16 MB 的动图。'));
  return isGif?gif(a):webp(a)
 }
 const api={parse};
 if(typeof module!=='undefined')module.exports=api;else root.PikaMotion=api
})(globalThis);
