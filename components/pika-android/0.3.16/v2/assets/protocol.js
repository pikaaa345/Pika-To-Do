/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
globalThis.PikaProtocol=(()=>{
 const E=PikaEngine;
 const fail=msg=>{throw Error(msg)};
 function endpoint(c){
  if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(c.host)||c.host.split('.').some(x=>Number(x)>255)||!Number.isInteger(c.port)||c.port<1||c.port>65535||!/^([a-f0-9]{64})$/.test(c.pin))fail('format');
  return {host:c.host,port:c.port,pin:c.pin}
 }
 async function recover(c){
  if(!c.rotation)return;
  const next={...c,...c.rotation};delete next.rotation;
  let r;
  try{r=await send(next,'get')}
  catch(e){
   if(e.message!=='denied')throw e;
   const old={...c};delete old.rotation;
   await send(old,'get');await SyncIO.save(old);delete c.rotation;return
  }
  if(r.rev<next.rev)fail('rollback');
  const base=await E.unlock(next.key,next.space+'/tasks/'+r.rev,r.cipher);E.validate(base);
  if(r.rev!==next.rev)fail('stale');
  next.base=base;await SyncIO.save(next);delete c.rotation;Object.assign(c,next)
 }
 async function rotate(c,hash){
  if(!c.owner||c.rotation||!c.base||!c.rev)fail('busy');
  const r=await send(c,'get',{visual:1});if(r.rev!==c.rev)fail('stale');
  const base=await E.unlock(c.key,c.space+'/tasks/'+r.rev,r.cipher);E.validate(base);
  if(!E.eq(c.base,base))fail('stale');
  const key=E.random(),space=await E.sha(key),auth=E.random(),ids=[];
  if(c.lookRev&&!r.lookRev)fail('rollback');
  const looks=r.lookRev?await PikaLookSync.unpack(c,r):{};
  const photos=Object.values(looks).filter(a=>a.kind==='photo');
  for(const f of [...(base.files||[]),...photos]){
   const chunks=[];
   if(f.chunks.length!==Math.ceil(f.size/524288))fail('format');
   for(const id of f.chunks){
    const b=await send(c,'get-blob',{id});
    if(await E.sha(b.cipher)!==id)fail('format');
    const tag=(photos.includes(f)?'/appearance-image/':'/file/')+f.sha256+'/'+chunks.length;
    const cipher=await E.box(key,space+tag,await E.unlock(c.key,c.space+tag,b.cipher));
    const fresh=await E.sha(cipher);
    await send(c,'stage',{id:fresh,cipher,first:!ids.length,base:r.rev});ids.push(fresh);chunks.push(fresh)
   }
   f.chunks=chunks
  }
  const rev=r.rev+1,cipher=await E.box(key,space+'/tasks/'+rev,base),newOwner=await E.sha(auth);
  const visual=r.lookRev?{look:await PikaLookSync.pack(key,space,rev,looks)}:{};
  const old={...c};c.rotation={key,space,auth,rev,...(r.lookRev?{lookRev:rev}:{})};
  try{await SyncIO.save(c)}catch(e){delete c.rotation;throw e}
  try{await send(old,'rotate',{hash,base:r.rev,ids,cipher,newOwner,...visual})}
  catch(e){await recover(c);if(c.auth!==auth)throw e;return}
  await recover(c);if(c.auth!==auth)fail('stale')
 }
 async function send(c,op,p={}){
  if(c.rotation)await recover(c);
  const address=endpoint(c),packet={op,...p,...(c.auth?{auth:c.auth}:{})};
  const readOnly=['devices','get','get-blob','health','source'].includes(op);
  for(let attempt=0;;attempt++){
   if(attempt){
    await new Promise(done=>setTimeout(done,450+Math.floor(Math.random()*300)));
    if(c.auth!==packet.auth||!E.eq(endpoint(c),address))fail('busy')
   }
   // Desktop IPC rejects offline reads. Android returns an error object.
   let r;
   try{r=await SyncIO.request(address,packet)}
   catch(err){if(err?.message!=='offline')throw err;r={error:'offline'}}
   if(r&&!r.error)return r;
   const code=r?.error||'offline';
   if(!readOnly||attempt||code!=='offline')fail(code)
  }
 }
 async function invite(c){
  const secret=E.random(),id=await E.sha(secret),key=await E.pair();
  await send(c,'invite',{id});
  return {code:JSON.stringify({pika:1,...endpoint(c),secret,pub:key.pub}),secret,id,key}
 }
 async function join(text){
  const packet=JSON.parse(text);
  if(packet.pika!==1||!/^[a-f0-9]{64}$/.test(packet.secret))fail('format');
  const id=await E.sha(packet.secret),cfg={...endpoint(packet),auth:E.random(),owner:false},key=await E.pair();
  const shared=await E.shared(key,packet.pub,packet.secret,id),hash=await E.sha(cfg.auth);
  const verify=(await E.sha(shared+hash)).slice(0,8).toUpperCase();
  await send(endpoint(cfg),'request',{id,hash,box:await E.box(packet.secret,'request/'+id,{pub:key.pub,hash})});
  return {verify,shared,id,cfg,hash}
 }
 async function check(c,p){
  const r=await send(c,'check',{id:p.id});if(!r.box)return;
  const info=await E.unlock(p.secret,'request/'+p.id,r.box);
  if(info.hash!==r.hash)fail('auth');
  p.shared=await E.shared(p.key,info.pub,p.secret,p.id);p.hash=info.hash;
  return (await E.sha(p.shared+p.hash)).slice(0,8).toUpperCase()
 }
 async function grant(c,p){
  if(!p.shared||!p.hash)fail('auth');
  await send(c,'grant',{id:p.id,hash:p.hash,box:await E.box(p.shared,'grant/'+p.hash,{key:c.key,space:c.space,trial:!!c.trial})})
 }
 async function collect(p){
  const r=await send(p.cfg,'collect',{id:p.id});if(!r.box)return;
  const {key,space,trial}=await E.unlock(p.shared,'grant/'+p.hash,r.box);
  if(!/^[a-f0-9]{64}$/.test(key)||space!==await E.sha(key))fail('auth');
  return {...p.cfg,key,space,trial:!!trial,rev:0,auto:false,pending:true}
 }
 // Two devices can independently spawn the same next occurrence with random IDs.
 // Reuse the committed identity only for identical, fresh, unlinked subtrees.
 async function alignOccurrences(prev,local,remote,snapshot,attachment){
  const index=rows=>{const m=new Map();function walk(ts){for(const t of ts){m.set(t.id,t);walk(t.steps)}}walk(rows);return m};
  if(!local.tasks.length||!remote.tasks.length)return local;
  const B=index(prev.tasks),L=index(local.tasks),R=index(remote.tasks),S=index(snapshot.tasks);
  const protectedIds=new Set((remote.files||[]).map(f=>f.task));
  if(attachment)protectedIds.add(attachment.task);
  const aliases=new Map();
  async function scan(b,l,r){
   const left=new Map(l.map(x=>[x.id,x])),right=new Map(r.map(x=>[x.id,x]));
   for(const old of b){
    const a=left.get(old.id),z=right.get(old.id);
    if(!a||!z)continue;
    if(old.steps.length)await scan(old.steps,a.steps,z.steps);
    if(!old.repeat||old.done||old.next||!a.done||!z.done||!a.next||!z.next||a.next===z.next)continue;
    const x=left.get(a.next),y=right.get(z.next);
    if(x?.previous!==old.id||y?.previous!==old.id)continue;
    const pairs=[];
    function same(u,v){
     if(B.has(u.id)||B.has(v.id)||R.has(u.id)||L.has(v.id)||protectedIds.has(u.id)||u.next||v.next||!E.eq(u,S.get(u.id)))return false;
     const {id:i,steps:p,...m}=u,{id:j,steps:q,...n}=v;
     pairs.push([i,j]);
     return E.eq(m,n)&&p.length===q.length&&p.every((s,k)=>same(s,q[k]))
    }
    if(!same(x,y))continue;
    if(SyncIO.background)fail('busy');
    let clean=true;
    for(const [id] of pairs){
     const files=await globalThis.window?.songjian?.files?.({op:'list',id});
     if(!files?.ok||!Array.isArray(files.files))fail('local');
     if(files.files.length){clean=false;break}
    }
    if(clean)for(const [i,j] of pairs)aliases.set(i,j)
   }
  }
  await scan(prev.tasks,local.tasks,remote.tasks);
  if(!aliases.size)return local;
  function rewrite(rows){return rows.map(t=>{
   const v={...t,id:aliases.get(t.id)||t.id,steps:rewrite(t.steps)};
   for(const k of ['next','previous'])if(aliases.has(v[k]))v[k]=aliases.get(v[k]);
   return v
  })}
  return {...local,tasks:rewrite(local.tasks)}
 }
 async function sync(c,choice,attachment){
  if(c.rotation)await recover(c);
  if(c.pending)fail('pending');
  const snapshot=SyncIO.snapshot(),local=E.project(snapshot);E.validate(local);
  const prev=c.base||{lists:[],tasks:[]};
  const r=await send(c,'get',{since:c.base?c.rev:-1,visual:1});
  if(!Number.isSafeInteger(r.rev)||r.rev<(c.rev||0))fail('rollback');
  const guard=E.review([c.space,c.rev||0,snapshot.revision,r.rev,r.lookRev||0],choice);
  const decision=choice==='local'||choice==='remote'?choice:guard;
  // Only an unchanged revision may elide the encrypted snapshot.
  if(r.rev>0&&(!c.base||c.rev!==r.rev)&&(typeof r.cipher!=='string'||!r.cipher))fail('invalid');
  if(!r.rev&&r.cipher)fail('invalid');
  const remote=r.cipher?await E.unlock(c.key,c.space+'/tasks/'+r.rev,r.cipher):prev;
  if(r.rev>0)E.validate(remote);
  if(!r.rev&&c.rev)fail('rollback');
  let next;
  if(!r.rev)next=local;
  else if(!c.base){
   // Preserve both local and remote tasks. Align the built-in list even when labels differ.
   const first=local.lists.find(l=>l.id==='in'),main=remote.lists.find(l=>l.id==='in');
   // Keep the comparison snapshot intact. A migrated Android inbox may have a
   // different factory color. Mutating local here used to hide the pending DB update.
   let incoming=local,initial=prev;
   if(first&&main){
    const factory=['#3276be','#3775ba'];
    const normalized=factory.includes(first.color)&&factory.includes(main.color)?{...first,color:main.color}:first;
    incoming={...local,lists:local.lists.map(l=>l===first?normalized:l)};
    initial={...prev,lists:[{id:'in',ico:'home',name:'任务',color:factory.includes(main.color)?main.color:'#3775ba'}]};
   }
   next=E.merge(initial,incoming,remote,decision);
  }else{
   const incoming=r.rev===c.rev?local:await alignOccurrences(prev,local,remote,snapshot,attachment);
   next=E.merge(prev,incoming,remote,decision)
  }
  const ids=new Set();function mark(rows){for(const t of rows){ids.add(t.id);mark(t.steps)}}mark(next.tasks);
  const files=(remote.files||[]).filter(f=>ids.has(f.task));
  if(attachment&&!files.some(f=>f.id===attachment.id)){if(!ids.has(attachment.task))fail('busy');files.push(attachment)}
  const visuals=!!(globalThis.PikaLookSync&&globalThis.window?.songjian?.lookKeys);
  const look=visuals&&r.lookRev!==undefined?await PikaLookSync.prepare(c,r,snapshot,next,decision):null;
  guard.check();
  const before=E.eq(next,local),needsUpload=look?.changed||!E.eq(next,{lists:remote.lists,tasks:remote.tasks})||!E.eq(files,remote.files||[])||!r.rev;
  E.validate(next);
  if(!SyncIO.safe(snapshot.revision,!before))fail('busy');
  let rev=r.rev;
  if(needsUpload){
   const cipher=await E.box(c.key,c.space+'/tasks/'+(rev+1),{...next,files});
   const extra=look?.changed?{look:await PikaLookSync.pack(c.key,c.space,rev+1,look.items)}:{};
   look?.guard();
   if(!SyncIO.safe(snapshot.revision,!before))fail('busy');
   let put;
   try{put=await send(c,'put',{base:rev,cipher,...extra})}
   catch(err){
    if(err.message!=='offline')throw err;
    // A lost response does not prove the write failed. Reconcile by matching the
    // exact encrypted record at its expected revision, never replay the write.
    const readback=await send(c,'get',{since:rev,visual:1});
    if(readback.rev===rev)throw err;
    if(readback.rev!==rev+1||readback.cipher!==cipher||(extra.look&&readback.look!==extra.look))fail('stale');
    put=readback
   }
   if(put.rev!==rev+1)fail('stale');rev++
  }
  if(!SyncIO.safe(snapshot.revision,!before))fail('busy');
  if(!before)await SyncIO.replace(snapshot.revision,E.retain(snapshot,next));
  look?.apply();
  const updated={...c,rev,...(look?{lookBase:look.base,lookRev:look.changed?rev:r.lookRev}:{}),base:{...next,files},last:Date.now()};
  await SyncIO.save(updated);Object.assign(c,updated);
  // No descriptive device data leaves the device unencrypted.
  const self=await E.sha(c.auth);
  const label=await E.box(c.key,c.space+'/name/'+self,{name:SyncIO.mobile?PikaPrivate.model():'Windows 电脑',type:SyncIO.mobile?'phone':'pc'});
  send(c,'ack',{label}).catch(()=>{});
  if(visuals&&!look&&PikaLookSync.dirty())fail('lookUpgrade');
  return {changed:!E.eq(next,local),rev}
 }
 // The server omits the ciphertext when the known revision is current.
 async function changed(c){
  if(!c?.base||!c.rev||c.rotation)return true;
  const r=await send(c,'get',{since:c.rev});
  if(!Number.isSafeInteger(r.rev)||r.rev<c.rev)fail('rollback');
  return r.rev!==c.rev
 }
 return {changed,endpoint,rotate,recover,send,invite,join,grant,collect,check,sync}
})();
