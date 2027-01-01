// Telefon: ten sam program, ale dane leżą w pamięci aplikacji (IndexedDB), a pliki wychodzą przez „Udostępnij”
const open = () => new Promise((ok, no) => { const r = indexedDB.open('apupit', 1); r.onupgradeneeded = () => ['dane', 'notatki', 'ksiazki', 'kosz'].forEach(s => r.result.createObjectStore(s)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
let base; const db = () => (base ||= open())
const act = async (stores, mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(stores, mode), r = f(...[stores].flat().map(s => t.objectStore(s))); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error('brak miejsca w telefonie')) }) }
const put = (s, k, v) => act(s, 'readwrite', o => o.put(v, k)), one = (s, k) => act(s, 'readonly', o => o.get(k))
const trash = async (s, k) => { const v = await one(s, k); if (v) await act([s, 'kosz'], 'readwrite', (a, b) => { b.put({ ...v, usunieto: Date.now() }, s + ':' + k); a.delete(k) }) }
const trashList = async () => { const [k, v] = await Promise.all([act('kosz', 'readonly', o => o.getAllKeys()), act('kosz', 'readonly', o => o.getAll())]); return k.map((id, i) => ({ id, kind: id.startsWith('ksiazki:') ? 'ksiazka' : 'notatka', title: v[i].title, subject: v[i].subject || '', at: v[i].usunieto || 0 })).sort((a, b) => b.at - a.at) }
async function trashTake(key) { const v = await one('kosz', key); if (!v) return null; const { usunieto, ...x } = v, s = key.split(':')[0]; await act([s, 'kosz'], 'readwrite', (a, b) => { a.put(x, x.id); b.delete(key) }); return x }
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
// Kopia trafia do Dokumentów telefonu, więc zostaje także po odinstalowaniu apupitu. Trzymamy ostatnie 7
async function copySave({ name, data }) {
  if (!native()) return false
  const { Filesystem } = await import('@capacitor/filesystem'), directory = 'DOCUMENTS', dir = 'apupit kopie', put = n => Filesystem.writeFile({ path: `${dir}/${n}`, data, directory, encoding: 'utf8', recursive: true })
  // plik z tą samą datą mógł zostać po poprzedniej instalacji, a do cudzych plików Android nie wpuszcza
  try { await put(name) } catch { name = name.replace('.json', ` ${Date.now()}.json`); await put(name) }
  try { const { files } = await Filesystem.readdir({ path: dir, directory }); for (const f of files.map(f => f.name).filter(n => /^apupit \d{4}-\d\d-\d\d.*\.json$/.test(n)).sort().slice(0, -7)) await Filesystem.deleteFile({ path: `${dir}/${f}`, directory }) } catch { /* starych kopii z innej instalacji nie ruszamy */ }
  return `Dokumenty/${dir}/${name}`
}
// Przypomnienia układa program, a pokazuje Android, także przy zamkniętej aplikacji
const LN = async () => (await import('@capacitor/local-notifications')).LocalNotifications
async function remindSet(list) {
  if (!native()) { window.__remind = list; return true }
  const L = await LN(), { notifications: old } = await L.getPending(); if (old.length) await L.cancel({ notifications: old.map(({ id }) => ({ id })) })
  if (!list.length) return true
  await L.createChannel({ id: 'nauka', name: 'Przypomnienia o nauce', importance: 3 })
  await L.schedule({ notifications: list.map((x, i) => ({ id: 100 + i, title: x.title, body: x.body, channelId: 'nauka', smallIcon: 'ic_stat_apupit', isExactNotification: false, schedule: { at: new Date(x.at), allowWhileIdle: true }, extra: { go: x.go } })) }); return true
}
const remindAsk = async () => { if (!native()) return true; const L = await LN(); return (await L.requestPermissions()).display === 'granted' }
// Tekst do wysłania przez wybraną aplikację. false: rezygnacja, null: telefon tego nie umie
async function shareText(text) { try { if (native()) { const { Share } = await import('@capacitor/share'); await Share.share({ text, dialogTitle: 'Wyślij uwagę' }); return true } if (!navigator.share) return null; await navigator.share({ text }); return true } catch (e) { if (e.name === 'AbortError' || /cancel/i.test(e.message)) return false; return null } }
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
const pick = ({ multi, obraz, aparat } = {}) => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.multiple = !!multi; if (obraz) i.accept = 'image/*'; if (aparat) { i.capture = 'environment'; i.multiple = false } i.hidden = true; document.body.append(i); i.oncancel = () => { i.remove(); ok([]) }; i.onchange = async () => { i.remove(); ok(await Promise.all([...i.files].map(async f => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })))) }; i.click() })

if (!window.api) {
  const no = async () => false
  window.api = {
    phone: true, web,
    load: async () => { navigator.storage?.persist?.().catch(() => {}); return { db: await one('dane', 'baza'), notes: await act('notatki', 'readonly', o => o.getAll()), version: __VERSION__, files: [] } },
    saveNote: n => put('notatki', n.id, n), saveDb: d => put('dane', 'baza', d), trashNote: id => trash('notatki', id), trashList, trashTake, copySave, remindSet, remindAsk, shareText,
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
  if (native()) LN().then(L => L.addListener('localNotificationActionPerformed', e => listen.goto?.({ view: e.notification.extra?.go || 'quiz' }))).catch(() => {})
  if (native()) import('@capacitor/app').then(({ App }) => App.addListener('backButton', async () => { const { back } = await import('./store.js'); if (!back()) App.minimizeApp() }))
}
