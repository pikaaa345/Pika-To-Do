/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
globalThis.PikaSync=(()=>{
 let review=null,failures=0;
 const S=SyncIO,E=PikaEngine,P=PikaProtocol;
 let cfg=null,busy=false,poll=0,deadline=0,stream=null,tick=0,invite=null,status='',screen=0,ready=false,retry,offline=false,conflict=false;
 const dlg=document.createElement('dialog');dlg.id='sync-view';document.body.appendChild(dlg);
 const labels={lookUpgrade:PikaLang.text('请先升级同步服务以同步头像和背景'),pending:PikaLang.text('请先确认首次同步'),tooLarge:PikaLang.text('附件超过本机导入上限'),preflight:PikaLang.text('请先核验 SSH 主机身份、密钥、Linux 权限和端口，已有实例请用恢复文件。'),deploy:PikaLang.text('部署未确认，请核对服务器状态后再继续。'),noSSH:PikaLang.text('未找到 Windows OpenSSH 客户端。'),pin:PikaLang.text('服务器证书不匹配，已停止连接'),denied:PikaLang.text('凭据失效、设备未授权或二维码已过期'),offline:PikaLang.text('连接失败，本机修改仍保留'),local:PikaLang.text('本地读写失败，请检查空间和系统密钥'),format:PikaLang.text('配置或数据格式不兼容'),quota:PikaLang.text('服务器空间不足'),busy:PikaLang.text('本地有未完成的操作，请稍后再试'),stale:PikaLang.text('其他设备刚刚提交了更改，请重新同步'),conflict:PikaLang.text('两台设备修改了同一项，请选择保留的冲突版本'),rollback:PikaLang.text('云端版本比本机旧，已停止同步'),size:PikaLang.text('同步内容超过服务器上限'),cancelled:PikaLang.text('已取消'),invalid:PikaLang.text('服务器未接受请求')};
 function error(e){return labels[e.message]||PikaLang.text('校验失败，未完成同步。请检查配对、网络或恢复文件。')}
 function stop(){
  clearInterval(poll);clearTimeout(deadline);cancelAnimationFrame(tick);
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  if(invite){const id=invite.id;invite=null;P.send(cfg,'cancel',{id}).catch(()=>{})}
  screen++
 }
 function message(s){status=s;const el=dlg.querySelector('.sync-state');if(el)el.textContent=s;badge()}
 function badge(){SyncStatus.update({cfg,busy,ready,offline,conflict})}
 function page(title,body){
  panel.clear();
  stop();dlg.innerHTML=PikaLang.text('<div class="sync-top"><strong></strong><button data-s="close" aria-label="关闭同步">×</button></div><div class="sync-body">')+body+'<div class="sync-state" role="status"></div></div>';
  dlg.querySelector('strong').textContent=title;message(status);if(!dlg.open)dlg.showModal()
 }
 const btn=(k,t,primary=false)=>'<button data-s="'+k+'" class="'+(primary?'accent-sync':'')+'">'+t+'</button>';
 const back=()=>btn('home',PikaLang.text('返回'));
 const last=()=>cfg?.last?new Date(cfg.last).toLocaleString(PikaLang.locale):PikaLang.text('尚未成功同步');
 const wizard=PikaSetup({dlg,page,home,reload,act,get:()=>cfg});
 const panel=DeviceSettings.attach(dlg,{
  get:()=>cfg,busy:()=>busy,schedule:setAuto,
  replace:async v=>{await S.save(v);cfg=v;review=null;conflict=offline=false;undo=null;setAuto()},
  act:async k=>{
   if(['deploy','agent','import','export'].includes(k))return wizard.run(k);
   if(k==='join'){
    page(PikaLang.text('扫码连接已有设备'),PikaLang.text('<p>选择另一台设备上的配对码图片，或使用配对文本。</p><input id="ds-qr" type="file" accept="image/png,image/jpeg,image/webp">')+btn('paste',PikaLang.text('使用配对文本'))+back());
    dlg.querySelector('#ds-qr').onchange=async e=>{
     const file=e.target.files[0];if(!file)return;
     try{
      if(file.size>8388608)throw Error();
      const bitmap=await createImageBitmap(file);
      const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
      const scale=Math.min(1,2048/Math.max(bitmap.width,bitmap.height));
      canvas.width=bitmap.width*scale;canvas.height=bitmap.height*scale;
      g.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      const code=jsQR(g.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
      if(!code?.data?.startsWith('{"pika":1,'))throw Error();await join(code.data)
     }catch{message(PikaLang.text('未识别到配对二维码'))}
    };return
   }
   if(k==='trial'){await act(k);return}
   if(k==='import'||k==='create')page(PikaLang.text('同步设置'),PikaLang.text('<p>正在验证服务器…</p>')+back());
   try{await act(k)}catch(e){home();toast(error(e))}
  }
 });
 function home(){
  if(!ready){toast(PikaLang.text('正在读取本机设置'));return}
  if(conflict){panel.clear();if(dlg.open)dlg.close();PikaResolution.show(review,answer=>sync(answer,true),()=>panel.home());return}
  stop();status='';panel.home()
 }
 function dirty(){return !SyncStatus.matches(cfg)||!!globalThis.PikaLookSync?.dirty()}
 const pulse=PikaPulse({
  enabled:()=>!!(ready&&cfg?.key&&cfg.auto&&!cfg.pending&&!conflict),
  blocked:()=>!!(busy||document.hidden||PikaResolution.busy()||SyncStatus.draft()||dlg.open),
  dirty,run:probe=>sync(null,false,probe)
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pulse.wake()});
 function setAuto(){
  pulse.start();
  clearInterval(window.pikaInterval);
  if(cfg?.key&&cfg.auto)window.pikaInterval=setInterval(()=>auto(),(cfg.minutes||30)*60000);
  badge()
 }
 async function reload(){const v=await S.load();if(v?.error)throw Error('local');cfg=v;ready=true;setAuto()}
 async function sync(choice,manual=true,probe=false){
  if(!cfg?.key||busy)return 'busy';if(cfg.pending&&!cfg.owner){home();return}
  busy=true;clearTimeout(retry);message(PikaLang.text('正在同步…'));
  try{
   if(manual)pulse.manual();
   if(probe&&!dirty()){
    const changed=await P.changed(cfg);
    if(!changed&&!dirty()){offline=false;return 'idle'}
   }
   await P.sync(cfg,choice);review=null;conflict=false;offline=false;failures=0;message(PikaLang.text('已同步 · ')+last());if(sel)PikaFiles.mount(sel);
   if(manual&&!dlg.open)toast(PikaLang.text('所有任务已同步'));
   return 'changed';
  }catch(e){
   conflict=e.message==='conflict';review=conflict?e.review:null;
   if(e.message!=='busy')offline=true;
   message(error(e));
   if(manual&&!dlg.open){if(conflict)home();else toast(error(e))}
   if(['busy','offline','stale'].includes(e.message)&&cfg?.auto)retry=setTimeout(auto,e.message==='offline'?Math.min(60000,3500*2**Math.min(failures++,4)):2600)
   return e.message==='busy'?'busy':'error'
  }finally{busy=false;badge();pulse.finish();if(dlg.open&&dlg.querySelector('.sync-summary')){const m=status;home();message(m)}}
 }
 async function auto(){if(!busy&&cfg?.auto&&cfg.key&&!cfg.pending&&!conflict&&!dlg.open&&(!S.mobile||!document.hidden))await sync(null,false)}
 function edited(){badge();pulse.edited()}
 function waiting(fn){
  const t=screen;let working=false;
  deadline=setTimeout(()=>{if(t===screen){stop();home();message(PikaLang.text('配对已超时，请重新扫码'))}},300000);
  poll=setInterval(async()=>{
   if(working||screen!==t)return;working=true;
   try{const result=await fn();if(result&&t===screen){clearInterval(poll);await result()}}
   catch(e){if(t===screen){message(error(e));if(e.message==='denied')clearInterval(poll)}}finally{working=false}
  },1800)
 }
 async function offer(){
  page(PikaLang.text('添加设备'),PikaLang.text('<div id="sync-qr"></div><div id="sync-match"><p>打开手机上的 Pika，点齿轮 → 同步设置 → 扫码连接已有设备。</p></div><details><summary>无法扫码？</summary>')+btn('text',PikaLang.text('显示配对文本'))+'</details>');
  message(PikaLang.text('正在生成二维码…'));const t=screen;
  let p;try{p=await P.invite(cfg)}catch(e){if(t===screen){home();message(error(e))}return}
  if(t!==screen||!dlg.open)return;
  invite=p;
  const qr=qrcode(0,'M');qr.addData(p.code);qr.make();
  dlg.querySelector('#sync-qr').innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});
  message(PikaLang.text('仅限本人扫码 · 5 分钟内有效'));
  waiting(async()=>{
   const v=await P.check(cfg,p);if(!v)return;
   return ()=>{
    dlg.querySelector('#sync-qr').replaceChildren();dlg.querySelector('details')?.remove();
    dlg.querySelector('#sync-match').innerHTML=PikaLang.text('<p>手机上也显示这组号码吗？</p><h2>')+v+'</h2>'+btn('grant',PikaLang.text('一致，允许连接'),true);
    message(PikaLang.text('若号码不一致，请关闭窗口。'))
   }
  })
 }
 async function join(code){
  page(PikaLang.text('连接电脑'),PikaLang.text('<p>正在安全连接…</p>'));message('');const t=screen;
  let p;try{p=await P.join(code.trim())}catch(e){if(screen===t){home();message(PikaLang.text('无法使用这个二维码，请重新扫描。'))}return}
  if(t!==screen)return;
  page(PikaLang.text('等待电脑确认'),'<h2>'+p.verify+PikaLang.text('</h2><p>核对号码后，在电脑上允许连接。</p>'));message('');
  waiting(async()=>{
   const c=await P.collect(p);if(!c)return;
   return async()=>{
    try{
     stop();
     if(c.trial&&S.mobile){if(!PikaPrivate.enterTrial())throw Error('local');window.songjian.reload(true);data=host.snapshot();undo=null;navigate('all')}
     cfg={...c,pending:false,auto:true,minutes:30};await S.save(cfg);setAuto();
     page(PikaLang.text('同步设置'),PikaLang.text('<p>连接成功，正在同步任务…</p>'));
     await sync(null,false);if(cfg.last){dlg.close();navigate('all');toast(PikaLang.text('已连接，任务已同步'))}else{const msg=status;home();message(msg)}
    }catch(e){home();message(error(e))}
   }
  })
 }
 function confirmJoin(){home()}
 async function act(k,secret){
  if(k==='trial'){await S.native({kind:'trial'});dlg.close();return}
  if(k==='close'){dlg.close();return}
  if(busy)return;
  if(k==='home'){wizard.stop();status='';home();return}

  if(k==='first')return confirmJoin();
  if(k==='ping'){message(PikaLang.text('正在核验服务器…'));await P.send(cfg,'devices');message(PikaLang.text('连接正常 · 证书与设备身份已验证，未传输任务'));return}
  
  if(k==='invite')return offer();
  if(k==='text'&&invite){const a=document.createElement('textarea');a.readOnly=true;a.value=invite.code;dlg.querySelector('[data-s=text]').replaceWith(a);a.select();return}
  if(k==='grant'&&invite){
   const p=invite;await P.grant(cfg,p);invite=null;dlg.close();toast(PikaLang.text('已连接，正在自动同步'));await sync(null,false);return
  }
  if(k==='preferences'){stop();return panel.home()}
  if(k==='paste'){page(PikaLang.text('使用配对文本'),PikaLang.text('<textarea id="sync-text" placeholder="粘贴电脑上的配对文本"></textarea>')+btn('submit',PikaLang.text('连接'),true)+back());return}
  if(k==='leave'){
   if(!PikaPrivate.leaveTrial())throw Error('local');
   window.songjian.reload(true);data=host.snapshot();undo=null;cfg=null;setAuto();dlg.close();navigate('day');return
  }
  if(k==='submit')return join(dlg.querySelector('#sync-text').value);
  if(k==='import'){
   const v=(await S.native({kind:'recover',secret})).value;
   if(!v.owner||await E.sha(v.key)!==v.space)throw Error('format');
   await P.send(v,'resume');const r=await P.send(v,'get');if(r.rev)await E.unlock(v.key,v.space+'/tasks/'+r.rev,r.cipher);
   cfg={...v,rev:0,auto:false,pending:true};cfg.auto=true;cfg.pending=false;await S.save(cfg);setAuto();home();return sync()
  }
  if(k==='create'){
   const r=await P.send(cfg,'get');if(r.rev){message(PikaLang.text('云端已有数据，请使用恢复文件'));return}
   const key=E.random();cfg={...cfg,key,space:await E.sha(key),rev:0,auto:true,pending:false};
   await S.save(cfg);setAuto();await sync(null,false);if(!cfg.last){const m=status;home();toast(m);return}return offer()
  }
  if(k==='export'){await S.native({kind:'export',value:cfg});message(PikaLang.text('恢复文件已保存，请妥善保管'));return}
  if(k==='start'){cfg.pending=false;cfg.auto=true;await S.save(cfg);setAuto();dlg.close();return sync()}
 }
 dlg.addEventListener('click',async e=>{
  const b=e.target.closest('[data-s]');if(!b)return;
  b.disabled=true;try{await act(b.dataset.s)}catch(err){message(error(err))}finally{b.disabled=false}
 });
 dlg.onchange=async e=>{if(!['sync-auto','sync-every'].includes(e.target.id))return;cfg.auto=dlg.querySelector('#sync-auto').checked;cfg.minutes=+dlg.querySelector('#sync-every').value;try{await S.save(cfg);setAuto();message(PikaLang.text('同步设置已保存'))}catch(e){message(error(e))}};
 dlg.onclose=()=>{if(!dlg.open)stop()};
 function mount(){
  SyncStatus.mount(async()=>{
   if(!ready||busy)return;
   if(!cfg?.key||cfg.pending)return;if(conflict)return home();
   await sync(null,true)
  });
  badge()
 }
 mount();
 reload().then(async()=>{
  if(!host.trial?.())return auto();
  navigate('in');
  if(cfg?.key&&!cfg.trial){cfg.trial=true;await S.save(cfg)}
  if(cfg?.key&&!cfg.pending)await auto();
 }).catch(e=>{ready=true;message(error(e))});
 setInterval(()=>{if(host.trial?.()||cfg?.trial)auto()},12000);
 window.addEventListener('online',pulse.wake);
 window.addEventListener('focus',pulse.wake);
 function files(id,rows,list){
  PikaFileSync.decorate(cfg,id,rows,list,async action=>{
   if(busy){toast(PikaLang.text('正在同步，请稍后再试'));return}
   busy=true;badge();
   try{await action();if(sel===id)PikaFiles.mount(id);toast(PikaLang.text('附件传输完成'))}
   catch(e){if(e.message==='conflict'){conflict=true;review=e.review;home()}else toast(error(e))}
   finally{busy=false;badge();pulse.finish()}
  })
 }
 return {mount,home,edited,sync,reload,auto,files,close:()=>{if(PikaResolution.close())return true;if(!dlg.open)return false;dlg.close();return true}}
})();
