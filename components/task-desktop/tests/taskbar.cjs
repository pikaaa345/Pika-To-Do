/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const { _electron } = require('playwright-core');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const exe = path.resolve(process.argv[2]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pika-pin-'));
(async () => {
  const test = await _electron.launch({executablePath: exe, env: {...process.env, SONGJIAN_DATA_DIR: tmp}});
  try {
    const page = await test.firstWindow();
    await page.locator('#quick').waitFor({timeout:10000});
    await test.evaluate(({shell, app, BrowserWindow}, root) => {
      const load = process.getBuiltinModule('module').createRequire(app.getAppPath() + '/package.json');
      const assert = load('node:assert/strict'), fs = load('node:fs'), path = load('node:path');
      const {repairPin, desktop, sandbox} = load('./app/windows-shell.cjs');
      assert.equal(desktop, 'com.pikatodo.desktop');
      assert.equal(sandbox, 'com.pikatodo.sandbox');
      assert.equal(app.getName(), 'Pika To-Do Test');
      const link = path.join(root,'Microsoft/Internet Explorer/Quick Launch/User Pinned/TaskBar/Pika To-Do.lnk');
      fs.mkdirSync(path.dirname(link), {recursive:true});
      const exe = process.execPath;
      const repair = (live=true) => repairPin(shell, root, exe, live);
      assert.equal(repair(), false);
      assert(!fs.existsSync(link));
      for (const [target,args,id,live] of [[exe,'',sandbox,false],[exe,'--test',sandbox,true],
        [process.env.SystemRoot+'\\notepad.exe','',sandbox,true],[exe,'','other.app',true],[exe,'',sandbox,true]]) {
        assert(shell.writeShortcutLink(link,'create',{target,args,appUserModelId:id,description:'preserve',icon:exe,iconIndex:0}));
        const before = fs.readFileSync(link), prior = shell.readShortcutLink(link);
        const change = live && target===exe && !args && id===sandbox;
        assert.equal(repair(live),change);
        if (!change) assert.deepEqual(fs.readFileSync(link),before);
        assert.deepEqual(shell.readShortcutLink(link),{...prior,appUserModelId:change?desktop:id});
        const after = fs.readFileSync(link);
        assert.equal(repair(live),false);
        assert.deepEqual(fs.readFileSync(link),after);
      }
    }, tmp);
    console.log(JSON.stringify({status:'passed',manifest:require('../app/store.cjs').hash(fs.readFileSync(path.join(path.dirname(exe),'release.json')))}));
  } finally {
    // Let the actual top-level window close through its ordinary application handler.
    const child=test.process();
    const exited=new Promise(done=>child.once('exit',()=>done(true)));
    await test.evaluate(({app})=>{setTimeout(()=>app.quit(),80)});
    const ended=child.exitCode!==null||await Promise.race([exited,new Promise(resolve=>{const timer=setTimeout(()=>resolve(false),12000);timer.unref()})]);
    if(!ended)throw Error('Isolated application did not close');
    require('node:assert/strict').equal(child.exitCode,0);
  }
})().catch(e=>{console.error(e);process.exitCode=1});



