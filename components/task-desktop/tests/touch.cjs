/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {_electron}=require('playwright-core'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {Store}=require('../app/store.cjs'),D=require('../app/domain.js');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pika-gesture-')),env={...process.env,SONGJIAN_DATA_DIR:dir};delete env.ELECTRON_RUN_AS_NODE;
const file=path.join(dir,'tasks.sqlite3'),db=new Store(file),s=db.snapshot();
for(const title of ['Alpha','Bravo','Charlie',...Array.from({length:30},(_,i)=>'Row'+i)])s.tasks.push({...D.newTask('in',title),day:D.today()});
db.tx(()=>db.write(s,'seed','fixture',null,0),true);db.close();
(async()=>{
 const app=await _electron.launch({executablePath:path.resolve(process.argv[2]),env});
 try{
 const p=await app.firstWindow(),cdp=await p.context().newCDPSession(p);
 await p.waitForSelector('.task');await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true});
 const box=async i=>p.locator('.task').nth(i).boundingBox(),pause=n=>p.waitForTimeout(n);
 const event=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
 const titles=async()=> (await p.locator('.task-title').allTextContents()).slice(0,3).join(',');
 const hold=async i=>{const r=await box(i);await event('Start',r.x+150,r.y+22);await pause(610);
 assert.equal(await p.locator('.task.order-hold').count(),1);assert.equal(await p.locator('#task-menu').isVisible(),false)};
 const drag=async(i,j,before=false,cancel=false)=>{
  await hold(i);const r=await box(j);
  await event('Move',r.x+150,r.y+r.height*(before?.23:.78));await pause(100);
  assert.equal(await p.locator('.order-ghost').count(),1);
  assert.equal(await p.locator('.order-line').isVisible(),true);
  await event(cancel?'Cancel':'End');await pause(260);
  assert.equal(await p.locator('.order-ghost,.order-source,.order-line').count(),0);
  assert.equal(await p.locator('#task-menu').isVisible(),false);
 };
 await hold(0);await event('End');await pause(200);assert.equal(await p.locator('.task.cm-target').count(),1);await p.keyboard.press('Escape');
 await drag(0,2);assert.equal(await titles(),'Bravo,Charlie,Alpha');
 await drag(2,0,true,true);assert.equal(await titles(),'Bravo,Charlie,Alpha');
 await drag(2,0,true);assert.equal(await titles(),'Alpha,Bravo,Charlie');
 await hold(0);const r=await p.locator('#tasks').boundingBox();await event('Move',r.x+150,r.y+r.height-10);await pause(350);
 assert(await p.locator('#tasks').evaluate(el=>el.scrollTop)>20);await event('Cancel');await pause(250);
 await p.locator('#tasks').evaluate(el=>el.scrollTop=0);await pause(250);
 await event('Start',r.x+120,r.y+220);await event('Move',r.x+120,r.y+140);await event('Move',r.x+120,r.y+60);await event('End');await pause(200);
 assert(await p.locator('#tasks').evaluate(el=>el.scrollTop)>0);assert.equal(await titles(),'Alpha,Bravo,Charlie');
 await p.reload();await p.waitForSelector('.task');assert.equal(await titles(),'Alpha,Bravo,Charlie');
 const d=new Store(file,{readOnly:true});assert.equal(d.revision(),3);d.close();
 console.log('PASS touch menu after release, up/down, cancel, auto scroll, swipe, persistence');
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
