/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const { _electron }=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const exe=path.resolve(process.argv[2]),temp=fs.mkdtempSync(path.join(os.tmpdir(),'pika-detail-'));
const env={...process.env,SONGJIAN_DATA_DIR:temp};delete env.ELECTRON_RUN_AS_NODE;
const appErrors=[],out=[];
async function run(lang){
 const app=await _electron.launch({executablePath:exe,env:{...env,PIKA_TEST_LOCALE:lang},timeout:24000});
 try{
  const p=await app.firstWindow({timeout:15000});
  p.on('pageerror',e=>appErrors.push(e.message.slice(0,150)));
  p.setDefaultTimeout(4600);
  const en=lang==='en-US';
  const click=s=>p.locator(s).first().click();
  const q=p.locator('#quick');
  await q.waitFor();
  assert.equal(await p.locator('#side .tileRack .navitem').count(),6);
  assert.equal(await p.locator('#composer button:visible').count(),0);
  assert(await p.locator('#sync-entry').isDisabled());
  assert.equal(await p.locator('#header h1').textContent(),en?'My Day':'我的一天');
  if(en){
   await p.locator('#tasks .taskbtn').first().click();
   assert.equal(await p.locator('.subtasks .part b').innerText(),'Steps');
   assert.equal(await p.locator('.planInfo b').innerText(),'More options');
   await click('.whenChips [data-act=reminder]');
   assert((await p.locator('#float').innerText()).includes('In 30 minutes'));
   await p.keyboard.press('Escape');
   assert.equal(await p.evaluate(()=>savedLevel()),.36);
   assert.equal(await p.evaluate(()=>data.sound),false);
   assert.equal(await p.evaluate(()=>data.mode),'dark');
   const han=await p.evaluate(()=>document.body.innerText.match(/[\u4e00-\u9fa5]{2,}/gu)||[]);
   assert.equal(han.length,0,'Unexpected Chinese UI in English: '+han.slice(0,6).join(','));
   out.push('English, persisted appearance, sound preferences, fresh start');
   return
  }
  const height=await p.locator('#composer').evaluate(e=>e.clientHeight);
  await q.fill('Fixture for the next day');assert.equal(await p.locator('#composer').evaluate(e=>e.clientHeight),height);
  assert.equal(await p.locator('#composer [data-act]').count(),0);
  await q.press('Enter');await p.locator('.taskbtn').first().click();
  assert.equal(await p.locator('#details .identityA + .subtasks + .note + #managed-files + .planInfo').count(),1);
  const chip=key=>'.whenChips [data-act='+key+']';
  const reminder=async minutes=>{
   await click(chip('reminder'));const start=Date.now();await click('#float [data-act=relative-reminder][data-id="'+minutes+'"]');
   const t=await p.evaluate(()=>({date:selected().reminderDate,time:selected().reminder,due:selected().due,done:selected().done}));
   const at=+new Date(t.date+'T'+t.time+':00');
   assert(at>=start+minutes*60000-60000&&at<=Date.now()+minutes*60000);
   assert(!t.done&&!t.due);
  };
  await reminder(20);await reminder(30);
  await click(chip('due'));await p.locator('#float [data-act=date-due]').nth(1).click();
  assert(await p.evaluate(()=>selected().due===when(1)&&!!selected().reminder));
  await click(chip('repeat'));await click('#float [data-id=daily]');
  await click('.planInfo summary');
  assert(await p.locator('.planInfo [data-act=repeat]').isVisible());
  assert.equal(await p.locator('.planInfo [data-act=repeat] .fieldval').innerText(),'每天');
  await click('.planInfo [data-act=repeat]');await click('#float [data-id=none]');
  assert(await p.evaluate(()=>!selected().repeat));
  await click(chip('repeat'));await click('#float [data-id=daily]');
  await click(chip('day'));assert.equal(await p.locator('#tasks .task').count(),0);
  await click(chip('day'));assert.equal(await p.locator('#tasks .task').count(),1);
  await click('#details [data-act=star]');
  const style=()=>p.locator('.task-title').first().evaluate(e=>getComputedStyle(e).fontWeight);
  assert.equal(await style(),'600');await click('#details [data-act=star]');assert.equal(await style(),'400');
  for(const title of ['First','Second']){await p.fill('#step-input',title);await p.press('#step-input','Enter')}
  await p.locator('.step-grip').first().press('ArrowDown');
  await p.waitForFunction(()=>selected().steps[0].title==='Second');
  await click('.step .check');
  assert.equal(await p.locator('.pikaSuccess').count(),0);
  await p.locator('.step .check').nth(1).click();
  assert.equal(await p.locator('.step .pikaSuccess').count(),1);
  assert(await p.evaluate(()=>!selected().done&&selected().steps.every(s=>s.done)));
  await click('.titleline .check');
  assert.equal(await p.locator('#tasks .pikaSuccess').count(),1);
  assert(await p.evaluate(()=>selected().done&&findDeep(selected().next).t.steps.every(t=>!t.done)));
  await click('.cycleNext');
  assert(await p.evaluate(()=>selected().due===when(2)&&selected().repeat==='daily'));
  await click('.dtop [data-act=close]');
  await click('#side [data-act=settings]');await click('#float [data-act=sound]');
  await click('#sampleSound');await p.fill('#prompt [name=volume]','36');await click('#prompt [name=enabled]');await click('#prompt button[type=submit]');
  assert(await p.evaluate(()=>savedLevel()===.36&&data.sound===false));
  await click('#side [data-act=settings]');await click('#float [data-act=mode]');assert(await p.evaluate(()=>data.mode==='dark'));
  await q.fill('Second item');await click('#composer .send');assert.equal(await p.locator('.pikaDay').getAttribute('aria-valuemax'),'2');
  assert.equal(await p.locator('.pikaDay').getAttribute('aria-valuenow'),'1');
  assert.equal(await p.locator('#quick').inputValue(),'');
  out.push('single-line add, shortcuts, 20/30, daily, schedule, day progress, step reorder, sounds, banner')
 }finally{
    const child=app.process();
    const exited=new Promise(done=>child.once('exit',()=>done(true)));
    await app.evaluate(({app})=>{setTimeout(()=>app.quit(),80)});
    const ended=child.exitCode!==null||await Promise.race([exited,new Promise(resolve=>{const timer=setTimeout(()=>resolve(false),12000);timer.unref()})]);
    if(!ended)throw Error('Isolated application did not close');
    assert.equal(child.exitCode,0);
 }
}
(async()=>{for(const l of ['zh-CN','en-US'])await run(l);assert.deepEqual(appErrors,[]);console.log(JSON.stringify({status:'passed',out}))})().catch(e=>{console.error(e.stack.slice(0,500),appErrors);process.exitCode=1})



