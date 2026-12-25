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
let disk,drop=false,corrupt=false;const wire=[];
global.SyncIO={save:async c=>disk=structuredClone(c),request:async(_,r)=>{
 wire.push(JSON.stringify(r));const v=JSON.parse(cp.execFileSync('python',['-B','-c',py],{maxBuffer:4000000,input:JSON.stringify(r),env:{...process.env,PIKA_ROOT:root}}));
 if(corrupt&&r.op==='get-blob')v.cipher='AAAA'+v.cipher.slice(4);
 if(drop&&r.op==='rotate'){drop=false;throw Error('offline')}return v
}};
(async()=>{
 const old=E.random(),key=E.random(),peer=E.random(),space=await E.sha(key);
 const c={owner:true,auth:old,key,space,host:'127.0.0.1',port:8443,pin:E.random(),rev:1};
 await SyncIO.request(null,{op:'seed',keys:[old,peer]});

 require('../../task-desktop/app/look-sync.js');
 global.PikaMotion=require('../../task-desktop/app/motion.js');global.PhotoFormat=require('../../task-desktop/app/photo-format.js');
 const fixture=Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==','base64');
 const bytes=PikaMotion.parse(fixture).bytes;
 const snap={revision:1,lists:[{id:'in',name:'MockList'}],tasks:[],backgrounds:{}};
 let store={avatar:{kind:'photo',picture:bytes,x:.3321,y:.5,zoom:1.9,shade:0},'view:in':{kind:'builtin',theme:'evening'}};
 global.window={songjian:{lookKeys:()=>({ok:true,keys:Object.keys(store)}),readAppearance:k=>({ok:true,value:store[k]}),applyLooks:v=>{for(const [k,a]of Object.entries(v)){if(a.picture)a.picture=E.raw(a.picture);if(a.kind==='inherit')delete store[k];else store[k]=a}return {ok:true}}}};
 global.PikaLook={refresh(){}};
 Object.assign(SyncIO,{snapshot:()=>snap,safe:()=>true});
 c.rev=0;await P.sync(c);
 const saved=c.lookRev;
 for(const w of wire){assert(!w.includes('evening')&&!w.includes('MockList')&&!w.includes('view:in')&&!w.includes('avatar')&&!w.includes(E.b64(bytes))&&!w.includes(await E.sha(bytes))&&!w.includes(c.key))}
 const read=()=>P.send(c,'get',{visual:1});
 const remote=await read();
 const meta=await PikaLookSync.unpack(c,remote);assert.equal(meta.avatar.x,.3321);
 await assert.rejects(PikaLookSync.unpack(c,{...remote,look:'AAAA'+remote.look.slice(4)}));
 const oldWrite=await E.box(key,space+'/tasks/2',c.base);
 await P.send(c,'put',{base:1,cipher:oldWrite});
 assert.equal((await read()).look,remote.look);
 await P.sync(c);assert.equal(saved,c.lookRev);
 let other={...c,owner:false,auth:peer,rev:0,base:null,lookBase:undefined,lookRev:0};
 const first=store; store={};corrupt=true;await assert.rejects(P.sync(other));assert.deepEqual(store,{});
 corrupt=false;await P.sync(other);assert.equal(store.avatar.x,.3321);
 assert.equal(store['view:in'].theme,'evening');
 store.avatar.zoom=2.3;await P.sync(other);
 store=first;store.avatar.zoom=1.8;
 await assert.rejects(P.sync(c),/conflict/);await P.sync(c,'remote');assert.equal(store.avatar.zoom,2.3);
 const before=await read();
 drop=true;await P.rotate(c,await E.sha(peer));const after=await read();
 assert.notEqual(before.look,after.look);
 const rotated=await PikaLookSync.unpack(c,after);
 assert.notEqual(rotated.avatar.chunks[0],meta.avatar.chunks[0]);
 const c2={...c,rev:0,base:null,lookBase:undefined,lookRev:0};store={};await P.sync(c2);assert.equal(store.avatar.zoom,2.3);
 store={global:{kind:'builtin',theme:'pine'}};await P.sync(c2);
 store={avatar:{...first.avatar,zoom:2.3},'view:in':{kind:'builtin',theme:'evening'}};await P.sync(c);
 assert.equal(store.avatar.kind,'default');assert.equal(store.global.theme,'pine');assert(!store['view:in']);
 console.log('PASS encrypted GIF, metadata privacy, old-client preservation, integrity, conflict, rotation, recovery, reset and global inheritance')
})().catch(e=>{console.error(e);process.exitCode=1})
