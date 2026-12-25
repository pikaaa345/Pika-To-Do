/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path'),fs=require('node:fs'),cp=require('node:child_process');
const {Store,validateState}=require('../app/store.cjs');
const {dispatch}=require('../app/cli.cjs');
const D=require('../app/domain.js');
const {transform}=require('../tools/import-tasknotes.cjs');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'sj-test-'));
const fixture=()=>{
 const records=['root','child','grandchild','local'].map((id,i)=>({path:'Test/'+id+'.md',title:i<2?'相同标题':id,created:'2026-01-04',list:i===3?null:'列表',parent:i===1?'root':i===2?'child':null,markdown:'---\ntaskType: tasknotes\n---\n\n保留中文与换行🌿\n\n- 样例\n',meta:{id,taskType:'tasknotes',status:i===1?'done':'open',priority:i===1?'high':'normal',scheduled:i===2?D.today():'',msList:i===3?undefined:'列表'}}));
 for(const r of records)r.meta=JSON.parse(JSON.stringify(r.meta));
 records[0].meta.recurrence='DTSTART:20261201;FREQ=WEEKLY;INTERVAL=2;BYDAY=TH,FR';
 return {records,folders:['列表','空清单']}
};
test('import: exact source, empty list, same titles, deep children, backup and re-open',()=>{
 const snap=transform(fixture()),file=path.join(temp(),'test.sqlite'),db=new Store(file);
 assert.equal(db.importSnapshot(snap).exact,true);
 assert.throws(()=>db.importSnapshot(snap),/禁止覆盖/);
 const state=db.snapshot();assert.equal(state.lists.length,3);
 assert.equal(validateState(state).length,4);
 assert.equal(state.tasks.find(x=>x.id==='root').steps[0].steps[0].id,'grandchild');
 assert.equal(dispatch(db,'get',{id:'child'}).item.notes,'保留中文与换行🌿\n\n- 样例');
 assert.equal(dispatch(db,'today',{}).items[0].id,'grandchild');
 assert.equal(dispatch(db,'children',{id:'root',recursive:true}).total,2);
 assert.equal(dispatch(db,'search',{query:'相同标题'}).total,2);
 assert.equal(dispatch(db,'search',{query:'🌿'}).total,4);
 const backup=db.backup();db.close();
 for(const f of [backup,file]){const check=new Store(f,{readOnly:true});assert.ok(check.compare(snap).exact);check.close()}
});
test('import: bad parent, cycle, duplicate ID, altered original, implicit overwrite fail closed',()=>{
 for(const mutate of [x=>x[0].parent='bad',x=>x[0].parent='child',x=>x[1].meta.id=x[0].meta.id]){
   const b=fixture();mutate(b.records);assert.throws(()=>transform(b))
 }
 const s=transform(fixture()),db=new Store(path.join(temp(),'test.db'));
 s.originals[0].markdown+='changed';assert.throws(()=>db.importSnapshot(s),/原件/);
 assert.equal(db.revision(),0);
 db.mutate('add',{title:'existing'},0);
 assert.throws(()=>db.importSnapshot(transform(fixture())),/禁止覆盖/);
 assert.equal(db.snapshot().tasks[0].title,'existing');db.close()
});
test('offline CLI and UI concurrency, explicit writes only, single completion and conflict-safe undo',()=>{
 const f=path.join(temp(),'test.db'),ui=new Store(f),api=new Store(f);
 assert.throws(()=>dispatch(api,'add',{title:'unauthorized',revision:0},false,'cli'),/只读/);
 const x=dispatch(api,'add',{title:'今日',fields:{due:D.today(),star:true,agent:true},steps:['a','b'],revision:0},true,'cli');
 assert.equal(ui.revision(),1);
 assert.equal(dispatch(ui,'list',{view:'myday'}).total,1);
 assert.equal(dispatch(ui,'list',{view:'agent'}).total,1);
 assert.throws(()=>ui.mutate('complete',{id:x.id,done:true},0),/版本冲突/);
 assert.throws(()=>dispatch(api,'edit',{id:x.id,revision:1,fields:{due:'2026-02-30'}},true,'cli'),/日期/);
 const y=ui.mutate('complete',{id:x.id},1,'ui',true);
 assert.equal(y.data.tasks[0].done,true);assert.equal(y.data.tasks[0].steps[0].done,false);
 api.mutate('edit',{id:x.id,fields:{notes:'CLI 写入'}},2,'cli');
 assert.throws(()=>ui.restore(y.previous,2),/无法撤销/);
 assert.equal(ui.snapshot().tasks[0].notes,'CLI 写入');
 assert.throws(()=>dispatch(ui,'remove',{id:x.id},true,'cli'),/未知命令/);
 assert.throws(()=>dispatch(ui,'edit',{id:x.id,fields:{unknown:123},revision:3},true,'cli'),/未知参数/);
 assert.equal(ui.history(1)[0].actor,'cli');
 api.close();ui.close()
});
test('recurrence intervals and no duplicate on re-complete',()=>{
 const state={tasks:[],lists:[{id:'in'}]};
 const a=D.apply(state,'add',{title:'重复',fields:{due:'2024-01-31',repeat:'monthly'},steps:['a']});
 D.apply(state,'complete',{id:a.id});assert.equal(state.tasks[1].due,'2024-02-29');assert(!state.tasks[1].done);
 assert.notEqual(state.tasks[1].steps[0].id,state.tasks[0].steps[0].id);
 D.apply(state,'complete',{id:a.id,done:false});D.apply(state,'complete',{id:a.id});
 assert.equal(state.tasks.length,2);
 assert.equal(D.nextDate('2026-12-24','custom','FREQ=WEEKLY;INTERVAL=2;BYDAY=TH,FR'),'2026-12-25');
 assert.equal(D.nextDate('2026-12-25','custom','FREQ=WEEKLY;INTERVAL=2;BYDAY=TH,FR'),'2027-01-07');
 assert.equal(D.nextDate('2026-12-25','weekdays'),'2026-12-28');
 assert.equal(D.nextDate('2026-11-30','custom','FREQ=MONTHLY;INTERVAL=2'),'2027-01-30')
});
test('clis: no network, write refused by default, MCP stdio reads, updates and preserves Unicode',()=>{
 const root=temp(),db=new Store(path.join(root,'tasks.sqlite3'));db.close();
 const cli=path.resolve(__dirname,'../app/cli.cjs');
 function run(args,input,success=true){
  const r=cp.spawnSync(process.execPath,[cli,...args],{env:{...process.env,SONGJIAN_DATA_DIR:root},input,encoding:'utf8',timeout:5000});
  assert.equal(r.status===0,success);return r.stdout.trim().split('\n').map(x=>JSON.parse(x))
 }
 const hello={jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}}};
 const list={jsonrpc:'2.0',id:2,method:'tools/list'};
 const add={jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'task_add',arguments:{title:'🎯 中文🌲',revision:0,steps:['步骤']}}};
 const ask=[hello,{jsonrpc:'2.0',method:'notifications/initialized'},list,add].map(x=>JSON.stringify(x)).join('\n')+'\n';
 let [g,l,t]=run(['mcp'],ask);
 assert.equal(g.result.protocolVersion,'2025-11-25');
 assert(l.result.tools.every(x=>x.annotations.readOnlyHint));
 assert.equal(t.result.isError,true);
 assert.equal(run(['add','-'],JSON.stringify(add.params.arguments),false)[0].ok,false);
 [g,l,t]=run(['--write','mcp'],ask);
 assert(l.result.tools.some(x=>x.name==='task_edit'));
 const id=t.result.structuredContent.id;
 assert.equal(run(['get',JSON.stringify({id})])[0].item.title,'🎯 中文🌲');
 assert.equal(run(['children','-'],JSON.stringify({id}))[0].total,1);
 assert.equal(run(['--doctor'])[0].tasks,1)
});
test('restrict renderer and prevent accidental dual writing',()=>{
 const ui=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
 assert.match(ui,/connect-src 'none'/);assert.doesNotMatch(ui,/https?:\/\//);
 for(const name of ['main.cjs','ui.js','store.cjs','preload.cjs','cli.cjs']){
  const data=fs.readFileSync(path.join(__dirname,'../app',name),'utf8');
  assert.doesNotMatch(data,/Microsoft\.Todos|obsidian\.com|manage_kb\.py|child_process|fetch\(/i)
 }
});

test('first copy checks data and never replaces existing file',()=>{
 const {createVerified}=require('../tools/import-tasknotes.cjs'),folder=temp(),f=path.join(folder,'tasks.sqlite3');
 const snap=transform(fixture());createVerified(f,snap);
 const h=fs.readFileSync(f);assert.throws(()=>createVerified(f,snap),/禁止覆盖/);
 assert.deepEqual(fs.readFileSync(f),h);
 const c=new Store(f,{readOnly:true});assert(c.compare(snap).exact);c.close()
})
