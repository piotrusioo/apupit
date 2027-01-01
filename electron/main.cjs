const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage, Menu, Notification, Tray } = require('electron')
const { reminder } = require('./remind.cjs')
const path = require('path'), fs = require('fs'), fsp = fs.promises
if (process.env.APUPIT_DATA) app.setPath('userData', process.env.APUPIT_DATA)
const dir = () => path.join(app.getPath('userData'), 'dane')
const notesDir = () => path.join(dir(), 'notatki'), trashDir = () => path.join(dir(), 'kosz')
const safeId = id => { if (!/^[a-z0-9]{4,40}$/i.test(id)) throw new Error('Zły identyfikator notatki'); return id }
const VERSION = require('../package.json').version
app.setAppUserModelId('pl.apupit.app')
let win, ready = false
const send = (ch, d) => win && !win.isDestroyed() && win.webContents.send(ch, d)

function writeSafe(file, data) { const t = file + '.tmp'; fs.writeFileSync(t, data); fs.renameSync(t, file) }
const readJSON = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return null } }

const tlo = () => (settings().theme === 'ciemny' ? '#121b2e' : '#d9dcd6')
function create() {
  win = new BrowserWindow({ width: 1360, height: 880, minWidth: 980, minHeight: 640, show: false, backgroundColor: tlo(), title: 'apupit', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: true } })
  ready = false; win.once('ready-to-show', () => win.show())
  win.loadFile(path.join(__dirname, '../dist/index.html'))
  // przed zamknięciem daj programowi dokończyć zapis na pulpicie
  let closing = false
  const bye = () => { if (closing || win.isDestroyed()) return; closing = true; win.close() }
  win.on('close', e => { if (closing || !ready) return; e.preventDefault(); send('closing'); setTimeout(bye, 12000) })
  ipcMain.removeAllListeners('closed'); ipcMain.on('closed', bye)
  win.webContents.session.setSpellCheckerLanguages(['pl'])
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' } })
  win.webContents.on('will-navigate', e => e.preventDefault())
  win.webContents.on('context-menu', (_e, p) => {
    const m = [...p.dictionarySuggestions.map(s => ({ label: s, click: () => win.webContents.replaceMisspelling(s) })), ...(p.misspelledWord ? [{ label: 'Dodaj do słownika', click: () => win.webContents.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, { type: 'separator' }] : [])]
    if (p.isEditable) m.push({ role: 'cut', label: 'Wytnij' }, { role: 'copy', label: 'Kopiuj' }, { role: 'paste', label: 'Wklej' }, { role: 'pasteAndMatchStyle', label: 'Wklej bez formatowania' })
    else if (p.selectionText) m.push({ role: 'copy', label: 'Kopiuj' })
    if (m.length) Menu.buildFromTemplate(m).popup()
  })
}
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', (_e, argv) => { if (argv.includes('--cicho')) return; const f = packs(argv); show(); if (f.length) { if (ready) send('goto', { files: f }); else opened.push(...f) } })
  app.whenReady().then(() => { Menu.setApplicationMenu(null); fs.mkdirSync(notesDir(), { recursive: true }); fs.mkdirSync(trashDir(), { recursive: true }); opened.push(...packs(process.argv)); if (process.argv.includes('--cicho') && settings().background) tray(); else create(); setTimeout(remind, 45000); setInterval(remind, 60000) })
  let quitting = false; app.on('before-quit', () => { quitting = true })
  app.on('window-all-closed', () => (settings().background && app.isPackaged && !quitting ? tray() : app.quit()))
}

// ---------- przypomnienia i praca w tle ----------
const opened = [], packs = argv => argv.slice(1).filter(a => /\.apupit$/i.test(a) && fs.existsSync(a)).map(f => ({ name: path.basename(f), data: fs.readFileSync(f) }))
const show = () => { if (!win || win.isDestroyed()) return create(); if (win.isMinimized()) win.restore(); win.show(); win.focus() }
const settings = () => readJSON(path.join(dir(), 'baza.json'))?.settings || {}
let icon, later, bells = new Set()
function tray() {
  if (icon) return
  icon = new Tray(require('electron').nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16 })); icon.setToolTip('apupit')
  icon.setContextMenu(Menu.buildFromTemplate([{ label: 'Otwórz apupit', click: show }, { label: 'Zakończ', click: () => app.quit() }])); icon.on('click', show)
}
function bell({ title, body, go }) {
  if (!Notification.isSupported()) return false
  const n = new Notification({ title, body, icon: path.join(__dirname, 'icon.png') }); bells.add(n)
  n.on('click', () => { show(); if (go) { if (ready) send('goto', { view: go }); else later = go } }); n.on('close', () => bells.delete(n)); n.show(); return true
}
function remind() {
  const f = path.join(dir(), 'przypomnienia.json'), r = reminder(readJSON(path.join(dir(), 'baza.json')), all(), readJSON(f)?.last)
  if (r && bell(r)) writeSafe(f, JSON.stringify({ last: new Date().toLocaleDateString('sv') }))
}
ipcMain.handle('notify', (_e, d) => bell({ title: String(d.title), body: String(d.body), go: d.go }))
// start razem z Windowsem tylko na wyraźne życzenie użytkownika
ipcMain.handle('background', (_e, on) => { if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!on, args: ['--cicho'] }); if (!on && icon) { icon.destroy(); icon = null } return app.isPackaged })

// ---------- dane ----------
const all = () => fs.readdirSync(notesDir()).filter(f => f.endsWith('.json')).map(f => readJSON(path.join(notesDir(), f))).filter(Boolean)
ipcMain.handle('load', () => {
  const f = path.join(dir(), 'baza.json'), db = readJSON(f)
  if (!db && fs.existsSync(f)) fs.copyFileSync(f, f + '.uszkodzona-' + Date.now()) // nie nadpisuj uszkodzonego pliku bez kopii
  ready = true
  const go = later; later = null; return { db, notes: all(), version: VERSION, files: opened.splice(0), go }
})
const saveNote = n => writeSafe(path.join(notesDir(), safeId(n.id) + '.json'), JSON.stringify(n))
const saveDb = d => writeSafe(path.join(dir(), 'baza.json'), JSON.stringify(d, null, 1))
ipcMain.handle('saveNote', (_e, n) => saveNote(n))
ipcMain.handle('saveDb', (_e, d) => saveDb(d))
ipcMain.on('flush', (e, { notes, db }) => { try { notes.forEach(saveNote); if (db) saveDb(db); e.returnValue = true } catch { e.returnValue = false } })
// czas zmiany pliku w koszu to chwila usunięcia
const toTrash = (f, name) => { if (!fs.existsSync(f)) return; const t = path.join(trashDir(), name); fs.renameSync(f, t); fs.utimesSync(t, new Date(), new Date()) }
ipcMain.handle('trashNote', (_e, id) => toTrash(path.join(notesDir(), safeId(id) + '.json'), id + '.json'))
ipcMain.handle('trashList', () => fs.readdirSync(trashDir()).filter(f => f.endsWith('.json')).map(f => { const x = readJSON(path.join(trashDir(), f)); return x && { id: f.slice(0, -5), kind: f.startsWith('ksiazka-') ? 'ksiazka' : 'notatka', title: x.title, subject: x.subject || '', at: fs.statSync(path.join(trashDir(), f)).mtimeMs } }).filter(Boolean).sort((a, b) => b.at - a.at))
ipcMain.handle('trashTake', (_e, key) => { const book = key.startsWith('ksiazka-'), id = safeId(book ? key.slice(8) : key), f = path.join(trashDir(), key + '.json'), x = readJSON(f); if (!x) return null; const to = path.join(book ? booksDir() : notesDir(), id + '.json'); if (!fs.existsSync(to)) fs.renameSync(f, to); return x })
// ---------- automatyczna kopia: Dokumenty, folder „apupit kopie”, ostatnie 14 dni ----------
const copyDir = () => path.join(process.env.APUPIT_DATA ? process.env.APUPIT_DATA : app.getPath('documents'), 'apupit kopie')
ipcMain.handle('copySave', (_e, { name, data }) => {
  if (!/^apupit \d{4}-\d\d-\d\d\.json$/.test(name)) throw new Error('Zła nazwa kopii')
  fs.mkdirSync(copyDir(), { recursive: true }); writeSafe(path.join(copyDir(), name), data)
  for (const f of fs.readdirSync(copyDir()).filter(f => /^apupit \d{4}-\d\d-\d\d\.json$/.test(f)).sort().slice(0, -14)) fs.unlinkSync(path.join(copyDir(), f))
  return path.join(copyDir(), name)
})
ipcMain.handle('copyOpen', () => { fs.mkdirSync(copyDir(), { recursive: true }); return shell.openPath(copyDir()) })
const booksDir = () => { const d = path.join(dir(), 'ksiazki'); fs.mkdirSync(d, { recursive: true }); return d }
ipcMain.handle('saveBook', (_e, b) => writeSafe(path.join(booksDir(), safeId(b.id) + '.json'), JSON.stringify(b)))
ipcMain.handle('loadBook', (_e, id) => readJSON(path.join(booksDir(), safeId(id) + '.json')))
ipcMain.handle('trashBook', (_e, id) => toTrash(path.join(booksDir(), safeId(id) + '.json'), 'ksiazka-' + id + '.json'))
ipcMain.handle('openData', () => shell.openPath(dir()))
ipcMain.handle('external', (_e, u) => /^https:\/\//.test(u) && shell.openExternal(u))

// ---------- folder na pulpicie ----------
const deskDir = () => path.join(process.env.APUPIT_DATA ? path.join(process.env.APUPIT_DATA, 'pulpit') : app.getPath('desktop'), 'apupit notatki')
const deskMap = () => path.join(dir(), 'pulpit.json'), readDesk = () => readJSON(deskMap()) || {}
const fileName = s => { const t = String(s).replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90).replace(/[. ]+$/, ''); return !t || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(t) ? 'Notatka ' + t : t }
const stamp = f => { try { const s = fs.statSync(f); return s.size + ':' + Math.round(s.mtimeMs) } catch { return null } }
ipcMain.handle('deskStatus', () => { const m = readDesk(); for (const k in m) if (!stamp(path.join(deskDir(), m[k].file))) delete m[k]; return m })
ipcMain.handle('deskSave', (_e, { id, title, subject, sig, data }) => {
  const m = readDesk(), old = m[safeId(id)], root = deskDir(), folder = fileName(subject || 'Inne')
  const oldFile = old && path.join(root, old.file), mine = old && stamp(oldFile) === old.stamp // plik zmieniony ręcznie w Wordzie zostaje nietknięty
  let rel, i = 1
  do { rel = path.join(folder, fileName(title) + (i > 1 ? ` (${i})` : '') + '.docx'); i++ } while (fs.existsSync(path.join(root, rel)) && !(mine && rel.toLowerCase() === old.file.toLowerCase()))
  const f = path.join(root, rel)
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true })
    if (mine) fs.closeSync(fs.openSync(oldFile, 'r+')) // otwarty w Wordzie rzuci tu błąd, zanim cokolwiek ruszymy
    writeSafe(f, Buffer.from(data))
    if (mine && rel.toLowerCase() !== old.file.toLowerCase()) { fs.unlinkSync(oldFile); try { fs.rmdirSync(path.dirname(oldFile)) } catch {} }
  } catch (e) { fs.rmSync(f + '.tmp', { force: true }); return { error: /EBUSY|EPERM|EACCES/.test(e.code) ? `Plik „${title}” jest otwarty w innym programie. Zamknij go, a zapiszę nową wersję na pulpicie.` : 'Nie udało się zapisać na pulpicie: ' + e.message } }
  m[id] = { file: rel, sig, stamp: stamp(f) }; writeSafe(deskMap(), JSON.stringify(m)); return m[id]
})
ipcMain.handle('deskRemove', async (_e, id) => {
  const m = readDesk(), old = m[safeId(id)]; if (!old) return
  const f = path.join(deskDir(), old.file); if (stamp(f) === old.stamp) await shell.trashItem(f).catch(() => {})
  delete m[id]; writeSafe(deskMap(), JSON.stringify(m))
})
ipcMain.handle('deskOpen', (_e, id) => { const o = id && readDesk()[id], f = o && path.join(deskDir(), o.file); if (f && fs.existsSync(f)) return shell.showItemInFolder(f); fs.mkdirSync(deskDir(), { recursive: true }); return shell.openPath(deskDir()) })

// ---------- pliki ----------
ipcMain.handle('pick', async (_e, { name, ext, multi }) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile', ...(multi ? ['multiSelections'] : [])], filters: [{ name, extensions: ext }] })
  return Promise.all(r.filePaths.map(async f => ({ name: path.basename(f), data: await fsp.readFile(f) })))
})
ipcMain.handle('saveAs', async (_e, { name, ext, data }) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: name.replace(/[<>:"/\\|?*]/g, '-') + '.' + ext, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] })
  if (r.canceled) return false
  if (data === 'pdf') data = await pdf()
  await fsp.writeFile(r.filePath, typeof data === 'string' ? data : Buffer.from(data)); return r.filePath
})
const pdf = async () => { win.setBackgroundColor('#ffffff'); try { return await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4', margins: { top: 0.6, bottom: 0.6, left: 0.6, right: 0.6 } }) } finally { win.setBackgroundColor(tlo()) } }

// ---------- AI (klucz użytkownika, zaszyfrowany przez system) ----------
const keyFile = kto => path.join(app.getPath('userData'), kto === 'gemini' ? 'klucz-gemini.bin' : 'klucz.bin')
const getKey = kto => { try { return safeStorage.decryptString(fs.readFileSync(keyFile(kto))) } catch { return '' } }
ipcMain.handle('hasKey', (_e, kto) => !!getKey(kto))
ipcMain.handle('setKey', (_e, { kto, k }) => {
  if (!k) { fs.rmSync(keyFile(kto), { force: true }); return false }
  if (!safeStorage.isEncryptionAvailable()) throw new Error('System nie pozwala bezpiecznie zapisać klucza.')
  fs.writeFileSync(keyFile(kto), safeStorage.encryptString(k.trim())); return true
})
let stream
ipcMain.handle('ai', async (_e, { prompt, model, kto, images }) => {
  const im = (Array.isArray(images) ? images : []).filter(x => typeof x === 'string' && /^[A-Za-z0-9+/=]+$/.test(x)).slice(0, 6) // zdjęcia zeszytu, JPEG w base64
  if (kto === 'gemini') {
    const key = getKey(kto); if (!key) return { error: 'Najpierw dodaj klucz Gemini w Ustawieniach.' }
    const c = stream = new AbortController(); let n = 0
    try { return await require('./gemini.cjs').gemini({ key, model, prompt, images: im, signal: c.signal, onText: t => { n += t.length; send('ai:progress', n) } }) } finally { stream = null }
  }
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const apiKey = getKey(); if (!apiKey) return { error: 'Najpierw dodaj klucz API w Ustawieniach.' }
  const client = new Anthropic({ apiKey })
  try {
    const haiku = /haiku/.test(model)
    stream = client.beta.messages.stream({ model, max_tokens: 64000, output_config: { effort: 'medium' }, ...(haiku ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }), messages: [{ role: 'user', content: im.length ? [...im.map(data => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })), { type: 'text', text: prompt }] : prompt }] })
    let n = 0; stream.on('text', t => { n += t.length; send('ai:progress', n) })
    const m = await stream.finalMessage()
    if (m.stop_reason === 'refusal') return { error: 'Model odmówił odpowiedzi na tę notatkę. Użyj wersji bez internetu.' }
    if (m.stop_reason === 'max_tokens') return { error: 'Notatka jest za długa na jedno podejście. Podziel ją na dwie części.' }
    return { text: m.content.filter(b => b.type === 'text').map(b => b.text).join('') }
  } catch (e) {
    if (e instanceof Anthropic.APIUserAbortError) return { error: 'Przerwano.' }
    if (e instanceof Anthropic.AuthenticationError) return { error: 'Klucz API jest nieprawidłowy. Sprawdź go w Ustawieniach.' }
    if (e instanceof Anthropic.RateLimitError) return { error: 'Za dużo zapytań naraz. Odczekaj minutę i spróbuj ponownie.' }
    if (e instanceof Anthropic.APIConnectionError) return { error: 'Brak połączenia z internetem.' }
    if (e instanceof Anthropic.APIError) return { error: /credit balance/i.test(e.message) ? 'Na koncie Anthropic skończyły się środki.' : `Usługa AI zwróciła błąd ${e.status ?? ''}: ${e.message}` }
    return { error: 'Coś poszło nie tak: ' + e.message }
  } finally { stream = null }
})
ipcMain.handle('aiStop', () => stream?.abort())

// ---------- telefon przez Wi-Fi ----------
const wifiFile = () => path.join(app.getPath('userData'), 'wifi.bin'), asks = new Map(); let wifi, askN = 0
app.whenReady().then(() => {
  wifi = require('./wifi.cjs')({
    load: () => { try { return JSON.parse(safeStorage.decryptString(fs.readFileSync(wifiFile()))) } catch { return null } },
    save: c => fs.writeFileSync(wifiFile(), safeStorage.encryptString(JSON.stringify(c))), tell: s => send('wifi', s),
    ask: m => new Promise(ok => { if (!ready || !win || win.isDestroyed()) return ok(null); const n = ++askN, t = setTimeout(() => { asks.delete(n); ok(null) }, 60000); asks.set(n, a => { clearTimeout(t); ok(a) }); send('wifi:ask', { n, m }) }),
  })
})
ipcMain.handle('wifiState', () => wifi.state())
ipcMain.handle('wifiOn', (_e, v) => { if (v && !safeStorage.isEncryptionAvailable()) throw new Error('System nie pozwala bezpiecznie zapisać kodu.'); return wifi.on(v) })
ipcMain.handle('wifiNew', () => wifi.renew())
ipcMain.handle('wifiReply', (_e, { n, a }) => { asks.get(n)?.(a); asks.delete(n) })

// ---------- aktualizacje ----------
let updater
const say = d => { send('update', { current: VERSION, at: Date.now(), ...d }); return d }
function up() {
  if (updater) return updater
  updater = require('electron-updater').autoUpdater
  updater.autoDownload = false; updater.autoInstallOnAppQuit = true
  updater.on('download-progress', p => say({ state: 'pobieranie', percent: Math.round(p.percent) }))
  updater.on('update-downloaded', i => say({ state: 'gotowa', version: i.version }))
  updater.on('error', () => {})
  return updater
}
const why = e => (/ENOTFOUND|ERR_INTERNET|ERR_NAME|ECONN|ETIMEDOUT|ERR_NETWORK/i.test(e.message) ? 'Brak połączenia z internetem.' : /404|No published/i.test(e.message) ? 'Na GitHubie nie ma jeszcze żadnego wydania.' : e.message.split('\n')[0].slice(0, 200))
ipcMain.handle('updateCheck', async () => {
  if (!app.isPackaged) return say({ state: 'blad', error: 'Aktualizacje działają w zainstalowanej wersji programu.' })
  say({ state: 'sprawdzanie' })
  try {
    const r = await up().checkForUpdates(), i = r.updateInfo
    const notes = String(Array.isArray(i.releaseNotes) ? i.releaseNotes.map(n => n.note).join('\n') : i.releaseNotes || '').replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, 1500)
    return say({ state: r.isUpdateAvailable ? 'jest' : 'brak', version: i.version, notes })
  } catch (e) { return say({ state: 'blad', error: why(e) }) }
})
ipcMain.handle('updateGet', async () => { try { say({ state: 'pobieranie', percent: 0 }); await up().downloadUpdate() } catch (e) { say({ state: 'blad', error: why(e) }) } })
ipcMain.handle('updateInstall', () => up().quitAndInstall(false, true))
