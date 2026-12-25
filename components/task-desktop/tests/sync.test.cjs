/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {test}=require('node:test'),{execFileSync}=require('node:child_process'),path=require('node:path')
for(const suite of ['fault','stress'])test('Sync regression: '+suite,{timeout:90000},()=>{
 execFileSync(process.execPath,[path.join(__dirname,'sync-regression.cjs'),'fast',suite],{stdio:'inherit',timeout:85000})
})

// A detached background WebView never receives callbacks queued for attachment.
// This source check complements the on-device JobScheduler exercise in Regression.md.
test('Android background sync routes responses and timeouts independently of window attachment',()=>{
 const fs=require('node:fs'),assert=require('node:assert/strict')
 const root=path.resolve(__dirname,'../../pika-android')
 const version=fs.readdirSync(root).filter(v=>/^\d+\.\d+\.\d+$/.test(v)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))[0]
 const read=n=>fs.readFileSync(path.join(root,version,'v2',n+'.java'),'utf8')
 const job=read('SyncJob'),bridge=read('PrivateSync')
 assert.doesNotMatch(job,/\bweb\.post(?:Delayed)?\(/)
 assert.match(job,/main\.postDelayed\(timeout,/)
 assert.match(job,/web==target&&running!=null/)
 assert.match(job,/running==owner&&!foreground/)
 assert.match(bridge,/instanceof SyncJob\).*\.deliver\(web,script\)/)
})


