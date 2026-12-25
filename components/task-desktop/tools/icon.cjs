/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const page=await browser.newPage();
 const svg=fs.readFileSync(path.join(__dirname,'pika.svg'),'utf8');
 const sizes=[16,20,24,32,40,48,64,96,128,256,512,1024];
 const encoded=await page.evaluate(async({sizes,svg})=>{
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  const img=new Image();img.src=url;await img.decode();
  const c=document.createElement('canvas');
  const images=sizes.map(n=>{
   c.width=c.height=n;
   const ctx=c.getContext('2d');
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,0,0,n,n);
   return c.toDataURL('image/png').split(',')[1]
  });
  URL.revokeObjectURL(url);return images
 },{svg,sizes});
 const icons=encoded.map(x=>Buffer.from(x,'base64'));
 fs.writeFileSync('app/icon.png',icons.at(-2));
 if(process.argv[2])fs.writeFileSync(process.argv[2],icons.at(-1));
 const pngs=icons.slice(0,-2);
 const header=Buffer.alloc(6+16*pngs.length);header.writeUInt16LE(1,2);header.writeUInt16LE(pngs.length,4);
 let offset=header.length;
 pngs.forEach((img,i)=>{const z=6+16*i;header[z]=header[z+1]=sizes[i]%256;header.writeUInt16LE(1,z+4);header.writeUInt16LE(32,z+6);header.writeUInt32LE(img.length,z+8);header.writeUInt32LE(offset,z+12);offset+=img.length});
 fs.writeFileSync('app/icon.ico',Buffer.concat([header,...pngs]));
 fs.copyFileSync('app/icon.ico','app/Pika-Check.ico');
 const android='../pika-android/0.3.16/v2/res/drawable-nodpi/icon.png';
 if(fs.existsSync(android))fs.copyFileSync('app/icon.png',android);
 if(fs.existsSync('../../site/assets'))fs.copyFileSync('app/icon.png','../../site/assets/logo.png')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
