// Łączenie na bieżąco: każda strona porównuje się z tym, co obie miały ostatnio (base), więc widać też usunięcia
import { best, deep, maxes, mergeNote, questions } from './merge.js'
import { joinHidden } from './pytania.js'
import { lacz } from './testy.js'
import { razem } from './wyzwanie.js'
export function hash(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36) }
// kolejność pól i notatek bywa inna na każdym urządzeniu, więc nie może się liczyć jako zmiana
const flat = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v)
const h = x => hash(JSON.stringify(x ?? null, flat)), memo = f => { const m = new WeakMap(); return n => m.get(n) || (m.set(n, f(n)), m.get(n)) }
const content = memo(n => h([n.title, n.subject, n.doc])), whole = memo(({ rev, qRev, ...n }) => h(n))
const LISTS = ['events', 'tasks', 'kazusy', 'pary', 'quizzes', 'zakupy', 'wyzwania'], KEYS = [...LISTS, 'testy', 'pokoje', 'monety', 'gra', 'pokoj', 'rekordGry', 'rekordy', 'days', 'focus', 'exams', 'cases', 'badges', 'pet', 'rekord', 'szafa']
export const pickDb = db => ({ ...Object.fromEntries(KEYS.map(k => [k, db[k]])), settings: { ubrania: db.settings.ubrania } })
export const marks = notes => Object.fromEntries(notes.map(n => [n.id, whole(n)]))
export const digest = ({ notes, db }) => { const d = pickDb(db); for (const k of LISTS) d[k] = listMarks(d[k]); return h([marks(notes), d]) }
const listMarks = l => Object.fromEntries((l || []).map(x => [x.id, h(x)]))
export const snap = ({ notes, db }) => ({ notes: Object.fromEntries(notes.map(n => [n.id, content(n)])), ...Object.fromEntries(LISTS.map(k => [k, listMarks(db[k])])), cases: Object.fromEntries(Object.entries(db.cases || {}).map(([k, v]) => [k, h(v)])), pokoje: Object.fromEntries(Object.entries(db.pokoje || {}).map(([k, v]) => [k, h(v)])), pet: h(db.pet), pokoj: h(db.pokoj), ubrania: h(db.settings.ubrania) })

// l, r: obie wersje (albo brak); b: skrót wspólnej wersji. Zwraca wersję do zostawienia lub undefined
function three(l, r, b, sum, both) {
  if (l && r) { const a = sum(l), c = sum(r); return a === c ? both(l, r, 0) : a === b ? both(l, r, 2) : c === b ? both(l, r, 1) : both(l, r, 3) }
  const x = l || r; return b && sum(x) === b ? undefined : x
}
function list(L = [], R = [], B = {}, sum, both) {
  const m = new Map(R.map(x => [x.id, x])), ids = new Set(L.map(x => x.id))
  return [...L.map(x => three(x, m.get(x.id), B[x.id], sum, both)), ...R.filter(x => !ids.has(x.id)).map(x => three(null, x, B[x.id], sum, both))].filter(Boolean)
}
const versions = (a = [], b = []) => [...a, ...b.filter(v => !a.some(x => x.at === v.at))].sort((x, y) => y.at - x.at).slice(0, 8)
// who: 0 takie same, 1 zmieniłem ja, 2 zmieniło drugie, 3 zmieniły obie strony
function note(l, r, who) {
  if (who === 3) return mergeNote(l, r)
  const [win, lose] = who === 2 ? [r, l] : [l, r], uk = joinHidden(l.ukryte, r.ukryte), n = { ...win, ...(Object.keys(uk).length ? { ukryte: uk } : {}), questions: questions(win.questions?.length ? win.questions : lose.questions || [], lose.questions || [], uk), versions: versions(l.versions, r.versions) }
  if (who === 2) n.rev = Math.max(l.rev || 1, r.rev || 1) + 1
  return n
}
const plain = (l, r, who) => (who === 2 ? r : l)
const quiz = (l, r, who) => ({ ...plain(l, r, who), runs: [...(l.runs || []), ...(r.runs || []).filter(x => !(l.runs || []).some(y => y.at === x.at))].sort((a, b) => b.at - a.at).slice(0, 30) })
const wyzw = (l, r, who) => razem(plain(l, r, who), who === 2 ? l : r)
const one = (l, r, b) => (h(l) === h(r) ? l : l == null || (b && h(l) === b) ? r ?? null : l)
const byKey = o => Object.entries(o || {}).map(([id, v]) => ({ id, v }))

export function sync(local, inc, base) {
  const d = local.db, e = inc.db, B = base || {}, run = b => list(local.notes, inc.notes, b, content, note)
  let notes = run(B.notes), gone = local.notes.filter(n => !notes.some(x => x.id === n.id))
  if (gone.length > 3 && gone.length > local.notes.length / 2) { notes = run({}); gone = [] } // nagłe zniknięcie większości notatek to raczej awaria niż sprzątanie
  const old = new Map(local.notes.map(n => [n.id, n]))
  const badges = { ...e.badges }; for (const k in d.badges) badges[k] = Math.min(d.badges[k], badges[k] || Infinity)
  return { put: notes.filter(n => !old.has(n.id) || whole(old.get(n.id)) !== whole(n)), gone: gone.map(n => n.id), db: {
    ...d, ...Object.fromEntries(LISTS.map(k => [k, e[k] === undefined ? d[k] || [] /* starsza wersja po drugiej stronie tego nie zna, to nie usunięcie */ : list(d[k], e[k], B[k], h, k === 'quizzes' ? quiz : k === 'wyzwania' ? wyzw : plain)])), focus: deep(d.focus, e.focus), monety: deep(d.monety, e.monety), gra: deep(d.gra, e.gra), testy: lacz(d.testy, e.testy), rekordy: maxes(d.rekordy, e.rekordy), rekordGry: Math.max(d.rekordGry || 0, e.rekordGry || 0), badges, days: maxes(d.days, e.days),
    cases: Object.fromEntries(list(byKey(d.cases), byKey(e.cases), B.cases, x => h(x.v), plain).map(x => [x.id, x.v])),
    pokoje: e.pokoje === undefined ? d.pokoje || {} : Object.fromEntries(list(byKey(d.pokoje), byKey(e.pokoje), B.pokoje, x => h(x.v), plain).map(x => [x.id, x.v])),
    exams: [...(d.exams || []), ...(e.exams || []).filter(x => !(d.exams || []).some(y => y.at === x.at))].sort((x, y) => y.at - x.at), szafa: [...new Set([...(d.szafa || []), ...(e.szafa || [])])],
    pet: one(d.pet, e.pet, B.pet), pokoj: Object.keys(d.pokoj || {}).length ? one(d.pokoj, e.pokoj, B.pokoj) : e.pokoj || {}, rekord: best(d.rekord, e.rekord), settings: { ...d.settings, ubrania: one(d.settings.ubrania, e.settings?.ubrania, B.ubrania) || [] } } }
}
// Po sieci lecą tylko notatki, których druga strona nie ma w tej samej postaci
export const trim = (notes, has) => ({ all: marks(notes), notes: notes.filter(n => has[n.id] !== whole(n)) })
export function untrim({ all, notes }, mine) {
  const sent = new Map(notes.map(n => [n.id, n])), have = new Map(mine.map(n => [n.id, n])), out = []
  for (const id in all) { const n = sent.get(id) || have.get(id); if (!n || (!sent.has(id) && whole(n) !== all[id])) return null; out.push(n) }
  return out
}

// ---------- szyfrowanie: klucz powstaje z kodu parowania i nigdy nie leci po sieci ----------
const te = new TextEncoder(), b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const key = async code => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', te.encode('apupit-wifi:' + code)), 'AES-GCM', false, ['encrypt', 'decrypt'])
export async function seal(code, x, way) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(way) }, await key(code), te.encode(JSON.stringify(x)))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o) }
export async function unseal(code, s, way) { const u = un64(s); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: te.encode(way) }, await key(code), u.subarray(12)))) }
export const cleanCode = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '')
export const qrText = ({ code, hosts, port }) => `apupit:${code}@${hosts.join(',')}:${port}`
export function readQr(t) { const m = /^apupit:([A-Z0-9]{16})@([\w.,-]+):(\d{2,5})$/.exec(String(t).trim()); return m && { code: m[1], hosts: m[2].split(','), port: +m[3] } }
