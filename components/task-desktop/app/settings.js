/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
globalThis.DeviceSettings=(()=>{
 const E=PikaEngine,P=PikaProtocol,S=SyncIO;
 const mobile=S.mobile;
 const glyphs={
  pc:'M3 4H21V16H3ZM9 20H15M12 16V20M6 12H18',
  phone:'M8 2.5H16Q19 2.5 19 6V18Q19 21.5 16 21.5H8Q5 21.5 5 18V6Q5 2.5 8 2.5ZM10 18H14',
  cloud:'M6 18Q2 18 2 14Q2 10 6 10C7 2 17 2 18 10C24 10 24 18 18 18ZM10 13L12 15L16 11',
  auto:'M4 11A8 8 0 0 1 19 8H14M19 8V3M20 13A8 8 0 0 1 5 16H10M5 16V21',
  go:'M8 4.5L15 12L8 19.5',back:'M19 12H4L10 6M4 12L10 18',
  leave:'M11 4H4V20H11M9 12H21L17 8M21 12L17 16',
  scan:'M8 4H4V8M16 4H20V8M4 16V20H8M16 20H20V16M2 12H22M9 8H15M9 16H15',
  edit:'M5 15L16 4L20 8L9 19L4 20ZM14 6L18 10M14 20H20',key:'M13 12A5.5 5.5 0 1 1 16 14L10 20H4V16H7V13H10ZM17 8H17.5',
  clock:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L8 14',plus:'M4.5 12H19.5M12 4.5V19.5',close:'M5.5 5.5L18.5 18.5M5.5 18.5L18.5 5.5'
 };
 const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[k]+'"/></svg>';
 const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const split='<div class="ds-rule"></div>';
 function row(icon,title,action,options={}){
  const {sub,trail,flat,style='',toggle}=options;
  return '<button type="button" class="ds-row '+style+'" data-d="'+action+'" '+(action==='invite'?'data-invite="true"':'')+(toggle!==undefined?'role="switch" aria-checked="'+toggle+'"':'')+'>'+svg(icon)+'<span>'+esc(title)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+(toggle!==undefined?'<i></i>':trail?'<em>'+esc(trail)+'</em>'+svg('edit'):flat?'':svg('go'))+'</button>'
 }
 const confirm=(k,label)=>PikaLang.text('<div class="ds-confirm"><button data-d="back">取消</button><button class="primary" data-d="')+k+'">'+label+'</button></div>';
 const input=(text,value)=>'<label class="ds-edit">'+text+'<input id="ds-input" maxlength="64" autocomplete="off" value="'+esc(value)+'"></label>';
 const desc=t=>'<p class="ds-info">'+esc(t)+'</p>';
 const now=()=>Math.floor(Date.now()/1000);
 function since(n){if(!n)return PikaLang.text('暂无记录');return now()-n<60?PikaLang.text('刚刚'):SyncStatus.relative(n*1000).replace(/同步$/,'')}
 function currentPlatform(){return mobile?'phone':'pc'}
 function defaultName(){return mobile?PikaPrivate.model():PikaLang.text('Windows 电脑')}
 async function labels(c,register=true){
  if(c.rotation)await P.recover(c);
  const me=await E.sha(c.auth),self={name:defaultName(),type:currentPlatform()};
  if(register)await P.send(c,'profile',{label:await E.box(c.key,c.space+'/name/'+me,self)});
  const r=await P.send(c,'devices');
  const list=await Promise.all(r.devices.map(async(d,i)=>{
   if(!/^[a-f0-9]{64}$/.test(d.hash))throw Error('format');
   const mine=d.hash===me;
   let label=mine?self:{name:PikaLang.text('已授权设备 ')+(i+1),type:'pc'};
   if(d.label){
    const v=await E.unlock(c.key,c.space+'/name/'+d.hash,d.label);
    if(typeof v.name==='string'&&v.name.trim()&&v.name.length<=64&&['pc','phone'].includes(v.type))label=v;
   }
   return {...d,...label,mine}
  }));
  const counts=new Map();
  for(const d of list){const n=(counts.get(d.name)||0)+1;counts.set(d.name,n);if(n>1)d.name+=' ('+n+')'}
  return {list,requests:r.requests||[]}
 }
 function attach(el,api){
  let pending,mode='',prev='',version=0,list=[],peer,locked=false,approval=null,poll=0,remote=false;
  const config=()=>api.get();
  function stop(){
   clearInterval(poll);version++;
  }
  function clear(){stop();mode='';prev='';el.classList.remove('ds');el.removeAttribute('data-mobile')}
  function close(){if(locked)return;clear();el.close()}
  function paint(k,title,body,parent=''){
   stop();mode=k;prev=parent;el.classList.add('ds');el.dataset.mobile=String(mobile);
   el.innerHTML='<div class="ds-head">'+(mobile||parent?PikaLang.text('<button data-d="back" aria-label="返回">')+svg('back')+'</button>':'')+'<h2>'+esc(title)+'</h2>'+(!mobile?PikaLang.text('<button data-d="close" aria-label="关闭">')+svg('close')+'</button>':'')+'</div><div class="ds-body">'+body+'<p class="ds-msg" role="status"></p></div>';
   if(!el.open)el.showModal();el.scrollTop=0;el.querySelector('.ds-body').scrollTop=0;
   return version
  }
  function say(s){const target=el.querySelector('.ds-msg');if(target)target.textContent=s}
  function back(){
   if(!mode||!el.open)return false;
   if(locked)return true;
   if(prev==='device')device();else if(prev==='server')server();else if(prev==='main')home();else close();
   return true
  }
  function report(e){
   const err={offline:PikaLang.text('暂时无法连接服务器，请稍后重试'),busy:PikaLang.text('正在同步，请稍后重试'),pin:PikaLang.text('证书与原服务器不匹配，未更改连接'),denied:PikaLang.text('授权已失效或当前设备没有此权限'),invalid:PikaLang.text('服务端不支持此操作，请检查版本'),format:PikaLang.text('设备信息校验失败'),local:PikaLang.text('本机设置保存失败'),cancelled:PikaLang.text('已取消')};
   say(({stale:PikaLang.text('请先同步最新任务再重试'),busy:PikaLang.text('请先完成同步再试'),quota:PikaLang.text('服务器空间不足，未完成更换')})[e.message]||err[e.message]||PikaLang.text('操作未完成，请检查连接后重试'))
  }
  async function home(){
   const c=config();remote=false;
   if(c?.owner&&c.auth&&!c.key){
    paint('main',PikaLang.text('同步设置'),desc(PikaLang.text('服务器已就绪，尚未上传任务。启用后将加密上传本机任务和备注，附件按需上传。'))+row('cloud',PikaLang.text('启用同步并添加设备'),'create'));return
   }
   if(!c?.key){
    let body=row('scan',PikaLang.text('扫码连接已有设备'),'join')+row('cloud',PikaLang.text('配置同步服务器'),'setup');
    if(c?.trialAvailable)body+=split+row('pc',PikaLang.text('打开同步测试'),'trial',{style:'ds-blue'});
    if(c?.former)body+=split+row('auto',PikaLang.text('重新连接原服务器'),'resume');
    if(c?.localTrial&&mobile)body+=split+row('leave',PikaLang.text('返回原本地账户'),'exit');
    paint('main',PikaLang.text('同步设置'),body);return
   }
   const address=c.host+':'+c.port;
   const content=row('cloud',PikaLang.text('同步服务器'),'server',{sub:address,style:'ds-server'})+row('auto',PikaLang.text('自动同步'),'auto',{toggle:!!c.auto})+split+
    PikaLang.text('<h3>我的设备</h3><div class="ds-devices"></div><div class="ds-requests"></div>')+
    (c.owner===true?row('plus',PikaLang.text('添加设备'),'invite',{style:'ds-blue',flat:true}):'')+split+
    row('leave',PikaLang.text('断开同步'),'leave',{style:'ds-leave',flat:true});
   const stamp=paint('main',PikaLang.text('同步设置'),content);
   
   function draw(){
    el.querySelector('.ds-devices').innerHTML=list.map((d,i)=>row(d.type,d.name,'device-'+i,{trail:d.mine?PikaLang.text('本机'):'',style:d.mine?'ds-mine':''})).join('')
   }
   list=[{type:currentPlatform(),name:defaultName(),mine:true,owner:c.owner}];draw();
   try{
    const result=await (pending=labels(c));if(stamp!==version||!el.open)return;
    list=result.list;remote=true;draw();
    function updateRequests(requests){
     const previous=approval;approval=requests[0]||null;
     if(approval&&previous?.ticket===approval.ticket&&el.querySelector('[data-d=permit]'))return;
     const v=approval&&list.find(x=>x.hash===approval.hash);
     el.querySelector('.ds-requests').innerHTML=v?row('key',v.name+PikaLang.text(' 申请添加设备'),'permit',{style:'ds-blue'}):''
    }
    updateRequests(result.requests);
    let refreshing=false;
    poll=setInterval(async()=>{
     if(refreshing||document.hidden||locked||stamp!==version||!el.open)return;refreshing=true;
     try{
      const r=await labels(c,false);
      if(stamp!==version||!el.open||locked)return;
      const same=list.length===r.list.length&&list.every((x,i)=>x.hash===r.list[i].hash);
      list=r.list;
      if(!same)draw();
      else list.forEach((x,i)=>{
       const label=el.querySelector('[data-d="device-'+i+'"] span');
       if(label&&label.textContent!==x.name)label.textContent=x.name
      });
      updateRequests(r.requests||[])
     }catch{}finally{refreshing=false}
    },4000)
   }catch(e){if(stamp===version)report(e)}
  }
  function server(){
   const c=config();
   paint('server',PikaLang.text('同步服务器'),row('cloud',c.host+':'+c.port,'change')+split+
   (c.owner&&!mobile?row('key',PikaLang.text('保存恢复文件'),'export'):'')+row('auto',PikaLang.text('检查连接'),'ping')+row('go',PikaLang.text('获取此服务器版本源码'),'source')+
   (mobile&&c.trial?split+row('leave',PikaLang.text('返回原本地账户'),'leave',{flat:true}):''),'main')
  }
  function device(){
   let html=row('edit',peer.name,'rename')+'<div class="ds-row">'+svg('clock')+PikaLang.text('<span>上次同步</span><em>')+esc(since(peer.synced))+'</em></div>';
   if(config().owner&&!peer.mine&&!peer.owner)html+=split+row('leave',PikaLang.text('移除此设备'),'remove',{flat:true});
   paint('device',PikaLang.text('设备详情'),html,'main')
  }
  function confirmExit(self){
   const c=config();
   let body=desc(self?PikaLang.text('这台设备将停止同步，已下载的任务和附件保留在本机。其他设备不受影响。'):PikaLang.text('「')+peer.name+PikaLang.text('」将无法继续同步，已下载的数据仍保留在该设备。将更换密钥并断开其余配对设备，其他设备需重新扫码。旧恢复文件将失效，请重新导出。'));
   if(self&&el.ownerDocument.querySelector('#sync-entry')?.dataset.phase!=='ok')body+=desc(PikaLang.text('尚未上传的修改将只保留在本机。'));
   if(self&&mobile&&c.trial)body+=PikaLang.text('<label class="ds-check"><input type="checkbox" id="go-personal"> 断开后返回原本地账户</label>');
   paint(self?'disconnect':'remove',self?PikaLang.text('断开同步？'):PikaLang.text('移除此设备？'),body+confirm(self?'leave-now':'remove-now',self?PikaLang.text('确认断开'):PikaLang.text('确认移除')),self?'main':'device')
  }
  async function go(op){
   const c=config();
   if(op==='close')return close();
   if(op==='back')return back();
   if(op==='server')return server();
   if(op==='source'){
    try{
     const {files}=await P.send(c,'source');
     const clean={};
     for(const key of ['service.py','install.py','LICENSE','NOTICE','COPYRIGHT']){
      if(typeof files?.[key]!=='string'||!files[key])throw Error('invalid');
      clean[key]=files[key]
     }
     const text=JSON.stringify(clean,null,2);
     if(mobile){if(!PikaAndroid.saveSource(text))throw Error('local')}
     else await S.native({kind:'save-source',text})
    }catch(e){if(e.message!=='cancelled')say(e.message==='invalid'?PikaLang.text('此服务未提供源码，请联系部署者。'):PikaLang.text('获取失败，请检查连接或保存位置。'))}
    return
   }
   if(op==='setup'){
    if(mobile)return paint('setup',PikaLang.text('配置同步服务器'),desc(PikaLang.text('在已连接的电脑上选择添加设备，使用配对文本即可安全导入地址和凭据。'))+PikaLang.text('<textarea id="ds-code" placeholder="粘贴配对文本"></textarea>')+confirm('paste',PikaLang.text('连接')),'main');
    return paint('setup',PikaLang.text('配置同步服务器'),c?.owner?row('cloud',PikaLang.text('启用已配置服务器'),'create'):row('cloud',PikaLang.text('自动部署'),'deploy',{sub:PikaLang.text('使用服务器登录信息')})+row('pc',PikaLang.text('使用 AI 助手部署'),'agent',{sub:PikaLang.text('复制部署指令')})+row('key',PikaLang.text('导入已有配置'),'import'),'main')
   }
   if(op==='join'||op==='trial'||op==='create'||op==='deploy'||op==='agent'||op==='import'||op==='paste'){
    const code=el.querySelector('#ds-code')?.value.trim();
    if(op==='paste'&&!code)return say(PikaLang.text('请输入配对文本'));
    clear();return api.act(op,code)
   }
   if(!c?.key&&op!=='resume'&&op!=='exit')return home();
   if(op==='ping'){say(PikaLang.text('正在检查…'));await P.send(c,'devices');say(PikaLang.text('连接正常'));return}
   if(op==='export'){clear();return api.act('export')}
   if(op==='auto'){
    const old=c.auto;c.auto=!old;
    try{await S.save(c);api.schedule();el.querySelector('[data-d=auto]').setAttribute('aria-checked',String(c.auto))}
    catch(e){c.auto=old;throw e}return
   }
   if(op==='change'){paint('change',PikaLang.text('更换服务器'),input(PikaLang.text('服务器地址'),c.host+':'+c.port)+desc(PikaLang.text('只可更换同一台服务器的连接地址。连接其他空间请先断开。'))+confirm('apply',PikaLang.text('保存')),'server');return}
   if(op==='apply'){
    const parts=el.querySelector('#ds-input').value.trim().split(':');
    if(parts.length>2)throw Error('format');
    const v={...c,host:parts[0],port:parts[1]?Number(parts[1]):c.port};
    await P.send(v,'devices');await api.replace(v);server();return
   }
   if(op.startsWith('device-')){
    const selected=list[Number(op.slice(7))];
    if(!selected)return;
    if(!remote){const v=version;await pending;if(!el.open||version!==v)return}
    peer=list.find(d=>selected.mine?d.mine:d.hash===selected.hash);
    if(!peer?.hash)return say(PikaLang.text('设备已变更，请返回后重试'));
    if(peer.mine)return go('rename');
    device();return
   }
   if(op==='rename'){
    paint('rename',peer.mine?PikaLang.text('重命名本机'):PikaLang.text('重命名设备'),input(PikaLang.text('设备名称'),peer.name)+confirm('save',PikaLang.text('保存')),peer.mine?'main':'device');
    const i=el.querySelector('input');i.focus();i.select();return
   }
   if(op==='save'){
    const name=el.querySelector('input').value.trim();
    if(!name||/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(name))return say(PikaLang.text('请输入有效的设备名称'));
    if(list.some(d=>d.hash!==peer.hash&&d.name===name))return say(PikaLang.text('该名称已被其他设备使用'));
    const latest=await labels(c,false);
    const item=latest.list.find(x=>x.hash===peer.hash);
    if(!item||item.label!==peer.label)return say(PikaLang.text('设备名称已变更，请返回查看后再修改'));
    if(latest.list.some(d=>d.hash!==peer.hash&&d.name===name))return say(PikaLang.text('该名称已被其他设备使用'));
    const label=await E.box(c.key,c.space+'/name/'+peer.hash,{name,type:peer.type});
    await P.send(c,'rename',{hash:peer.hash,label});await home();return
   }
   if(op==='leave'||op==='remove')return confirmExit(op==='leave');
   if(op==='remove-now'){if(api.busy())throw Error('busy');say(PikaLang.text('正在更换密钥，请保持应用开启'));await P.rotate(c,peer.hash);await home();say(PikaLang.text('密钥已更新，请重新保存恢复文件'));return}
   if(op==='exit'){if(!PikaPrivate.leaveTrial())throw Error('local');location.reload();return}
   if(op==='leave-now'){
    const personal=!!el.querySelector('#go-personal')?.checked;
    if(api.busy())throw Error('busy');
    const marker=c.owner?{former:{...c,auto:false}}:{localTrial:!!c.trial};
    await api.replace(marker);
    let failed=false;
    try{await P.send(c,'leave')}catch(e){failed=e.message!=='denied'}
    if(personal&&mobile){if(!PikaPrivate.leaveTrial())throw Error('local');location.reload();return}
    await home();say(failed?PikaLang.text('本机已断开。服务器未确认，可在管理设备上核对授权。'):PikaLang.text('已断开，本机任务已保留'));return
   }
   if(op==='resume'){
    const v=c.former;await P.send(v,'resume');await api.replace(v);await home();say(PikaLang.text('已重新连接，自动同步暂时关闭'));return
   }
   if(op==='permit'){
    const name=list.find(d=>d.hash===approval.hash)?.name;
    paint('permit',PikaLang.text('允许添加设备？'),desc(PikaLang.text('允许「')+name+PikaLang.text('」在 5 分钟内添加一台设备。只有本人操作时才允许。'))+confirm('approve',PikaLang.text('允许一次'))+row('leave',PikaLang.text('拒绝请求'),'deny',{flat:true}),'main');return
   }
   if(op==='approve'||op==='deny'){await P.send(c,'permit',{...approval,allow:op==='approve'});await home();return}
   if(op==='invite'&&c.owner===true){clear();return api.act('invite')}
  }
  el.addEventListener('click',async e=>{
   const button=e.target.closest('[data-d]');if(!mode||!button||locked)return;
   const op=button.dataset.d;
   if(['close','back'].includes(op)){go(op);return}
   if(api.busy())return say(PikaLang.text('正在同步，请稍后再试'));
   locked=true;button.disabled=true;
   try{await go(op)}catch(e){if(mode)report(e);else toast(PikaLang.text('操作未完成，请检查连接'))}
   finally{locked=false;if(button.isConnected)button.disabled=false}
  });
  el.addEventListener('keydown',e=>{if(mode&&e.key==='Enter'&&e.target.id==='ds-input'&&!e.isComposing){e.preventDefault();el.querySelector('.primary')?.click()}});
  el.addEventListener('cancel',e=>{if(mode){e.preventDefault();e.stopImmediatePropagation();back()}},true);
  el.addEventListener('close',()=>{if(!el.open)clear()});
  return {home,clear,back,active:()=>!!mode}
 }
 return {attach,labels}
})();
