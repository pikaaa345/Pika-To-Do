/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {ipcRenderer,contextBridge}=require('electron');
contextBridge.exposeInMainWorld('songjian',Object.freeze({
 systemLanguage:()=>ipcRenderer.sendSync("tasks:language"),
 lookKeys:()=>ipcRenderer.sendSync('tasks:look-keys'),
 applyLooks:patch=>ipcRenderer.sendSync('tasks:look-apply',patch),
 readAppearance:key=>ipcRenderer.sendSync('tasks:look-read',key),
 saveAppearance:(key,settings)=>ipcRenderer.sendSync('tasks:look-write',{key,settings}),
 snapshot:()=>ipcRenderer.sendSync('tasks:snapshot'),
 revision:()=>ipcRenderer.sendSync('tasks:revision'),
 command:request=>ipcRenderer.sendSync('tasks:command',request),
 agentPrompt:()=>ipcRenderer.sendSync('tasks:agent-prompt'),
 trial:()=>ipcRenderer.sendSync('tasks:trial'),
 private:msg=>ipcRenderer.invoke('tasks:private',msg),
 files:request=>ipcRenderer.invoke('tasks:files',request),
 backup:()=>ipcRenderer.invoke('tasks:backup'),
 guide:()=>ipcRenderer.invoke('tasks:guide'),
 onFocusTask:fn=>ipcRenderer.on('tasks:focus',(_event,id)=>fn(id))
}));
