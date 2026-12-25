/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';const crypto=require('node:crypto'),net=require('node:net'),https=require('node:https');
function request(cfg,obj){
 return new Promise((resolve,reject)=>{
  if(!net.isIPv4(cfg.host)||!Number.isInteger(cfg.port)||!(/^[a-f0-9]{64}$/.test(cfg.pin)))return reject(Error('format'));
  const data=Buffer.from(JSON.stringify(obj));
  if(data.length>12100000)return resolve({error:'size'});
  const req=https.request({method:'POST',host:cfg.host,port:cfg.port,path:'/v1',agent:false,rejectUnauthorized:false,minVersion:'TLSv1.2',headers:{'Content-Type':'application/json','Content-Length':data.length}},res=>{
   let n=0;const parts=[];
   res.on('data',b=>{n+=b.length;if(n>12200000){resolve({error:"size"});req.destroy();return}parts.push(b)});
   res.on('error',()=>resolve({error:'offline'}));
   res.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(parts)))}catch{resolve({error:'invalid'})}})
  });
  // No HTTP bytes are written until the certificate obtained through SSH/QR is matched.
  const timer=setTimeout(()=>{req.destroy();resolve({error:'offline'})},20000);
  req.on('close',()=>clearTimeout(timer));req.on('error',()=>resolve({error:'offline'}));
  req.on('socket',s=>s.once('secureConnect',()=>{
   const raw=s.getPeerCertificate().raw;
   if(!raw||Date.parse(s.getPeerCertificate().valid_to)<=Date.now()||Date.parse(s.getPeerCertificate().valid_from)>Date.now()+300000||crypto.createHash('sha256').update(raw).digest('hex')!==cfg.pin){
    resolve({error:'pin'});req.destroy();return
   }
   req.end(data)
  }))
 })
}
module.exports={request};
