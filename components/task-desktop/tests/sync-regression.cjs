/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),vm=require('vm'),cr=require('crypto'),ok=require('assert/strict'),sleep=require('timers/promises').setTimeout
const win=path.resolve(__dirname,'../app'), android=path.resolve(__dirname,'../../pika-android')
const candidates=fs.readdirSync(android).filter(v=>/^\d+\.\d+\.\d+$/.test(v)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
ok(candidates.length,'Missing Android source')
const mob=path.join(android,candidates[0],'v2/assets')
for(const n of ['protocol.js','engine.js','resolution.js','file-sync.js','look-sync.js']){
 const read=d=>fs.readFileSync(path.join(d,n),'utf8').replaceAll('\r\n','\n')
 ok(read(win)===read(mob),'Android and Windows differ in '+n)
}
const serviceFile=path.resolve(__dirname,'../../pika-sync/server/service.py')
const D=require(win+'/domain.js'),tx=require(win+'/transport.cjs').request,copy=structuredClone
const seed=()=>({lists:[{id:'in',name:'任务',ico:'home',color:'#3775ba'}],tasks:[],revision:0})
const row=id=>({...D.newTask('in',id),id})
const hash=x=>cr.createHash('sha256').update(x).digest('hex')
let where='init',counts={}
function client(dir,request){
 const a={s:seed(),request,edit(fn){fn(a.s.tasks);a.s.revision++},go(choice){return a.P.sync(a.c,choice)}}
 const io={mobile:dir===mob,request:(e,p)=>a.request(e,p),snapshot:()=>copy(a.s),safe:v=>v===a.s.revision,replace:async(v,out)=>{ok.equal(a.s.revision,v);a.s={...out,revision:v+1}},save:async c=>{if(a.full)throw Error('full');a.disk=copy(c)}}
 a.io=io;const ctx=vm.createContext({window:{songjian:{files:async()=>({ok:true,files:a.attached?[{}]:[]})}},SyncIO:io,crypto:cr.webcrypto,TextEncoder,TextDecoder,atob,btoa,Uint8Array,structuredClone,setTimeout:process.argv.includes("fast")?fn=>setImmediate(fn):setTimeout,clearTimeout,PikaPrivate:{model:()=>'QA'}})
 for(const f of ['engine.js','protocol.js'])vm.runInContext(fs.readFileSync(dir+'/'+f,'utf8'),ctx,{filename:f})
 a.ctx=ctx;vm.runInContext(fs.readFileSync(dir+'/file-sync.js','utf8'),ctx);a.E=ctx.PikaEngine;a.P=ctx.PikaProtocol;return a
}
function same(a,b){ok(a.E.eq(a.E.project(a.s),b.E.project(b.s)),'diverged');ok.equal(a.c.rev,b.c.rev)}
function server(){
 const db={rev:0,puts:0,races:0}
 db.io=async(e,p)=>{
 if(p.op==='get')return {rev:db.rev,cipher:p.since===db.rev?undefined:db.cipher}
 if(p.op==='put'){if(p.base!==db.rev){db.races++;return {error:'stale'}}db.cipher=p.cipher;db.puts++;db.rev++}
 return {rev:db.rev}}
 return db
}
async function cfg(a){let key=a.E.random();return {host:'127.0.0.1',port:42222,pin:'0'.repeat(64),auth:a.E.random(),key,space:await a.E.sha(key),rev:0,owner:true,auto:true,pending:false}}
async function fault(){
 let db=server(),a=client(win,db.io),b=client(mob,db.io)
 a.c=await cfg(a);b.c=copy(a.c)
 a.edit(t=>t.push(row('main')));await a.go();await b.go()
 b.edit(t=>t[0].notes='remote');await b.go()
 for(const [name,r] of Object.entries({rollback:{rev:0},missing:{rev:db.rev},empty:{rev:db.rev,cipher:''},bad:{rev:db.rev,cipher:'broken'},invalidrev:{rev:2.2},replayed:{rev:db.rev+1,cipher:db.cipher}})){
 const t=client(win,async()=>r);t.s=copy(a.s);t.c=copy(a.c)
 let passed=false;try{await t.go()}catch{passed=t.c.rev===1&&!t.disk&&t.s.tasks[0].notes===''}
 counts[name]=passed?'blocked':'FAIL';ok(passed,name)
 }
 a.request=db.io;await a.go();same(a,b)
 for(const choice of ['desktop','mobile']){
 const db=server(),x=client(choice==='desktop'?win:mob,db.io),y=client(choice==='desktop'?mob:win,db.io)
 x.c=await cfg(x);y.c=copy(x.c)
 x.edit(t=>t.push({...row('period'),repeat:'daily',due:'2027-01-01',steps:[row('step')]}))
 await x.go();await y.go()
 for(const q of [x,y])q.edit(()=>D.apply(q.s,'complete',{id:'period'}))
 await x.go();await y.go();await x.go();same(x,y)
 counts['next_'+choice]=y.s.tasks.filter(t=>t.previous==='period').length
 {ok.equal(counts['next_'+choice],1);ok.equal(y.s.tasks[0].next,y.s.tasks[1].id);ok(db.puts===2||db.puts===3);const committed=db.puts;await y.go();await x.go();ok.equal(db.puts,committed)}
 }
 let n=0
 const ctx=vm.createContext({window:{songjian:{private:async()=>++n===1?{error:'offline'}:{rev:1}}},crypto:cr.webcrypto,TextEncoder,TextDecoder,atob,btoa,Uint8Array,setTimeout,clearTimeout})
 for(const f of ['engine.js','protocol.js','io.js'])vm.runInContext(fs.readFileSync(win+'/'+f,'utf8'),ctx)
 try{await ctx.PikaProtocol.send(a.c,'get')}catch(e){ok.equal(e.message,'offline')}
 counts.desktopReadAttempts=n;ok.equal(n,2)
 for(const mode of ['edited','attachment','background']){
 const db=server(),x=client(win,db.io),y=client(mob,db.io);x.c=await cfg(x);y.c=copy(x.c)
 x.edit(t=>t.push({...row('parent'),repeat:'daily',due:'2027-05-01',reminder:'08:00',reminderDate:'2027-05-01'}))
 await x.go();await y.go()
 for(const q of [x,y])q.edit(()=>D.apply(q.s,'complete',{id:'parent'}))
 if(mode==='edited')y.edit(t=>t[1].notes='keep')
 if(mode==='attachment')y.attached=true
 if(mode==='background')y.io.background=true
 await x.go();const old=copy(y.s)
 await ok.rejects(y.go(),mode==='background'?/busy/:/conflict/);ok(y.E.eq(old,y.s));ok.equal(db.puts,2)
 if(mode!=='background'){
  let review
  try{await y.go()}catch(e){review=e.review}
  ok(review?.items[0]?.occurrences)
  const value=mode==='attachment'?'remote':'local'
  const active=review.items[0][value].next
  const ids=y.s.tasks[1].id
  await y.go({stamp:review.stamp,decisions:review.items.map(item=>({item,value}))})
  await x.go();same(x,y)
  ok.equal(y.s.tasks.length,3)
  ok.equal(y.s.tasks.filter(t=>t.previous==='parent').length,1)
  ok.equal(y.s.tasks.find(t=>t.previous==='parent').id,active)
  const detached=y.s.tasks.find(t=>t.id!=='parent'&&t.id!==active)
  ok(!detached.repeat&&!detached.reminder&&!detached.previous)
  if(mode==='attachment')ok.equal(detached.id,ids)
  else ok.equal(y.s.tasks.find(t=>t.id===active).notes,'keep')
 }else{
  y.io.background=false;await y.go();same(x,y)
 }
 counts[mode]='preserved'
 }

 console.log('fault',counts)
}
async function stress(){
 const db=server(),clients=[client(win,db.io),client(mob,db.io),client(win,db.io)],a=clients[0],c=await cfg(a)
 a.edit(t=>t.push(row('A'),row('B'),row('C')))
 for(const x of clients){x.c=copy(c);await x.go()}
 const expected=['','',''];let edits=0,loss=0,offline=0
 for(let n=1;n<=350;n++){
 where='cycle '+n
 for(const [i,x] of clients.entries()){
 x.edit(t=>{t[i].notes=expected[i]='独立修改🌙'+n+'-'+i});edits++
 let drop=(n+i)%7===0
 x.request=async(e,p)=>{if(p.op==='get'&&(n+2*i)%11===0){offline++;return {error:'offline'}}
 const r=await db.io(e,p);if(p.op==='put'&&drop&&!r.error){loss++;return {error:'offline'}}return r}
 }
 const result=await Promise.allSettled(clients.map(x=>x.go()))
 for(const r of result)if(r.status==='rejected')ok(['offline','stale'].includes(r.reason.message),r.reason.message)
 for(const x of clients)x.request=db.io
 for(let j=0;j<2;j++)for(const x of clients)await x.go()
 for(const x of clients){same(a,x);ok.deepEqual(Array.from(x.s.tasks,t=>t.notes),expected)}
 ok.equal(db.puts,1+edits)
 }
 ok(loss>0&&offline>0&&db.races>0);console.log('stress',{edits,loss,offline,races:db.races,puts:db.puts})
}
async function tls(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'PikaSyncQA-')),service=serviceFile,port=cr.randomInt(40000,48000),env={...process.env,PIKA_ROOT:root,PIKA_BIND:'127.0.0.1',PIKA_PORT:String(port)}
 let proc
 const stop=async()=>{if(proc&&proc.exitCode===null){let p=require('events').once(proc,'exit');proc.kill();await p}}
 try{
 cp.execFileSync('openssl',['req',...(fs.existsSync('C:/Program Files/Git/usr/ssl/openssl.cnf')?['-config','C:/Program Files/Git/usr/ssl/openssl.cnf']:[]),'-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1','-keyout',root+'/tls.key','-out',root+'/tls.pem'],{stdio:'pipe'})
 let writes=0;const io=(e,p)=>{if(p.op==='put')writes++;return tx(e,p)}
 const a=client(win,io),b=client(mob,io);a.c=await cfg(a);a.c.port=port;a.c.pin=hash(new cr.X509Certificate(fs.readFileSync(root+'/tls.pem')).raw)
 cp.execFileSync('python',['-B',service,'init'],{input:hash(a.c.auth),env,stdio:'pipe'})
 async function start(){proc=cp.spawn('python',['-B',service],{env,windowsHide:true,stdio:'ignore'});await sleep(750);ok.equal(proc.exitCode,null);ok(!(await tx(a.c,{op:'health'})).error)}
 await start();where='pin';ok.equal((await tx({...a.c,pin:'0'.repeat(64)},{op:'health'})).error,'pin')
 where='pair';const offer=await a.P.invite(a.c),join=await b.P.join(offer.code);ok.equal(await a.P.check(a.c,offer),join.verify);await a.P.grant(a.c,offer);b.c={...await b.P.collect(join),pending:false,auto:true}
 a.edit(t=>t.push({...row('main'),steps:[row('s1'),row('s2')]}));await a.go();await b.go();same(a,b)
 where='restart';await stop();a.edit(t=>t[0].notes='saved offline');await ok.rejects(a.go(),/offline/);await start()
 where='lost';a.request=async(e,p)=>{const r=await io(e,p);return p.op==='put'?{error:'offline'}:r};await a.go();a.request=io;ok.equal(writes,2);await b.go();same(a,b)
 where='race';a.edit(t=>t[0].steps.reverse());b.edit(t=>t[0].steps[0].notes='hello');const jobs=await Promise.allSettled([a.go(),b.go()]);for(const j of jobs)if(j.status==='rejected')ok.equal(j.reason.message,'stale')
 for(const x of [a,b,a])await x.go();same(a,b);ok.equal(a.s.tasks[0].steps[1].notes,'hello')
 where='conflict';a.edit(t=>t[0].notes='pc');b.edit(t=>t[0].notes='phone');await a.go();await ok.rejects(b.go(),/conflict/);ok.equal(b.s.tasks[0].notes,'phone');await b.go('local');await a.go();same(a,b);ok.equal(a.s.tasks[0].notes,'phone')
 where='local write failure';a.edit(t=>t[0].star=true);a.full=true;await ok.rejects(a.go(),/full/);a.full=false;a.c=copy(a.disk);let before=writes;await a.go();ok.equal(writes,before);await b.go();same(a,b)
 where='edit in flight';a.edit(t=>t[0].notes='first');a.request=async(e,p)=>{let r=await io(e,p);if(p.op==='put')a.edit(t=>t[0].title='second');return r};await ok.rejects(a.go(),/busy/);a.request=io;await a.go();await b.go();same(a,b);ok.equal(b.s.tasks[0].title,'second')
 where='attachment interrupted';await sleep(600)
 const data=cr.randomBytes(1200123),meta={name:'fake.bin',fid:'test',sha256:hash(data)}
 a.ctx.host={files:async()=>({ok:true,file:{body:data}})}
 b.ctx.data={revision:b.s.revision};let attached=[]
 b.ctx.host={files:async p=>{attached.push(hash(p.files[0].bytes));return {ok:true,revision:99}},revision:()=>1}
 const previous=a.c.rev;let part=0
 a.request=async(e,p)=>p.op==='put-blob'&&++part===2?{error:'offline'}:io(e,p)
 await ok.rejects(a.ctx.PikaFileSync.push(a.c,'main',meta),/offline/);ok.equal(previous,a.c.rev);ok.equal(await b.P.changed(b.c),false)
 a.request=io;await a.ctx.PikaFileSync.push(a.c,'main',meta);await b.go()
 ok.equal(b.c.base.files.length,1)
 where='bad download';const file=b.c.base.files[0];ok.equal(file.chunks.length,3)
 b.request=async(e,p)=>p.op==='get-blob'?{cipher:'truncated'}:io(e,p)
 await ok.rejects(b.ctx.PikaFileSync.pull(b.c,'main',file),/format/);ok.equal(attached.length,0)
 b.request=io;await b.ctx.PikaFileSync.pull(b.c,'main',file);ok.deepEqual(attached,[meta.sha256])
 console.log('attachment PASS',data.length)
 where='failure codes'
 for(const code of ['denied','quota','pin','offline']){
 const oldrev=b.c.rev;b.edit(t=>t[0].notes=code)
 b.request=async(e,p)=>p.op==='put'?{error:code}:io(e,p)
 await ok.rejects(b.go(),new RegExp(code));ok.equal(b.c.rev,oldrev);ok.equal(b.s.tasks[0].notes,code)
 b.request=io;await b.go();await a.go();same(a,b);ok.equal(a.s.tasks[0].notes,code)
 }
 console.log('recovery PASS')

 where='large';const note=cr.randomBytes(600000).toString('base64');b.edit(t=>t.push({...row('big'),notes:note}));await b.go();await a.go();same(a,b);ok.equal(hash(a.s.tasks[1].notes),hash(note))
 where='idle';before=writes;for(let i=0;i<10;i++){ok.equal(await a.P.changed(a.c),false);await b.go();await sleep(230)}ok.equal(before,writes)
 console.log('tls PASS',{writes,rev:b.c.rev,bytes:note.length})
 }finally{await stop();fs.rmSync(root,{recursive:true,force:true})}
}
;(async()=>{for(const k of process.argv.slice(2))if(k!=='fast'){where=k;await ({fault,stress,tls})[k]()}})().catch(e=>{console.error(where,String(e.message).slice(0,100),e.stack.split('\n').filter(l=>l.includes('sync-regression.cjs')).slice(0,3));process.exitCode=1})



