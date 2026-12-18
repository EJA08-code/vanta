// The page talks to the app through one function, the same one it uses on the Mac.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('webkit', { messageHandlers: { vanta: { postMessage: async m => { const r = await ipcRenderer.invoke('vanta', m); if (r.error) throw new Error(r.error); return r.value; } } } });
