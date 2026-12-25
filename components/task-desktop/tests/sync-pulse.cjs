/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=fs.readFileSync(path.join(__dirname,'../app/sync-status.js'),'utf8');
const ctx={setInterval(){},window:{addEventListener(){}}};
vm.runInNewContext(file,ctx);const pulse=ctx.PikaPulse;
(async()=>{
 let now=0,tasks=new Map(),id=0,allowed=true,defer=false,pending=true,ran=[],release;
 const clock={setTimeout(fn,ms){tasks.set(++id,{time:now+ms,fn});return id},clearTimeout(i){tasks.delete(i)}};
 const step=async ms=>{
  const target=now+ms;
  for(;;){
   const item=[...tasks].sort((a,b)=>a[1].time-b[1].time)[0];
   if(!item||item[1].time>target)break;
   const [key,{time,fn}]=item;now=time;tasks.delete(key);fn();await new Promise(setImmediate);
  }
  now=target
 };
 let delay=false;
 const p=pulse({enabled:()=>allowed,blocked:()=>defer,dirty:()=>pending,
  run:async readOnly=>{ran.push([readOnly,now]);pending=false;if(delay)await new Promise(r=>{release=r});return readOnly?'idle':'changed'},clock});
 p.start();p.edited();await step(450);p.edited();await step(1500);assert.equal(ran.length,0);
 await step(200);assert.deepEqual(ran,[[false,2150]]);
 await step(15000);assert.deepEqual(ran[1],[true,17150]);
 await step(29000);assert.equal(ran.length,2);await step(1000);assert(ran[2][0]);
 defer=true;pending=true;p.edited();await step(1800);assert.equal(ran.length,3);
 defer=false;await step(2200);assert.equal(ran[3][0],false);
 delay=true;pending=true;p.edited();await step(1800);assert.equal(ran.length,5);
 pending=true;p.edited();await step(1800);assert.equal(ran.length,5);
 delay=false;release();await new Promise(setImmediate);await step(1800);assert.equal(ran.length,6);
 assert(!ran[5][0]);
 allowed=false;p.start();pending=true;p.edited();p.wake();await step(3600000);assert.equal(ran.length,6);
 allowed=true;p.start();p.wake();await step(500);assert.equal(ran.length,7);assert(!ran[6][0]);
 p.manual();pending=true;p.edited();p.finish();await step(1710);assert.equal(ran.length,8);
 console.log('PASS debounce, idle backoff, active draft, edits during sync, auto off, reconnect, manual follow-up');
})().catch(e=>{console.error(e);process.exitCode=1})

