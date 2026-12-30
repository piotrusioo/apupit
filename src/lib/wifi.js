// Telefon pyta komputer, komputer odpowiada. Podgląd stanu: useWifi()
import { useSyncExternalStore } from 'react'
import { get, setDb, putNotes, dropNotes, flush } from '../store.js'
import { digest, marks, pickDb, seal, snap, sync, trim, unseal, untrim } from './sync.js'
import { uid } from './inline.js'
let S = { pair: null, state: '', at: 0, on: false, code: '', hosts: [], port: 0, seen: 0, name: '', error: '' }, busy = null, timer, loop
const subs = new Set(), set = p => { S = { ...S, ...p }; subs.forEach(f => f()) }
export const useWifi = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => S)
const data = () => ({ notes: get().notes, db: get().db })
async function apply(r) { if (r.gone.length) await dropNotes(r.gone); putNotes(r.put); setDb(() => r.db); if (!await flush()) throw new Error('Nie udało się zapisać połączonych notatek.') }

// ---------- komputer ----------
async function answer(m) {
  if (!get().db.sid) setDb(() => ({ sid: uid() + uid() }))
  if (m.t === 'hej') return { t: 'hej', sid: get().db.sid, digest: digest(data()), has: marks(get().notes) }
  const notes = untrim(m, get().notes); if (!notes || (m.base && m.sid !== get().db.sid)) return { t: 'jeszcze' }
  const now = data(); if (notes.length || Object.keys(m.all).length === 0) await apply(sync(now, { notes, db: m.db }, m.base))
  return { t: 'lacz', sid: get().db.sid, digest: digest(data()), db: pickDb(get().db), ...trim(get().notes, m.all) }
}
export async function initWifi() {
  if (window.api.phone) { set({ pair: await window.api.wifiLoad() || null }); document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(loop) : beat())); return beat() }
  window.api.on('wifi', set); set(await window.api.wifiState())
  let line = Promise.resolve(); window.api.on('wifi:ask', ({ n, m }) => { line = line.then(() => answer(m)).then(a => window.api.wifiReply({ n, a }), e => window.api.wifiReply({ n, a: { t: 'blad', error: e.message } })) })
}
export const wifiOn = async v => set(await window.api.wifiOn(v)), wifiNew = async () => set(await window.api.wifiNew())

// ---------- telefon ----------
async function talk(p, m) {
  const id = uid(), d = await seal(p.code, { ...m, id, name: 'Telefon' }, 'pytanie'); let bad
  for (const host of p.hosts) {
    let r; try { r = await window.api.wifiPost(`http://${host}:${p.port}/apupit`, { d }) } catch { continue }
    if (r.status === 200) { try { const a = await unseal(p.code, r.data.d, 'odpowiedz'); if (a.re !== id) continue; if (host !== p.hosts[0]) p.hosts = [host, ...p.hosts.filter(x => x !== host)]; if (a.t === 'blad') throw new Error(a.error); return a } catch (e) { bad = e.message || 'Zła odpowiedź komputera.'; break } }
    bad = r.status === 403 ? 'Kod się zmienił. Zeskanuj go jeszcze raz.' : r.status === 503 ? 'Otwórz okno apupitu na komputerze.' : 'Komputer jest zajęty, spróbuję za chwilę.'; break
  }
  throw new Error(bad || 'brak')
}
async function round(p, force) {
  const hej = await talk(p, { t: 'hej' }); if (hej.sid !== p.sid) { p.base = null; p.sid = hej.sid; p.mine = p.theirs = '' }
  if (!force && p.base && digest(data()) === p.mine && hej.digest === p.theirs) return
  const sent = data(), base = p.base, a = await talk(p, { t: 'lacz', nonce: hej.nonce, sid: p.sid, base, db: pickDb(sent.db), ...trim(sent.notes, hej.has) })
  if (a.t !== 'lacz') return
  const notes = untrim(a, sent.notes); if (!notes) return
  // to, co wysłałem, jest teraz wspólne; zmiany zrobione w trakcie rozmowy zostają moje
  await apply(sync(data(), { notes, db: a.db }, snap(sent)))
  p.base = snap({ notes, db: a.db }); p.theirs = a.digest; p.mine = digest({ notes, db: a.db })
}
export function syncNow(force) {
  if (!S.pair) return Promise.resolve(); if (busy) return busy
  const p = structuredClone(S.pair); if (S.state !== 'ok') set({ state: 'lacze' })
  return (busy = round(p, force).then(async () => { if (S.pair?.code !== p.code) return; await window.api.wifiSave(p); set({ pair: p, state: 'ok', at: Date.now(), error: '' }) }, e => set({ state: e.message === 'brak' ? 'brak' : 'blad', error: e.message })).finally(() => { busy = null }))
}
function beat() { clearInterval(loop); clearTimeout(timer); if (!S.pair) return; syncNow(); loop = setInterval(syncNow, 12000) }
export async function pairWith(q) { const p = { ...q, sid: '', base: null }; if (busy) await busy; await talk(p, { t: 'hej' }); set({ pair: p, state: 'lacze' }); await window.api.wifiSave(p); await syncNow(true); beat() }
export async function unpair() { clearInterval(loop); if (busy) await busy; await window.api.wifiSave(null); set({ pair: null, state: '', at: 0 }) }
