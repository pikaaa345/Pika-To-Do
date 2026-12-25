/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
// The phone is a paired client. All server administration stays on the desktop.
globalThis.PikaSync=(()=>{
 let review=null;
 const S=SyncIO,P=PikaProtocol;
 let cfg=null,busy=false,scanning=false,conflict=false,ready=false,offline=false,loading=false;
 let interval,attempt=0,retry,session=0;
 const modal=document.createElement('dialog');modal.id='sync-view';document.body.appendChild(modal);
 function badge(){SyncStatus.update({cfg,busy,ready,offline,conflict,scanning})}
 function mount(){
  SyncStatus.mount(async()=>{
   if(!ready||busy||scanning||!cfg?.key||cfg.pending)return;
   if(conflict)return choose();
   await sync(null,true)
  });
  badge()
 }
 const panel=DeviceSettings.attach(modal,{
  get:()=>cfg,busy:()=>busy||scanning,schedule:setAuto,
  replace:async v=>{await S.save(v);cfg=v;review=null;offline=conflict=false;undo=null;setAuto()},
  act:async(k,code)=>{
   if(k==='join'){modal.close();setTimeout(scan,100);return}
   if(k==='invite')return offer()
  }
 });
 async function settings(){
  if(!ready||scanning)return;
  if(conflict)return choose();
  await panel.home()
 }
 let offerId=null;
 function cancelOffer(){
  if(offerId){const id=offerId;offerId=null;P.send(cfg,'cancel',{id}).catch(()=>{})}
 }
 async function offer(){
  const stamp=++session;
  message(PikaLang.text('正在生成二维码…'));
  try{
   await PikaExtra('qr');if(stamp!==session)return;
   const p=await P.invite(cfg);
   if(stamp!==session)return;offerId=p.id;
   const qr=qrcode(0,'M');qr.addData(p.code);qr.make();
   message(PikaLang.text('请在新设备上扫码，5 分钟内有效。'));
   modal.querySelector('strong').textContent=PikaLang.text('添加设备');
   const wrap=document.createElement('div');wrap.id='sync-qr';wrap.innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});modal.querySelector('.sync-body').prepend(wrap);
   const until=Date.now()+300000;
   while(stamp===session&&Date.now()<until){
    await new Promise(r=>setTimeout(r,1800));if(stamp!==session)return;
    const v=await P.check(cfg,p);if(!v)continue;
    message(PikaLang.text('新设备上也显示这组号码吗？'),v);
    const b=document.createElement('button');b.textContent=PikaLang.text('一致，允许连接');b.className='accent-sync';
    b.onclick=async()=>{b.disabled=true;try{await P.grant(cfg,p);offerId=null;close();toast(PikaLang.text('已连接'))}catch{close();toast(PikaLang.text('配对未完成，请重试'))}};
    modal.querySelector('.sync-body').appendChild(b);return
   }
   if(stamp===session){close();toast(PikaLang.text('邀请已过期'))}
  }catch{close();toast(PikaLang.text('无法添加设备，请重试'))}
 }
 function close(){
  if(PikaResolution.close())return true;
  if(panel.back())return true;cancelOffer();
  ++session;scanning=false;badge();if(!modal.open)return false;
  modal.close();return true
 }
 function message(text,verify){
  modal.innerHTML=PikaLang.text('<div class="sync-top"><strong>连接电脑</strong><button aria-label="取消">×</button></div><div class="sync-body"><h2></h2><p></p></div>');
  modal.querySelector('button').onclick=close;
  modal.querySelector('h2').textContent=verify||'';modal.querySelector('p').textContent=text;
  if(!modal.open)modal.showModal()
 }
 modal.oncancel=e=>{e.preventDefault();close()};
 function choose(){
  panel.clear();if(modal.open)modal.close();
  PikaResolution.show(review,answer=>sync(answer,true),()=>panel.home())
 }
 function dirty(){return !SyncStatus.matches(cfg)||!!globalThis.PikaLookSync?.dirty()}
 const pulse=PikaPulse({
  enabled:()=>!!(ready&&cfg?.key&&cfg.auto&&!cfg.pending&&!conflict),
  blocked:()=>!!(busy||document.hidden||PikaResolution.busy()||SyncStatus.draft()||scanning||loading||modal.open),
  dirty,run:probe=>sync(null,false,probe)
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pulse.wake()});
 function setAuto(){
  pulse.start();
  clearInterval(interval);clearTimeout(retry);
  if(cfg?.auto&&cfg.key&&!cfg.pending)interval=setInterval(auto,cfg.trial?12000:(cfg.minutes||30)*60000);
  badge()
 }
 async function reload(){
  if(scanning||busy||loading)return;
  loading=true;
  try{const v=await S.load();if(v?.error)throw Error('local');cfg=v;ready=true;setAuto()}
  catch{toast(PikaLang.text('设备密钥暂不可用，请解锁手机后重试'))}
  finally{loading=false}
 }
 async function sync(choice=null,manual=false,probe=false){
  if(!cfg?.key||busy||cfg.pending||loading||scanning)return 'busy';
  busy=true;clearTimeout(retry);badge();
  try{
   if(manual)pulse.manual();
   if(probe&&!dirty()){
    const changed=await P.changed(cfg);
    if(!changed&&!dirty()){offline=false;return 'idle'}
   }
   await P.sync(cfg,choice);review=null;conflict=offline=false;attempt=0;
   if(sel)PikaFiles.mount(sel);
   if(manual)toast(PikaLang.text('同步完成'));
   return 'changed'
  }catch(e){
   if(e.message==='conflict'){conflict=true;review=e.review;if(manual)choose();return 'conflict'}
   if(e.message!=='busy')offline=true;
   if(e.message==='denied'){
    if(manual)toast(PikaLang.text('这台设备的授权已失效'));
   }else if(['offline','stale','busy'].includes(e.message)&&cfg.auto){
    retry=setTimeout(auto,e.message==='busy'?3500:Math.min(60000,3500*2**Math.min(attempt++,4)));
    if(manual)toast(PikaLang.text('稍后自动重试'))
   }else if(manual)toast(e.message==='offline'?PikaLang.text('连接失败，本机修改仍保留'):e.message==='pin'?PikaLang.text('服务器证书不匹配，已停止连接'):PikaLang.text('无法验证同步数据，本机修改已保留'));
   return e.message==='busy'?'busy':'error'
  }finally{busy=false;badge();pulse.finish()}
 }
 async function auto(){if(!busy&&!scanning&&cfg?.auto&&!conflict&&!document.hidden&&!modal.open&&!PikaResolution.busy())return sync()}
 function edited(){badge();pulse.edited()}
 async function pair(code){
  const stamp=session;
  try{
   message(PikaLang.text('正在连接…'));
   const p=await P.join(code.trim());if(stamp!==session)return;
   message(PikaLang.text('请在电脑核对号码并允许连接。'),p.verify);
   const until=Date.now()+300000;
   while(Date.now()<until&&stamp===session){
    await new Promise(r=>setTimeout(r,1600));if(stamp!==session)return;
    let v;try{v=await P.collect(p)}catch(e){if(e.message==='offline')continue;throw e}
    if(!v||stamp!==session)continue;
    if(v.trial){
     if(!PikaPrivate.enterTrial())throw Error('local');
     host.reload(true);data=host.snapshot();undo=null;PikaLook.refresh();navigate('all')
    }
    cfg={...v,pending:false,auto:true,minutes:30};await S.save(cfg);
    close();setAuto();navigate('all');const done=await sync();
    toast(done?PikaLang.text('已连接，任务已同步'):PikaLang.text('已连接，稍后自动同步'));return
   }
   if(stamp===session)throw Error('timeout')
  }catch(e){if(stamp===session){close();toast(e.message==='offline'?PikaLang.text('暂时无法连接，请检查网络'):PikaLang.text('二维码不可用，请在电脑重新生成'))}}
 }
 function scan(){
  const stamp=++session;scanning=true;badge();
  const failed=()=>{if(stamp===session){close();toast(PikaLang.text('未识别到二维码，请重新扫码'))}};
  window.pikaScanResult=result=>{
   if(stamp!==session)return;
   if(!result){close();return}
   if(!result.startsWith('{"pika":1,')){failed();return}
   pair(result)
  };
  window.pikaScanImage=async b=>{
   try{
    const img=new Image();img.src='data:image/jpeg;base64,'+b;await img.decode();
    const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.width=img.width;cv.height=img.height;g.drawImage(img,0,0);
    await PikaExtra('scanner');if(stamp!==session)return;
    const code=jsQR(g.getImageData(0,0,img.width,img.height).data,img.width,img.height);
    if(!code){failed();return}
    window.pikaScanResult(code.data)
   }catch{failed()}
  };
  PikaPrivate.scan()
 }
 function files(id,rows,list){
  PikaFileSync.decorate(cfg,id,rows,list,async action=>{
   if(busy){toast(PikaLang.text('正在同步，请稍后再试'));return}
   busy=true;badge();
   try{await action();if(sel===id)PikaFiles.mount(id);toast(PikaLang.text('附件传输完成'))}
   catch(e){if(e.message==='conflict'){conflict=true;review=e.review;choose();return}toast(e.message==='tooLarge'?PikaLang.text('文件超过手机导入上限'):PikaLang.text('附件传输失败，请重试'))}
   finally{busy=false;badge()}
  })
 }
 mount();reload().then(auto);
 window.addEventListener('online',pulse.wake);
 return {mount,edited,sync,reload,auto,files,close,settings}
})();
