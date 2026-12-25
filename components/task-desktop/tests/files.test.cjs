/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Store,hash}=require('../app/store.cjs'),F=require('../app/files.cjs');
test('managed bytes, conflict, dedup, task isolation, restore, no field drift',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pika-managed-')),db=new Store(path.join(tmp,'tasks.sqlite3'));
 const id=db.mutate('add',{title:'Mock',fields:{notes:'unchanged'}},0).result.id;
 const other=db.mutate('add',{title:'Mock'},1).result.id;
 const before=db.snapshot(),file=path.join(tmp,'mock.md'),bytes=Buffer.from('# Α\n$x^2$\n');
 fs.writeFileSync(file,bytes);const p={file,sha256:hash(bytes),id,revision:2};
 assert.deepEqual(F.list(db,id),[]);
 assert.throws(()=>F.cli(db,'attach',p,false));assert.throws(()=>F.cli(db,'attach',{...p,sha256:'f'.repeat(64)},true));
 assert.throws(()=>F.cli(db,'attach',{...p,revision:1},true));assert.equal(db.revision(),2);
 const res=F.cli(db,'attach',p,true);assert.equal(res.changed,1);assert.equal(res.revision,3);
 assert.equal(F.cli(db,'attach',{...p,revision:3},true).changed,0);
 fs.unlinkSync(file);
 const fid=res.files[0].fid;
 assert.throws(()=>F.read(db,other,fid));assert.deepEqual(F.list(db,other),[]);
 assert.deepEqual(Buffer.from(F.read(db,id,fid).body),bytes);
 assert.deepEqual(db.snapshot(),{...before,revision:3});
 db.db.exec("CREATE TEMP TRIGGER fail_second BEFORE INSERT ON pika_files WHEN NEW.name='fail' BEGIN SELECT RAISE(ABORT,'rollback'); END");
 assert.throws(()=>F.add(db,id,3,[{name:'ok',bytes},{name:'fail',bytes}],'ui'));assert.equal(F.list(db,id).length,1);
 const backup=db.backup(),copy=new Store(backup,{readOnly:true});assert.equal(copy.audit().revision,3);
 assert.deepEqual(Buffer.from(F.read(copy,id,fid).body),bytes);copy.close();
 const removed=db.mutate('remove',{id},3,'ui',true);assert.throws(()=>F.read(db,id,fid));
 db.restore(removed.previous,4);assert.equal(F.read(db,id,fid).sha256,p.sha256);
 db.db.exec("UPDATE pika_files SET body=X'10'");assert.throws(()=>F.read(db,id,fid));assert.throws(()=>db.audit());db.close();
});
