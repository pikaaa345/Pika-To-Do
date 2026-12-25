/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {_electron}=require('playwright-core'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict');
const {Store,hash}=require('../app/store.cjs'),D=require('../app/domain.js');
const exe=path.resolve(process.argv[2]),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pika-order-'));
const env={...process.env,SONGJIAN_DATA_DIR:dir};delete env.ELECTRON_RUN_AS_NODE;
const db=new Store(path.join(dir,'tasks.sqlite3')),s=db.snapshot();
for(const id of ['a','b','c'])s.lists.push({id,name:id,ico:'list',color:'#477'});
for(const name of ['A','B','C'])s.tasks.push({...D.newTask('a',name),notes:'keep'});
db.tx(()=>db.write(s,'seed','test',null,0),true);db.close();
assert.throws(()=>D.apply(s,'reorderList',{id:'in',after:'b'}));
let app,p;
const nav=id=>'.navitem[data-id="'+id+'"]',row=t=>'.task:has-text("'+t+'")';
async function start(){
 app=await _electron.launch({executablePath:exe,env,timeout:20000});
 p=await app.firstWindow();p.setDefaultTimeout(4000);await p.click(nav('a'))
}
async function drag(a,b,after,mark=true){
 await p.bringToFront();await p.waitForTimeout(500);
 const src=await p.locator(a).boundingBox(),dst=await p.locator(b).boundingBox(),m=p.mouse;
 const x=dst.x+dst.width/2,y=dst.y+dst.height*(after?.8:.2);
 await m.move(src.x+src.width/2,src.y+src.height/2);await m.down();
 try{
  await m.move(x,y,{steps:14});for(let attempt=0;attempt<15;attempt++){
   await m.move(x+1+attempt%2,y);await p.waitForTimeout(100);
   if(b.startsWith('.navitem')&&a.startsWith('.task')){if(await p.locator(b).evaluate(el=>el.classList.contains('drag-over')))break;continue}
   if(!mark||await p.locator(b).evaluate((el,cl)=>el.classList.contains(cl),after?'insert-after':'insert-before'))break
  }
  if(b.startsWith('.navitem')&&a.startsWith('.task'))assert(await p.locator(b).evaluate(el=>el.classList.contains('drag-over')));
  if(mark)assert.equal(await p.locator(b).evaluate((el,cl)=>el.classList.contains(cl)&&getComputedStyle(el,'::after').height==='3px',after?'insert-after':'insert-before'),true,a+' -> '+b)
 }finally{await m.up()}
 await p.waitForTimeout(180);
}
async function check(l,t){
 assert.equal(await p.locator('.navitem[draggable=true]').evaluateAll(es=>es.map(x=>x.dataset.id).join('')),l);
 assert.equal((await p.locator('.task-title').allTextContents()).join(''),t)
}
async function sort(id){await p.click('#header [data-act=sort]');await p.click('[data-act=set-sort][data-id='+id+']')}
(async()=>{
 await start();await check('abc','ABC');
 assert.equal(await p.locator(nav('day')).evaluate(e=>e.draggable),false);
 await drag(nav('a'),nav('c'),true);await check('bca','ABC');
 await drag(nav('c'),nav('b'),false);await check('cba','ABC');
 await drag(row('A'),row('B'),true);await check('cba','BAC');
 await drag(row('B'),row('C'),true);await check('cba','ACB');
 await drag(row('C'),row('A'),false);await check('cba','CAB');
 await sort('alpha');await check('cba','ABC');await drag(row('A'),row('B'),true,false);
 await sort('manual');await check('cba','CAB');
 await app.close();await start();await check('cba','CAB');
 await drag(row('B'),nav('b'),false,false);await check('cba','CA');await p.click(nav('b'));await check('cba','B');
 await app.close();app=null;
 const saved=new Store(path.join(dir,'tasks.sqlite3'));assert(saved.snapshot().tasks.every(t=>t.notes==='keep'));saved.close();
 console.log(JSON.stringify({status:'passed',manifest:hash(fs.readFileSync(path.join(path.dirname(exe),'release.json'))),lists:'cba',tasks:'CAB',automaticProtected:true,crossList:true,restart:true,marker:true}))
})().catch(e=>{fs.writeFileSync("drag-error.log",String(e.stack));console.error(e);process.exitCode=1}).finally(async()=>{if(app)await app.close()});

