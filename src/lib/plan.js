// Plan do egzaminu: liczony co dzień od nowa z tego, co już umiesz
import { plain } from './inline.js'
import { answer, daysTo, hold, iso, isDue, noteLevel, parse, qLevel, sleeps } from './learn.js'
const DAY = 864e5
// działy idą w kolejności z notatki, żeby jeden dzień to był jeden temat, a nie sieczka
const key = s => (s || '').toLowerCase().replace(/[^\p{L}\d]/gu, '')
export function order(n) {
  const h = (n.doc?.content || []).flatMap(x => plain(x).split('\n')).map(key), m = new Map(), all = [...new Set((n.questions || []).map(q => q.sec))]
  return s => { if (!m.has(s)) { const k = key(s), i = k ? h.findIndex(x => x === k || (k.length > 5 && (x.endsWith(k) || x.startsWith(k)))) : -1; m.set(s, i < 0 ? 1e4 + all.indexOf(s) : i) } return m.get(s) }
}
export function examPlan(ev, notes, goal = 20, now = new Date()) {
  const D = daysTo(ev.date); if (D < 0) return null
  const today = iso(now), qs = notes.flatMap(n => { const at = order(n); return (n.questions || []).map(q => ({ nid: n.id, q })).sort((a, b) => at(a.q.sec) - at(b.q.sec)) })
  const fresh = qs.filter(x => !x.q.seen), due = qs.filter(x => x.q.seen && isDue(x.q, +now))
  const newToday = qs.filter(x => x.q.seen === 1 && iso(new Date(x.q.last)) === today).length
  // ostatnia piąta część czasu zostaje na same powtórki
  const learn = D <= 1 ? 1 : Math.max(1, D - Math.max(1, Math.round(D * 0.2))), per = Math.ceil((fresh.length + newToday) / learn), n = Math.max(1, D)
  const rev = Array(n).fill(0)
  const book = (t, q) => { while (t < n) { rev[t]++; q = answer(q, true, +now + t * DAY); t += Math.max(1, Math.round(hold(q))) } }
  for (const { q } of qs) if (q.seen) book(Math.max(0, Math.ceil(hold(q) - (now - q.last) / DAY)), q)
  const days = []; let i = 0
  for (let d = 0; d < n; d++) {
    const k = Math.min(fresh.length - i, d ? per : Math.max(0, per - newToday)), part = d < learn ? fresh.slice(i, i + k) : []; i += part.length
    part.forEach(({ q }) => { const x = answer(q, true, +now + d * DAY); book(d + Math.max(1, Math.round(hold(x))), x) })
    const x = new Date(now); x.setDate(x.getDate() + d)
    days.push({ date: iso(x), fresh: part.length, secs: [...new Set(part.map(p => p.q.sec).filter(Boolean))], list: part, extra: D >= 3 && d === D - 2 ? 'Egzamin próbny' : D >= 2 && d === D - 1 ? 'Ściąga i słabe punkty' : '' })
  }
  days.forEach((d, k) => { d.rev = k ? rev[k] : due.length })
  const peak = Math.max(...days.map(d => d.fresh + d.rev)), avg = Math.ceil(days.reduce((s, d) => s + d.fresh + d.rev, 0) / n)
  return { D, days, avg, peak, total: qs.length, left: fresh.length, level: notes.length ? Math.round(notes.reduce((s, x) => s + noteLevel(x, +now), 0) / notes.length) : 0, today: [...due, ...days[0].list], state: !qs.length ? 'pusto' : avg <= goal ? 'spokojnie' : avg <= goal * 2.5 ? 'mocniej' : 'ciasno' }
}
// Działy notatki od najsłabszego
export function sections(n, now = Date.now()) {
  const m = new Map(); for (const q of n.questions || []) { const k = q.sec || 'Bez działu'; m.set(k, [...(m.get(k) || []), q]) }
  const at = order(n)
  return [...m].sort((a, b) => at(a[1][0].sec) - at(b[1][0].sec)).map(([sec, q]) => { const seen = q.filter(x => x.seen).length, p = Math.round((100 * q.reduce((s, x) => s + qLevel(x, now), 0)) / q.length); return { sec, all: q.length, seen, p, k: !seen ? 'szary' : p < 35 ? 'czerwony' : p < 70 ? 'zolty' : 'zielony' } })
}
export const KOLOR = { czerwony: 'Do nauki', zolty: 'W połowie drogi', zielony: 'Umiesz', szary: 'Jeszcze nieruszone' }
export const grade = p => (p >= 90 ? ['5', 'bardzo dobry'] : p >= 80 ? ['4+', 'dobry plus'] : p >= 70 ? ['4', 'dobry'] : p >= 60 ? ['3+', 'dostateczny plus'] : p >= 50 ? ['3', 'dostateczny'] : ['2', 'niedostateczny'])

export const BADGES = [
  ['start', 'Pierwsza krew', 'Odpowiedz na pierwsze pytanie', x => x.answers >= 1], ['sto', 'Setka', '100 odpowiedzi w quizach', x => x.answers >= 100], ['tysiac', 'Tysiącznik', '1000 odpowiedzi w quizach', x => x.answers >= 1000],
  ['s3', 'Rozgrzany', '3 dni nauki z rzędu', x => x.best >= 3], ['s7', 'Tydzień bez wymówek', '7 dni z rzędu', x => x.best >= 7], ['s14', 'Nie do zatrzymania', '14 dni z rzędu', x => x.best >= 14], ['s30', 'Legenda wydziału', '30 dni z rzędu', x => x.best >= 30],
  ['blacha', 'Na blachę', 'Doprowadź notatkę do 90%', x => x.top >= 90], ['zdane', 'Zaliczone', 'Zdaj egzamin próbny', x => x.exam >= 50], ['piatka', 'Piątka w indeksie', 'Zdobądź 5 na egzaminie próbnym', x => x.exam >= 90],
  ['kazus', 'Mecenas', 'Rozwiąż 5 kazusów', x => x.cases >= 5], ['skup', 'Zen', '10 godzin w trybie skupienia', x => x.focus >= 600],
]
// Życie zwierzaka: 5 serc po 20. Dzień bez nauki zabiera serce, chyba że zwierzak go przespał, a 10 odpowiedzi (albo 50 minut skupienia) oddaje jedno.
// Przy zerze zwierzak mdleje i wstaje po 10 odpowiedziach w jeden dzień. Dzisiejszy dzień jeszcze nic nie zabiera
export function petLife(pet, days = {}, focus = {}, now = new Date()) {
  const units = k => (days[k] || 0) + Math.floor(Object.values(focus[k] || {}).reduce((a, b) => a + b, 0) / 5), today = iso(now)
  const since = pet?.since || today, spi = sleeps(k => units(k) > 0, since, today); let life = 100, down = false
  for (const d = parse(since); iso(d) <= today; d.setDate(d.getDate() + 1)) {
    const k = iso(d), u = units(k)
    if (down) { if (u >= 10) { down = false; life = 40 } } else if (u) life = Math.min(100, life + Math.min(40, u * 2)); else if (k < today && !spi.has(k)) { life -= 20; if (life <= 0) { life = 0; down = true } }
  }
  const y = new Date(now); y.setDate(y.getDate() - 1)
  return { life, down, sen: !down && !units(today) && spi.has(iso(y)), hearts: Math.ceil(life / 20), need: Math.max(0, 10 - units(today)) }
}
export const petMood = (p, now) => (p.down ? -1 : p.life <= 40 ? 0 : Math.max(1, mood(now)))
// Ubrania zwierzaka: raz zdobyte zostają, bo liczą się rekordy, a nie bieżąca seria
export const CLOTHES = [
  ['kokardka', 'Kokardka', '10 odpowiedzi w quizach', x => x.answers >= 10], ['szalik', 'Szalik', '3 dni nauki z rzędu', x => x.best >= 3],
  ['okulary', 'Okulary', '100 odpowiedzi w quizach', x => x.answers >= 100], ['toga', 'Toga', 'Zdaj egzamin próbny albo zostań adwokatem', x => x.exam >= 50 || x.stopien >= 4],
  ['plecak', 'Plecak', 'Pierwsza odpowiedź', x => x.answers >= 1], ['bluza', 'Bluza uczelni', 'Stopień: Student', x => x.stopien >= 1], ['kubek', 'Kubek kawy', 'Stopień: Praktykant', x => x.stopien >= 2], ['teczka', 'Teczka z aktami', 'Stopień: Aplikant', x => x.stopien >= 3], ['lancuch', 'Łańcuch sędziego', 'Stopień: Sędzia', x => x.stopien >= 5],
]
export const mood = s => (s >= 30 ? 5 : s >= 14 ? 4 : s >= 7 ? 3 : s >= 3 ? 2 : s >= 1 ? 1 : 0)
