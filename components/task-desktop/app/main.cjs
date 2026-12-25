/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {app,BrowserWindow,ipcMain,Menu,session,Notification,shell,dialog}=require('electron');
const path=require('node:path'), fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {Store,dataDir,filename}=require('./store.cjs'),domain=require('./domain.js');
const {errorText}=require('./cli.cjs');
const appearance=require('./appearance.cjs');
const trial=app.isPackaged&&!process.env.SONGJIAN_DATA_DIR&&process.argv.includes('--pika-sync-test');
if(trial)process.env.SONGJIAN_DATA_DIR=path.join(process.env.LOCALAPPDATA,'Songjian','trial');
const production=app.isPackaged&&!process.env.SONGJIAN_DATA_DIR;
const windows=require('./windows-shell.cjs');
const shellId=production?windows.desktop:windows.sandbox;
const shellIcon=path.join(__dirname,'Pika-Check.ico');
app.setName(production?'Pika To-Do':'Pika To-Do Test');
if(process.platform==='win32')app.setAppUserModelId(shellId);
function bindWindowsLaunchers(){
 if(!production||process.platform!=='win32')return;
 windows.repairPin(shell,app.getPath('appData'),process.execPath,production);
 const file='Pika To-Do.lnk';
 const items=[path.join(app.getPath('appData'),'Microsoft','Windows','Start Menu','Programs',file),path.join(app.getPath('desktop'),file)];
 for(const shortcut of items){
  const exists=fs.existsSync(shortcut);
  if(!exists&&shortcut===items[1])continue;
  try{
   if(exists){
    const prior=shell.readShortcutLink(shortcut);
    if(prior.target.toLowerCase()!==process.execPath.toLowerCase()||prior.args)continue;
    if(prior.appUserModelId===shellId&&prior.icon===shellIcon)continue
   }
   shell.writeShortcutLink(shortcut,exists?'update':'create',{target:process.execPath,cwd:path.dirname(process.execPath),description:'Pika To-Do',appUserModelId:shellId,icon:shellIcon,iconIndex:0})
  }catch{ /* Never replace an unreadable shortcut. */ }
 }
}
const profile=path.join(process.env.SONGJIAN_DATA_DIR||path.dirname(dataDir()),'profile');
fs.mkdirSync(profile,{recursive:true,mode:0o700});
app.setPath('userData',profile);
for(const key of ['disable-background-networking','disable-component-update','disable-sync','disable-domain-reliability'])app.commandLine.appendSwitch(key);
if(!app.requestSingleInstanceLock()){app.quit()}else run();
function run(){
 let win,db,previous=null,clock=null;
 const page=pathToFileURL(path.join(__dirname,'index.html')).href;
 const focus=()=>{if(!win||win.isDestroyed())return;if(win.isMinimized())win.restore();win.show();win.focus()};
 let ready=false,pending=[];
 function activate(args){
   const arg=args.find(s=>s.startsWith('--pika-reminder='));
   const token=arg?.slice('--pika-reminder='.length);
   if(!/^[0-9a-f]{32}$/.test(token))return;
   const root=production?path.join(process.env.LOCALAPPDATA,'Programs','ObsidianTools','PikaReminder'):process.env.SONGJIAN_DATA_DIR;
   if(!root)return;
   try{
     const ids=fs.readFileSync(path.join(root,'inbox',token+'.ids'),'utf8').split(/\r?\n/).filter(x=>/^[a-zA-Z0-9_-]+$/.test(x));
     if(ids.length)pending.push(...ids);
   }catch{ /* Expired reminder. */ }
   deliver();
 }
 function deliver(){
   if(!ready||!pending.length||win?.isDestroyed())return;
   focus();win.webContents.send('tasks:focus',[...new Set(pending)]);pending=[];
 }
 activate(process.argv);
 app.on('second-instance',(_event,args)=>{focus();activate(args)});
 app.on('window-all-closed',()=>app.quit());
 app.on('will-quit',()=>{if(clock)clearInterval(clock);if(db)db.close()});
 function trusted(e){return !win?.isDestroyed()&&e.sender===win.webContents&&e.senderFrame===win.webContents.mainFrame&&e.senderFrame.url===page}
 function listen(ch,fn){
   ipcMain.on('tasks:'+ch,(e,arg)=>{
    try{domain.ensure(trusted(e),require('./language.js').text('仅允许本地任务页调用'));e.returnValue=fn(arg)}
    catch(err){e.returnValue={ok:false,error:require("./language.js").text(errorText(err)),conflict:err.message.startsWith('版本冲突')}}
   })
 }
 function reminders(){
   if(win?.isDestroyed()||!Notification.isSupported())return;
   const now=new Date(),day=domain.today(),hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
   // No catch-up storm on first launch, and no notification text from private notes.
   try{
    const rows=db.stmt("SELECT id,value FROM tasks WHERE json_extract(value,'$.reminderDate')=? AND json_extract(value,'$.reminder')=?").all(day,hm);
    for(const row of rows){
      if(JSON.parse(row.value).done)continue;
      const stamp=day+hm;
      const result=db.stmt('INSERT INTO notices VALUES (?,?) ON CONFLICT(id) DO UPDATE SET seen=excluded.seen WHERE seen!=excluded.seen').run(row.id,stamp);
      if(!result.changes)continue;
      const notification=new Notification({title:'Pika To-Do',body:require('./language.js').text('你有一项任务到提醒时间了，点击查看。')});
      notification.on('click',()=>{focus();win.webContents.send('tasks:focus',row.id)});notification.show()
    }
   }catch{}
 }
 app.whenReady().then(async()=>{
  const pref=app.getPreferredSystemLanguages?.()[0]||app.getLocale()||'zh-CN';
  const language=require('./language.js');
  language.select(!production&&process.env.SONGJIAN_DATA_DIR&&/^(zh-CN|en-US)$/.test(process.env.PIKA_TEST_LOCALE)?process.env.PIKA_TEST_LOCALE:pref);
  bindWindowsLaunchers();
  db=new Store(filename());
  session.defaultSession.setPermissionRequestHandler((_wc,_p,answer)=>answer(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_d,callback)=>callback({cancel:true}));
  const icon=path.join(__dirname,'icon.png');
  win=new BrowserWindow({width:1390,height:890,minWidth:720,minHeight:580,title:'Pika To-Do',backgroundColor:'#f5f7fa',show:false,autoHideMenuBar:true,icon,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,spellcheck:false,webviewTag:false,allowRunningInsecureContent:false,devTools:!app.isPackaged}});
  if(process.platform==='win32'){
   win.setIcon(icon);
   if(!production){win.setSkipTaskbar(!trial)}
   else win.setAppDetails({appId:shellId,appIconPath:shellIcon,appIconIndex:0,relaunchCommand:'"'+process.execPath+'"',relaunchDisplayName:'Pika To-Do'})
  }
  if(process.platform!=='darwin')Menu.setApplicationMenu(null);
  else Menu.setApplicationMenu(Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'windowMenu'}]));
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.on('will-attach-webview',e=>e.preventDefault());
  require('./private.cjs').attach({win,db,trusted,production,trial,reset:()=>{previous=null}});
  require('./files.cjs').register({ipcMain,dialog,win,db,trusted,reset:()=>{previous=null}});
  listen('language',()=>language.locale);
  listen('look-keys',()=>({ok:true,keys:appearance.keys(db)}));
  listen('look-apply',patch=>({ok:appearance.apply(db,patch)}));
  listen('look-read',key=>({ok:true,value:appearance.read(db,key)}));
  listen('look-write',({key,settings})=>({ok:appearance.write(db,key,settings)}));
  listen('agent-prompt',()=>require('./agent-prompt.cjs')(path.dirname(process.execPath),require('./store.cjs').VERSION));
  listen('trial',()=>trial);
  listen('revision',()=>db.revision());
  listen('snapshot',()=>db.snapshot());
  listen('command',req=>{
    const {op,args,revision}=req;
    domain.ensure(typeof op==='string'&&Number.isSafeInteger(revision),require('./language.js').text('请求无效'));
    const res=op==='undo'?db.restore(previous,revision):db.mutate(op,args,revision,'ui',true);
    if(!res.result.unchanged)previous=res.previous;
    return {ok:true,result:res.result,data:res.data,canUndo:!!previous}
  });
  ipcMain.handle('tasks:backup',async e=>{
    if(!trusted(e))return {ok:false};
    try{const file=require('./backup.cjs').create(db);shell.showItemInFolder(file);return {ok:true}}
    catch{return {ok:false,error:require('./language.js').text('本地备份未完成')}}
  });
  ipcMain.handle('tasks:guide',async e=>{if(trusted(e)){const error=await shell.openPath(path.join(__dirname,language.english?'AGENT.en.md':'AGENT.md'));if(error)return shell.openPath(path.join(__dirname,'Agent.txt'));return ''}});
  win.once('ready-to-show',()=>win.show());
  await win.loadFile(path.join(__dirname,'index.html'));
  ready=true;deliver();
  // When enabled, the agent owns delivery even with the window open.
  if(!production||process.platform!=='win32'||!fs.existsSync(path.join(process.env.LOCALAPPDATA,'Programs','ObsidianTools','PikaReminder','enabled.txt'))){
    reminders();clock=setInterval(reminders,20000);
  }
 }).catch(err=>{dialog.showErrorBox(require('./language.js').text('Pika To-Do暂时无法启动'),require('./language.js').text(errorText(err)));app.quit()})
}
