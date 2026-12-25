/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const root=path.resolve(__dirname,'../../..'),app=path.resolve(__dirname,'../app'),android=path.resolve(__dirname,'../../pika-android/0.3.16/v2')
const read=(base,n)=>fs.readFileSync(path.join(base,n))
test('Identity is consistent across Windows, Android and the project page',()=>{
 const mark=read(app,'icon.png')
 assert(mark.equals(read(android,'res/drawable-nodpi/icon.png')))
 assert(mark.equals(read(root,'site/assets/logo.png')))
 assert(read(app,'icon.ico').equals(read(app,'Pika-Check.ico')))
 assert.notEqual(crypto.createHash('sha256').update(mark).digest('hex'),'e921660b42988ba1659a811abad93df39f7d3f89604d18dd273e8c73553b519d')
 for(const d of [app,path.join(android,'assets')]){
  for(const n of ['theme.css','appearance.css','task-menu.css'])assert(!/Segoe|Microsoft YaHei|@font-face/i.test(read(d,n).toString()))
  assert(read(d,'font-OFL.txt').toString().includes('SIL OPEN FONT LICENSE'))
  assert(read(d,'ui.js').toString().includes('id="pBase"'))
 }
})
