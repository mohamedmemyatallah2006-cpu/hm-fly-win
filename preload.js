const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hmfly', {
  readData: () => ipcRenderer.invoke('data:read'),
  writeData: (json) => ipcRenderer.invoke('data:write', json),
  exportData: (json) => ipcRenderer.invoke('data:export', json),
  dataPath: null,
  quit: () => ipcRenderer.send('app:quit'),
  winMin: () => ipcRenderer.send('win:min'),
  winMax: () => ipcRenderer.send('win:max'),
  winClose: () => ipcRenderer.send('win:close'),
  version: () => ipcRenderer.invoke('app:version'),
  printHtml: (html, mode) => ipcRenderer.invoke('print:html', { html: html, mode: mode || 'receipt' }),
  saveReportPdf: (html, name, opts) => ipcRenderer.invoke('report:pdf', Object.assign({ html: html, name: name }, opts || {})),
  shareWhatsApp: (text) => ipcRenderer.invoke('report:whatsapp', { text: text }),
  demoBackup: {
    write: (json) => ipcRenderer.invoke('demo:backup-write', json),
    read: () => ipcRenderer.invoke('demo:backup-read'),
    clear: () => ipcRenderer.invoke('demo:backup-clear')
  }
});
