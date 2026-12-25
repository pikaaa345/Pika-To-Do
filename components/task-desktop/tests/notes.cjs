/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {_electron}=require('playwright-core'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const exe=path.resolve(process.argv[2]),env={...process.env,SONGJIAN_DATA_DIR:fs.mkdtempSync(path.join(os.tmpdir(),'pika-note-'))};
delete env.ELECTRON_RUN_AS_NODE;
const cli=(...args)=>JSON.parse(cp.execFileSync(path.join(path.dirname(exe),'PikaCLI.exe'),args,{env,windowsHide:true}));
const raw=['# 积分笔记','行内 $x^2$','', '$$', '\\int_0^1 x^2 \\,dx = \\frac{1}{3}', '$$', '', '> 来自 **Obsidian**','', '- 列表','- [[笔记]]','', '`$a$`','~~~js','$b$','~~~','<img src=x onerror=alert(1)>','![附件](https://example.org/a.png)',''].join('\n');
(async()=>{
 const app=await _electron.launch({executablePath:exe,env,timeout:20000});
 try{
  const page=await app.firstWindow();page.setDefaultTimeout(5000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  const click=s=>page.locator(s).first().click();
  await page.fill('#quick','阅读测试');await page.press('#quick','Enter');await click('.taskbtn');
  assert.equal(await page.locator('#notes').evaluate(x=>getComputedStyle(x).resize),'vertical');
  const id=await page.getAttribute('#notes','data-id');
  const small=page.locator('#compact-preview');
  const sample='- **重点** $x^2$\n\n$$\\frac{a}{b}$$\n\n|变量|平方|\n|---|---|\n|x|$x^2$|';
  await page.fill('#notes',sample);
  await small.locator('table .katex').waitFor();
  assert.equal(await small.locator('li strong').innerText(),'重点');
  assert.equal(await small.locator('.katex').count(),3);
  assert.equal(await small.locator('.mfrac').count(),1);
  assert(await page.isVisible('#notes'));
  await page.fill('#notes',sample.replace('x^2','z^3'));
  await small.locator('li annotation',{hasText:'z^3'}).waitFor({state:'attached'});
  await page.press('#notes','Escape');
  assert(await page.isHidden('#notes'));
  assert(!/\$|\*\*/.test(await small.innerText()));
  await small.screenshot({path:'small.png'});
  await page.reload();await click('.taskbtn');await small.locator('table .katex').waitFor();
  assert(await page.isHidden('#notes'));
  await click('#edit-small');assert.equal(await page.inputValue('#notes'),sample.replace('x^2','z^3'));
  await page.fill('#notes','');await page.locator('#notes').blur();
  await click('#expand-note');await page.fill('#note-editor',raw);
  await page.press('#note-editor','Control+Enter');
  const preview=page.locator('#note-preview');await preview.waitFor();
  assert.equal(await preview.locator('h1').innerText(),'积分笔记');
  assert.equal(await preview.locator('.katex').count(),2);
  assert.equal(await preview.locator('.katex-display').count(),1);
  assert.equal(await preview.locator('img,script,.katex-error,code .katex').count(),0);
  assert.equal(await preview.locator('pre code').textContent(),'$b$\n');
  await page.evaluate(()=>document.fonts.ready);
  assert(await page.evaluate(()=>document.fonts.check('18px KaTeX_Main')));
  await click('#note-more');assert.equal(await preview.evaluate(x=>getComputedStyle(x).fontSize),'20px');
  await page.locator('#note-reader').screenshot({path:'note-check.png'});
  await click('#note-edit');assert.equal(await page.inputValue('#note-editor'),raw);
  await page.press('#note-editor','Escape');assert.equal(await page.inputValue('#notes'),raw);
  assert.equal(await small.locator('.katex').count(),2);
  assert.equal(await small.locator('img,script').count(),0);
  assert(await page.isHidden('#notes'));
  const get=()=>cli('get',JSON.stringify({id}));
  assert.equal(get().item.notes,raw);
  await click('#expand-note');await preview.waitFor();await click('#note-edit');
  await page.fill('#note-editor','草稿');
  cli('--write','edit',JSON.stringify({id,revision:get().revision,fields:{notes:'其他编辑'}}));
  await click('#note-done');await page.locator('#modal [name=draft]').waitFor();
  assert.equal(await page.inputValue('#modal [name=draft]'),'草稿');assert.equal(get().item.notes,'其他编辑');
  assert.deepEqual(errors,[]);console.log(JSON.stringify({status:'passed',render:true,compact:true,roundtrip:true,conflict:true,offline:true}));
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

