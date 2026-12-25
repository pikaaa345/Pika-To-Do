/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const { _electron: electron }=require('playwright-core');
const {Store,hash}=require('../app/store.cjs'), D=require('../app/domain.js');
const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const installed=process.argv[2]?p.resolve(process.argv[2]):null;
const exe=installed||require('electron');
const work=fs.mkdtempSync(p.join(os.tmpdir(),'songjian-ui-'));
const evidence=p.resolve(process.argv[3]||'evidence-ui');
fs.mkdirSync(evidence,{recursive:true});
const file=p.join(work,'tasks.sqlite3');
const db=new Store(file);
const state=db.snapshot();
state.lists.push({id:'demo',name:'本地测试',ico:'code',color:'#4876ba'});
for(let i=0;i<1280;i++){
 const t=D.newTask('demo','模拟记录 '+i);
 if(i<4)t.day=D.today();
 if(i%7===0)t.star=true;
 if(i>800)t.done=true;
 if(i%9===0)t.steps.push(D.newTask('demo','模拟步骤 '+i));
 if(i===2)t.notes='示例备注：<img src=x onerror="alert(1)">';
 state.tasks.push(t)
}
db.tx(()=>db.write(state,'seed','test',null,0),true);db.close();
async function start(){
 const env={...process.env,SONGJIAN_DATA_DIR:work};delete env.ELECTRON_RUN_AS_NODE;
 const session=await electron.launch({executablePath:exe,args:installed?[]:[p.resolve('.')],env,timeout:25000});
 return session
}
(async()=>{
 const errors=[],startTime=Date.now();
 let app=await start();
 try{
  const page=await app.firstWindow({timeout:16000});page.setDefaultTimeout(5400);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('console',x=>{if(x.type()==='error'){errors.push(x.text().slice(0,200));console.error(x.text().slice(0,200))}});
  page.on('requestfailed',r=>errors.push('load_failed:'+r.resourceType()));
  await page.locator('#quick').waitFor();await page.waitForTimeout(300);
  const screen=await page.evaluate(()=>({visibleTextLength:document.body.innerText.trim().length,visibleElementCount:[...document.querySelectorAll('button,input')].filter(x=>x.offsetWidth&&x.offsetHeight).length,title:document.querySelector('h1').innerText,count:document.querySelectorAll('.task').length}));
  const shown=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isVisible());
  const ms=Date.now()-startTime;
  assert(shown&&ms<20000&&screen.title==='我的一天'&&screen.count===4);
  await page.screenshot({path:p.join(evidence,'first.png')});
  const click=async s=>page.locator(s).first().click();
  await page.fill('#quick','验收记录');await page.press('#quick','Enter');
  assert.equal(await page.locator('.task').count(),5);
  await click('.taskbtn');await page.fill('#step-input','校验子步骤');await page.press('#step-input','Enter');
  await click('[data-act=step-check]');await click('#details [data-act=star]');
  await click('.planInfo summary');await click('[data-act=agent]');await click('[data-act=due]');await click('[data-act=date-due]');
  await page.fill('#notes','模拟本地备注');await page.locator('#notes').blur();
  await page.waitForTimeout(250);
  await page.screenshot({path:p.join(evidence,'after.png')});
  assert.equal(await page.inputValue('#title'),'验收记录');
  await click('#details [data-act=check]');assert.equal(await page.locator('.task').count(),4);
  await click('[data-act=undo]');assert.equal(await page.locator('.task').count(),5);
  await click('#details [data-act=close]');await click('[data-act=nav][data-id=demo]');
  assert.equal(await page.locator('.task').count(),70);
  await click('[data-act=load]');assert.equal(await page.locator('.task').count(),140);
  await page.fill('#query','校验子步骤');await click('.taskbtn');
  assert.equal(await page.inputValue('#title'),'校验子步骤');
  await click('.dtop button');assert.equal(await page.inputValue('#title'),'验收记录');
  assert.equal(await page.inputValue('#notes'),'模拟本地备注');
  await click('[data-act=clear]');
  const agentTile=page.locator('.navitem[data-id=agent]');
  assert.equal(await agentTile.locator('.grow').innerText(),'Agent');
  assert(await agentTile.locator('.grow').evaluate(el=>el.clientWidth>0&&el.scrollWidth<=el.clientWidth));
  await agentTile.click();
  assert.equal(await page.locator('#header h1').textContent(),await agentTile.getAttribute('title'));
  assert(['交给 Agent','Delegate to Agent'].includes(await agentTile.getAttribute('title')));
  assert.equal(await page.locator('.task').count(),1);
  const mirror=new Store(file);
  const previous=mirror.snapshot();
  const hit=previous.tasks.find(t=>t.title==='验收记录');
  assert(hit&&hit.steps[0].done&&hit.notes==='模拟本地备注'&&hit.agent&&hit.star);
  const out=mirror.mutate('add',{list:'in',title:'外部命令写入',fields:{day:D.today(),agent:true}},previous.revision,'cli');
  await page.locator('.task-title',{hasText:'外部命令写入'}).waitFor({timeout:6500});
  assert.equal(await page.locator('.task').count(),2);
  mirror.close();
  await click('[data-act=nav][data-id=day]');await click('.taskbtn');await click('[data-act=remove]');await click('dialog .red');
  await click('[data-act=undo]');
  await click('[data-act=more]');await click('[data-act=theme]');await click('#appearance [data-theme=pine]');await click('#look-save');
  await page.waitForTimeout(250);
  assert.deepEqual(errors,[]);
  await app.close();app=null;
  app=await start();
  const restarted=await app.firstWindow({timeout:14000});await restarted.locator('#quick').waitFor({timeout:8000});
  assert.equal(await restarted.locator('.task').count(),6);
  await restarted.locator('[data-act=nav][data-id=agent]').click();assert.equal(await restarted.locator('.task').count(),2);
  const report={schema:1,status:'passed',artifactSha256:hash(fs.readFileSync(exe)),visibleFirstScreen:{windowShown:shown,rendererReady:true,blankSurface:false,...screen,timeToVisibleMs:ms,maxTimeToVisibleMs:20000},coreInteraction:{name:'create, edit step, star, date, delegate, undo, search, external refresh, restart',status:'passed',postStateChanged:true,createdAndReopened:true},evidence:{firstScreenScreenshot:'first.png',afterInteractionScreenshot:'after.png'},errors};
  fs.writeFileSync(p.join(evidence,'gui.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({result:'passed',ms,simulated:1280,page:70,errors}))
 }finally{if(app)await app.close()}
})().catch(err=>{console.error(err.message.slice(0,650),err.stack.split('\n').filter(s=>s.includes('ui.cjs:')).slice(0,2));process.exitCode=1})
