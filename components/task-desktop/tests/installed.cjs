/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),cp=require('node:child_process'),rl=require('node:readline');
const root=path.resolve(process.argv[2]),cli=path.join(root,'PikaCLI.exe');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'sj-interface-'));
const env={...process.env,SONGJIAN_DATA_DIR:temp};
const {Store,hash}=require('../app/store.cjs');
const db=new Store(path.join(temp,'tasks.sqlite3'));db.close();
function run(args,expected=0,input){
 const r=cp.spawnSync(cli,args,{encoding:'utf8',env,input,timeout:20000,windowsHide:true});
 assert.equal(r.status,expected,(r.error?.message||'')+r.stderr?.slice(0,100));
 return JSON.parse(r.stdout)
}
const v=run(['--version']);
assert.equal(v.version,'0.2.16');
assert.equal(run(['--doctor']).tasks,0);
assert.equal(run(['add','-'],1,JSON.stringify({title:'不可写',revision:0})).ok,false);
const row=run(['--write','add',JSON.stringify({revision:0,title:'中文 α 与 "双引号" 🗓',steps:['步骤 1'],fields:{day:require('../app/domain.js').today()}})]);
assert.equal(run(['today']).items[0].title,'中文 α 与 "双引号" 🗓');
assert.equal(run(['children',JSON.stringify({id:row.id})]).total,1);
async function protocol(write){
 const child=cp.spawn(cli,write?['--write','mcp']:['mcp'],{env,stdio:'pipe',windowsHide:true});
 const lines=rl.createInterface({input:child.stdout,crlfDelay:Infinity})[Symbol.asyncIterator]();
 const timeout=setTimeout(()=>child.kill(),20000);
 try{
  let seq=0;
  async function send(method,params={}){
   child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:++seq,method,params})+'\n');
   const msg=await lines.next();
   assert(!msg.done,'MCP closed prematurely');const x=JSON.parse(msg.value);assert.equal(x.id,seq);return x.result
  }
  assert.equal((await send('initialize',{protocolVersion:'2025-11-25',clientInfo:{name:'local-check',version:'1.0'},capabilities:{}})).serverInfo.name,'songjian-local');
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
  const tools=(await send('tools/list')).tools;assert.equal(tools.some(t=>t.name==='task_edit'),write);
  const state=(await send('tools/call',{name:'task_get',arguments:{id:row.id}})).structuredContent;
  assert.equal(state.item.title,'中文 α 与 "双引号" 🗓');
  const reply=await send('tools/call',{name:'task_complete',arguments:{id:row.id,revision:state.revision,done:true}});
  if(!write)assert.equal(reply.isError,true);else assert.equal(reply.structuredContent.id,row.id);
  const end=new Promise((resolve,reject)=>child.once('exit',code=>code===0?resolve():reject(Error('MCP exit '+code))));
  child.stdin.end();await end;
  return tools.length
 }finally{clearTimeout(timeout);if(child.exitCode===null)child.kill()}
}
(async()=>{
 const readOnlyTools=await protocol(false),writeTools=await protocol(true);
 const final=run(['get',JSON.stringify({id:row.id})]);assert(final.item.done);assert(!final.item.children[0].done);
 assert.equal(run(['--write','edit',JSON.stringify({id:row.id,revision:0,fields:{title:'stale'}})],1).ok,false);
 console.log(JSON.stringify({artifact:hash(fs.readFileSync(cli)),status:'passed',readOnlyTools,writeTools,unicode:true,revisionConflict:true,childUnaffected:true}))
})().catch(e=>{console.error(e);process.exitCode=1})
