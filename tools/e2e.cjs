// Przejście przez cały program na osobnym, pustym folderze danych
const path = require('path'), fs = require('fs'), os = require('os')
const out = process.env.SHOTS, files = JSON.parse(process.env.FILES || '[]')
process.env.APUPIT_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'apupit-'))
if (process.env.SEED) fs.cpSync(process.env.SEED, path.join(process.env.APUPIT_DATA, 'dane'), { recursive: true })
const { app, dialog, BrowserWindow } = require('electron')
let next = []
dialog.showOpenDialog = async () => ({ filePaths: next }); dialog.showSaveDialog = async (_w, o) => ({ canceled: false, filePath: path.join(out, path.basename(o.defaultPath).replace(/[^\w.]+/g, '_')) })
require('../electron/main.cjs')
const wait = ms => new Promise(r => setTimeout(r, ms))
app.whenReady().then(async () => {
  await wait(1500); const w = BrowserWindow.getAllWindows()[0], c = w.webContents; w.setContentSize(1360, 850)
  c.on('console-message', e => { if (/error|warning/.test(e.level)) console.log('KONSOLA', e.level, e.message.slice(0, 300)) })
  const js = s => c.executeJavaScript(`(async()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],btn=(t,r=document)=>{const b=[...r.querySelectorAll('button')].find(b=>b.textContent.includes(t)||b.title.includes(t));if(!b)throw Error('brak przycisku '+t);b.click()},set=(e,v)=>{const p=e.tagName==='SELECT'?HTMLSelectElement:e.tagName==='TEXTAREA'?HTMLTextAreaElement:HTMLInputElement;Object.getOwnPropertyDescriptor(p.prototype,'value').set.call(e,v);e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}))},wait=ms=>new Promise(r=>setTimeout(r,ms));${s}})()`, true).catch(e => console.log('BŁĄD', s.slice(0, 90), e.message))
  const shot = async n => { await wait(450); fs.writeFileSync(path.join(out, n + '.png'), (await c.capturePage()).toPNG()) }
  try { await require(process.env.STEPS)({ js, shot, wait, c, w, files, pick: f => (next = f) }) } catch (e) { console.log('BŁĄD KROKU', e) }
  app.quit()
})
