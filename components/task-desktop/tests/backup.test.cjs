/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Store}=require('../app/store.cjs'),F=require('../app/files.cjs'),B=require('../app/backup.cjs');
test('protected copy restores live files only',{skip:process.platform!=='win32'},()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pika-copy-')),db=new Store(path.join(tmp,'tasks.sqlite3'));
 const a=db.mutate('add',{title:'Mock A'},0).result.id,b=db.mutate('add',{title:'Mock B'},1).result.id;
 const bytes=Buffer.from('Fictional Secret Backup Sample');
 F.add(db,a,2,[{name:'a.md',bytes}],'ui');F.add(db,b,3,[{name:'b.md',bytes}],'ui');
 db.mutate('remove',{id:b},4,'ui',true);
 const file=B.create(db),dest=path.join(tmp,'new.sqlite3'),buf=fs.readFileSync(file);
 assert.equal(B.info(db).count,1);assert(!buf.includes(bytes));B.restore(file,dest);assert.throws(()=>B.restore(file,dest));
 const copy=new Store(dest,{readOnly:true});assert.equal(B.info(copy).count,0);
 assert.deepEqual(Buffer.from(F.read(copy,a,F.list(copy,a)[0].fid).body),bytes);
 copy.close();db.close();
 buf[buf.length-1]^=1;fs.writeFileSync(file,buf);assert.throws(()=>B.verify(file));
});
