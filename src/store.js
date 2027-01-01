import { useSyncExternalStore } from 'react'
import { uid } from './lib/inline.js'
import { makeQuestions, mergeQuestions } from './lib/quiz.js'
import { iso } from './lib/learn.js'
import { skrot, stawka, wyplata } from './lib/pokoj.js'
import { NEW, isGeneric, smartName, unique } from './lib/names.js'

const EMPTY = { books: [], events: [], tasks: [], quizzes: [], days: {}, focus: {}, exams: [], kazusy: [], cases: {}, badges: {}, pet: null, pary: [], rekord: null, monety: {}, zakupy: [], pokoj: {}, gra: {}, rekordGry: 0, rekordy: {}, testy: {}, wyzwania: [], pokoje: {}, platne: {}, settings: { theme: 'jasny', model: 'claude-opus-5-6', autoUpdate: true, desk: true, goal: 20, remind: true, remindAt: '18:00', background: false } }
let S = { ready: false, notes: [], db: EMPTY, version: '', view: { name: 'start' }, toast: null, update: null }
const subs = new Set(), dirty = new Map()
let dbDirty = false, timer
export const get = () => S
export const watch = f => (subs.add(f), () => subs.delete(f))
const set = p => { S = { ...S, ...p }; subs.forEach(f => f()) }
export const useStore = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), get)

export async function flush() {
  clearTimeout(timer); timer = null
  const n = [...dirty.values()], d = dbDirty && S.db; dirty.clear(); dbDirty = false
  try { for (const x of n) await window.api.saveNote(x); if (d) await window.api.saveDb(d); return true } catch (e) { if (d) dbDirty = true; n.forEach(x => dirty.has(x.id) || dirty.set(x.id, x)); toast('Nie udało się zapisać na dysku: ' + e.message) }
}
const later = () => { clearTimeout(timer); timer = setTimeout(flush, 500) }
window.addEventListener('beforeunload', () => { if (dirty.size || dbDirty) window.api.flush({ notes: [...dirty.values()], db: dbDirty ? S.db : null }) })

export async function init() {
  const { db, notes, version, files, go: to } = await window.api.load()
  set({ ready: true, version, notes, db: { ...EMPTY, ...db, settings: { ...EMPTY.settings, ...db?.settings } } })
  // starsze notatki dostają czytelną nazwę raz; potem rządzi użytkownik
  for (const n of S.notes) if (!n.nameBy) editNote(n.id, { nameBy: 'auto', src: n.title, title: smartName(n.title, n.doc, titles(n.id)) })
  const desk = await import('./lib/desk.js'); let seen = S.notes
  subs.add(() => { if (S.notes !== seen) { seen = S.notes; desk.deskLater() } })
  desk.deskLater(1500)
  window.api.on('closing', async () => { await flush(); await desk.syncDesk().catch(() => {}); window.api.closed() })
  window.api.on('update', update => { set({ update }); if (window.api.phone && update.state === 'jest' && S.view.name !== 'ustawienia') toast(`Jest nowa wersja ${update.version}`, { label: 'Zobacz', run: () => go('ustawienia') }) })
  const open = async d => { if (d.view) go(d.view, d.view === 'quiz' ? { due: true } : {}); if (d.files?.length) (await import('./lib/import.js')).importFiles(d.files) }
  window.api.on('goto', open); open({ view: to, files })
  import('./lib/wifi.js').then(w => w.initWifi()).catch(() => {})
  if (S.db.settings.autoUpdate) setTimeout(() => window.api.updateCheck(), 2500)
}
let tt
export function toast(text, action) { clearTimeout(tt); set({ toast: { text, action } }); tt = setTimeout(() => set({ toast: null }), action ? 9000 : 4500) }
export const closeToast = () => set({ toast: null })
const past = []
export const back = () => { const d = document.querySelector('dialog[open]'); if (d) { d.dispatchEvent(new Event('cancel', { cancelable: true })); return true } if (!past.length) return false; const v = past.pop(); set({ view: v, toast: null }); return true }
export const go = (name, p = {}) => { const left = S.view.name === 'notatka'; if (name === 'start') past.length = 0; else if (name !== S.view.name) past.push(S.view); set({ view: { name, ...p }, toast: null }); if (left) import('./lib/desk.js').then(d => d.deskLater(400)) }
export const setDb = f => { set({ db: { ...S.db, ...f(S.db) } }); dbDirty = true; later() }
export const setSettings = p => setDb(d => ({ settings: { ...d.settings, ...p } }))

export const SUBJECTS = { 'Prawo konstytucyjne': '#c8202f', 'Prawo karne': '#2b2f3a', 'Prawo cywilne': '#1b4fae', 'Prawo rodzinne': '#a2456f', 'Prawo rzymskie': '#8a5a00', 'Prawo administracyjne': '#007f68', 'Postępowanie cywilne': '#40608f', 'Postępowanie karne': '#7a1f3d', 'Prawo pracy': '#b34d00', 'Prawo handlowe': '#5a43c9', 'Prawo UE': '#0b4ea2', 'Prawo międzynarodowe': '#0f6f8c', 'Teoria i historia prawa': '#0a7d1f' }
export const subjColor = s => SUBJECTS[s] || ['#1b4fae', '#c8202f', '#007f68', '#6a4ce2', '#b34d00'][[...(s || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 5]
export const guessSubject = t => { t = t.toLowerCase(); for (const [re, s] of [[/konstytuc/, 'Prawo konstytucyjne'], [/post.*karn|kpk/, 'Postępowanie karne'], [/karn/, 'Prawo karne'], [/post.*cywil|kpc/, 'Postępowanie cywilne'], [/rodzin|\bkro\b/, 'Prawo rodzinne'], [/cywil|zobowi|rzeczow|spadk/, 'Prawo cywilne'], [/rzym/, 'Prawo rzymskie'], [/admin|kpa/, 'Prawo administracyjne'], [/prac[ya]/, 'Prawo pracy'], [/handl|spółk/, 'Prawo handlowe'], [/unii|europej|\bue\b/, 'Prawo UE'], [/międzynar/, 'Prawo międzynarodowe'], [/histor|teori|logik|wstęp/, 'Teoria i historia prawa']]) if (re.test(t)) return s; return '' }

const titles = id => S.notes.filter(x => x.id !== id).map(x => x.title)
export const suggestName = n => smartName(n.src || n.title, n.doc, titles(n.id))
export const renameNote = (id, t) => editNote(id, n => (t.trim() ? { title: t.trim(), nameBy: 'ja' } : { title: suggestName(n), nameBy: 'auto' }))
export function addNote(p = {}) {
  const now = Date.now(), n = { id: uid(), title: NEW, nameBy: 'auto', subject: '', createdAt: now, updatedAt: now, rev: 1, doc: { type: 'doc', content: [{ type: 'paragraph' }] }, versions: [], questions: [], ...p }
  if (n.nameBy === 'auto') { n.src ||= n.title; n.title = smartName(n.src, n.doc, titles(n.id)) }
  set({ notes: [...S.notes, n] }); dirty.set(n.id, n); later(); return n
}
export const newEssay = () => addNote({ title: unique('Esej', titles()), nameBy: 'ja' })
export function editNote(id, f) {
  const old = S.notes.find(n => n.id === id); if (!old) return
  const p = typeof f === 'function' ? f(old) : f
  const n = { ...old, ...p, ...(p.doc ? { rev: (old.rev || 1) + 1, updatedAt: Date.now() } : {}) }
  if (p.doc && n.nameBy === 'auto' && isGeneric(n.src || n.title)) n.title = smartName(n.src, n.doc, titles(id))
  set({ notes: S.notes.map(x => (x.id === id ? n : x)) }); dirty.set(id, n); later(); return n
}
// Notatki po połączeniu z drugim urządzeniem: zapis bez zmiany daty, żeby nie udawały świeżo edytowanych
export function putNotes(l) { const m = new Map(l.map(n => [n.id, n])); set({ notes: [...S.notes.map(n => m.get(n.id) || n), ...l.filter(n => !S.notes.some(x => x.id === n.id))] }); l.forEach(n => dirty.set(n.id, n)); later() }
// Notatki usunięte na drugim urządzeniu trafiają do kosza także tutaj
export async function dropNotes(ids) { const x = new Set(ids); ids.forEach(id => dirty.delete(id)); set({ notes: S.notes.filter(n => !x.has(n.id)), view: x.has(S.view.id) ? { name: 'notatki' } : S.view }); const desk = window.api.phone ? null : await import('./lib/desk.js'); for (const id of ids) { await window.api.trashNote(id); await desk?.deskRemove(id) } }
// Notatka z kosza wraca taka, jaka była. Gdy w międzyczasie przyszła z drugiego urządzenia, nic się nie dubluje
export async function restoreTrash(x) {
  const r = await window.api.trashTake(x.id); if (!r) return toast('Nie udało się przywrócić.')
  if (x.kind === 'ksiazka') setDb(d => ({ books: [...d.books.filter(b => b.id !== r.id), { id: r.id, title: r.title, author: '', pages: r.pages.length, real: r.real, subject: guessSubject(r.title), last: 1 }] }))
  else if (!S.notes.some(n => n.id === r.id)) { set({ notes: [...S.notes, r] }); dirty.set(r.id, r); later() }
  toast(`Przywrócono „${r.title}”`)
}
export async function removeNote(id) {
  const n = S.notes.find(x => x.id === id); dirty.delete(id)
  set({ notes: S.notes.filter(x => x.id !== id), view: S.view.id === id ? { name: 'notatki' } : S.view })
  await window.api.trashNote(id); import('./lib/desk.js').then(d => d.deskRemove(id))
  toast(`Usunięto „${n.title}”`, { label: 'Cofnij', run: () => { set({ notes: [...S.notes, n] }); dirty.set(id, n); later() } })
}
export const snapshot = (n, label) => ({ versions: [{ at: Date.now(), label, doc: n.doc }, ...(n.versions || [])].slice(0, 8) })
// Pytania odświeżają się same, gdy notatka się zmieniła; postęp zostaje
export function ensureQuestions(id) {
  const n = S.notes.find(x => x.id === id)
  if (n.questions?.length && n.qRev === n.rev) return n
  return editNote(id, { questions: mergeQuestions(n.questions, makeQuestions(n.doc), n.ukryte), qRev: n.rev })
}
export const logAnswer = (n = 1) => n && setDb(d => { const k = iso(new Date()); return { days: { ...d.days, [k]: (d.days[k] || 0) + n } } })
// Monety osobno dla telefonu i komputera, żeby przy łączeniu żadna nie zginęła
export const earn = n => n > 0 && setDb(d => { const k = iso(new Date()), w = window.api.phone ? 'tel' : 'pc', m = d.monety || {}; return { monety: { ...m, [k]: { ...m[k], [w]: (m[k]?.[w] || 0) + n } } } })
// Zapłata bez nabijania: [klucz, ile]. Klucz płaci raz dziennie, zwraca sumę
export function zaplac(lista) { const r = wyplata(S.db.platne, lista); if (r.suma) { setDb(() => ({ platne: r.platne })); earn(r.suma) } return r.suma }
// Za pytanie z notatki albo spoza niej. Wołać przed zapisaniem odpowiedzi, bo liczy się, czy było do powtórki
export const zaPytanie = (x, ok) => { const q = x.stan ? x.stan() : x.nid ? S.notes.find(n => n.id === x.nid)?.questions?.find(q => q.id === x.q.id) : x.q; return [x.nid ? x.nid + x.q.id : 'q' + skrot(x.q.q), stawka(q || x.q, ok)] }
// Zapisane quizy: ten sam zestaw notatek i tryb to ten sam quiz
export function saveQuiz({ nids, mode, count }) {
  const k = [...nids].sort().join(), old = S.db.quizzes.find(q => q.mode === mode && [...q.nids].sort().join() === k), id = old?.id || uid()
  setDb(d => ({ quizzes: old ? d.quizzes.map(q => (q.id === id ? { ...q, count } : q)) : [...d.quizzes, { id, name: '', nids, mode, count, runs: [], at: Date.now() }] })); return id
}
export const editQuiz = (id, f) => setDb(d => ({ quizzes: d.quizzes.map(q => (q.id === id ? { ...q, ...f(q) } : q)) }))
export function removeQuiz(id, name) { const all = S.db.quizzes; const q = all.find(x => x.id === id); setDb(d => ({ quizzes: d.quizzes.filter(x => x.id !== id) })); toast(`Usunięto quiz „${name}”`, { label: 'Cofnij', run: () => setDb(d => ({ quizzes: [...d.quizzes, q] })) }) }
