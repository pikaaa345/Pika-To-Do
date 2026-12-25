/* Pika To-Do · GitHub artwork
 * SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
 * After npm ci in components/task-desktop, run node site/render-readme.cjs
 * from the root to refresh the artwork. Then run python build_delivery.py
 * and python build_delivery.py --check to rebuild and verify both READMEs.
 * Requires Microsoft Edge and the system fonts used by the Windows UI.
 * Only the checked-in demo images and landscape code are used.
 */
// Generate the bilingual GitHub artwork from this repository's UI samples.
// Run from the repo root after installing the Windows client dev dependencies.
const fs = require('node:fs'), path = require('node:path');
const {pathToFileURL} = require('node:url');
const {createRequire} = require('node:module');
const {chromium} = createRequire(path.join(__dirname,'../components/task-desktop/package.json'))('playwright-core');
const output=path.join(__dirname,'readme');
const glyphs={
windows:'<path fill="#67c9ff" d="M2 2h18v18H2zM24 2h18v18H24zM2 24h18v18H2zM24 24h18v18H24z"/>',
android:'<g fill="none" stroke="#70e4a7" stroke-width="3.5" stroke-linecap="round"><rect x="9" y="3" width="26" height="38" rx="6"/><path d="M19 35h6M16 13l-2-3m14 3 2-3"/></g><path fill="#70e4a7" d="M12 24a10 11 0 0 1 20 0z"/><g fill="#102f3c"><circle cx="18" cy="20" r="1.35"/><circle cx="26" cy="20" r="1.35"/></g>',
arrow:'<g fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.3"><path d="M22 7v20m-8-8 8 8 8-8M8 26v6q0 4 4 4h20q4 0 4-4v-6"/></g>',
spark:'<path d="M18 4Q20 20 34 22Q20 24 18 40Q16 24 3 22Q16 20 18 4ZM34 3v10M29 8h10" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.2"/>',
star:'<path d="M22 3 28 15 41 17 31 27 34 41 22 34 10 41 13 27 3 17 16 15Z" fill="#efad44"/>'
};
const svg=(id,size)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 44 44">'+glyphs[id]+'</svg>';
const css='*{box-sizing:border-box}html,body{margin:0;background:transparent;font-family:"Segoe UI","Microsoft YaHei",sans-serif;color:#132347}main{position:relative;overflow:hidden;width:100vw;height:100vh}canvas{position:absolute;width:100%;height:100%}img{display:block}.line{display:flex;align-items:center}';
async function render(page,name,width,height,body,style,scene){
 await page.setViewportSize({width,height});
 body=body.replace(/src="assets\/([a-z-]+\.(png|jpg))"/g,(_,file,type)=>'src="data:image/'+(type==='png'?'png':'jpeg')+';base64,'+fs.readFileSync(path.join(__dirname,'assets',file)).toString('base64')+'"');
 await page.setContent('<!doctype html><html><head><base href="'+pathToFileURL(__dirname+path.sep).href+'"><style>'+css+style+'</style></head><body><main>'+body+'</main></body></html>');
 if(scene!==undefined){
  await page.addScriptTag({content:'(()=>{'+fs.readFileSync(path.join(__dirname,'landscape.js'),'utf8')+';vista(document.querySelector("canvas"),'+scene+');})()'});
 }
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))});
 const bad=await page.evaluate(()=>[...document.querySelectorAll('[data-fit]')].some(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1));
 if(bad)throw Error('Content overflow in '+name);
 await page.screenshot({path:path.join(output,name+'.png'),omitBackground:true});
}
(async()=>{
 fs.mkdirSync(output,{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']});
 try{
 for(const lang of ['zh','en']){
  const page=await b.newPage({deviceScaleFactor:2,locale:lang==='zh'?'zh-CN':'en-US'});
  await page.route(/^https?:/,r=>r.abort());
  const t=(cn,en)=>lang==='zh'?cn:en;
  await render(page,'hero-'+lang,1080,420,
   '<canvas></canvas><div class="mist"></div><section><div class="line brand"><img width="70" src="assets/logo.png">Pika To-Do</div><h1 data-fit>'+t('你的任务，由你掌控。','Your tasks, your way.')+'</h1><p data-fit>'+t('离线可用 · 自建加密同步 · AI 接入','Offline first. Private sync. AI tools.')+'</p></section>'+
   '<div class="desk"><img src="assets/'+lang+'-desk-lake.jpg"></div><div class="phone"><img src="assets/'+lang+'-mobile-evening.jpg"></div>',
   'main{border-radius:26px;background:#dceaff}.mist{position:absolute;inset:0;background:linear-gradient(155deg,#f9fbffed 0%,#f7faffd9 28%,#ffffff00 65%)}section{position:absolute;left:49px;top:75px;width:423px}.brand{font-size:57px;font-weight:750;letter-spacing:-2.4px;gap:17px}.brand img{filter:drop-shadow(0 7px 12px #3729bb22)}h1{margin:26px 0 8px;font-size:35px;line-height:1.4;font-weight:700;letter-spacing:-.7px;color:#293c71;white-space:nowrap}p{margin:0;font-size:22px;line-height:1.6;color:#405981;white-space:nowrap;font-weight:550}.desk,.phone{position:absolute;overflow:hidden;box-shadow:0 25px 48px #09163845,0 3px 11px #0e23612b}.desk{left:488px;top:34px;width:476px;border-radius:14px;border:4px solid #fff;background:white}.phone{right:36px;top:77px;width:156px;border:5px solid #192136;border-radius:25px;background:#192136}.desk img,.phone img{width:100%}',0);
  for(const os of ['windows','android']){
   const win=os==='windows';
   await render(page,os+'-'+lang,266,86,'<div class="line card">'+svg(os,38)+'<div><strong>'+t(win?'下载 Windows 版':'下载 Android 版',win?'Windows':'Android')+'</strong><div class="small">'+(win?'x64  ·  ZIP':'Android 9+  ·  APK')+'</div></div><span>'+svg('arrow',27)+'</span></div>',
    '.card{position:absolute;top:4px;border-radius:16px;width:100%;height:78px;background:linear-gradient(115deg,'+(win?'#172959 0%,#234799 100%':'#102b3c 0%,#105347 100%')+');border:1px solid #ffffff38;gap:14px;color:#fff;padding:0 17px}strong{font-weight:650;font-size:'+t('17','21')+'px;white-space:nowrap;display:block}.small{color:'+(win?'#d0e1ff':'#b6ecdc')+';font-size:14px;font-weight:550;margin-top:3px;white-space:pre}span{display:flex;margin-left:auto}');
  }
  const items=[t('整理新一期视频的脚本','Outline the next video'),t('复习《小王子》第五章','Review chapter five of The Little Prince'),t('补全圆面积的推导','Finish the circle area proof')];
  await render(page,'assistant-'+lang,1040,315,
    '<aside><div class="line signal">'+svg('spark',32)+' MCP &nbsp; / &nbsp; '+t('只读示例','READ-ONLY EXAMPLE')+'</div><h2>'+t('今天有哪些事<br>还没做完？','What’s left on<br>my list today?')+'</h2><code>task_today</code></aside><article><div class="line label">'+t('我的一天','My Day')+'<small>'+t('3 项待办','3 tasks left')+'</small></div>'+items.map((s,i)=>'<div class="line task" data-fit><i></i>'+s+(i===0?svg('star',25):'')+'</div>').join('')+'</article>',
    'main{display:flex;align-items:center;justify-content:space-between;padding:0 44px;background:radial-gradient(circle at 0% 0%,#ece8ff,transparent 56%),linear-gradient(120deg,#f5f6ff,#dceaff);border-radius:22px}aside{width:360px}.signal{gap:12px;font-size:16px;letter-spacing:1.2px;font-weight:700;color:#5247ac}h2{margin:18px 0 24px;font-size:37px;line-height:1.24;letter-spacing:-.5px}code{font:18px Consolas,monospace;border-radius:8px;color:#46339c;background:#ddd9ff;padding:5px 10px}article{width:565px;padding:22px 29px;border-radius:18px;background:#ffffffef;box-shadow:0 14px 42px #33408719}.label{font-size:23px;font-weight:700;justify-content:space-between;margin-bottom:9px}small{font-size:16px;font-weight:550;color:#516aa1}.task{height:54px;border-top:1px solid #e6eaf4;gap:14px;font-size:20px;white-space:nowrap}.task svg{margin-left:auto}i{display:inline-block;width:19px;height:19px;border-radius:50%;border:2px solid #7284a9}');
  await page.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
