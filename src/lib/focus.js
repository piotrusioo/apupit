// Tryb skupienia: licznik działa w każdym widoku, minuty zapisują się na bieżąco
import { useSyncExternalStore } from 'react'
import { setDb, toast } from '../store.js'
import { iso } from './learn.js'
let F = null, tick; const subs = new Set(), set = x => { F = x; subs.forEach(f => f()) }
export const useFocus = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => F)
const log = (s, m) => m > 0 && setDb(d => { const k = iso(new Date()), day = d.focus[k] || {}; return { focus: { ...d.focus, [k]: { ...day, [s]: (day[s] || 0) + m } } } })
const save = now => { if (F.phase !== 'nauka') return; const m = Math.floor((Math.min(now, F.end) - F.from) / 60000); if (m > F.logged) { log(F.subject, m - F.logged); F.logged = m } }
function step() {
  const now = Date.now()
  if (now - F.now > 120000) { save(F.now); clearInterval(tick); set(null); return toast('Komputer spał, więc zatrzymałem licznik skupienia.') }
  save(now)
  if (now >= F.end) {
    const rest = F.phase === 'nauka', t = rest ? `Koniec nauki. ${F.rest} minut przerwy!` : 'Koniec przerwy. Wracamy?'
    window.api.notify({ title: 'apupit', body: t }); toast(t, rest ? undefined : { label: 'Jeszcze runda', run: () => start(F0) })
    if (!rest) return stop()
    return set({ ...F, phase: 'przerwa', from: now, end: now + F.rest * 60000, logged: 0 })
  }
  set({ ...F, now })
}
let F0
export function start({ subject, min, rest }) { F0 = { subject, min, rest }; clearInterval(tick); const now = Date.now(); set({ subject: subject || 'Inne', min, rest, phase: 'nauka', from: now, end: now + min * 60000, now, logged: 0 }); tick = setInterval(step, 1000) }
export function stop() { clearInterval(tick); if (F) save(Date.now()); set(null) }
export function weekFocus(focus, now = new Date()) {
  const m = {}; for (let i = 0; i < 7; i++) { const x = new Date(now); x.setDate(x.getDate() - i); for (const [s, v] of Object.entries(focus[iso(x)] || {})) m[s] = (m[s] || 0) + v }
  return Object.entries(m).sort((a, b) => b[1] - a[1])
}
export const hm = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} godz.${m % 60 ? ` ${m % 60} min` : ''}`)
