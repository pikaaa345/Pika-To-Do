/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
globalThis.PikaEngine=(()=>{
 const enc=new TextEncoder(),dec=new TextDecoder(),sub=crypto.subtle;
 const bytes=s=>enc.encode(s);
 const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
 const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
 const random=()=>hex(rnd(32));
 const sha=async s=>hex(await sub.digest('SHA-256',typeof s==='string'?bytes(s):s));
 function b64(b){let s='';for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(s)}
 const raw=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 const unhex=h=>{if(!/^[a-f0-9]{64}$/.test(h))throw Error('format');return Uint8Array.from(h.match(/../g),x=>parseInt(x,16))};
 async function box(k,tag,value,open=false){
  const key=await sub.importKey('raw',unhex(k),'AES-GCM',false,['encrypt','decrypt']);
  const buf=open?raw(value):bytes(JSON.stringify(value)),iv=open?buf.slice(0,12):rnd(12);
  const alg={name:'AES-GCM',iv,additionalData:bytes('Pika/v1/'+tag)};
  if(open)return JSON.parse(dec.decode(await sub.decrypt(alg,key,buf.slice(12))));
  const cipher=new Uint8Array(await sub.encrypt(alg,key,buf)),out=new Uint8Array(cipher.length+12);
  out.set(iv);out.set(cipher,12);return b64(out)
 }
 const unlock=(k,t,b)=>box(k,t,b,true);
 const pair=async()=>{const k=await sub.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);return {priv:k.privateKey,pub:b64(new Uint8Array(await sub.exportKey('raw',k.publicKey)))}};
 async function shared(my,peer,secret,id){
  const pub=await sub.importKey('raw',raw(peer),{name:'ECDH',namedCurve:'P-256'},false,[]);
  const s=await sub.deriveBits({name:'ECDH',public:pub},my.priv,256);
  const root=await sub.importKey('raw',s,'HKDF',false,['deriveBits']);
  return hex(await sub.deriveBits({name:'HKDF',salt:unhex(secret),hash:'SHA-256',info:bytes('pika-device/'+id)},root,256))
 }
 function eq(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const ka=Object.keys(a).filter(k=>a[k]!==undefined);
  return ka.length===Object.keys(b).filter(k=>b[k]!==undefined).length&&ka.every(k=>Object.hasOwn(b,k)&&eq(a[k],b[k]))
 }
 // Decisions apply only to the values and revision that the person actually reviewed.
 // These objects stay in process. They are never fields of the synchronized snapshot.
 function review(stamp,previous){
  const stale=!!previous?.stamp&&!eq(previous.stamp,stamp);
  const approved=!stale&&Array.isArray(previous?.decisions)?previous.decisions:[];
  const items=[],used=[];
  function decide(info,b,l,r){
   const item={...info,base:b,local:l,remote:r};
   const allowCopy=info.kind==='task'&&['title','notes'].includes(info.field);
   item.allowCopy=allowCopy;
   const previousChoice=approved.find(x=>x&&eq(x.item,item));
   const value=previousChoice?.value;
   if(value==='local'||value==='remote'||(value==='both'&&allowCopy)){
    used.push(previousChoice);return value
   }
   items.push(item);return 'local'
  }
  function check(){
   if(!items.length)return;
   const error=Error('conflict');
   Object.defineProperty(error,'review',{value:{items,stamp,decisions:used,stale}});
   throw error
  }
  return {decide,check}
 }
 function merge(base,local,remote,choice){
  const session=choice?.decide?choice:review({},choice);
  const copies=new Map();
  function pick(b,l,r,info){
   if(eq(l,r)||eq(b,r))return l;
   if(eq(b,l))return r;
   // Preserve explicit, trusted decisions used by existing callers of the engine.
   const selected=choice==='remote'||choice==='local'?choice:session.decide(info,b,l,r);
   if(selected==='both'){
    if(!copies.has(info.id))copies.set(info.id,{});
    copies.get(info.id)[info.field]=r;
   }
   return selected==='remote'?r:l
  }
  function copyText(t,alt){
   // A separate text-only sibling keeps the other revision without duplicating alarms or files.
   const suffix=globalThis.PikaLang?.english?' (copy)':'（副本）',title=alt.title??t.title;
   return {id:random().slice(0,32),list:t.list,title:title.length+suffix.length<=4096?title+suffix:title,
    notes:alt.notes??t.notes,created:new Date().toISOString().slice(0,10),day:'',due:'',scheduled:'',
    star:false,done:false,agent:false,reminder:'',reminderDate:'',repeat:'',steps:[]}
  }
  const bundles=[['day','notToday'],['repeat','rule'],['reminder','reminderDate','offset'],['done','completed','next']];
  const by=x=>new Map(x.map(y=>[y.id,y]));
  function group(b,l,r,kind,parent){
   const B=by(b),L=by(l),R=by(r),out=new Map(),detached=new Set();
   for(const id of new Set([...L.keys(),...R.keys()])){
    const a=B.get(id),x=L.get(id),y=R.get(id);
    const label=x?.title||y?.title||a?.title||x?.name||y?.name||a?.name||'';
    const info={kind,id,label};
    if(!a||!x||!y){
     const v=pick(a,x,y,{...info,field:'item'});
     if(v)out.set(id,v);
     continue
    }
    const z={id};
    const keys=new Set([...Object.keys(a),...Object.keys(x),...Object.keys(y)]);
    if(kind==='task'){
     for(const pack of bundles){
      const read=t=>Object.fromEntries(pack.filter(k=>Object.hasOwn(t,k)).map(k=>[k,t[k]]));
      const details={...info,field:pack[0]};
      if(pack[0]==='done'&&a.repeat&&!a.done&&!a.next&&x.done&&y.done&&x.next&&y.next&&x.next!==y.next){
       const u=L.get(x.next),v=R.get(y.next);
       if(u?.previous===id&&v?.previous===id&&!B.has(u.id)&&!B.has(v.id)&&!R.has(u.id)&&!L.has(v.id)&&
          !u.next&&!v.next&&!u.done&&!v.done)details.occurrences={local:u,remote:v}
      }
      const saved=pick(read(a),read(x),read(y),details);
      if(details.occurrences)detached.add(saved.next===x.next?y.next:x.next);
      Object.assign(z,saved);
      for(const k of pack)keys.delete(k)
     }
    }
    for(const k of keys){
     if(['__proto__','prototype','constructor','id'].includes(k))continue;
     if(k==='updated'){z[k]=[x[k],y[k]].filter(Boolean).sort().pop();continue}
     if(k==='steps')z[k]=group(a.steps||[],x.steps||[],y.steps||[],'task',z);
     else{const v=pick(a[k],x[k],y[k],{...info,field:k});if(v!==undefined)z[k]=v}
    }
    out.set(id,z)
   }
   // Keep the unselected occurrence addressable by ID, including its attachments.
   // Only the chosen branch schedules future occurrences and reminders.
   for(const id of detached){
    const other=out.get(id);
    const suffix=globalThis.PikaLang?.english?' (copy)':'（副本）';
    const saved={...other,repeat:'',reminder:'',reminderDate:''};
    if(saved.title.length+suffix.length<=4096)saved.title+=suffix;
    for(const k of ['previous','rule','offset'])delete saved[k];
    out.set(id,saved)
   }
   const common=arr=>arr.map(x=>x.id).filter(id=>B.has(id)&&L.has(id)&&R.has(id));
   const labels=Object.fromEntries([...out].map(([id,t])=>[id,t.title||t.name||'']));
   const conflictInfo={kind,id:parent?.id||'',field:'order',label:parent?.title||'',labels};
   const order=pick(common(b),common(l),common(r),conflictInfo).slice();
   const seen=new Set(order);
   for(const src of [l,r]){
    let after=null;
    for(const item of src){
     const id=item.id;if(!out.has(id))continue;
     if(!seen.has(id)){order.splice(after===null?0:order.indexOf(after)+1,0,id);seen.add(id)}
     after=id
    }
   }
   return order.flatMap(id=>copies.has(id)&&kind==='task'?[out.get(id),copyText(out.get(id),copies.get(id))]:[out.get(id)])
  }
  const result={lists:group(base.lists,local.lists,remote.lists,'list'),tasks:group(base.tasks,local.tasks,remote.tasks,'task')};
  session.check();
  // A newly added task must not be orphaned by deleting its formerly empty list elsewhere.
  const have=new Set(result.lists.map(l=>l.id));
  const all=by([...base.lists,...remote.lists,...local.lists]);
  function restore(tasks,parent){
   return tasks.map(t=>{
    const list=parent||t.list;
    if(!have.has(list)&&all.has(list)){result.lists.push(all.get(list));have.add(list)}
    return {...t,list,steps:restore(t.steps,list)}
   })
  }
  result.tasks=restore(result.tasks,null);
  validate(result);return result
 }

 function validate(s){
  const lists=new Set(),seen=new Set();
  const check=id=>{if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(id))throw Error('format')};
  if(!Array.isArray(s.lists)||!s.lists.length)throw Error('format');
  for(const l of s.lists){check(l.id);if(lists.has(l.id)||!l.name||typeof l.name!=='string'||(l.color&&!/^#[a-fA-F0-9]{3,8}$/.test(l.color))||(l.ico&&!/^[a-zA-Z0-9_-]+$/.test(l.ico)))throw Error('format');lists.add(l.id)}
  function walk(arr,level,parent){
   if(level>=80||!Array.isArray(arr))throw Error('format');
   for(const t of arr){
    check(t.id);if(seen.has(t.id)||!lists.has(t.list)||parent&&parent.list!==t.list||typeof t.title!=='string'||!t.title.trim()||typeof t.notes!=='string')throw Error('format');
    seen.add(t.id);walk(t.steps,level+1,t)
   }
  }
  walk(s.tasks,0,null)
 }
 function project(s){
  const rows=JSON.parse(JSON.stringify({lists:s.lists,tasks:s.tasks}));
  const walk=items=>{for(const t of items){
   for(const k of Object.keys(t))if(!['id','list','title','notes','created','completed','day','due','scheduled','star','done','agent','repeat','rule','reminder','reminderDate','notToday','steps','next','previous','updated','offset'].includes(k))delete t[k];
   walk(t.steps)
  }};walk(rows.tasks);return rows
 }
 function retain(src,s){
  const old=new Map();function index(rows){for(const t of rows){old.set(t.id,t);index(t.steps)}}index(src.tasks);
  const allowed=project(src);const fields=new Map();function mark(rows){for(const t of rows){fields.set(t.id,t);mark(t.steps)}}mark(allowed.tasks);
  function restore(rows){return rows.map(t=>{const extras={...old.get(t.id)};for(const k of Object.keys(fields.get(t.id)||{}))delete extras[k];return {...extras,...t,steps:restore(t.steps)}})}
  return {...src,lists:s.lists,tasks:restore(s.tasks)}
 }
 return {box,unlock,pair,shared,random,sha,merge,review,eq,project,retain,validate,b64,raw,hex}
})();

