/* Pika Sync Server  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-AGPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/agplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const code=require('node:fs').readFileSync(__dirname+'/e2e.cjs','utf8');
const st=code.indexOf(" await page.click('#sync-view summary')"),end=code.indexOf(' const wire=');
const body=code.slice(0,st)+`
 const screenshot=await page.locator('#sync-qr svg').screenshot();
 const adb=path.join(process.env.LOCALAPPDATA,'Android/Sdk/platform-tools/adb.exe');
 const cmd=(...args)=>cp.execFileSync(adb,['-s','emulator-5554',...args],{encoding:'utf8',windowsHide:true,timeout:30000,stdio:['ignore','pipe','pipe']});
 assert(cmd('emu','avd','name').startsWith('Pixel_7_Pro'));assert.equal(cmd('shell','getprop','sys.boot_completed').trim(),'1');
 const copy=path.join(dir,'test');fs.mkdirSync(copy);fs.mkdirSync(copy+'/v2');
 for(const name of fs.readdirSync('../pika-android/0.3.16/v2'))if(!name.startsWith('build-')&&!name.startsWith('Pika.'))fs.cpSync('../pika-android/0.3.16/v2/'+name,copy+'/v2/'+name,{recursive:true});
 fs.writeFileSync(copy+'/test-build.ps1',fs.readFileSync('../pika-android/0.3.16/test-build.ps1','utf8').split('if(!(Test-Path gms/m2))')[0]+"python -B '"+path.join(cwd,'../pika-android/0.3.16/gms/build.py')+"' qa");
 fs.writeFileSync(copy+'/suite.js',fs.readFileSync('tests/phone.js','utf8').replace('QRBASE',screenshot.toString('base64')));
 const privateFile=copy+'/v2/PrivateSync.java';
 fs.writeFileSync(privateFile,fs.readFileSync(privateFile,'utf8').replace('public void scan(){','public void scan(){if(ctx!=null)return;'));
 fs.writeFileSync(copy+'/v2/Main.java',fs.readFileSync(copy+'/v2/Main.java','utf8').replace('super.onCreate(b);','super.onCreate(b);getSharedPreferences(PrivateSync.TAG,0).edit().clear().commit();Account.trial(this).getWritableDatabase().delete("state",null,null);'));
 cp.execFileSync('pwsh',['-NoProfile','-File',copy+'/test-build.ps1'],{stdio:'ignore',timeout:90000,windowsHide:true});
 cmd('reverse','--no-rebind','tcp:28743','tcp:28743');
 try{
  cmd('install','-r','--no-incremental',copy+'/qa/Pika.apk');cmd('shell','am','start','-W','-n','local.pika.check/.Main');
  const pid=cmd('shell','pidof','local.pika.check').trim();
  const progress=()=>cmd('logcat','-d','--pid='+pid,'-s','PikaCheck:I').split('PikaTest ').pop().split('\\n')[0].trim();
  for(let i=0;i<40;i++){
   await wait(600);const line=progress();
   if(line.startsWith('FAILED'))throw Error(line);
   if(line.startsWith('join '))break;
  }
  const verify=progress();await page.waitForSelector('[data-s=grant]');
  assert(verify==='join '+await E.sha(await page.innerText('#sync-match h2')));
  await page.click('[data-s=grant]');await wait(1100);await phase('ok');
  for(let i=0;i<35;i++){await wait(550);const line=progress();if(line.startsWith('FAILED'))throw Error(line);if(line==='ROUNDTRIP')break}
  assert(progress()==='ROUNDTRIP');await page.click('#sync-entry');await page.waitForFunction(()=>window.songjian.snapshot().tasks[0].star===true,null,{timeout:9000});
  console.log('PASS native Android QR image decode, confirmation, TLS pin, KeyStore, receive tasks, return edits to Windows');
 }finally{cmd('reverse','--remove','tcp:28743')}
`+code.slice(code.indexOf('})().catch'));
const mod=new (require('module').Module)(__filename,module);mod.paths=module.paths;mod._compile(body,__filename);
