/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {_electron}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const D=require('../app/domain.js'),{Store,hash}=require('../app/store.cjs');
const exe=process.argv[2]?path.resolve(process.argv[2]):require('electron');
const dir=path.resolve(process.argv[3]||'menu-screen');fs.mkdirSync(dir,{recursive:true});
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'pika-menu-'));
const db=new Store(path.join(temp,'tasks.sqlite3')),initial=db.snapshot();
const other={id:'video',name:'视频选题',ico:'video',color:'#9673bf'};
const lists=['阅读与学习','软件开发与编程','日常琐事','摄影','个人计划','旅行','备忘','周末','购物清单','稍后再做','写作与语言','很长的清单名称 <b> 不应识别为网页内容'].map((name,i)=>({id:'extra'+i,name,ico:'list',color:'#4780bd'}));
initial.lists.push(other,...lists);
const a=D.newTask('in','整理下周的讲座资料'),b=D.newTask('in','校对视频脚本'),c=D.newTask('in','领取图书馆预约的书'),step=D.newTask('in','补齐片头旁白');
b.steps.push(step);step.steps.push(D.newTask('in','标出换气位置'));
a.star=true;a.day=D.today();a.notes='两份材料已经收到。';initial.tasks=[a,b,c];
for(let i=0;i<20;i++)initial.tasks.push(D.newTask('extra8','模拟任务 '+i));
db.tx(()=>db.write(initial,'seed','test',null,0),true);
let app,page,phase='init';const failures=[];
const row=t=>'.task[data-key="'+t.id+'"]';
const task=t=>row(t)+' .taskbtn';
const menu='#task-menu',fly='#task-move-menu',cmd=c=>menu+' [data-cmd="'+c+'"]';
const read=t=>D.locate(db.snapshot(),t.id).t;
const click=async sel=>page.locator(sel).first().click();
const show=async sel=>page.locator(sel).first().waitFor({state:'visible'});
const gone=async sel=>page.locator(sel).first().waitFor({state:'hidden'});
const wait=ms=>page.waitForTimeout(ms);
const nav=async id=>click('[data-act=nav][data-id="'+id+'"]');
const key=s=>page.keyboard.press(s);
async function context(t,offset=48){
 const el=page.locator(task(t));await el.scrollIntoViewIfNeeded();
 const r=await el.boundingBox();await page.mouse.move(r.x+Math.min(r.width-3,offset),r.y+r.height*.5);
 await page.mouse.down({button:'right'});
 await show(menu);
 assert.equal(await page.locator(row(t)+'.cm-target').count(),1);
 await page.mouse.up({button:'right'});
 await show(menu)
}
async function capture(name){
 await wait(240);
 await page.screenshot({path:path.join(dir,name+'.png')})
}
async function onScreen(selector){
 const b=await page.locator(selector).boundingBox();
 const size=await page.evaluate(()=>[innerWidth,innerHeight]);
 assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=size[0]+1&&b.y+b.height<=size[1]+1,'popup clipped '+JSON.stringify({selector,b,size}));
 return b
}
async function boot(){
 const env={...process.env,SONGJIAN_DATA_DIR:temp};delete env.ELECTRON_RUN_AS_NODE;
 app=await _electron.launch({executablePath:exe,args:process.argv[2]?[]:[path.resolve('.')],env,timeout:23000});
 page=await app.firstWindow({timeout:16000});page.setDefaultTimeout(3800);
 page.on('pageerror',e=>{failures.push(e.message);console.error(e.message)});
 page.on('console',e=>{if(e.type()==='error')failures.push(e.text().slice(0,100))});
 await show('#quick');await nav('in')
}
(async()=>{
 await boot();
 phase='pin';
 const order=async (...items)=>assert.deepEqual(await page.locator('.task').evaluateAll(rows=>rows.map(r=>r.dataset.key)),items.map(t=>t.id));
 const pin=async(t,label='置顶')=>{
  await context(t);assert.equal(await page.innerText(cmd('pin')),label);
  await click(cmd('pin'))
 };
 const original=db.revision();
 await order(a,b,c);await pin(c);await order(c,a,b);
 await pin(a);await order(a,c,b);
 await nav('day');await context(a);assert.equal(await page.innerText(cmd('pin')),'置顶');await key('Escape');
 await app.close();await boot();await order(a,c,b);
 await pin(a,'取消置顶');await order(c,a,b);await pin(c,'取消置顶');await order(a,b,c);
 assert.equal(db.revision(),original);assert(read(a).star&&!read(c).star);
 phase='pointerdown';
 const rev=db.revision();
 await context(b,175);await onScreen(menu);
 assert.deepEqual(await page.locator(menu+' button').evaluateAll(nodes=>nodes.map(n=>n.dataset.cmd)),['day','star','pin','complete','today','tomorrow','pick','move','remove']);
 assert.equal(await page.locator(menu+' [role=separator]').count(),3);
 await capture('light');assert.equal(db.revision(),rev);
 await key('Escape');await gone(menu);
 await page.click('#header h1',{button:'right'});await gone(menu);
 await click('#header [data-act=more]');await click('#float [data-act=mode]');
 await context(b,175);await capture('dark');
 await page.locator(menu).screenshot({path:path.join(dir,'popup.png')});
 await click(cmd('star'));assert(read(b).star);assert(!read(c).star);
 await context(b);assert((await page.innerText(cmd('star'))).includes('取消'));await click(cmd('star'));assert(!read(b).star);
 phase='day-completion';
 await context(b);await click(cmd('day'));assert.equal(read(b).day,D.today());assert(!read(b).due);
 await context(b);await key('Control+t');assert.equal(read(b).day,'');
 await context(b);await click(cmd('complete'));assert(read(b).done);assert(!read(step).done);
 await click('.collapse');await context(b);assert((await page.innerText(cmd('complete'))).includes('未完成'));await key('Control+d');assert(!read(b).done);
 phase='dates';
 await context(b);await click(cmd('today'));assert.equal(read(b).due,D.today());
 await context(b);await click(cmd('tomorrow'));assert.equal(read(b).due,await page.evaluate(()=>when(1)));
 await context(b);await click(cmd('pick'));await page.fill('#modal input[type=date]','2035-04-15');await click('#modal .primary');assert.equal(read(b).due,'2035-04-15');
 await context(b);await click(cmd('pick'));await click('#cm-clear-date');assert(!read(b).due);
 phase='move';
 await context(b,190);await page.hover(cmd('move'));await show(fly);await onScreen(fly);await capture('move');
 assert.equal(await page.locator(fly+' [aria-current=true]').count(),1);
 await click(fly+' [data-dest=video]');assert.equal(read(b).list,'video');assert.equal(read(step).list,'video');
 assert.equal(read(step).steps[0].list,'video');
 await nav('video');await context(b);await click(cmd('move'));await click(fly+' [data-dest=in]');await nav('in');
 phase='target isolation';
 await click(task(a));await click('#edit-small');await page.fill('#notes','编辑中的备注');
 await context(b);await click(cmd('remove'));await show('#modal[open]');assert.equal(await page.innerText('#modal .cm-title'),b.title);
 await click('#modal [data-act=cancel]');assert.equal(read(b).title,b.title);assert.equal(read(a).notes,'编辑中的备注');
 await context(b);await key('Delete');await click('#modal .primary');assert(!db.snapshot().tasks.some(x=>x.id===b.id));assert.equal(read(a).title,a.title);
 assert.equal(await page.inputValue('#title'),a.title);await click('[data-act=undo]');assert.equal(read(b).steps[0].id,step.id);
 phase='input isolation';
 if(await page.isVisible('#edit-small'))await click('#edit-small');
 await page.fill('#notes','不误删测试');await key('Home');await key('Delete');assert.equal(await page.inputValue('#notes'),'误删测试');await gone('#modal');
 await key('Control+d');assert(!read(a).done);await page.locator('#notes').blur();await wait(230);
 await page.fill('#quick','草稿');await key('Home');await key('Delete');assert.equal(await page.inputValue('#quick'),'稿');await gone('#modal');
 await context(b);await click(cmd('star'));assert.equal(await page.inputValue('#quick'),'稿');
 phase='steps';
 await click(task(b));const stepEl='.step[data-key="'+step.id+'"]';
 await page.locator(stepEl+' input').click({button:'right'});await show(menu);await click(cmd('move'));await show(fly+' .cm-reason');
 await key('Escape');await gone(fly);await key('Escape');await gone(menu);assert.equal(read(step).list,read(b).list);
 await page.locator(stepEl+' .check').click({button:'right'});await click(cmd('complete'));assert(read(step).done);assert(!read(b).done);
 await click('#details [data-act=close]');
 phase='keyboard';
 await page.locator(task(c)).focus();await key('Shift+F10');await show(menu);
 await key('End');await key('ArrowUp');await key('ArrowRight');await show(fly);await key('ArrowLeft');await gone(fly);await key('Escape');await gone(menu);
 await page.locator(task(c)).focus();await key('Control+t');assert.equal(read(c).day,D.today());
 await page.locator(task(c)).focus();await key('Control+d');assert(read(c).done);await click('[data-act=undo]');
 phase='suggestions';
 await click('#header [data-act=ideas]');await show('.suggest');await page.locator('.suggest .grow').first().click({button:'right'});await show(menu);await key('Escape');
 await click('#details [data-act=close]');
 phase='stale';
 await context(b);const before=read(b).star;
 db.mutate('edit',{id:b.id,fields:{notes:'外部进程修改'}},db.revision(),'cli');
 await click(cmd('star'));assert.equal(read(b).star,before);assert.equal(read(b).notes,'外部进程修改');assert((await page.innerText('#toast')).includes('冲突'));
 phase='screen bounds';
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(760,610));await wait(400);
 await nav('extra8');const last=page.locator('.task').last();await last.scrollIntoViewIfNeeded();
 const r=await last.boundingBox();
 await page.mouse.click(r.x+r.width-4,r.y+r.height-6,{button:'right'});await show(menu);await onScreen(menu);
 await page.hover(cmd('move'));await show(fly);await onScreen(fly);
 await page.locator(fly+' button').last().scrollIntoViewIfNeeded();await show(fly);await onScreen(fly);
 await key('Escape');await key('Escape');await gone(menu);
 await nav('in');await context(a);await click('#header h1');await gone(menu);
 await context(b);await page.mouse.click(24,24);await gone(menu);
 await app.close();app=null;await boot();assert.equal(read(b).notes,'外部进程修改');assert.equal(read(step).done,true);await show(task(b));
 assert.deepEqual(failures,[]);
 const report={status:'passed',executable:hash(fs.readFileSync(exe)),synthetic:true,items:9,pin:true,groups:4,downBeforeRelease:true,keyboard:true,submenu:true,allDates:true,stateToggles:true,nonTargetProtected:true,cancel:true,undo:true,guardedInputs:true,steps:true,overflow:true,suggestions:true,staleGuard:true,restart:true,failures};
 fs.writeFileSync(path.join(dir,'menu.json'),JSON.stringify(report));console.log(JSON.stringify(report))
})().catch(async e=>{console.error(phase,e.message.slice(0,420),e.stack.split('\n').filter(l=>l.includes('menu.cjs:')).slice(0,3));if(page)await capture('failure').catch(()=>{});process.exitCode=1}).finally(async()=>{db.close();if(app)await app.close()});

