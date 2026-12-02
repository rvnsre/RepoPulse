'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('rp',{get:()=>ipcRenderer.invoke('rp:get'),mode:m=>ipcRenderer.invoke('rp:mode',m),next:()=>ipcRenderer.invoke('rp:next'),open:u=>ipcRenderer.invoke('rp:open',u),interact:v=>ipcRenderer.send('rp:interact',v),pause:()=>ipcRenderer.invoke('rp:pause'),subscribe:fn=>{const handler=(_e,s)=>fn(s);ipcRenderer.on('rp:state',handler);return()=>ipcRenderer.removeListener('rp:state',handler);}});

