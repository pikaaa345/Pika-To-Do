// Offline release renderer. Requires a trusted Playwright installation and FFmpeg.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const cp=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
const site=__dirname,assets=path.join(site,'assets'),fps=24;
const movie=process.argv[2]?path.resolve(process.argv[2]):null;
if(movie)assert(fs.statSync(movie).isDirectory());
function encoder(lang){
 const chain=(movie?'[0:v]split=2[full][small];[small]':'[0:v]')+'fps=12,scale=960:540:flags=lanczos[web]';
 const output=['-filter_complex',chain,'-map','[web]','-an','-c:v','libwebp_anim','-loop','0','-q:v','85','-compression_level','4',path.join(assets,'sync-'+lang+'.webp')];
 if(movie)output.push('-map','[full]','-an','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(movie,'Pika-Sync-'+lang+'.mp4'));
 const child=cp.spawn('ffmpeg',['-hide_banner','-nostdin','-loglevel','error','-y','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','pipe:0',...output],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 child.stdin.on('error',()=>{});
 return child;
}
(async()=>{
 const html=fs.readFileSync(path.join(site,'index.html'),'utf8').replace(/\s*draw\(true\);update\(\);\s*\}\)\(\);\s*<\/script>/,
  ' window.renderExample=ms=>{intent=false;t=Math.min(duration,ms);draw(true);update()}; draw(true);update();})();</script>');
 assert(html.includes('window.renderExample='));
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.name));
  await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});
  await p.setContent(html,{waitUntil:'load'});
  await p.addStyleTag({content:`
  body{overflow:hidden}#sync{position:fixed;inset:0;z-index:1000;height:720px}
  .sync-wrap{width:1150px;padding-top:39px}
  .sync-head{margin-bottom:23px}
  .sync-head .text-btn,.sync-controls,.sync-top{display:none}
  .sync-heading .kicker{font-size:17px;margin:0 0 10px}
  .sync-heading h2{font-size:44px}
  .sync-heading>p{font-size:20px;line-height:1.45;max-width:1030px;margin-top:6px}
  #journey{padding:30px 0 27px}
  .story-stage{padding-bottom:25px}
  .sync-caption{margin-inline:3%;height:86px}
  .sync-caption p{font-size:17px}
  .v-foot{margin:17px auto 0;text-align:center;font-size:16px;max-width:1100px}
  .demo-brand{position:absolute;top:34px;right:65px;display:flex;align-items:center;gap:10px;font-weight:730;font-size:21px;color:#11213e;letter-spacing:-.5px}
  .demo-brand img{width:36px;height:36px}
  `});
  await p.evaluate(()=>{const logo=document.querySelector('.brand').cloneNode(true);logo.className='demo-brand';document.querySelector('#sync').append(logo)});
  for(const lang of ['zh','en']){
   if(lang==='en')await p.evaluate(()=>document.querySelector('#lang').click());
   await p.evaluate(lang=>{document.querySelector('.v-foot').textContent=lang==='zh'?'原理演示 · 服务器仍能看到连接时间和数据大小，读不到任务内容。':'Illustration only · The server can still see connection times and data sizes.'},lang);await p.evaluate(()=>document.fonts.ready);
   const draw=async ms=>{
    let ok=await p.evaluate(ms=>{
      window.renderExample(ms);
      const foot=document.querySelector('.v-foot').getBoundingClientRect();
      return foot.bottom<=713&&[...document.querySelectorAll('#sync .sample')].every(n=>n.scrollWidth<=n.clientWidth+1)
    },ms);
    if(!ok){ console.log(await p.evaluate(()=>[document.querySelector('.v-foot').getBoundingClientRect().bottom,...Array.from(document.querySelectorAll('#sync .sample')).map(n=>n.scrollWidth-n.clientWidth)]));if(!process.argv.includes('--poster-only'))throw Error('Check layout at '+ms)}
    return p.screenshot({type:'png'});
   };
   fs.writeFileSync(path.join(assets,'sync-'+lang+'.png'),await draw(15500));
   if(process.argv.includes('--poster-only'))continue;
   const proc=encoder(lang), done=once(proc,'close');
   try{
    for(let i=0;i<fps*17;i++){
     const frame=await draw(i*1000/fps);
     if(proc.stdin.destroyed)throw Error('Encoder exited');
     if(!proc.stdin.write(frame))await once(proc.stdin,'drain')
    }
   } finally{proc.stdin.end()}
   assert.equal((await done)[0],0);
   if(errors.length)throw Error('Unclean capture');
   console.log('Captured',lang);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(String(e).slice(0,230));process.exitCode=1});


