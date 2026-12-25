/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Store}=require('../app/store.cjs'),look=require('../app/appearance.cjs'),motion=require('../app/motion.js'),fmt=require('../app/photo-format.js');
const clean=Buffer.from('47494638396101000100800000ff88002a6aca21f904000d0000002c000000000100010000020244010021f904000d0000002c00000000010001000002024c01003b','hex');
const photo=picture=>({kind:'photo',picture,zoom:1,x:.5,y:.5,shade:0});
test('GIF retains frames, strips comments, always loops and bounds cost',()=>{
 const comment=Buffer.from('21fe0673656372657400','hex');
 const a=motion.parse(Buffer.concat([clean.subarray(0,19),comment,clean.subarray(19)]));
 assert.equal(a.frames,2);assert.equal(a.mime,'image/gif');assert(!Buffer.from(a.bytes).includes('secret'));
 assert(Buffer.from(a.bytes).includes('NETSCAPE2.0'));assert.deepEqual(motion.parse(a.bytes).bytes,a.bytes);
 const huge=Buffer.from(clean);huge.writeUInt16LE(12000,6);
 assert.throws(()=>motion.parse(huge));assert.throws(()=>motion.parse(clean.subarray(0,-1)));
 assert.throws(()=>motion.parse(Buffer.concat([clean,Buffer.alloc(16*1024*1024)])));
 const webp=Buffer.from('524946461600000057454250565038580a00000002000000000000000000','hex');
 assert.throws(()=>motion.parse(webp))
});
test('no filesystem or remote input, oversized images or cross-slot animation',()=>{
 for(const input of ['file:///x.png','https://invalid',Uint8Array.of(9,2,3),Buffer.from('not an image')]){
   assert.throws(()=>look.sanitize('avatar',photo(input)))
 }
 const picture=motion.parse(clean).bytes;
 assert.throws(()=>look.sanitize('global',photo(picture)));
 assert.throws(()=>look.sanitize('avatar',{...photo(picture),x:2}));
 assert.throws(()=>look.sanitize('avatar',{...photo(picture),path:'test'}));
 assert.throws(()=>look.sanitize('avatar',photo(clean)));
 assert.throws(()=>fmt.dimensions(Buffer.from('89504e470d0a1a0a0000000d494844520000a0000000d000','hex')))
});
test('legacy preferences and task snapshots stay stable; failed edits never remove existing appearance',()=>{
 const db=new Store(':memory:');
 const snapshot=db.snapshot();
 assert.equal(look.read(db,'view:day').kind,'legacy');
 look.write(db,'avatar',photo(motion.parse(clean).bytes));
 look.write(db,'view:day',{kind:'builtin',theme:'pine'});
 const v=look.read(db,'avatar');
 assert.throws(()=>look.write(db,'avatar',{kind:'photo',picture:'url'}));
 assert.deepEqual(look.read(db,'avatar'),v);
 assert.equal(look.read(db,'view:day').theme,'pine');
 assert.equal(look.read(db,'view:important').kind,'legacy');
 assert.throws(()=>look.write(db,'view:../file',{kind:'default'}));
 assert.throws(()=>look.write(db,'global',{kind:'builtin',theme:'invalid'}));
 assert.equal(look.read(db,'view:day').theme,'pine');
 look.write(db,'global',{kind:'builtin',theme:'blue'});
 assert.equal(look.read(db,'view:day').theme,'blue');
 look.write(db,'view:day',{kind:'builtin',theme:'pine'});
 assert.equal(look.read(db,'view:important').theme,'blue');
 assert.deepEqual(db.snapshot(),snapshot);
 assert.equal(db.history(10).length,0);db.close()
});
test('Pika To-Do public name and user-visible desktop entry points',()=>{
 const fs=require('node:fs'),p=require('node:path');
 for(const f of ['app/index.html','app/ui.js','app/main.cjs','app/Agent.txt','tools/install.ps1']){
  const s=fs.readFileSync(p.join(__dirname,'..',f),'utf8');
  assert(s.includes('Pika To-Do'));assert(!s.includes('\u677e\u95f4'))
 }
});
