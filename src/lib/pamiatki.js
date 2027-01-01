// Pamiątki za opanowane działy. Nie da się ich kupić: brąz za umiane pytania, srebro po tygodniu pamiętania, złoto po miesiącu.
// Zdobyte leżą w db.rekordy pod „p:przedmiot|dział”, więc nie przepadają i łączą się między urządzeniami
import { pamieta } from './learn.js'
import { ORG, skrot } from './pokoj.js'
export const METAL = ['', 'Brąz', 'Srebro', 'Złoto'], MIN = 3, PROG = 0.8
export const FIGURY = ['puchar', 'sowa', 'klepsydra', 'ksiega', 'kalamarz', 'globus', 'pieczec', 'kolumna', 'lampka', 'dzwon']
export const figura = key => FIGURY[parseInt(skrot(key), 36) % FIGURY.length]
const TEST = [null, q => (q.box || 0) >= 2, q => pamieta(q) >= 7, q => pamieta(q) >= 30]
export function dzialy(notes) {
  const m = new Map()
  for (const n of notes) for (const q of n.questions || []) { const sec = q.sec || n.title || ''; if (!sec || ORG.test(sec)) continue; const subject = n.subject || 'Inne notatki', key = `p:${subject}|${sec}`, x = m.get(key) || { key, subject, sec, nid: n.id, dz: q.sec || '', qs: [] }; x.qs.push(q); m.set(key, x) }
  return [...m.values()].filter(x => x.qs.length >= MIN)
}
const ile = (qs, k) => qs.filter(TEST[k]).length, trzeba = qs => Math.ceil(qs.length * PROG)
export const metal = qs => [3, 2, 1].find(k => ile(qs, k) >= trzeba(qs)) || 0
export const nowe = (notes, rek = {}) => Object.fromEntries(dzialy(notes).map(x => [x.key, metal(x.qs)]).filter(([k, m]) => m > (rek[k] || 0)))
export const zdobyte = (rek = {}, subject) => Object.entries(rek).filter(([k, m]) => m && k.startsWith(subject ? `p:${subject}|` : 'p:')).map(([key, m]) => { const i = key.indexOf('|'); return { key, m: Math.min(3, m), subject: key.slice(2, i), sec: key.slice(i + 1), fig: figura(key) } }).sort((a, b) => b.m - a.m || a.sec.localeCompare(b.sec, 'pl'))
// Najbliższe do zdobycia albo ulepszenia
export const blisko = (notes, rek = {}) => dzialy(notes).map(x => { const m = rek[x.key] || 0, k = m + 1; return k > 3 ? null : { ...x, m, k, ma: Math.min(ile(x.qs, k), trzeba(x.qs)), z: trzeba(x.qs) } }).filter(Boolean).sort((a, b) => b.ma / b.z - a.ma / a.z || a.k - b.k)
