/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
(async()=>{
 let n=0;
 const report=s=>console.log("PikaTest "+s);
 const check=(b,label)=>{if(!b)throw Error(label);n++;report("PASS "+label)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const tap=s=>{const el=document.querySelector(s);if(!el)throw Error('missing '+s);el.click()};
 const action=a=>tap('[data-act="'+a+'"]');
 const enter=(s,val)=>{const e=document.querySelector(s);e.value=val;e.dispatchEvent(new Event('input',{bubbles:true}));e.form.requestSubmit()};
 try{
  await wait(500);
  check(data.revision===0&&data.tasks.length===0,'fresh');
  check(document.querySelector('#scene').width>0,'landscape');
  action('menu');action('new');enter('#prompt input','设计');
  const first=view;check(list(first).name==='设计','newList');
  action('more');action('rename');enter('#prompt input','设计稿');
  check(active().name==='设计稿','rename');
  enter('#quick','任务甲'); const id=data.tasks[0].id;
  enter('#quick','任务乙');const id2=data.tasks[0].id;
  check(data.tasks.length===2,'quick');
  shiftMobile(id,true);check(data.tasks[0].id===id,'reorder');
  togglePin(id2);check(visible()[0].id===id2,'pins');togglePin(id2);
  openTask(id);action('day');action('agent');action('star');
  check(Domain.myDay(get(id))&&get(id).agent,'smart');
  enter('#step-input','分项');const child=get(id).steps[0].id;
  openTask(child);enter('#step-input','二级');check(get(child).steps.length===1,'nested');
  window.mobileBack();check(sel===id,'parent');
  const notes='**标题** $x^2$ <script>window.bad=1</script>';
  action('expand-note');const ed=document.querySelector('#note-editor');ed.value=notes;tap('#note-read');
  check(document.querySelector('#note-preview strong')&&!window.bad&&!document.querySelector('#note-preview script'),'markdown');
  check(!!document.querySelector('#note-preview .katex, #note-preview math'),'math');
  tap('#note-done');check(get(id).notes===notes,'saveNotes');
  for(const r of ['daily','weekdays','weekly','monthly','yearly'])check(!!Domain.nextDate('2028-02-29',r),r);
  check(Domain.nextDate('2028-01-31','monthly')==='2028-02-29','leap');
  update(id,{due:when(),scheduled:when(),repeat:'daily',star:true});toggleDone(get(id));
  const next=get(id).next;check(get(next).due===when(1)&&get(next).steps[0].id!==child,'recurrence');
  toggleDone(get(id));toggleDone(get(id));check(data.tasks.length===3,'noDuplicates');
  navigate('done');check(visible().some(t=>t.id===id),'completed');
  navigate('planned');check(visible().some(t=>t.id===next),'planned');
  navigate('important');check(visible().some(t=>t.id===next),'star');
  navigate('agent');check(visible().some(t=>t.id===id),'agent');
  navigate('day');action('ideas');check(!!document.querySelector('.suggest'),'suggestions');openTask(null);
  navigate(first);prefs({sort:'alpha'});check(data.sorts[first]==='alpha','sort');
  update(id,{list:'in'});check(get(child).list==='in','moveTree');
  commit('remove',{id});check(!get(id),'remove');
  commit('undo');check(get(id).notes===notes,'undo');
  query='标题';check(visible().some(t=>t.id===id),'search');query='';
  check(!host.command({op:'remove',args:{id},revision:-1}).ok&&get(id),'revision');
  check(!host.command({op:'removeList',args:{id:first},revision:data.revision}).ok,'nonempty');
  const empty=commit('newList',{name:'空白'}).id;commit('removeList',{id:empty});check(!list(empty),'deleteEmptyList');
  prefs({mode:'dark'});check(document.documentElement.dataset.mode==='dark','dark');
  PikaLook.open(false);tap('[data-theme="pine"]');tap('#look-save');check(host.readAppearance('view:'+first).value.theme==='pine','wall');
  PikaLook.open(false);tap('[data-theme="blue"]');tap('[data-scope="global"]');tap('#look-save');check(host.readAppearance('view:'+first).value.theme==='blue','global');
  PikaLook.open(true);check(!!document.querySelector('#look-file'),'avatar');window.mobileBack();
  check(!PikaLook.isOpen(),'avatarBack');
  openTask(id2);action('reminder');action('soon');check(get(id2).reminderDate===when()||get(id2).reminderDate===when(1),'reminder');
  action('reminder');action('no-time');check(!get(id2).reminder,'cancel');
  check(JSON.parse(PikaAndroid.snapshot()).revision===data.revision,'persist');
  const stamp=Date.now();action('reminder');action('soon');
  const now=get(id2),delay=+new Date(now.reminderDate+'T'+now.reminder)+now.offset-stamp;
  check(delay>=59900&&delay<62000,'fullMinute');action('reminder');action('no-time');
  update(id2,{due:when(-1)});navigate('overdue');check(visible().some(t=>t.id===id2),'overdue');
  navigate(first);openTask(id2);action('day');check(Domain.myDay(get(id2)),'addDay');
  action('day');check(!Domain.myDay(get(id2)),'removeDay');
  action('repeat');tap('[data-act="set-repeat"][data-id="monthly"]');check(get(id2).repeat==='monthly','pickRepeat');
  const all=commit('newList',{name:'其他'}).id;shiftMobile(all,true,true);check(data.lists[1].id===all,'reorderList');
  navigate(first);prefs({sort:'manual'});openTask(id2);
  action('move');tap('[data-act="to-list"][data-id="'+all+'"]');check(get(id2).list===all,'moveMenu');
  const orig=get(id2).title;
  check(!host.command({op:'edit',args:{id:id2,fields:{title:'   '}},revision:data.revision}).ok&&get(id2).title===orig,'rejectBlank');
  const synthetic=Domain.newTask('in','附件测试');synthetic.attachments=['<img src=x>'];
  data.tasks=[synthetic,...data.tasks];openTask(synthetic.id);
  check(document.querySelector('#details').innerText.includes('<img src=x>')&&!document.querySelector('#details img'),'safeAttachmentRefs');
  data=host.snapshot();navigate('day');
  action('menu');check(document.querySelector('#shell').classList.contains('show-side'),'drawer');window.mobileBack();
  check(!document.querySelector('#shell').classList.contains('show-side'),'backDrawer');
  const checkWidth=()=>document.documentElement.scrollWidth<=innerWidth;
  check(checkWidth(),'width');
  openTask(id);action('expand-note');check(checkWidth()&&document.querySelector('#note-reader').open,'readLayout');window.mobileBack();
  check(!document.querySelector('#note-reader').open,'backReader');
  navigate('day');
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
  canvas.getContext('2d').drawImage(document.querySelector('#scene'),0,0,128,128);
  const blob=await new Promise(cb=>canvas.toBlob(cb,'image/png'));
  PikaLook.open(true);
  const transfer=new DataTransfer();transfer.items.add(new File([blob],'scene.png',{type:'image/png'}));
  const fileInput=document.querySelector('#look-file');fileInput.files=transfer.files;fileInput.dispatchEvent(new Event('change',{bubbles:true}));
  await wait(500);tap('#look-save');await wait(400);
  check(host.readAppearance('avatar').value.picture?.length>0,'avatarSave');
  action('menu');await wait(250);
  check(!!document.querySelector('.avatar canvas').dataset.render,'avatarAfterDrawer');
  window.mobileBack();
  navigate('day');openTask(id);await wait(100);
  const md='# 手机阅读\n\n$x^2$\n<script>window.bad=1</script>';
  const transferMD=new DataTransfer();transferMD.items.add(new File([md],'demo.md',{type:'text/markdown'}));
  const picker=document.querySelector('#managed-files input');picker.files=transferMD.files;picker.dispatchEvent(new Event('change',{bubbles:true}));
  await wait(400);
  check(document.querySelector('.managed-items button')?.textContent==='demo.md','attachLocal');
  tap('.managed-items button');await wait(200);
  check(document.querySelector('#file-reader h1')?.textContent==='手机阅读'&&!!document.querySelector('#file-reader .katex')&&!document.querySelector('#file-reader script'),'readLocal');
  window.mobileBack();await wait(150);
  const listed=await host.files({op:'list',id});const ref=listed.files[0];
  check(ref.sha256.length===64&&ref.size===new TextEncoder().encode(md).length,'verifyBytes');
  const other=await host.files({op:'read',id:id2,fid:ref.fid});check(!other.ok,'isolateTask');
  const before=data.revision;const dup=await host.files({op:'attach',id,revision:before,files:[{name:'demo.md',bytes:new TextEncoder().encode(md)}]});
  check(dup.changed===0&&dup.revision===before,'duplicate');
  const stale=await host.files({op:'attach',id,revision:before-1,files:[{name:'demo.md',bytes:new TextEncoder().encode(md)}]});
  check(!stale.ok,'staleAttachment');
  const stored=JSON.parse(PikaAndroid.snapshot());check(stored.revision===before&&Domain.locate(stored,id).t.notes===notes,'preserveNotes');
  navigate('day');
  for(const title of ['Alpha','Bravo','Charlie'])enter('#quick',title);
  document.activeElement?.blur();
  await wait(350);check(visible().filter(x=>!x.done).length===3,'gestureFixture');
  report('FINISH '+n);



 }catch(e){report('FAILED '+n+' '+e.message+' '+e.stack.slice(0,160))}
})();





