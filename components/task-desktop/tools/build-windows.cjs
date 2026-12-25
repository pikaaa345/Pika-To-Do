/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),{hash}=require('../app/store.cjs');
const pkg=require('../package.json');
const dist=path.dirname(require('electron'));
const out=path.resolve(process.argv[2]||'candidate');
if(process.platform!=='win32'||process.arch!=='x64'||fs.existsSync(out))throw Error('Windows x64 and a new empty path required');
const root=path.join(out,'resources','app');
fs.mkdirSync(path.join(root,'app'),{recursive:true});
const runtime=['locales','chrome_100_percent.pak','chrome_200_percent.pak','d3dcompiler_47.dll','dxcompiler.dll','dxil.dll','electron_wer.dll','electron.exe','ffmpeg.dll','icudtl.dat','libEGL.dll','libGLESv2.dll','LICENSE','LICENSES.chromium.html','resources.pak','snapshot_blob.bin','v8_context_snapshot.bin','version','vk_swiftshader_icd.json','vk_swiftshader.dll','vulkan-1.dll','dxcompiler.dll','dxil.dll'];
const skipIfAbsent=['libEGL.dll','libGLESv2.dll','dxil.dll'];
const extras=fs.readdirSync(dist).filter(x=>x!=='resources'&&!runtime.includes(x));if(extras.length)throw Error('Unexpected runtime entries: '+extras);
for(const f of new Set(runtime)){
 const a=path.join(dist,f);if(skipIfAbsent.includes(f)&&!fs.existsSync(a))continue;
 if(f==='electron.exe'){
  cp.execFileSync(process.execPath,['tools/brand.mjs',a,path.join(out,'Pika To-Do.exe')],{stdio:'inherit'});continue
 }
 fs.cpSync(a,path.join(out,f),{recursive:true,errorOnExist:true,force:false})
}
require('./notes-build.cjs');
const appfiles=['AGENT.md','AGENT.en.md','language.js','language.css','resolution.js','sync-status.js','sync-status.css','legal.js','font-OFL.txt','library-notices.txt','look-sync.js','LICENSE','NOTICE','COPYRIGHT','server-LICENSE','server-NOTICE','server-COPYRIGHT','settings.js','settings.css','scanner.js','scanner-license.txt','trust.cjs','backup.cjs','agent-prompt.cjs','deploy-engine.cjs','transport.cjs','setup.js','ssh-lib.cjs','ssh-licenses.txt','file-sync.js','private.cjs','wizard.cjs','engine.js','protocol.js','io.js','qr.js','sync.js','sync.css','service.py','install.py','order.js','order.css','files.cjs','files.js','files.css','pdf.mjs','pdf.worker.mjs','pdf-LICENSE.txt','notes.js','notes.css','note-render.js','note-math.css','note-licenses.txt','main.cjs','windows-shell.cjs','cli.cjs','store.cjs','domain.js','preload.cjs','scene.js','theme.css','task-menu.css','task-menu.js','appearance.css','appearance.cjs','photo-format.js','motion.js','appearance-ui.js','ui.js','index.html','icon.ico','Pika-Check.ico','icon.png','Agent.txt'];
for(const f of appfiles)fs.copyFileSync(path.join('app',f),path.join(root,'app',f),fs.constants.COPYFILE_EXCL);
fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({name:pkg.name,version:pkg.version,license:'SEE LICENSE IN app/LICENSE',main:pkg.main,productName:'Pika To-Do'}));
const csc=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe');
cp.execFileSync(csc,['/nologo','/target:exe','/optimize+','/win32icon:'+path.resolve('app/icon.ico'),'/out:'+path.join(out,'SongjianCLI.exe'),path.resolve('tools/Launcher.cs')],{stdio:'inherit'});
fs.copyFileSync(path.resolve(__dirname,'../Pika-Deploy.md'),path.join(out,'Pika-Deploy.md'));
fs.copyFileSync(path.join(out,'SongjianCLI.exe'),path.join(out,'PikaCLI.exe'));
const files={};
for(const f of fs.readdirSync(out,{recursive:true}).sort())if(fs.statSync(path.join(out,f)).isFile())files[f.replaceAll('\\','/')]=hash(fs.readFileSync(path.join(out,f)));
const manifest=JSON.stringify({version:pkg.version,platform:'win32-x64',files},null,2);
fs.writeFileSync(path.join(out,'release.json'),manifest);
console.log(JSON.stringify({digest:hash(manifest),files:Object.keys(files).length,version:pkg.version}));

