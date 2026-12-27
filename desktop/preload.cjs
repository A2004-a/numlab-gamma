// The only things the page may ask of the computer: a prompt() dialog and the help for connecting agents.
const { contextBridge, ipcRenderer } = require('electron');
if (location.protocol === 'file:') contextBridge.exposeInMainWorld('box', { ask: () => ipcRenderer.sendSync('prompt-text'), reply: v => ipcRenderer.send('prompt-reply', v) });
else contextBridge.exposeInMainWorld('nlNative', { platform: process.platform, prompt: (q, d) => ipcRenderer.sendSync('prompt', q, d), agents: () => ipcRenderer.send('agents') });
