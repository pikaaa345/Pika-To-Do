/* Pika Sync Server  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-AGPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/agplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
(async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const mark=s=>console.log('PikaTest '+s);
 try{
  await wait(650);
  if(document.querySelector('#sync-entry .sub').textContent!=='本地账户')throw Error('label');
  const before=host.snapshot();
  document.querySelector('#sync-entry').click();
  if(!document.querySelector('#sync-entry').disabled||document.querySelector('.sync-row'))throw Error('layout');
  document.querySelector('#side [data-act=settings]').click();
  document.querySelector('[data-act=sync-settings]').click();
  if(document.querySelectorAll('.ds-body .ds-row').length!==1||document.querySelector('[data-d=setup]')||!document.querySelector('[data-d=join]'))throw Error('layout');
  document.querySelector('[data-d=join]').click();await wait(280);
  // QA calls the native local-image handler with a generated, temporary pairing code.
  for(let i=0;i<50;i++){await wait(250);if(document.querySelector('#sync-view h2')?.textContent?.length===8)break}
  const code=document.querySelector('#sync-view h2').textContent;
  if(code.length!==8)throw Error('verify');
  mark('join '+await PikaEngine.sha(code));
  for(let i=0;i<65;i++){await wait(700);if(data.tasks.some(t=>t.title==='SyntheticPrivateAlpha'))break}
  const t=data.tasks.find(t=>t.title==='SyntheticPrivateAlpha');
  if(!t)throw Error('missing');
  if(document.querySelector('#sync-view').open||document.querySelector('#sync-entry .sub').textContent!=='已同步')throw Error('layout');
  const saved=await SyncIO.load();
  if(!saved.trial||!saved.auto||saved.pending)throw Error('mode');
  const check=(k)=>host.readAppearance(k).value;
  if(check('avatar').x!==.31||check('avatar').zoom!==1.5||check('avatar').picture.length<20||check('global').shade!==.21||check('view:important').theme!=='pine'||!check('view:day').inherited)throw Error('looks');
  const pic=check('avatar').picture;
  if(!host.saveAppearance('avatar',{kind:'photo',picture:pic,x:.7,y:.4,zoom:2,shade:0}).ok||!host.saveAppearance('view:important',{kind:'builtin',theme:'evening'}).ok)throw Error('save');
  PikaLookSync.edited();update(t.id,{star:true});
  if(document.querySelector('#sync-entry').dataset.phase!=='pending')throw Error('pending');
  for(let i=0;i<30;i++){await wait(400);if((await SyncIO.load()).rev>saved.rev)break}
  if((await SyncIO.load()).rev<=saved.rev)throw Error('upload');
  navigate('all');document.querySelector('#shell').classList.add('show-side');await PikaSync.settings();await wait(400);
  if(document.querySelectorAll('.ds-devices .ds-row').length!==2)throw Error('layout');
  const el=s=>document.querySelector('#sync-view [data-d="'+s+'"]');
  if(el('invite')||!el('leave')||!el('auto'))throw Error('layout');
  el('auto').click();await wait(350);
  if((await SyncIO.load()).auto!==false)throw Error('mode');
  if(el('invite')||!el('leave')||!el('auto'))throw Error('layout');
  el('auto').click();await wait(350);
  el('device-1').click();await wait(250);
  if(!document.querySelector('#ds-input'))throw Error('layout');
  document.querySelector('#ds-input').value='Pixel 7';el('save').click();await wait(800);
  if(!el('device-1')?.textContent.includes('Pixel 7'))throw Error('layout');
  el('leave').click();await wait(120);el('back').click();await wait(400);
  if(!(await SyncIO.load()).key)throw Error('mode');
  mark('ROUNDTRIP')
 }catch(e){mark('FAILED '+e.name+' '+(String(e.message).match(/^(looks|save|label|layout|mode|upload|verify|missing|busy|invalid)$/)?.[0]||'other'))}
})();