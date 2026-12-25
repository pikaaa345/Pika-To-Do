/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
window.songjian={
 lookKeys:()=>({ok:true,keys:JSON.parse(PikaBackground.lookKeys())}),
 readAppearance(k){const v=JSON.parse(PikaBackground.look(k));if(!v)throw Error('local');if(v.picture)v.picture=PikaEngine.raw(v.picture);return {ok:true,value:v}},
 applyLooks:patch=>({ok:PikaBackground.applyLooks(JSON.stringify(patch))})
};
(async()=>{try{const c=await SyncIO.load();if(c?.key&&c.auto&&PikaBackground.idle())await PikaProtocol.sync(c)}catch{}finally{PikaBackground.done()}})();