/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
// Parse dimensions before decoding. The renderer accepts only raster formats.
(function (root) {
 'use strict';
 const PikaLang=root.PikaLang||(typeof module!=='undefined'?require('./language.js'):{text:value=>value});
 const LIMIT=24*1024*1024;
 function dimensions(bytes) {
  const fail=()=>{throw Error(PikaLang.text('请选择有效的 JPG、PNG 或 WebP 图片。'))};
  if(!(bytes instanceof Uint8Array)||bytes.length<24)fail();
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const tag=i=>String.fromCharCode(...bytes.subarray(i,i+4));
  let w,h,format;
  if(d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a&&tag(12)==='IHDR'){
   format='png';w=d.getUint32(16);h=d.getUint32(20)
  }else if(d.getUint16(0)===0xffd8){
   format='jpeg';
   for(let p=2;p+9<bytes.length;){
    if(bytes[p++]!==255)fail();
    while(bytes[p]===255)p++;
    const marker=bytes[p++];
    if(p+7>=bytes.length||marker===0xda||marker===0xd9)break;
    if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker)){
     h=d.getUint16(p+3);w=d.getUint16(p+5);break
    }
    const length=d.getUint16(p);if(length<2)fail();p+=length
   }
  }else if(tag(0)==='RIFF'&&tag(8)==='WEBP'&&bytes.length>=30&&d.getUint32(4,true)+8===bytes.length){
   format='webp';
   if(tag(12)==='VP8X'){
    if(bytes[20]&2)throw Error(PikaLang.text('请先将动画保存成一张静态图片。'));
    w=1+(d.getUint32(24,true)&0xffffff);h=1+bytes[27]+256*bytes[28]+65536*bytes[29]
   }else if(tag(12)==='VP8L'&&bytes[20]===47){
    const bits=d.getUint32(21,true);w=1+(bits&16383);h=1+((bits>>>14)&16383)
   }else if(tag(12)==='VP8 '&&bytes[23]===157&&bytes[24]===1&&bytes[25]===42){
    w=d.getUint16(26,true)&16383;h=d.getUint16(28,true)&16383
   }
  }
  if(!w||!h)fail();
  if(w*h>50000000||Math.max(w,h)>16384)throw Error(PikaLang.text('图片尺寸过大，请先缩小至 5000 万像素以内。'));
  return {w,h,format}
 }
 function checkSaved(bytes,avatar){
  if(!(bytes instanceof Uint8Array)||bytes.length>8*1024*1024)throw Error(PikaLang.text('图片太大，请换一张较小的图片。'));
  const {w,h,format}=dimensions(bytes);
  if(format!=='webp'||Math.max(w,h)>(avatar?1280:3200))throw Error(PikaLang.text('本地图片格式无效。'));
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let image=false;
  for(let pos=12;pos<bytes.length;){
   if(pos+8>bytes.length)throw Error(PikaLang.text('图片数据不完整。'));
   const tag=String.fromCharCode(...bytes.subarray(pos,pos+4)),len=v.getUint32(pos+4,true);
   if(!['VP8 ','VP8L','VP8X','ALPH','ICCP'].includes(tag))throw Error(PikaLang.text('图像包含非预期信息。'));
   if(tag==='ICCP'&&len>4096)throw Error(PikaLang.text('颜色配置文件过大。'));if(tag==='VP8 '||tag==='VP8L')image=true;
   pos+=8+len+(len%2);
   if(pos>bytes.length)throw Error(PikaLang.text('图片数据不完整。'))
  }
  if(!image)throw Error(PikaLang.text('图片内容无效。'))
 }
 const api={dimensions,checkSaved,LIMIT};
 if(typeof module!=='undefined')module.exports=api;else root.PhotoFormat=api
})(globalThis);

