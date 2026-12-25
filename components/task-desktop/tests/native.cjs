/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {_electron}=require('playwright-core'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
(async()=>{
 const exe=path.resolve(process.argv[2]);
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'pika-window-'));
 const env={...process.env,SONGJIAN_DATA_DIR:temp};delete env.ELECTRON_RUN_AS_NODE;
 const app=await _electron.launch({executablePath:exe,env,timeout:20000});
 try{
  const page=await app.firstWindow({timeout:14000});
  await page.locator('#quick').waitFor({timeout:6000});await page.waitForTimeout(420);
  const hwnd=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].getNativeWindowHandle().readBigUInt64LE().toString());
  const result=cp.spawnSync('pwsh.exe',['-NoProfile','-File','tests/window-icon.ps1','-Program',exe,'-Window','-TestHandle',hwnd],{env,encoding:'utf8',windowsHide:true,timeout:15000});
  console.log(result.stdout.trim());
  if(result.status!==0)throw Error('Windows icon check failed. '+result.stderr.slice(0,320))
 }finally{await app.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
