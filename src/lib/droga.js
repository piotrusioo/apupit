// Droga zwierzaka do zawodu. Stopień leży w db.rekordy.stopien, więc nigdy nie spada i łączy się między urządzeniami
import { abc, pile } from './pokoj.js'
import { routes, stars } from './kariera.js'
import { shuffle } from './quiz.js'
import { iso, parse, plural } from './learn.js'
// nazwa, dopełniacz, narzędnik, warunki awansu na ten stopień, strój, rzeczy do pokoju, zdanie zwierzaka
export const DROGA = [
  { n: 'Kandydat na prawo', d: 'kandydata', z: 'kandydatem', chce: {}, stroj: ['plecak'], rzecz: [], mowi: 'Ile tu jest stron?!' },
  { n: 'Student', d: 'studenta', z: 'studentem', chce: { odp: 20, dzial: 1 }, stroj: ['bluza'], rzecz: [['biurko', 'biurko']], mowi: 'Mam legitymację. I trochę strachu.' },
  { n: 'Praktykant', d: 'praktykanta', z: 'praktykantem', chce: { umie: 10, dzial: 3 }, stroj: ['krawat', 'kubek'], rzecz: [], mowi: 'Kawa zrobiona, kodeks otwarty.' },
  { n: 'Aplikant', d: 'aplikanta', z: 'aplikantem', chce: { umie: 30, dzial: 6 }, stroj: ['teczka'], rzecz: [['obraz', 'dyplom']], mowi: 'Te akta niosę sam.' },
  { n: 'Adwokat', d: 'adwokata', z: 'adwokatem', chce: { umie: 70, dzial: 10, roz: 1 }, stroj: ['toga'], rzecz: [['obraz', 'tabliczka']], mowi: 'Wysoki Sądzie, wnoszę o piątkę.' },
  { n: 'Sędzia', d: 'sędziego', z: 'sędzią', chce: { umie: 130, dzial: 16, roz: 2 }, stroj: ['lancuch'], rzecz: [['sciana', 'sala']], mowi: 'Proszę wstać, sąd idzie.' },
  { n: 'Sędzia Sądu Najwyższego', d: 'sędziego Sądu Najwyższego', z: 'sędzią Sądu Najwyższego', chce: { umie: 220, dzial: 24, roz: 3 }, stroj: ['peruka'], rzecz: [['obraz', 'portret']], mowi: 'Uchwała w składzie: ja.' },
]
export const ILE = 15, PROG = 0.7
export const stopien = db => Math.max(0, Math.min(DROGA.length - 1, db.rekordy?.stopien || 0))
const CO = {
  odp: ['Odpowiedzi w quizach i grach', n => plural(n, 'odpowiedzi', 'odpowiedzi', 'odpowiedzi'), 'quiz'],
  umie: ['Utrwalone pytania', n => plural(n, 'utrwalonego pytania', 'utrwalonych pytań', 'utrwalonych pytań'), 'quiz'],
  dzial: ['Zaliczone działy na mapie', n => plural(n, 'działu', 'działów', 'działów'), 'kariera'],
  roz: ['Wygrane rozprawy', n => plural(n, 'rozprawy', 'rozpraw', 'rozpraw'), 'kariera'],
}
export function droga({ db, notes }, now = new Date()) {
  const i = stopien(db), ts = routes(notes, pile(notes)), qs = notes.flatMap(n => n.questions || []), r = db.rekordy
  // utrwalone = dobrze także po przerwie, więc samym graniem się tego nie nabije
  const mam = { odp: Object.values(db.days || {}).reduce((a, b) => a + b, 0), umie: qs.filter(q => (q.box || 0) >= 3).length, dzial: ts.reduce((a, t) => a + t.levels.filter(l => stars(r, l)).length, 0), roz: ts.filter(t => stars(r, t.boss)).length }
  const jest = { odp: Infinity, umie: qs.length, dzial: ts.reduce((a, t) => a + t.levels.length, 0), roz: ts.length }
  const next = DROGA[i + 1] || null; if (!next) return { i, me: DROGA[i], next, mam, rows: [], pct: 100, ready: false, brak: '', kiedy: '' }
  const rows = Object.entries(next.chce).map(([k, chce]) => ({ k, nazwa: CO[k][0], cel: CO[k][2], mam: Math.min(mam[k], chce), chce, ok: mam[k] >= chce, malo: jest[k] < chce, brak: Math.max(0, chce - mam[k]) }))
  const part = rows.map(x => { const od = DROGA[i].chce[x.k] || 0; return Math.max(0, Math.min(1, (x.mam - Math.min(od, x.mam)) / (x.chce - od || 1))) }), ready = rows.every(x => x.ok)
  const pct = ready ? 100 : Math.min(99, Math.round((100 * part.reduce((a, b) => a + b, 0)) / part.length)), l = rows.filter(x => !x.ok).map(x => `${x.brak} ${CO[x.k][1](x.brak)}`)
  return { i, me: DROGA[i], next, mam, rows, pct, ready, brak: l.length > 1 ? l.slice(0, -1).join(', ') + ' i ' + l.at(-1) : l[0] || '', kiedy: tempo(db, rows.find(x => x.k === 'umie' && !x.ok), mam.umie, now) }
}
// Kiedy awans w dotychczasowym tempie: liczymy tylko utrwalone pytania i dopiero po kilku dniach nauki
function tempo(db, row, umie, now) {
  const first = Object.keys(db.days || {}).filter(k => db.days[k]).sort()[0]; if (!row || !first || umie < 5) return ''
  const days = Math.round((parse(iso(now)) - parse(first)) / 864e5) + 1; if (days < 4) return ''
  const d = Math.ceil((row.brak * days) / umie)
  return d > 120 ? '' : d < 14 ? `ok. ${d} ${plural(d, 'dzień', 'dni', 'dni')}` : `ok. ${Math.round(d / 7)} ${plural(Math.round(d / 7), 'tydzień', 'tygodnie', 'tygodni')}`
}
// Pytania na egzamin: po kolei z różnych działów, żeby nie dało się zdać z jednego
export function zestaw(notes, n = ILE) {
  const g = new Map(); for (const x of abc(pile(notes))) { const k = x.nid + '|' + (x.q.sec || ''); g.set(k, [...(g.get(k) || []), x]) }
  const l = shuffle([...g.values()]), out = []; for (let i = 0; out.length < n && l.some(a => a[i]); i++) for (const a of l) if (a[i] && out.length < n) out.push(a[i])
  return shuffle(out)
}
export const zdane = (good, n) => n > 0 && good >= Math.ceil(n * PROG)
// Awans: stopień w górę, nowy strój na zwierzaka, a rzeczy do pokoju tylko w puste miejsca
export function awans(db, wear) {
  const i = Math.min(DROGA.length - 1, stopien(db) + 1), s = DROGA[i], u = s.stroj.reduce((a, k) => (a.includes(k) ? a : wear(a, k)), db.settings.ubrania || []), p = { ...db.pokoj }
  s.rzecz.forEach(([slot, id]) => { if (!p[slot]) p[slot] = id })
  return { rekordy: { ...db.rekordy, stopien: i }, settings: { ...db.settings, ubrania: u }, pokoj: p, szafa: [...new Set([...(db.szafa || []), ...s.stroj])] }
}
