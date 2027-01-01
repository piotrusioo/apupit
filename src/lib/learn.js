// Poziom nauki: pudełka mówią, jak dobrze coś umiesz, a termin powtórki liczy FSRS (powtorki.js)
import { hold, step } from './powtorki.js'
const DAY = 864e5
export { hold }
const WORTH = [0.08, 0.4, 0.6, 0.78, 0.92, 1]
export function qLevel(q, now = Date.now()) {
  if (!q.seen) return 0
  const h = hold(q), late = Math.max(0, (now - q.last) / DAY - h)
  return WORTH[q.box || 0] * Math.exp(-late / (h * 3))
}
export const isDue = (q, now = Date.now()) => !q.seen || (now - q.last) / DAY >= hold(q)
export function answer(q, ok, now = Date.now()) {
  const b = q.box || 0
  // zaliczanie tego samego w kółko jednego dnia nie podbija poziomu ponad drugie pudełko
  const fresh = !q.last || now - q.last > 6 * 36e5
  const box = ok === true ? (fresh || b < 2 ? Math.min(5, b + 1) : b) : ok === 'prawie' ? b : Math.max(0, b - 2)
  // od: od kiedy bez pomyłki. Pytania sprzed tej zmiany liczą się od ostatniej odpowiedzi
  const dot = q.od ?? (b ? q.last : 0), od = ok === true ? dot || now : ok ? dot : 0
  return { ...q, ...step(q, ok, now), box, od, last: now, seen: (q.seen || 0) + 1, ok: (q.ok || 0) + (ok === true ? 1 : 0) }
}
// Ile dni minęło od pierwszej do ostatniej dobrej odpowiedzi bez pomyłki po drodze
export const pamieta = q => (q.box && q.od ? (q.last - q.od) / DAY : 0)
export const noteLevel = (n, now) => (n.questions?.length ? Math.round((100 * n.questions.reduce((s, q) => s + qLevel(q, now), 0)) / n.questions.length) : 0)
export const dueCount = n => (n.questions || []).filter(q => q.seen && isDue(q)).length
export const levelName = p => (p >= 90 ? 'Na blachę' : p >= 70 ? 'Umiem' : p >= 45 ? 'Kojarzę' : p >= 15 ? 'Coś świta' : p > 0 ? 'Pierwsze podejście' : 'Nieruszona')

export const TYPES = {
  egzamin: ['Egzamin', '#c8202f'], zerowka: ['Zerówka', '#c8202f'], kolokwium: ['Kolokwium', '#d9660a'], wejsciowka: ['Wejściówka', '#a87400'],
  kazus: ['Kazus lub praca', '#6a4ce2'], zajecia: ['Zajęcia', '#1b4fae'], dyzur: ['Dyżur', '#007f68'], powtorka: ['Powtórka', '#0a7d1f'], inne: ['Inne', '#5a6b85'],
}
export const BIG = ['egzamin', 'zerowka', 'kolokwium', 'wejsciowka']
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const daysTo = s => Math.round((parse(s) - parse(iso(new Date()))) / DAY)
export const inDays = n => (n === 0 ? 'dzisiaj' : n === 1 ? 'jutro' : n === -1 ? 'wczoraj' : n > 0 ? `za ${n} dni` : `${-n} dni temu`)
export const nice = (s, o = { day: 'numeric', month: 'long' }) => parse(s).toLocaleDateString('pl-PL', o)
export const plural = (n, a, b, c) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? b : c)
export function revisionPlan(ev) {
  return [14, 7, 3, 1].map(d => { const x = parse(ev.date); x.setDate(x.getDate() - d); return iso(x) }).filter(d => daysTo(d) >= 0)
}
// Przerobione: ile pytań z notatki padło choć raz
export const seenPct = n => (n.questions?.length ? Math.round((100 * n.questions.filter(q => q.seen).length) / n.questions.length) : 0)
// Ile mniej więcej dobrych odpowiedzi brakuje do następnego poziomu
export function nextGoal(n, now = Date.now()) {
  const q = n.questions || []; if (!q.length) return null
  const p = noteLevel(n, now), to = [15, 45, 70, 90].find(x => x > p); if (!to) return null
  const s = q.map(x => ({ b: x.seen ? x.box || 0 : 0, v: qLevel(x, now) }))
  let sum = s.reduce((a, x) => a + x.v, 0), left = 0
  while (Math.round((100 * sum) / q.length) < to && left < 5000) {
    let best = null, gain = 0
    for (const x of s) if (x.b < 5 && WORTH[x.b + 1] - x.v > gain) { best = x; gain = WORTH[x.b + 1] - x.v }
    if (!best) break
    best.b++; best.v = WORTH[best.b]; sum += gain; left++
  }
  return { left, name: levelName(to) }
}
// Sen zwierzaka: dzień bez nauki przesypia, najwyżej 2 razy na 7 dni. Taki dzień nie zrywa serii i nie zabiera serca
export const SEN = 2
export function sleeps(did, from, today) {
  const out = new Set(); if (!from) return out; let on = false
  for (const d = parse(from); iso(d) < today; d.setDate(d.getDate() + 1)) {
    const k = iso(d); if (did(k)) { on = true; continue } if (!on) continue
    const w = [1, 2, 3, 4, 5, 6].filter(i => { const x = new Date(d); x.setDate(x.getDate() - i); return out.has(iso(x)) }).length
    if (w < SEN) out.add(k); else on = false
  }
  return out
}
// Seria: dni nauki, których nie przerwał żaden dzień bez snu. Dzisiejszy dzień jej nie zrywa, dopóki trwa
export function streak(days, today = new Date()) {
  const back = d => { const x = new Date(today); x.setDate(x.getDate() - d); return iso(x) }, T = iso(today), first = Object.keys(days).filter(k => days[k] && k <= T).sort()[0], spi = sleeps(k => days[k], first, T)
  let best = 0, now = 0
  if (first) for (const d = parse(first); iso(d) <= T; d.setDate(d.getDate() + 1)) { const k = iso(d); if (days[k]) best = Math.max(best, ++now); else if (k < T && !spi.has(k)) now = 0 }
  return { now, best, sen: spi.has(back(1)) && !days[T], zostalo: SEN - [1, 2, 3, 4, 5, 6].filter(d => spi.has(back(d))).length, week: [6, 5, 4, 3, 2, 1, 0].map(d => ({ d: back(d), n: days[back(d)] || 0, sen: spi.has(back(d)) })) }
}
