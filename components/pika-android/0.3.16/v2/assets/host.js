/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
// Only bundled, fixed assets may be requested. Load them on first use.
function decodeAppearanceBytes(encoded){
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(encoded);
 const binary=atob(encoded),out=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)out[i]=binary.charCodeAt(i);
 return out
}
const PikaExtra=(()=>{
 const files=Object.freeze({math:'note-render.js',scanner:'scanner.js',qr:'qr.js',legal:'legal.js'});
 const jobs=new Map();
 function load(key){
  if(!Object.prototype.hasOwnProperty.call(files,key))throw Error('Unknown feature');
  if(!jobs.has(key)){
   const job=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=files[key];script.onload=resolve;script.onerror=reject;
    document.head.append(script);
    if(key==='math'&&!document.getElementById('note-math-css')){
     const style=document.createElement('link');
     style.id='note-math-css';style.rel='stylesheet';style.href='note-math.css';document.head.append(style)
    }
   });
   jobs.set(key,job);job.catch(()=>jobs.delete(key))
  }
  return jobs.get(key)
 }
 return load
})();
window.songjian=(()=>{
 const native=window.PikaAndroid;
 const clone=o=>JSON.parse(JSON.stringify(o));
 function migrate(){
  const old=JSON.parse(native.legacy()),lists=old.lists.map((name,i)=>({id:i?crypto.randomUUID():'in',name,ico:i?'list':'home',color:'#3276be'}));
  const state={mode:'light',backgrounds:{},sorts:{},showDone:false,sound:true,lists,tasks:[],revision:0};
  const views=['day','important','planned','all','done','agent',null,...lists.map(l=>l.id)];
  views.forEach((id,i)=>{if(id&&old['scene'+i])state.backgrounds[id]=old['scene'+i]});
  for(const o of old.tasks){
   const t=Domain.newTask(lists.find(l=>l.name===o.list)?.id||'in',o.title);
   for(const k of ['id','notes','due','scheduled','day','next'])if(o[k])t[k]=o[k];
   t.notToday=o.skip||'';
   for(const k of ['done','agent','star'])t[k]=o[k]==='1';
   t.repeat=({'每天':'daily','工作日':'weekdays','每周':'weekly','每月':'monthly','每年':'yearly'})[o.repeat]||'';
   if(+o.alarm>0){
    const when=new Date(+o.alarm),pad=n=>String(n).padStart(2,'0');
    t.reminderDate=[when.getFullYear(),pad(when.getMonth()+1),pad(when.getDate())].join('-');
    t.offset=when.getSeconds()*1000+when.getMilliseconds();t.reminder=pad(when.getHours())+':'+pad(when.getMinutes());
   }
   for(const line of (o.steps||'').split('\n'))if(line.length>1)t.steps.push({...Domain.newTask(t.list,line.slice(1)),done:line[0]==='1'});
   state.tasks.push(t);
  }
  if(native.write(-1,JSON.stringify(state))!==1)throw Error(PikaLang.text('旧版数据转换未完成，原数据已保留'));
  return state;
 }
 let state,previous;
 try{state=JSON.parse(native.snapshot()||'null')||migrate()}catch(e){
  document.body.replaceChildren(document.createTextNode(PikaLang.text('无法打开本地数据。已保留原文件，请不要卸载。')));throw e;
 }
 const encode=bytes=>{let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s)};
 return Object.freeze({
  snapshot:()=>clone(state),
  merge(rev,value){
   value.revision=rev+1;
   if(native.write(rev,JSON.stringify(value))!==1)return false;
   state=value;previous=null;return true
  },
  reload(force=false){const next=JSON.parse(native.snapshot());if(force||next.revision!==state.revision){state=next;previous=null;return true}return false},revision:()=>state.revision,
  command({op,args,revision}){
   try{
    if(revision!==state.revision)return {ok:false,conflict:true};
    const changed=clone(op==='undo'?previous:state);
    const result=op==='undo'?{}:Domain.apply(changed,op,args);
    if(op==='edit'&&args.fields&&'reminder' in args.fields){
     Domain.locate(changed,args.id).t.offset=args.offset||0;
    }
    if(!result.unchanged){
     changed.revision=revision+1;
     const status=native.write(revision,JSON.stringify(changed));
     if(status===0){state=JSON.parse(native.snapshot());return {ok:false,conflict:true}}
     if(status!==1)throw Error(PikaLang.text('保存失败，请检查可用空间'));
     previous=op==='undo'?null:state;state=changed;
    }
    return {ok:true,data:clone(state),result,canUndo:!!previous};
   }catch(e){return {ok:false,error:e.message}}
  },
  lookKeys:()=>({ok:true,keys:JSON.parse(native.lookKeys())}),
  applyLooks:patch=>({ok:native.applyLooks(JSON.stringify(patch))}),
  readAppearance(key){
   let value=JSON.parse(native.look(key)||'null');
   if(key.startsWith('view:')&&(!value||value.kind==='inherit')){
    value=JSON.parse(native.look('global')||'null');if(value)value.inherited=true;
   }
   if(value?.picture)value.picture=decodeAppearanceBytes(value.picture);
   return {ok:true,value:value||{kind:'legacy'}};
  },
  saveAppearance(key,draft){
   const v={...draft};if(v.picture)v.picture=encode(new Uint8Array(v.picture));
   return {ok:native.style(key,JSON.stringify(v))};
  },
  async files(p){
   if(p.files)p.files=p.files.map(f=>({name:f.name,bytes:encode(f.bytes)}));
   const r=JSON.parse(native.files(JSON.stringify(p)));
   if(r.ok&&p.op==='attach'){state.revision=r.revision;previous=null}
   if(r.file)r.file.body=Uint8Array.from(atob(r.file.body),c=>c.charCodeAt(0));
   return r;
  },
  backup:()=>native.backup(JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>k==='noteSize'||k.startsWith('pika.pins.v1.'))))),
  onFocusTask(fn){window.focusReminder=fn;}
 });
})();
