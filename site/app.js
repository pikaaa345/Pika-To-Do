const images=SHOTS;
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
let lang='zh',theme=0,device='desk',view=0,slide=0;
const choose=(z,e)=>lang==='zh'?z:e;
const scenes=['lake','evening','pine'];
const names=[['湖畔晨光','Morning lake'],['暮色山谷','Dusk valley'],['松林薄雾','Misty pines']];
const views=['day','detail','notes'];
const get=(type,key)=>images[lang+'-'+type+'-'+key];
const icon=n=>'<svg aria-hidden="true" class="ic"><use href="#i-'+n+'"/></svg>';
const gallery=$('#gallery'),panel=$('#panel');
function updateViews(){
 const keys=[scenes[theme],'detail','notes'];
 const title=[choose('我的一天','My Day'),choose('任务详情','Task details'),choose('笔记与公式','Notes and equations')];
 all('[data-device]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.device===device));
 all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===views[view]));
 for(const [el,i] of [[$('#feature-image img'),view],[$('.hero-img img'),slide]]){
  el.src=get(device,keys[i]);el.alt=(device==='desk'?'Windows · ':'Android · ')+title[i]+choose('（示例）',' · Sample data');
 }
 $('#gallery-title').textContent=title[slide]+'   '+(slide+1)+' / 3';
 $('#feature-image').setAttribute('aria-label',choose('放大查看','Enlarge')+' '+title[view]);
}
function setScene(index){
 theme=index;document.body.dataset.theme=theme;
 $('#wide').src=get('desk',scenes[theme]);$('#phone').src=get('mobile',scenes[theme]);
 $('#land-name').textContent=names[theme][lang==='zh'?0:1];
 $('.showcase').style.setProperty('--screen',['#204364','#392f5d','#124745'][theme]);
 $('.showcase').style.setProperty('--bottom',['#102b41','#2c193e','#0d343b'][theme]);
 all('[data-theme]').filter(b=>b.tagName==='BUTTON').forEach(b=>{
  const n=+b.dataset.theme;b.setAttribute('aria-pressed',theme===n);b.title=names[n][lang==='zh'?0:1];b.setAttribute('aria-label',choose('切换至','Switch to ')+b.title);
 });
 vista($('#scenery'),theme);updateViews()
}
function translate(){
 const english=lang==='en';$('#readguide').href='#ai';
 document.documentElement.lang=english?'en':'zh-CN';document.title=choose('Pika To-Do · 你的任务，由你掌控','Pika To-Do · Your tasks. Your way.');
 $('#lang span').textContent=choose('EN','中文');$('#lang').setAttribute('aria-label',choose('Switch to English','切换为简体中文'));
 for(const [s,z,e] of [['.close','关闭','Close'],['#menu','菜单','Menu'],['.full','放大','Enlarge'],['#prev','上一张','Previous'],['#next','下一张','Next'],['.theme-picker','切换风景','Switch landscape'],['.monitor','查看 Windows 界面','Preview Windows'],['.pixel','查看 Android 界面','Preview Android']])all(s).forEach(el=>el.setAttribute('aria-label',choose(z,e)));
 setScene(theme);
}
function draw(){vista($('#scenery'),theme);all('.theme-picker canvas').forEach((c,i)=>vista(c,i,true))}
let resize;new ResizeObserver(()=>{cancelAnimationFrame(resize);resize=requestAnimationFrame(draw)}).observe($('.hero'));
function toggleMenu(open){$('#navigation').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)}
$('#menu').onclick=()=>toggleMenu(!$('#navigation').classList.contains('open'));
$('#lang').onclick=()=>{lang=lang==='zh'?'en':'zh';toggleMenu(false);translate();drawExample()};
all('nav a').forEach(a=>a.onclick=()=>toggleMenu(false));
addEventListener('click',e=>{if(!e.target.closest('header'))toggleMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
all('[data-view]').forEach((b,i)=>b.onclick=()=>{view=i;updateViews();if(innerWidth<790)$('#feature-image').closest('.feature-preview').scrollIntoView({block:'nearest'})});
all('[data-device]').forEach(b=>b.onclick=()=>{device=b.dataset.device;updateViews()});
all('.theme-picker button').forEach((b,i)=>b.onclick=()=>setScene(i));
function openGallery(type,i){device=type;slide=i;updateViews();gallery.showModal()}
$('#preview').onclick=()=>openGallery(innerWidth<720?'mobile':'desk',0);
all('[data-gallery]').forEach(b=>b.onclick=()=>openGallery(b.dataset.gallery,0));
all('[data-zoom]').forEach(b=>b.onclick=()=>openGallery(device,view));
function move(step){slide=(slide+step+3)%3;updateViews()}
$('#next').onclick=()=>move(1);$('#prev').onclick=()=>move(-1);
gallery.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}};
let start=null;
$('.hero-img').addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0].clientX:null},{passive:true});
$('.hero-img').addEventListener('touchend',e=>{if(start!==null&&e.changedTouches.length===1){const d=start-e.changedTouches[0].clientX;if(Math.abs(d)>54)move(Math.sign(d))}start=null},{passive:true});
all('dialog').forEach(d=>{d.querySelector('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}});
const asset=DOWNLOAD_BASE;
const file=(id,title,desc,filename)=>'<a class="download-row" download href="'+asset+filename+'">'+icon(id)+'<div><strong>'+title+'</strong><small>'+desc+'</small></div>'+icon('download')+'</a>';
function openPanel(key){
 toggleMenu(false);let title,body;
 if(key==='mcp'){title=choose('接入 MCP','Connect via MCP');body=mcpPanel()}else if(key==='source'){
  title=choose('源码与许可','Source & licenses');
  body='<p>'+choose('{{tag}} 源码包括 Windows、Android 和自托管服务。请将下载文件与同版校验清单核对。','The {{tag}} source includes Windows, Android and the self-hosted service. Check downloads against the checksums for this release.')+'</p>'+file('code',choose('获取完整源码','Download source'),choose('ZIP · 含构建说明和测试','ZIP · Includes build instructions and tests'),'Pika-Source-Win{{windows}}-Android{{android}}.zip')+'<p>'+choose('客户端使用 GPLNC-1.0，服务端使用 AGPLNC-1.0。两者均含 No Claude 限制，详情请阅读源码中的 LICENSE.md。','The clients use GPLNC-1.0 and the server uses AGPLNC-1.0. Both are source-available licenses with No Claude restrictions. See LICENSE.md in the archive.')+'</p>'
 }else if(key==='download'){
  title=choose('下载 Pika To-Do','Download Pika To-Do');
  body='<p>'+choose('{{tag}} 候选版 · 中英文随系统切换','{{tag}} candidate · Chinese and English follow your system language')+'</p>'+
   file('windows','Windows x64','{{windows}} · ZIP','Pika-Windows-{{windows}}-x64.zip')+
   file('android','Android 9+','{{android}} · APK','Pika-Android-{{android}}-release.apk')+
   '<p>'+choose('Windows 包使用本地自签名证书。请先核对指纹，勿关闭系统防护。','Windows uses a self-signed certificate. Verify its fingerprint and keep system protections on.')+'</p>'+
   '<p>'+choose('Android 包供新用户安装。旧测试版签名不同，请勿卸载原应用，以免丢失数据。','Android is for new installations. Keep any existing test app installed to avoid data loss from a signing-key change.')+'</p>'+
   '<a class="under" download href="'+asset+'SHA256SUMS.txt">'+choose('下载 SHA-256 校验清单','Download SHA-256 checksums')+'</a>'
 }else{
  title=choose('连接电脑与手机','Connect your devices');
  const steps=lang==='zh'?['准备一台自己管理的 Linux 服务器，确认两台设备都能连接同步端口。','在 Windows 打开「设置 → 同步设置 → 配置同步服务器」，按提示自动部署。已有空间请使用恢复文件。','启用同步后，在 Windows 选择「添加设备」。在 Android 的同步设置里拍摄配对码，核对两端号码后批准。']:['Prepare a Linux server you control. Both devices need access to its sync port.','In Windows settings, open Sync settings and configure your server. Use a recovery file for an existing space.','Enable sync and select Add device on Windows. Scan the code from Android sync settings. Compare the codes before approving.'];
  body='<ol>'+steps.map(x=>'<li>'+x+'</li>').join('')+'</ol><p>'+choose('请离线保管恢复文件。不需要同步时，两端都可以独立使用。','Keep your recovery file offline. Both apps work independently without sync.')+'</p>'
 }
 if(!asset && (key==='source'||key==='download')){
 const box=document.createElement('div'); box.innerHTML=body;
 box.querySelectorAll('a[download]').forEach(link=>{
 const name=document.createElement('code');name.className='artifact-name';name.textContent=link.getAttribute('href');link.replaceWith(name)
 });
 body='<p>'+choose('这是仓库预览，以下文件需从相应版本的发布页获取。','Repository preview. Look for these files in the matching release.')+'</p>'+box.innerHTML
 }
 $('#dialog-title').textContent=title;$('#content').innerHTML=body;panel.showModal();panel.scrollTop=0;if(key==='mcp')bindConfig()
}
all('[data-open]').forEach(b=>b.onclick=()=>openPanel(b.dataset.open));
translate();draw();
const examples=[
 {prompt:['今天哪两件事最重要？','Which tasks did I star for today?'],title:['今天有两件标星任务','Two starred tasks for today'],rows:[['整理新一期视频的脚本','傍晚去湖边散步'],['Outline the next video','Take a walk by the lake']],key:'task_today',args:{limit:30}},
 {prompt:['查一下我的阅读计划。','Find my reading plan.'],title:['找到一项阅读任务','One reading task'],rows:[['读完《小王子》第五章','提醒时间 · 14:30'],['Finish The Little Prince, Ch. 5','Reminder · 2:30 PM']],key:'task_search',args:{query:['小王子','Little Prince']}},
 {prompt:['视频脚本还差哪几步？','What’s left on the video script?'],title:['已完成 1 步，还剩 2 步','1 step done, 2 to go'],rows:[['确认分镜','补充素材'],['Review the storyboard','Add footage']],key:'task_children',args:{id:'demo-video',recursive:true}}
];
let sample=0;
function drawExample(){
 const k=lang==='en'?1:0,ex=examples[sample];
 all('[data-sample]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.sample===sample));
 $('#prompt').textContent=ex.prompt[k];$('#result-title').textContent=ex.title[k];
 $('#example-result').replaceChildren(...ex.rows[k].map(t=>{let li=document.createElement('li');li.textContent=t;return li}));
 $('#tool-name').textContent=ex.key;
 const args=ex.args.query?{query:ex.args.query[k]}:ex.args;
 $('#sample-code').textContent=JSON.stringify({method:'tools/call',params:{name:ex.key,arguments:args}},null,2)
}
all('[data-sample]').forEach(b=>b.onclick=()=>{sample=+b.dataset.sample;drawExample()});
function mcpPanel(){
 return '<p>'+choose('在 Windows 上打开一次 Pika To-Do。把下方示例路径改为你电脑上的 PikaCLI.exe。它和 Pika To-Do.exe 在同一目录。','Open Pika To-Do once on Windows. Enter the full path to PikaCLI.exe, next to Pika To-Do.exe.')+'</p>'+
 '<label class="path-label" for="cli-path">'+choose('程序路径（只在本页处理）','CLI path (processed on this page only)')+'</label>'+
 '<input spellcheck="false" id="cli-path" aria-describedby="field-note" autocomplete="off" value="C:\\Apps\\Pika-To-Do\\PikaCLI.exe">'+
 '<p id="field-note"></p><pre class="config" id="json"></pre><button class="primary" id="copy">'+icon('code')+choose('复制只读配置','Copy read-only config')+'</button>'+
 '<p id="copied" role="status"></p><p>'+choose('这是常用的 mcpServers JSON 格式。按客户端要求合并配置，重载后先试 task_lists。其他客户端可手动选择 stdio，命令填上述路径，参数填 mcp。','This example uses the mcpServers JSON format. Merge it into your client config and reload, then test task_lists. In other clients use stdio with the path above and argument mcp.')+'</p>'+
 '<details class="tools"><summary>'+choose('查看 7 个只读工具','Browse 7 read-only tools')+'</summary><p>task_lists · task_list · task_today · task_search · task_get · task_children · task_history</p></details><p class="safety">'+choose('云端 AI 可能接收你授权读取的任务内容。设备间加密不覆盖第三方 AI 的处理过程。','A cloud AI may receive the tasks you let it read. Device sync encryption does not cover external AI processing.')+'</p>'
}
function bindConfig(){
 const box=$('#cli-path'),btn=$('#copy'),code=$('#json');
 function update(){
  const path=box.value.trim().replaceAll('/','\\');
  const valid=/^[a-z]:\\(?:[^\\<>:"|?*\x00-\x1f]+\\)*PikaCLI\.exe$/i.test(path)&&!path.split('\\').some(s=>s==='.'||s==='..'||/[. ]$/.test(s));
  btn.disabled=!valid;box.setAttribute('aria-invalid',!valid);$('#copied').textContent='';
  $('#field-note').textContent=valid?choose('本机 stdio · 默认只读','Local stdio · Read-only by default'):choose('请输入以 PikaCLI.exe 结尾的 Windows 绝对路径。','Enter an absolute Windows path ending in PikaCLI.exe.');
  code.textContent=valid?JSON.stringify({mcpServers:{'pika-todo':{command:path,args:['mcp']}}},null,2):''
 }
 box.oninput=update;update();
 btn.onclick=async()=>{
  try{await navigator.clipboard.writeText(code.textContent);$('#copied').textContent=choose('已复制。请核对路径后再使用。','Copied. Verify the path before use.')}
  catch{
   const range=document.createRange();range.selectNodeContents(code);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
   const ok=document.execCommand('copy');$('#copied').textContent=ok?choose('已复制只读配置。','Copied read-only config.'):choose('已选中配置，请手动复制。','Configuration selected. Copy it manually.')
  }
 }
}
drawExample();

const guides=DOCUMENTATION;
$('#readguide').onclick=e=>{
 e.preventDefault();
 $('#dialog-title').textContent=choose('AI 接入指南','AI setup guide');
 const holder=$('#content');holder.replaceChildren();
 const link=document.createElement('a');link.className='under';link.download=lang==='zh'?'AGENT.md':'AGENT.en.md';link.href='data:text/markdown;charset=utf-8,'+encodeURIComponent(guides[lang]);link.textContent=choose('下载 AGENT.md','Download AGENT.en.md');holder.append(link);
 let pre=null;
 for(let line of guides[lang].split('\n')){
 if(line.startsWith('\x60\x60\x60')){if(pre)pre=null;else{pre=document.createElement('pre');pre.className='config';holder.append(pre)}continue}
 if(pre){pre.textContent+=line+'\n';continue}
 if(!line.trim()||line.startsWith('# '))continue;
 const el=document.createElement(line.startsWith('## ')?'h4':'p');el.textContent=line.replace(/^## /,'').replace(/^- /,'• ');holder.append(el);
 }
 panel.showModal();panel.scrollTop=0
};
