/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.argv[2]||path.join(__dirname,'../app');
const mod=n=>require(path.resolve(base,n));
mod('engine.js');mod('protocol.js');
globalThis.PikaLang=mod('language.js');PikaLang.select('en-US');
const e=PikaEngine, clone=structuredClone;
const task=(id,title=id)=>({id,title,list:'in',notes:'',steps:[],done:false,day:'',reminder:'',reminderDate:'',repeat:'',agent:false,star:false});
const snapshot=()=>({tasks:[{...task('a'),steps:[task('d'),task('e'),task('f')]},task('b'),task('c')],lists:[{id:'in',name:'任务'}]});
let count=0;const pass=msg=>{count++;console.log('ok',count,msg)};
function capture(fn){
 try{fn()}catch(x){assert.equal(x.message,'conflict');assert(x.review);assert(!JSON.stringify(x).includes('private'));return x.review}
 throw Error('should have paused')
}
function answer(review,fn){
 return {stamp:review.stamp,decisions:[...review.decisions,...review.items.map((item,i)=>({item,value:fn(item,i)}))]}
}
(async()=>{
 let b=snapshot(),l=clone(b),r=clone(b);
 l.tasks[0].title='first';r.tasks[0].notes='added';
 const title=e.merge(b,l,r).tasks[0];assert.equal(title.notes,'added');assert.equal(title.title,'first');
 assert.deepEqual(e.merge(b,l,r),e.merge(b,r,l));pass('different fields merge');
 l.tasks[0].steps.reverse();r.tasks[0].steps[1].title='edit';
 assert.deepEqual(e.merge(b,l,r).tasks[0].steps.map(x=>x.title),['f','edit','d']);pass('step sort + edit');
 l.tasks[0].notes='private local';r.tasks[0].notes='private remote';
 l.tasks[1].due='2030-03-01';r.tasks[1].due='2030-04-01';
 let rev=capture(()=>e.merge(b,l,r));assert.equal(rev.items.length,2);
 const ok=answer(rev,(x,i)=>i===0?'both':'remote');
 const v=e.merge(b,l,r,ok);
 assert.equal(v.tasks.length,4);assert.equal(v.tasks[0].notes,'private local');assert.equal(v.tasks[1].notes,'private remote');assert(!v.tasks[1].reminder);assert.equal(v.tasks[2].due,'2030-04-01');pass('two decisions with preserved copy');
 r.tasks[0].notes+=' new';assert.equal(capture(()=>e.merge(b,l,r,ok)).items.length,1);pass('changed conflict never uses stale selection');
 b=snapshot();l=clone(b);r=clone(b);l.tasks.shift();r.tasks[0].steps[1].notes='edit anywhere';
 rev=capture(()=>e.merge(b,l,r));
 assert.equal(e.merge(b,l,r,answer(rev,()=> 'remote')).tasks[0].steps[1].notes,'edit anywhere');pass('deletion versus child change');
 b=snapshot();l=clone(b);r=clone(b);l.tasks[0].steps.reverse();r.tasks[0].steps.push(r.tasks[0].steps.shift());
 rev=capture(()=>e.merge(b,l,r));assert.equal(rev.items[0].field,'order');assert.deepEqual(e.merge(b,l,r,answer(rev,()=> 'remote')).tasks[0].steps,r.tasks[0].steps);pass('concurrent step reorder');
 b=snapshot();b.lists.push({id:'out',name:'Other'});l=clone(b);r=clone(b);l.lists.pop();r.tasks.push({...task('x'),list:'out'});
 assert(e.merge(b,l,r).lists.some(t=>t.id==='out'));pass('new task protects list from deletion');
 b=snapshot();l=clone(b);r=clone(b);l.tasks[0].reminderDate='2030-04-01';r.tasks[0].reminder='08:20';rev=capture(()=>e.merge(b,l,r));assert.equal(rev.items[0].field,'reminder');pass('linked reminder fields');
 b=snapshot();l=clone(b);r=clone(b);l.tasks[0].steps.push(task('y'));r.tasks[0].steps.push(task('x'));
 const merged=e.merge(b,l,r);assert.equal(merged.tasks[0].steps.length,5);assert.deepEqual(e.merge(merged,clone(merged),clone(merged)),merged);pass('two offline additions and convergence');
 let active=snapshot(),state={...active,revision:1},remote=clone(active),revno=1,puts=0,mode='normal',countGet=0;
 const key=e.random(),cfg={key,space:await e.sha(key),auth:e.random(),host:'127.0.0.1',port:443,pin:e.random(),base:clone(active),rev:1};
 globalThis.SyncIO={snapshot:()=>clone(state),safe:v=>v===state.revision,replace:async(v,out)=>{assert.equal(v,state.revision);state={...out,revision:v+1}},save:async()=>{},request:async(_,q)=>{
  if(q.op==='get'){
   countGet++;if(mode==='lost'){mode='normal';return {error:'offline'}}
   if(mode==='pin')return {error:'pin'};
   if(mode==='edit'){state.revision++;mode='normal'}
   return {rev:revno,cipher:q.since===revno?null:await e.box(key,cfg.space+'/tasks/'+revno,remote)}
  }
  if(q.op==='put'){
   if(mode==='cas')return {error:'stale'};
   if(q.base!==revno)throw Error('bad base');
   puts++;revno++;remote=await e.unlock(key,cfg.space+'/tasks/'+revno,q.cipher);
   if(mode==='lost-put'){const saved=SyncIO.request;SyncIO.request=async(c,r)=>{
    if(r.op==='get'){SyncIO.request=saved;return {rev:revno,cipher:q.cipher}}
    return saved(c,r)
   };return {error:'offline'}}
   return {rev:revno}
  }
  return {}
 }};
 const P=PikaProtocol;
 assert.equal(await P.changed(cfg),false);assert.equal(puts,0);pass('unchanged lightweight check');
 state.tasks[0].notes='client';remote.tasks[0].notes='cloud';revno++;
 const conflict=async ans=>{try{await P.sync(cfg,ans)}catch(err){assert.equal(err.message,'conflict');return err.review}throw Error('missing conflict')};
 const first=await conflict();revno++;remote.tasks[0].notes='latest';
 const newer=await conflict(answer(first,()=> 'local'));assert(newer.stale);assert.equal(puts,0);pass('decisions bound to server revision');
 await P.sync(cfg,answer(newer,()=> 'both'));assert.equal(puts,1);assert.equal(state.tasks[1].notes,'latest');
 await P.sync(cfg);assert.equal(puts,1);pass('copy and repeat sync no duplicate');
 state.tasks[0].day='2030-03-04';mode='edit';
 await assert.rejects(P.sync(cfg),/busy/);assert.equal(puts,1);pass('in-flight local revision change refused');
 mode='cas';await assert.rejects(P.sync(cfg),/stale/);assert.equal(puts,1);pass('competing cloud update refused');
 mode='pin';const hits=countGet;await assert.rejects(P.sync(cfg),/pin/);assert.equal(countGet-hits,1);pass('no retry on a certificate mismatch');
 mode='lost';const gets=countGet;await P.send(cfg,'get',{since:cfg.rev});assert.equal(countGet-gets,2);pass('retry only a transient read');
 mode='lost-put';const beforeLost=puts;await P.sync(cfg);assert.equal(puts,beforeLost+1);assert.equal(cfg.rev,revno);pass('lost write acknowledgement reconciled by exact ciphertext without replay');
 const inbox=clone(snapshot()),other=clone(snapshot());
 inbox.lists[0].color='#3276be';other.lists[0].color='#3775ba';
 const unchanged=JSON.stringify(inbox);
 const serverBox=await e.box(key,cfg.space+'/tasks/1',other);
 let replaced=null;globalThis.SyncIO={snapshot:()=>({...inbox,revision:0}),safe:()=>true,save:async()=>{},replace:async(v,f)=>{replaced=f},request:async(_,p)=>p.op==='get'?{rev:1,cipher:serverBox}:{}};
 const fresh={...cfg,rev:0,base:null};await P.sync(fresh);
 assert(replaced&&replaced.lists[0].color==='#3775ba'&&e.eq(replaced.lists,fresh.base.lists));
 assert.equal(JSON.stringify(inbox),unchanged);pass('inbox defaults reconcile without mutating comparison baseline');
 console.log('PASS',count)
})().catch(e=>{console.error(e.stack.slice(0,365));process.exitCode=1})

