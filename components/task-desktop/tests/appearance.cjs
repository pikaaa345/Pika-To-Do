/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const { _electron: electron }=require('playwright-core');
const {Store,hash}=require('../app/store.cjs');
const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const exe=process.argv[2]?p.resolve(process.argv[2]):require('electron');
const temp=fs.mkdtempSync(p.join(os.tmpdir(),'pika-look-')),dbfile=p.join(temp,'tasks.sqlite3');
const evidence=p.resolve(process.argv[3]||'look-evidence');
fs.mkdirSync(evidence,{recursive:true});
const db=new Store(dbfile);const state=db.snapshot();
state.backgrounds.important='pine';
const D=require('../app/domain.js');
state.tasks=['整理下周的选题','检查离线备份','准备阅读清单'].map((title,i)=>({...D.newTask('in',title),day:D.today(),star:!i,notes:i?'':'模拟资料'}));
db.tx(()=>db.write(state,'seed','test',null,0),true);
const baseline=db.snapshot();db.close();
const errors=[];let app,page;
async function start(){
 const env={...process.env,SONGJIAN_DATA_DIR:temp};delete env.ELECTRON_RUN_AS_NODE;
 app=await electron.launch({executablePath:exe,args:process.argv[2]?[]:[p.resolve('.')],env,timeout:20000});
 page=await app.firstWindow({timeout:16000});page.setDefaultTimeout(8000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,160));console.error(m.text().slice(0,160))}});
 await page.locator('#quick').waitFor();assert.equal(await page.title(),'我的一天 · Pika To-Do');
 assert.equal(await page.innerText('.account .name'),'Pika To-Do');
}
const click=async s=>page.locator(s).first().click();
const pic=async file=>{await page.waitForTimeout(270);await page.screenshot({path:p.join(evidence,file+'.png')})};
const selector='#appearance';
const theme='#header [data-act=theme]';
async function upload(file){
 const promise=page.waitForEvent('filechooser');
 await click('[data-pick=select]');const chooser=await promise;await chooser.setFiles(file)
}
async function slide(k,n){
 await page.locator('#look-'+k).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},n)
}
function probe(){
 const d=new Store(dbfile,{readOnly:true});
 try{assert.deepEqual(d.snapshot(),baseline);return d.stmt('SELECT slot,settings,length(picture) bytes FROM pika_appearance ORDER BY slot').all().map(row=>({...row,settings:JSON.parse(row.settings)}))}
 finally{d.close()}
}
async function buildFixture(){
 const result=await page.evaluate(()=>{
   const surface=document.createElement('canvas');const c=surface.getContext('2d');
   surface.width=1080;surface.height=760;
   const g=c.createLinearGradient(0,0,0,760);g.addColorStop(0,'#304887');g.addColorStop(.37,'#8683c9');g.addColorStop(.67,'#feb599');g.addColorStop(1,'#fff3bb');c.fillStyle=g;c.fillRect(0,0,1080,760);
   c.fillStyle='#ffebb9';c.beginPath();c.arc(670,380,86,0,2*Math.PI);c.fill();
   let seed=855;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
   for(let i=0;i<94;i++){c.fillStyle='rgba(255,252,215,.67)';c.beginPath();c.arc(random()*1080,random()*310,random()*2,0,Math.PI*2);c.fill()}
   ['#8173a1','#5d5286','#473c6e','#2c2a59','#202449'].forEach((v,i)=>{c.fillStyle=v;c.beginPath();c.moveTo(0,760);for(let x=0;x<=1080;x+=3)c.lineTo(x,446+i*59+44*Math.sin(x/172+i*2)+22*Math.cos(x/59+i*.3)+random()*2);c.lineTo(1080,760);c.fill()});
   const bg=surface.toDataURL('image/jpeg',.94);
   surface.width=600;surface.height=520;c.fillStyle='#ffd58b';c.fillRect(0,0,600,520);
   function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
   c.fillStyle='#31527a';
   for(const x of [159,441]){c.beginPath();c.moveTo(x,90);c.lineTo(x-53,240);c.lineTo(x+78,235);c.fill()}
   circle(300,303,184,'#31527a');circle(302,365,94,'#e1d7be');
   for(const x of [225,375]){circle(x,276,63,'#f4edcf');circle(x,276,30,'#172a47');circle(x+9,267,9,'white')}
   c.fillStyle='#ff9547';c.beginPath();c.moveTo(271,306);c.lineTo(329,306);c.lineTo(300,350);c.fill();
   const avatar=surface.toDataURL('image/png');return {bg,avatar}
 });
 const bg=p.join(temp,'Example-测试景色.jpg'),avatar=p.join(temp,'Example-头像.png');
 fs.writeFileSync(bg,Buffer.from(result.bg.split(',')[1],'base64'));
 fs.writeFileSync(avatar,Buffer.from(result.avatar.split(',')[1],'base64'));
 return {bg,avatar}
}
async function waitPhoto(){
 await page.waitForFunction(()=>document.querySelector('#look-feedback')?.textContent && !document.querySelector('#look-feedback').textContent.includes('正在')||document.querySelector('#look-stage.adjustable'));
 const msg=await page.innerText('#look-feedback');assert.equal(msg,'');
 await page.locator('#look-adjust').waitFor()
}
async function save(){
 await click('#look-save');await page.locator('#appearance').waitFor({state:'hidden',timeout:8000});
 if(await page.locator('#appearance').isVisible())throw Error(await page.innerText('#look-feedback')||'dialog did not close')
}

function tinyGIF(){
 const head=Buffer.from('47494638396101000100800000ff88002a6aca','hex');
 const frames=[0,1].map(i=>Buffer.from('21f904000d0000002c0000000001000100000202'+(i?'4c':'44')+'0100','hex'));
 return Buffer.concat([head,...frames,Buffer.from([59])])
}
async function screenChanges(sel,shouldMove){
 const el=page.locator(sel).first();
 await page.waitForTimeout(shouldMove?300:1200);
 const hashes=new Set();
 for(let i=0;i<7;i++){
  hashes.add(hash(await el.screenshot({timeout:3300})));
  await page.waitForTimeout(82+i*7)
 }
 if(shouldMove)assert(hashes.size>1,'avatar lacks motion: '+sel);
 else assert.equal(hashes.size,1,'stationary control changed');
 return hashes.size
}
async function animate(){
 let frames={};
 await page.mouse.move(250,340);
 frames.static=await screenChanges('.avatar',false);
 for(const format of ['gif','webp']){
  const rich=p.resolve('demo-art/owl.'+format);
  const buf=fs.existsSync(rich)?fs.readFileSync(rich):format==='gif'?tinyGIF():await twoWebp();
  const fp=p.join(temp,'fixture.'+format);fs.writeFileSync(fp,buf);
  await click('.avatar');await upload(fp);await waitPhoto();
  await page.locator('#look-stage .pika-motion img').waitFor();
  await slide('zoom',108);await pic('animated-'+format);
  frames[format+'Preview']=await screenChanges('#look-stage',true);
  await save();await page.locator('.avatar .pika-motion img').waitFor();
  await page.mouse.move(250,340);frames[format+'Live']=await screenChanges('.avatar',true);
  const saved=probe().find(t=>t.slot==='avatar');assert(saved.bytes&&saved.settings.zoom===1.08);
  fs.renameSync(fp,fp+'.moved');
  await app.close();app=null;await start();
  await page.locator('.avatar .pika-motion img').waitFor();
  await page.mouse.move(250,340);
  frames[format+'Restart']=await screenChanges('.avatar',true);
  await click('[data-act=nav][data-id=important]');
  await page.locator('.avatar .pika-motion img').waitFor();
  await click('[data-act=nav][data-id=day]');
  await click('.avatar');await waitPhoto();
  await click('[data-pick=reset]');await save();
  assert.equal(await page.locator('.avatar .pika-motion').count(),0);
  assert(!probe().some(x=>x.slot==='avatar'));
 }
 return frames
}
async function twoWebp(){
 const encoded=await page.evaluate(()=>['#ff9950','#465ac0'].map(color=>{
  let c=document.createElement('canvas');c.width=c.height=32;
  const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,32,32);
  return c.toDataURL('image/webp').split(',')[1]
 }));
 function chunk(type,payload){
  const b=Buffer.alloc(8);b.write(type);b.writeUInt32LE(payload.length,4);return Buffer.concat([b,payload,Buffer.alloc(payload.length%2)])
 }
 const frames=encoded.map(str=>{
   const f=Buffer.from(str,'base64');let i=12;
   while(i<f.length&&f.toString('ascii',i,i+4)!=='VP8 '&&f.toString('ascii',i,i+4)!=='VP8L'){const n=f.readUInt32LE(i+4);i+=8+n+(n%2)}
   assert(i<f.length);const part=Buffer.alloc(16);part[6]=part[9]=31;part[12]=115;
   return chunk('ANMF',Buffer.concat([part,f.subarray(i)]))
 });
 const vx=Buffer.alloc(10);vx[0]=2;vx[4]=vx[7]=31;
 return chunk('RIFF',Buffer.concat([Buffer.from('WEBP'),chunk('VP8X',vx),chunk('ANIM',Buffer.alloc(6)),...frames]))
}
(async()=>{
 await start();
 const {bg,avatar}=await buildFixture();
 await click('.avatar');
 await pic('profile-start');
 await upload(avatar);await waitPhoto();await slide('zoom',112);await pic('profile');
 await save();
 await page.locator('.avatar canvas:visible').waitFor();
 assert.equal(probe()[0].settings.zoom,1.12);
 await click(theme);await pic('wall-start');
 await upload(bg);await waitPhoto();await slide('zoom',126);await slide('shade',18);
 await page.waitForTimeout(240); const box=await page.locator('#look-image').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2-24,box.y+box.height/2+12,{steps:7});await page.mouse.up();
 await pic('wall');await save();
 await page.locator('#scene.photo-wall').waitFor();
 let row=probe().find(x=>x.slot==='view:day');console.log("stored crop",row.settings);assert(row.bytes>10&&row.settings.zoom===1.26&&row.settings.x>.5&&row.settings.y<.5&&row.settings.shade===.18);
 await pic('custom');
 await click('[data-act=nav][data-id=important]');await page.locator('#scene:not(.photo-wall)').waitFor();assert((await page.getAttribute('#scene','data-render')).includes('/pine/'));
 await click('[data-act=nav][data-id=day]');await page.locator('#scene.photo-wall').waitFor();
 fs.renameSync(bg,bg+'.moved');fs.renameSync(avatar,avatar+'.moved');
 await app.close();app=null;
 await start();await page.locator('#scene.photo-wall').waitFor();await page.locator('.avatar canvas:visible').waitFor();
 await click('[data-act=settings]');await click('#float [data-act=profile]');await waitPhoto();
 await click('[data-pick=reset]');await click('[data-pick=cancel]');await page.locator('.avatar canvas:visible').waitFor();
 await click('[data-act=more]');await click('#float [data-act=theme]');await waitPhoto();
 await upload({name:'bad.jpg',mimeType:'image/jpeg',buffer:Buffer.from('not an image')});
 await page.waitForFunction(()=>document.querySelector('#look-feedback').textContent.includes('有效'));await page.keyboard.press('Escape');
 assert.deepEqual(probe().find(x=>x.slot==='view:day'),row);
 await click(theme);await waitPhoto();await click('[data-scope=global]');await save();
 await click('[data-act=nav][data-id=important]');await page.locator('#scene.photo-wall').waitFor();
 await click(theme);await waitPhoto();await click('[data-theme=evening]');await save();
 await page.locator('#scene:not(.photo-wall)').waitFor();
 await click('[data-act=nav][data-id=day]');await page.locator('#scene.photo-wall').waitFor();
 const saveDb=new Store(dbfile);
 const backup=saveDb.backup();saveDb.close();const copy=new Store(backup,{readOnly:true});
 assert.equal(copy.stmt('SELECT count(*) n FROM pika_appearance WHERE picture IS NOT NULL').get().n,2);
 assert.deepEqual(copy.snapshot(),baseline);copy.close();
 await click(theme);await waitPhoto();await click('[data-scope=global]');await click('[data-pick=reset]');await save();
 await click('.avatar');await waitPhoto();await click('[data-pick=reset]');await save();
 await page.locator('.avatar .default-mark:visible').waitFor();
 assert.equal(probe().filter(x=>x.bytes>0).length,0);
 await page.locator('#scene:not(.photo-wall)').waitFor();
 const frames=await animate();assert.deepEqual(errors,[]);
 const res={frames,status:'passed',app:hash(fs.readFileSync(exe)),synthetic:true,avatar:true,background:true,scope:true,reset:true,invalidRejected:true,persistedAfterOriginalMoved:true,backup:true,taskSnapshotUnchanged:true,errors};
 fs.writeFileSync(p.join(evidence,'appearance.json'),JSON.stringify(res));
 console.log(JSON.stringify(res))
})().catch(async e=>{
 fs.writeFileSync("appearance-error.log",String(e.stack));console.error(e.message.slice(0,450),e.stack.split('\n').filter(s=>s.includes('appearance.cjs:')).slice(0,4));
 if(page)await pic('failure').catch(()=>{});process.exitCode=1
}).finally(async()=>{if(app)await app.close()})



