// Telefon: ten sam program, ale dane leżą w pamięci aplikacji (IndexedDB), a pliki wychodzą przez „Udostępnij”
const open = () => new Promise((ok, no) => { const r = indexedDB.open('apupit', 1); r.onupgradeneeded = () => ['dane', 'notatki', 'ksiazki', 'kosz'].forEach(s => r.result.createObjectStore(s)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
let base; const db = () => (base ||= open())
const act = async (stores, mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(stores, mode), r = f(...[stores].flat().map(s => t.objectStore(s))); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error('brak miejsca w telefonie')) }) }
const put = (s, k, v) => act(s, 'readwrite', o => o.put(v, k)), one = (s, k) => act(s, 'readonly', o => o.get(k))
const trash = async (s, k) => { const v = await one(s, k); if (v) await act([s, 'kosz'], 'readwrite', (a, b) => { b.put(v, s + ':' + k); a.delete(k) }) }
const listen = {}
const native = () => !!window.Capacitor?.isNativePlatform?.()
const web = !!document.querySelector('meta[name=apupit-web]')
const b64 = async blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(blob) })

// Strona aplikacji nie może sama pytać adresów w sieci domowej, robi to część natywna
async function wifiPost(url, data) {
  if (native()) { const { CapacitorHttp } = await import('@capacitor/core'), r = await CapacitorHttp.post({ url, data, headers: { 'Content-Type': 'application/json' }, connectTimeout: 2500, readTimeout: 60000 }); return { status: r.status, data: typeof r.data === 'string' && r.data ? JSON.parse(r.data) : r.data } }
  const r = await fetch(url, { method: 'POST', body: JSON.stringify(data) }); return { status: r.status, data: await r.json() }
}
// Aplikacja pyta GitHuba o wydanie przez część natywną. Wersja z przeglądarki aktualizuje się sama, więc nie pyta
async function updateCheck() {
  const http = native() ? async url => { const { CapacitorHttp } = await import('@capacitor/core'), r = await CapacitorHttp.get({ url, headers: { Accept: 'application/vnd.github+json' }, connectTimeout: 8000, readTimeout: 15000 }); return { status: r.status, data: typeof r.data === 'string' && r.data ? JSON.parse(r.data) : r.data } } : window.__http
  if (web || !http) return false
  const say = d => listen.update?.({ current: __VERSION__, at: Date.now(), ...d }), { check } = await import('./lib/wersje.js'); say({ state: 'sprawdzanie' }); say(await check(http, __VERSION__))
}
// Widgety na ekranie głównym rysuje Android, program podaje im tylko dane i obrazki
let plug; const widget = async (what, x) => { if (!native()) { window.__widget = { ...window.__widget, [what]: x }; return {} } plug ||= import('@capacitor/core').then(c => ({ w: c.registerPlugin('Widget') })); return (await plug).w[what](x) }
async function saveAs({ name, ext, data }) {
  if (data === 'pdf') throw new Error('PDF i druk zrobisz w apupicie na komputerze')
  const file = name.replace(/[<>:"/\\|?*]/g, '-') + '.' + ext, blob = new Blob([data])
  if (web) {
    // iPhone zapisuje pliki przez „Udostępnij”, zwykłe pobieranie w aplikacji z ikony bywa zablokowane
    const f = new File([blob], file, { type: { json: 'application/json', apupit: 'application/json', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }[ext] || 'text/plain' })
    if (navigator.canShare?.({ files: [f] }) && navigator.maxTouchPoints) try { await navigator.share({ files: [f] }); return file } catch (e) { if (e.name === 'AbortError') return false }
  }
  if (!native()) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); return file }
  const [{ Filesystem }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
  const { uri } = await Filesystem.writeFile({ path: file, data: await b64(blob), directory: 'CACHE' })
  try { await Share.share({ title: file, files: [uri] }); return file } catch (e) { if (/cancel/i.test(e.message)) return false; throw e }
}
// Android nie zna rozszerzeń .apupit i .md, więc wybór jest otwarty, a zły plik odrzuca wczytywanie
const pick = ({ multi } = {}) => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.multiple = !!multi; i.hidden = true; document.body.append(i); i.oncancel = () => { i.remove(); ok([]) }; i.onchange = async () => { i.remove(); ok(await Promise.all([...i.files].map(async f => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })))) }; i.click() })

if (!window.api) {
  const no = async () => false
  window.api = {
    phone: true, web,
    load: async () => { navigator.storage?.persist?.().catch(() => {}); return { db: await one('dane', 'baza'), notes: await act('notatki', 'readonly', o => o.getAll()), version: __VERSION__, files: [] } },
    saveNote: n => put('notatki', n.id, n), saveDb: d => put('dane', 'baza', d), trashNote: id => trash('notatki', id),
    saveBook: b => put('ksiazki', b.id, b), loadBook: id => one('ksiazki', id), trashBook: id => trash('ksiazki', id),
    flush: ({ notes, db: d }) => { notes.forEach(n => put('notatki', n.id, n)); if (d) put('dane', 'baza', d); return true }, closed: () => {},
    pick, saveAs, external: async u => { if (/^https:\/\//.test(u)) window.open(u, '_blank') },
    hasKey: no, setKey: no, ai: no, aiStop: no, updateCheck, updateGet: async () => window.api.external((await import('./lib/wersje.js')).APK), updateInstall: no, notify: no, background: no,
    deskStatus: async () => ({}), deskSave: async () => ({}), deskRemove: no, deskOpen: no, openData: no,
    wifiLoad: () => one('dane', 'wifi'), wifiSave: p => put('dane', 'wifi', p), wifiPost, widget,
    on: (ch, f) => { listen[ch] = f; return () => { delete listen[ch] } },
  }
  // telefon może ubić aplikację w tle bez ostrzeżenia, więc zapis idzie od razu przy jej chowaniu
  document.addEventListener('visibilitychange', () => document.hidden && listen.closing?.())
  document.addEventListener('apupit-zapisz', () => listen.closing?.())
  document.documentElement.dataset.phone = ''
  if (native()) import('@capacitor/app').then(({ App }) => App.addListener('backButton', async () => { const { back } = await import('./store.js'); if (!back()) App.minimizeApp() }))
}
