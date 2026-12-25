/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
globalThis.PikaLookSync=(()=>{
 const E=PikaEngine,CHUNK=524288,HASH=/^[0-9a-f]{64}$/,SIZE=16*1024*1024;
 let generation=0,dirty=false;
 function check(x){if(!x)throw Error('format')}
 function slots(lists){return new Set(['avatar','global',...['day','important','planned','all','done','agent',...lists.map(l=>l.id)].map(id=>'view:'+id)])}
 function validate(k,v){
  check(/^(avatar|global|view:[a-zA-Z0-9_-]{1,128})$/.test(k)&&v&&typeof v==='object');
  if(v.kind==='builtin'){check(k!=='avatar'&&['lake','evening','pine','blue'].includes(v.theme));return {kind:v.kind,theme:v.theme}}
  if(v.kind==='default')return {kind:v.kind};
  const {kind,x,y,zoom,shade,sha256,size}=v;
  check(kind==='photo'&&[x,y,zoom,shade].every(Number.isFinite)&&x>=0&&x<=1&&y>=0&&y<=1&&zoom>=1&&zoom<=4&&shade>=0&&shade<=.7);
  check(Number.isInteger(size)&&size>0&&size<=SIZE&&typeof sha256==='string'&&HASH.test(sha256));
  return {kind,x,y,zoom,shade:k==='avatar'?0:shade,sha256,size}
 }
 function image(k,bytes){
  const m=PikaMotion.parse(bytes);
  if(m)check(k==='avatar'&&m.bytes.length===bytes.length&&m.bytes.every((b,i)=>b===bytes[i]));
  else PhotoFormat.checkSaved(bytes,k==='avatar')
 }
 function publicShape(v){if(!v)return null;const {chunks,...shape}=v;return shape}
 async function unpack(c,r){
  const version=r.lookRev||0;
  check(Number.isSafeInteger(version)&&version>=0&&version<=r.rev);
  if(version<(c.lookRev||0))throw Error('rollback');
  if(!version)return {};
  const obj=await E.unlock(c.key,c.space+'/appearance/'+version,r.look);
  check(obj&&obj.v===1&&obj.items&&typeof obj.items==='object'&&!Array.isArray(obj.items));
  const out={};
  for(const [k,v] of Object.entries(obj.items)){
   const a=validate(k,v);
   if(a.kind==='photo'){
    check(Array.isArray(v.chunks)&&v.chunks.length===Math.ceil(a.size/CHUNK)&&v.chunks.every(h=>typeof h==='string'&&HASH.test(h)));
    a.chunks=v.chunks
   }
   out[k]=a
  }
  return out
 }
 const pack=(key,space,rev,items)=>E.box(key,space+'/appearance/'+rev,{v:1,items});
 async function transfer(c,f,bytes){
  const chunks=[],dest=bytes||new Uint8Array(f.size);
  for(let offset=0,i=0;offset<f.size;offset+=CHUNK,i++){
   const tag=c.space+'/appearance-image/'+f.sha256+'/'+i;
   if(bytes){
    const cipher=await E.box(c.key,tag,E.b64(bytes.subarray(offset,offset+CHUNK))),id=await E.sha(cipher);
    await PikaProtocol.send(c,'put-blob',{id,cipher});chunks.push(id)
   }else{
    const id=f.chunks[i],v=await PikaProtocol.send(c,'get-blob',{id});
    check(await E.sha(v.cipher)===id);
    const part=E.raw(await E.unlock(c.key,tag,v.cipher));
    check(part.length===Math.min(CHUNK,f.size-offset));dest.set(part,offset)
   }
  }
  if(bytes)return chunks;
  check(await E.sha(dest)===f.sha256);return dest
 }
 async function prepare(c,r,snapshot,next,choice){
  const mark=generation,remote=await unpack(c,r),base=c.lookBase||{},planned={},local={},updates={},values={};
  const known=slots(snapshot.lists),host=window.songjian;
  const index=host.lookKeys();
  check(index?.ok&&Array.isArray(index.keys));
  const keys=new Set(index.keys);
  for(const k of slots(next.lists)){
   let v=null,bytes;
   if(known.has(k)&&keys.has(k)){
    const read=host.readAppearance(k);check(read?.ok&&read.value);
    const raw=read.value;
    if(!raw.inherited&&!['inherit','legacy'].includes(raw.kind)&&!(k==='avatar'&&raw.kind==='default')){
     if(raw.kind==='photo'){
      bytes=new Uint8Array(raw.picture);image(k,bytes);
      v=validate(k,{...raw,size:bytes.length,sha256:await E.sha(bytes)})
     }else v=validate(k,raw)
    }
   }else if(k.startsWith('view:')&&!keys.has('global')&&snapshot.backgrounds?.[k.slice(5)]){
    v=validate(k,{kind:'builtin',theme:snapshot.backgrounds[k.slice(5)]})
   }
   if(v)local[k]=v;
   const a=base[k]||null,b=publicShape(remote[k]);
   let picked;
   if(E.eq(v,b)||E.eq(b,a))picked=v;
   else if(E.eq(v,a))picked=b;
   else if(!c.lookBase)picked=c.owner?v:b;
   else if(choice?.decide){
    const selected=choice.decide({kind:'appearance',id:k,label:'',field:'appearance'},a,v,b);
    picked=selected==='remote'?b:v;
   }else if(choice)picked=choice==='remote'?b:v;
   else throw Error('conflict');
   if(picked)values[k]=picked;
   if(picked?.kind==='photo'){
    const source=remote[k];
    if(source?.sha256===picked.sha256)planned[k]={...picked,chunks:source.chunks};
    else{check(bytes);planned[k]={...picked,chunks:await transfer(c,picked,bytes)}}
   }else if(picked)planned[k]=picked;
   if(!E.eq(v,picked)){
    if(picked?.kind==='photo'){
     const picture=v?.sha256===picked.sha256?bytes:await transfer(c,remote[k]);
     image(k,picture);
     const {size,sha256,...settings}=picked;updates[k]={...settings,picture:E.b64(picture)}
    }else updates[k]=picked||(k.startsWith('view:')?{kind:'inherit'}:{kind:'default'})
   }
  }
  const changed=!E.eq(remote,planned);
  const guard=()=>{if(mark!==generation||globalThis.document?.querySelector('#appearance[open]'))throw Error('busy')};
  guard();
  return {changed,guard,base:values,items:planned,apply(){
   guard();
   if(Object.keys(updates).length){
    if(!host.applyLooks(updates)?.ok)throw Error('local');
    if(!SyncIO.background)PikaLook.refresh()
   }
   dirty=false
  }}
 }
 return {unpack,pack,prepare,dirty:()=>dirty,edited(){generation++;dirty=true;globalThis.PikaSync?.edited()}}
})();
