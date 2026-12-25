/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const net=require('node:net'),crypto=require('node:crypto'),path=require('node:path'),fs=require('node:fs');
const D=require('./deploy-engine.cjs');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const valid=x=>net.isIPv4(x?.host)&&Number.isInteger(x.ssh)&&x.ssh>0&&x.ssh<65536;
const target=x=>x.host+':'+x.ssh;
const store=x=>path.join(D.base(),'trust-'+hash(target(x))+'.dpapi');
const challenges=new Map();
function lookup(x){
 if(!valid(x))throw Error('format');
 const osPin=D.trusted(x.host,x.ssh),local=D.read(store(x));
 if(osPin&&local&&osPin!==local.pin)throw Error('identity');
 const v=D.read(D.file());
 const pin=osPin||local?.pin;
 if(v?.host===x.host&&pin&&v.fingerprint!==pin)throw Error('identity');
 return pin
}
function begin(x){
 if(lookup(x))return {ok:true};
 const salt=crypto.randomBytes(24).toString('hex');
 // The user runs this read-only command in the provider's independent console.
 const cmd="python3 -c \"import base64,hashlib; k=open('/etc/ssh/ssh_host_ed25519_key.pub','rb').read().split(); assert k[0]==b'ssh-ed25519'; print('PIKA-'+hashlib.sha256(b'"+salt+"'+base64.b64decode(k[1])).hexdigest())\"";
 challenges.clear();challenges.set(target(x),{salt,expiry:Date.now()+300000});
 return {pair:true,command:cmd}
}
function check(x){
 const pin=lookup(x);if(pin)return {pin};
 const k=target(x),c=challenges.get(k);challenges.delete(k);
 if(!c||Date.now()>c.expiry||!/^PIKA-[0-9a-f]{64}$/.test(x.receipt))throw Error('pair');
 return {verify:key=>{
  if(Date.now()>c.expiry||'PIKA-'+hash(Buffer.concat([Buffer.from(c.salt),key]))!==x.receipt)return false;
  const pin='SHA256:'+crypto.createHash('sha256').update(key).digest('base64').replace(/=+$/,'');
  try{if(!fs.existsSync(store(x)))D.store(store(x),{pin});return D.read(store(x)).pin===pin}catch{return false}
 }}
}
module.exports={lookup,begin,check};
