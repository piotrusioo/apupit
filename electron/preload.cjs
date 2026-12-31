const { contextBridge, ipcRenderer: r } = require('electron')
const api = {}
for (const c of ['load', 'saveNote', 'saveDb', 'trashNote', 'trashList', 'trashTake', 'copySave', 'copyOpen', 'openData', 'deskStatus', 'deskSave', 'deskRemove', 'deskOpen', 'saveBook', 'loadBook', 'trashBook', 'external', 'pick', 'saveAs', 'hasKey', 'setKey', 'ai', 'aiStop', 'updateCheck', 'updateGet', 'updateInstall', 'notify', 'background', 'wifiState', 'wifiOn', 'wifiNew', 'wifiReply']) api[c] = a => r.invoke(c, a)
api.flush = d => r.sendSync('flush', d)
api.closed = () => r.send('closed')
api.on = (ch, f) => { if (!['update', 'ai:progress', 'closing', 'goto', 'wifi', 'wifi:ask'].includes(ch)) return () => {}; const g = (_e, d) => f(d); r.on(ch, g); return () => r.off(ch, g) }
contextBridge.exposeInMainWorld('api', api)
