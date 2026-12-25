/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
globalThis.PikaSetup=({dlg,page,home,reload,act,get})=>{
 const S=SyncIO;
 let timer=0,seq=0,working=false;
 const errors={
  pair:PikaLang.text('配对结果无效或已过期，请重新检查。'),identity:PikaLang.text('服务器身份不匹配。已停止，未发送登录信息。请先确认服务器是否更换。'),
  login:PikaLang.text('登录未通过。请检查用户名、登录方式和密码或私钥口令。'),
  network:PikaLang.text('未连接到服务器，请检查地址和 SSH 端口。'),
  timeout:PikaLang.text('连接超时，本机已保留进度。请检查网络后重试。'),
  privilege:PikaLang.text('登录成功，但部署需要 root 或免交互 sudo 权限。'),
  tools:PikaLang.text('需要支持 systemd 的 Linux 主机，并已安装 Python 3.9+、OpenSSL 和系统账户管理工具。'),
  port:PikaLang.text('服务器上的 8443 已被占用。保留了原服务，请使用其他符合条件的服务器。'),
  space:PikaLang.text('服务器剩余空间不足，至少需要 256 MiB。'),
  exists:PikaLang.text('已有同名账户或未知服务，无法确认归属。已停止，未覆盖。请核对服务器地址。'),
  legacy:PikaLang.text('检测到旧版 Pika 服务。请先备份并升级同步服务，再点检查并部署。'),
  inactive:PikaLang.text('现有同步服务未就绪。请先检查服务状态，恢复后重试。'),
  personalExists:PikaLang.text('这台服务器已建立独立空间。请导入该空间的恢复文件或使用已连接的设备配对。'),
  occupied:PikaLang.text('服务器已有任务，请使用原恢复文件或已有设备加入，不能创建新密钥。'),
  denied:PikaLang.text('无法验证设备身份，请使用正确的配置。'),key:PikaLang.text('请选择有效的本机 SSH 私钥文件。'),
  offline:PikaLang.text('端口尚未连通。请在云控制台的防火墙或安全组中允许 TCP 8443 入站。页面会自动复查，无需重新安装。'),
  pin:PikaLang.text('证书身份校验失败，已停止连接。请核对服务器证书。'),
  remote:PikaLang.text('未确认安装结果，已保存进度。请使用相同服务器信息重新检查，程序不会覆盖已有实例。'),
  noPending:PikaLang.text('没有待导入的配置。若安装中断，请用原登录信息继续检查。'),
  pendingOther:PikaLang.text('本机已有其他服务器的部署进度。为避免覆盖，请先处理原配置。'),
  format:PikaLang.text('请检查服务器地址、端口和登录信息。'),invalid:PikaLang.text('校验失败，请核对恢复口令或文件是否完整。'),
  cancelled:PikaLang.text('已取消，未启用同步。'),local:PikaLang.text('无法保存或读取本机配置，请确认文件位置和 Windows 账户。')
 };
 const btn=(k,s,primary=false)=>'<button data-z="'+k+'" class="'+(primary?'accent-sync':'')+'">'+s+'</button>';
 const note=s=>'<p class="sync-help">'+s+'</p>';
 function stop(){seq++;clearTimeout(timer);const p=dlg.querySelectorAll('[data-zpass]');for(const el of p)el.value=''}
 function say(s){const el=dlg.querySelector('.sync-state');if(el){el.setAttribute('role','status');el.textContent=s}}
 function view(t,b){stop();page(t,b)}
 function form(){
  view(PikaLang.text('自动部署'),PikaLang.text('<label>服务器地址<input id="zhost" type="text" placeholder="公网 IPv4" autocomplete="off"></label><label>用户名<input id="zuser" type="text" value="root" autocomplete="off"></label><label>登录方式<select id="zmode"><option value="password">密码</option><option value="key">SSH 私钥</option></select></label><label><span id="zlabel">登录密码</span><input id="zsecret" data-zpass type="password" autocomplete="off" maxlength="1024"></label><details><summary>高级设置</summary><label>SSH 端口<input id="zport" type="number" value="22" min="1" max="65535"></label></details>')+btn('run',PikaLang.text('检查并部署'),true));
  dlg.querySelector('[data-z=run]').insertAdjacentHTML('beforebegin',PikaLang.text('<section id="zpair" hidden><b>首次连接，确认是你的服务器</b><p>在云平台打开这台服务器的终端，粘贴并运行下方只读命令。复制返回的 PIKA- 开头的一行，粘贴到这里。</p><button data-z="copy-pair">复制配对命令</button><details><summary>查看命令</summary><code></code></details><input type="text" id="zreply" placeholder="粘贴配对结果" autocomplete="off"></section>'));
  for(const field of ['#zhost','#zport'])dlg.querySelector(field).oninput=()=>{dlg.querySelector('#zpair').hidden=true;dlg.querySelector('#zreply').value='';dlg.querySelector('[data-z=run]').textContent=PikaLang.text('检查并部署')};
  dlg.querySelector('#zmode').onchange=e=>{dlg.querySelector('#zlabel').textContent=e.target.value==='key'?PikaLang.text('私钥口令（可选）'):PikaLang.text('登录密码');dlg.querySelector('#zsecret').value=''}
 }
 function secret(exporting){
  view(exporting?PikaLang.text('保存恢复文件'):PikaLang.text('导入恢复文件'),note(exporting?PikaLang.text('请设置独立的恢复口令，至少 12 个字符。口令和文件请分开保管。'):PikaLang.text('输入保存恢复文件时设置的口令。旧版未加密文件可留空。'))+
  PikaLang.text('<input data-zpass id="zsecret" type="password" placeholder="恢复口令" maxlength="512" autocomplete="new-password">')+
  (exporting?PikaLang.text('<input data-zpass id="zrepeat" type="password" placeholder="再次输入" maxlength="512" autocomplete="new-password">'):'')+btn(exporting?'save':'restore',exporting?PikaLang.text('选择保存位置'):PikaLang.text('选择恢复文件'),true))
 }
 async function run(k){
  if(k==='copy-pair'){
   const a=document.createElement('textarea');a.value=dlg.querySelector('#zpair code').textContent;dlg.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();say(ok?PikaLang.text('命令已复制。请到云平台终端运行。'):PikaLang.text('展开查看命令后手动复制。'));return
  }
  if(k==='deploy')return form();
  if(k==='agent'){const prompt=window.songjian.agentPrompt();if(typeof prompt!=='string'){say(PikaLang.text('未找到随包部署说明，请检查安装。'));return}view(PikaLang.text('使用 AI 助手部署'),note(PikaLang.text('把指令发给这台电脑上的 AI 助手。它会找到安装目录、读取部署说明，先检查再等你确认。'))+'<textarea id="zprompt" readonly></textarea>'+btn('copy',PikaLang.text('复制部署指令'),true)+btn('handoff',PikaLang.text('导入本机部署结果')));dlg.querySelector('#zprompt').value=prompt;return}
  if(k==='copy'){const a=dlg.querySelector('#zprompt');a.select();if(!document.execCommand('copy'))return say(PikaLang.text('已选中指令，请按 Ctrl+C。'));return say(PikaLang.text('已复制，指令不含任何凭据。'))}
  if(k==='import'){view(PikaLang.text('导入已有配置'),btn('handoff',PikaLang.text('导入本机部署结果'),true)+btn('recover',PikaLang.text('使用恢复文件')));return}
  if(k==='recover'||k==='export')return secret(k==='export');
  if(k==='activate')return act('create');
  if(working)return;
  const id=seq;
  working=true;
  try{
   if(k==='run'||k==='handoff'){
    if(k==='run'){
     const val=n=>dlg.querySelector('#z'+n).value;
     const input={host:val('host').trim(),user:val('user').trim(),ssh:Number(val('port')),mode:val('mode')};
     const pair=dlg.querySelector('#zpair'),submit=dlg.querySelector('[data-z=run]');
     if(!input.host||!input.user||!input.ssh)return say(PikaLang.text('请填写服务器地址、用户名和端口'));
     if(pair.hidden){
      const r=await S.native({kind:'identify',input});
      if(id!==seq||!dlg.open)return;
      if(r.pair){
       pair.hidden=false;pair.querySelector('code').textContent=r.command;submit.textContent=PikaLang.text('确认并继续');say(PikaLang.text('配对结果 5 分钟内有效。'));pair.scrollIntoView({block:'nearest'});return
      }
     }else{
      input.receipt=val('reply').trim();
      if(!/^PIKA-[0-9a-f]{64}$/.test(input.receipt))return say(PikaLang.text('请粘贴云控制台返回的完整配对结果。'));
     }
     input.password=val('secret');
     if(input.mode==='password'&&!input.password)return say(PikaLang.text('请填写本次登录密码。'));
     dlg.querySelector('#zsecret').value='';pair.hidden=true;dlg.querySelector('#zreply').value='';submit.textContent=PikaLang.text('检查并部署');
     say(PikaLang.text('正在验证身份并检查环境…'));
     try{await S.native({kind:'deploy',input})}finally{input.password=''}
    }
    if(id!==seq||!dlg.open)return;
    say(PikaLang.text('正在验证加密连接和数据往返…'));
    await S.native({kind:'handoff'});await reload();
    if(id!==seq||!dlg.open)return;
    view(PikaLang.text('服务器已就绪'),PikaLang.text('<p>连接、设备授权和加密数据往返均已验证。</p>')+note(PikaLang.text('启用后将端到端加密同步任务、备注、头像和背景。附件按需上传。'))+btn('activate',PikaLang.text('启用同步并添加设备'),true)+btn('back',PikaLang.text('稍后设置')));
    return
   }
   if(k==='back')return home();
   if(k==='save'||k==='restore'){
    const secret=dlg.querySelector('#zsecret').value;
    if(k==='save'&&(secret.length<12||secret!==dlg.querySelector('#zrepeat').value))return say(PikaLang.text('请确认两次输入一致，且至少为 12 个字符。'));
    for(const el of dlg.querySelectorAll('[data-zpass]'))el.value='';
    if(k==='save'){await S.native({kind:'export',value:get(),secret});home();toast(PikaLang.text('已保存加密恢复文件'))}
    else await act('import',secret)
   }
  }catch(e){
   if(id!==seq||!dlg.open)return;
   if(e.message==='offline'&&['run','handoff'].includes(k)){
    view(PikaLang.text('等待服务器连通'),note(PikaLang.text('安装记录已保存在本机。请检查云平台入站规则。'))+btn('handoff',PikaLang.text('重新检测'),true));
    timer=setTimeout(()=>{if(dlg.open&&dlg.querySelector('[data-z=handoff]'))run('handoff')},12000)
   }
   say(errors[e.message]||errors.local)
  }finally{working=false}
 }
 dlg.addEventListener('close',stop);
 dlg.addEventListener('click',async e=>{const b=e.target.closest('[data-z]');if(!b)return;b.disabled=true;clearTimeout(timer);try{await run(b.dataset.z)}catch(err){say(errors[err.message]||errors.local)}finally{b.disabled=false}});
 return {run,stop}
};
