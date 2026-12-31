// Rzeczy, o których nikt nie pamięta: codzienna kopia i przypomnienia na telefonie
import { get, go, setSettings, toast, watch } from '../store.js'
import { iso } from './learn.js'
import { reminders } from './przypomnij.js'
const DAY = 864e5
export const dataFile = () => { const { notes, db } = get(); return JSON.stringify({ apupit: 1, notes, db }) }
let busy = false
export async function copyNow(force) {
  const { notes, db } = get(), s = db.settings, d = iso(new Date()); if (busy || !notes.length || (!force && (s.autoKopia === false || s.kopiaDzien === d))) return
  busy = true
  try { const gdzie = await window.api.copySave({ name: `apupit ${d}.json`, data: dataFile() }); if (gdzie) setSettings({ kopiaDzien: d, kopiaAt: Date.now(), kopiaGdzie: gdzie, kopiaBlad: '' }); return gdzie } catch (e) { setSettings({ kopiaBlad: e.message || 'nieznany błąd' }) } finally { busy = false }
}
function nag() {
  const { db, notes } = get(), s = db.settings, now = Date.now(); if (!s.kopiaPrzyp) return setSettings({ kopiaPrzyp: now })
  if (!notes.length || now - Math.max(s.kopiaAt || 0, s.kopiaPrzyp) < 14 * DAY || get().toast) return
  setSettings({ kopiaPrzyp: now - 11 * DAY }); toast('Od 2 tygodni nie ma kopii Twoich notatek.', { label: 'Zrób kopię', run: () => go('ustawienia') })
}
let last = null, timer
async function remind() {
  const s = get(), list = s.db.settings.telPrzyp ? reminders(s) : [], key = JSON.stringify(list); if (key === last) return
  try { await window.api.remindSet(list); last = key } catch (e) { console.warn('przypomnienia', e) }
}
export async function remindOn(on) { if (on && !await window.api.remindAsk().catch(() => false)) { toast('Telefon nie pozwala na powiadomienia. Włącz je w ustawieniach telefonu, w aplikacji apupit.'); return false } setSettings({ telPrzyp: on }); await remind(); return true }
export function initCare() {
  const day = async () => { await copyNow(); nag() }; setTimeout(day, 8000); setInterval(day, 36e5)
  if (!window.api.phone || window.api.web) return
  const later = ms => { clearTimeout(timer); timer = setTimeout(remind, ms) }
  let seen = [get().notes, get().db]; watch(() => { const s = get(); if (s.notes !== seen[0] || s.db !== seen[1]) { seen = [s.notes, s.db]; later(4000) } }); later(3000); document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); remind() } else setTimeout(day, 3000) })
}
