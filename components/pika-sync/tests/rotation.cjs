/* Pika Sync Server  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-AGPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/agplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
const assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
require('../../task-desktop/app/engine.js');require('../../task-desktop/app/protocol.js');
const E=PikaEngine,P=PikaProtocol,root=fs.mkdtempSync(path.join(os.tmpdir(),'pika-rotation-'));
const py=`import sys,json
sys.path.insert(0,'server')
import service as s
s.init();db=s.db();r=json.load(sys.stdin)
db.execute('BEGIN IMMEDIATE')
if r['op']=='seed':
 for i,k in enumerate(r['keys']):db.execute("INSERT INTO devices VALUES(?,?,0)",(s.digest(k),int(i==0)))
 out={}
else:
 try:out=s.api(db,r)
 except PermissionError:out={'error':'denied'}
db.commit();print(json.dumps(out))`;
let disk,drop=false;
global.SyncIO={save:async c=>disk=structuredClone(c),request:async(_,r)=>{
 const v=JSON.parse(cp.execFileSync('python',['-B','-c',py],{input:JSON.stringify(r),env:{...process.env,PIKA_ROOT:root}}));
 if(drop&&r.op==='rotate'){drop=false;throw Error('offline')}return v
}};
(async()=>{
 const old=E.random(),key=E.random(),peer=E.random(),space=await E.sha(key);
 const c={owner:true,auth:old,key,space,host:'127.0.0.1',port:8443,pin:E.random(),rev:1};
 await SyncIO.request(null,{op:'seed',keys:[old,peer]});
 const data=E.b64(new TextEncoder().encode('fixture')),hash=await E.sha('fixture'),chunk=await E.box(key,space+'/file/'+hash+'/0',data),id=await E.sha(chunk);
 await P.send(c,'put-blob',{id,cipher:chunk});
 c.base={lists:[{id:'in',name:'mock'}],tasks:[{id:'one',list:'in',title:'example',notes:'',steps:[]}],files:[{sha256:hash,task:'one',size:7,chunks:[id]}]};
 await P.send(c,'put',{base:0,cipher:await E.box(key,space+'/tasks/1',c.base)});
 await assert.rejects(P.rotate({...c,rev:2},await E.sha(peer)),/stale/);
 drop=true;await P.rotate(c,await E.sha(peer));
 assert(!disk.rotation);assert.notEqual(key,c.key);assert.equal(c.rev,2);
 for(const auth of [old,peer])await assert.rejects(P.send({...c,auth},'get'),/denied/);
 const latest=await P.send(c,'get'),val=await E.unlock(c.key,c.space+'/tasks/2',latest.cipher);
 assert.equal(val.tasks[0].title,'example');
 const b=await P.send(c,'get-blob',{id:val.files[0].chunks[0]});
 assert.equal(data,await E.unlock(c.key,c.space+'/file/'+hash+'/0',b.cipher));
 console.log('PASS atomic rotation, response loss, stale base, device removal, task and attachment readback')
})().catch(e=>{console.error(e);process.exitCode=1})

