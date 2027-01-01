// Pokój zwierzaka: monety za naukę, jedzenie, meble i gra. Stan liczy się z historii, więc telefon i komputer zawsze się zgodzą
import { facts, fold, mask, shuffle } from './quiz.js'
import { short } from './inline.js'
import { BIG, daysTo, iso, isDue, qLevel } from './learn.js'
const sum = o => Object.values(o || {}).reduce((a, d) => a + Object.values(d).reduce((x, y) => x + y, 0), 0)
export const START = 50, ZA_ODZNAKE = 20
export const FOOD = [['jablko', 'Jabłko', 5, 15], ['kanapka', 'Kanapka', 8, 25], ['rybka', 'Rybka', 12, 40], ['tort', 'Tort', 25, 80], ['mleko', 'Mleko', 6, 18], ['ciastko', 'Ciastko', 9, 28], ['pizza', 'Pizza', 16, 52], ['arbuz', 'Arbuz', 11, 35]]
// [id, nazwa, miejsce, cena, od poziomu]
export const SHOP = [
  ['paski', 'Tapeta w paski', 'sciana', 30, 1], ['gwiazdki', 'Nocne niebo', 'sciana', 50, 2], ['lisc', 'Tapeta w liście', 'sciana', 60, 3],
  ['cegla', 'Ceglana ściana', 'sciana', 70, 3], ['serca', 'Tapeta w serca', 'sciana', 45, 2],
  ['kafelki', 'Szachownica', 'podloga', 40, 1], ['wykladzina', 'Miękka wykładzina', 'podloga', 45, 2],
  ['trawa', 'Trawnik', 'podloga', 65, 3],
  ['dywan', 'Okrągły dywan', 'dywan', 35, 1], ['paragraf', 'Dywan z paragrafem', 'dywan', 70, 3],
  ['kaktus', 'Kaktus', 'roslina', 25, 1], ['monstera', 'Monstera', 'roslina', 60, 2],
  ['tulipany', 'Tulipany', 'roslina', 35, 1],
  ['waga', 'Obraz z wagą', 'obraz', 40, 1], ['dyplom', 'Dyplom', 'obraz', 90, 4],
  ['zegar', 'Zegar', 'obraz', 55, 2], ['zaslony', 'Zasłony', 'okno', 45, 1], ['firanka', 'Firanka w kropki', 'okno', 60, 2],
  ['lampa', 'Lampa do nauki', 'swiatlo', 50, 1], ['lampki', 'Lampki na ścianie', 'swiatlo', 80, 3],
  ['pilka', 'Piłka', 'zabawka', 20, 1], ['mlotek', 'Młotek sędziego', 'zabawka', 65, 3],
  ['klebek', 'Kłębek włóczki', 'zabawka', 25, 1], ['miska', 'Miska z imieniem', 'miska', 30, 1], ['fontanna', 'Złota miska', 'miska', 120, 5],
  ['polka', 'Półka na notatki', 'regal', 55, 2], ['regal', 'Regał z kodeksami', 'regal', 140, 5],
  ['muszka', 'Muszka', 'ubranie', 40, 1], ['krawat', 'Krawat', 'ubranie', 45, 1], ['czapka', 'Czapka z pomponem', 'ubranie', 50, 1], ['wianek', 'Wianek', 'ubranie', 55, 2], ['beret', 'Beret', 'ubranie', 60, 2],
  ['slonce', 'Okulary na wakacje', 'ubranie', 65, 2], ['sweter', 'Sweter w paski', 'ubranie', 75, 3], ['dzwonek', 'Obroża z dzwonkiem', 'ubranie', 50, 3], ['sluchawki', 'Słuchawki', 'ubranie', 90, 4], ['pelerynka', 'Peleryna', 'ubranie', 110, 4],
  ['peruka', 'Peruka sędziego', 'ubranie', 130, 5], ['skrzydla', 'Skrzydła', 'ubranie', 160, 6], ['korona', 'Korona', 'ubranie', 220, 7],
  ['biurko', 'Biurko do nauki', 'biurko', 0, 1], ['tabliczka', 'Tabliczka kancelarii', 'obraz', 0, 1], ['sala', 'Sala rozpraw', 'sciana', 0, 1], ['portret', 'Portret', 'obraz', 0, 1],
]
// Rzeczy za stopień w zawodzie, bez monet: [od którego stopnia, nazwa stopnia]
export const GIFT = { biurko: [1, 'Student'], krawat: [2, 'Praktykant'], dyplom: [3, 'Aplikant'], tabliczka: [4, 'Adwokat'], sala: [5, 'Sędzia'], peruka: [6, 'Sędzia SN'], portret: [6, 'Sędzia SN'] }
// Jedno ubranie na jedno miejsce: nowe zdejmuje to, które tam było
export const skrot = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0).toString(36) }
// Monety za odpowiedź: nowe pytanie i powtórka na czas 2, wcześniej niż trzeba 1. Za to samo płacimy raz dziennie
export const stawka = (q, ok, now = Date.now()) => (ok === true ? (isDue(q || {}, now) ? 2 : 1) : ok ? 1 : 0)
export function wyplata(platne, lista, dzis = iso(new Date())) { const k = platne?.d === dzis ? { ...platne.k } : {}; let suma = 0; for (const [key, n] of lista) if (n > 0 && !k[key]) { k[key] = 1; suma += n } return { suma, platne: { d: dzis, k } } }
const PLACE = { beret: 'glowa', czapka: 'glowa', wianek: 'glowa', peruka: 'glowa', korona: 'glowa', okulary: 'oczy', slonce: 'oczy', szalik: 'szyja', muszka: 'szyja', krawat: 'szyja', dzwonek: 'szyja', lancuch: 'szyja', bluza: 'cialo', plecak: 'plecy', toga: 'cialo', sweter: 'cialo', skrzydla: 'plecy', pelerynka: 'plecy' }
const gdzie = id => { const b = id.split('~')[0]; return PLACE[b] || b }
export const wear = (worn, id) => (worn.includes(id) ? worn.filter(k => k !== id) : [...worn.filter(k => gdzie(k) !== gdzie(id)), id])
export const wallet = db => Math.max(0, START + sum(db.monety) + ZA_ODZNAKE * Object.keys(db.badges || {}).length - (db.zakupy || []).reduce((a, z) => a + z.cena, 0))
export function level(db) { const xp = sum(db.monety), l = Math.floor(Math.sqrt(xp / 30)) + 1; return { l, xp, from: 30 * (l - 1) ** 2, to: 30 * l ** 2 } }
export const owned = db => new Set([...(db.zakupy || []).map(z => z.co), ...Object.keys(GIFT).filter(k => (db.rekordy?.stopien || 0) >= GIFT[k][0])])
// Brzuszek pustoszeje przez dwa dni. Głodny zwierzak jest marudny, ale życie zależy tylko od nauki
export function belly(db, now = Date.now()) {
  const F = Object.fromEntries(FOOD.map(f => [f[0], f[3]])), eat = (db.zakupy || []).filter(z => F[z.co]).sort((a, b) => a.at - b.at)
  let t = Math.min(eat[0]?.at ?? Infinity, new Date((db.pet?.since || iso(new Date(now))) + 'T12:00').getTime(), now), v = 70
  for (const z of eat) { v = Math.min(100, Math.max(0, v - (z.at - t) / 36e5 * 2) + F[z.co]); t = z.at }
  return Math.round(Math.max(0, v - Math.max(0, now - t) / 36e5 * 2))
}
export const rounds = (db, day = iso(new Date())) => { const used = Object.values(db.gra?.[day] || {}).reduce((a, b) => a + b, 0), max = 3 + Math.floor((db.days?.[day] || 0) / 20); return { left: Math.max(0, max - used), max } }
// Grupy do łapania: wyliczenia z nagłówkiem i pojęcia z jednego działu
export function groups(docs) {
  const out = new Map(), ok = s => s && s.length >= 3 && s.length <= 42, add = (h, l) => { h = String(h || '').trim(); if (!h || h.length > 60 || /egzamin|zaliczeni|informacje|dyżur|literatura/i.test(h)) return; const s = out.get(h) || new Set(); l.filter(ok).forEach(x => s.add(x)); out.set(h, s) }
  for (const d of docs) { const F = facts(d), sec = {}; F.lists.forEach(l => add(l.head, l.items)); F.defs.forEach(x => x.sec && (sec[x.sec] ||= []).push(x.term)); for (const k in sec) add(k, sec[k]) }
  const l = [...out].map(([head, s]) => ({ head, good: [...s] })).filter(g => g.good.length >= 3), low = s => s.toLowerCase()
  return l.map(g => { const mine = new Set(g.good.map(low)); return { ...g, bad: [...new Set(l.filter(x => x !== g).flatMap(x => x.good))].filter(x => !mine.has(low(x))) } }).filter(g => g.bad.length >= 3)
}
// Stos do gier: prawdziwe pytania z quizów. Najpierw te do powtórki, potem słabe i te przed bliskim egzaminem, na końcu nowe i dobrze umiane
export function pile(notes, events = [], now = Date.now()) {
  const soon = events.filter(e => BIG.includes(e.type) && daysTo(e.date) >= 0 && daysTo(e.date) <= 14), hot = n => soon.some(e => (e.noteIds?.length ? e.noteIds.includes(n.id) : e.subject && e.subject === n.subject))
  return notes.flatMap(n => { const h = hot(n) ? 2 : 0; return (n.questions || []).map(q => ({ nid: n.id, q, due: !!q.seen && isDue(q, now), w: (!q.seen ? 1.5 : isDue(q, now) ? 4 : 0) + (q.seen && qLevel(q, now) < 0.6 ? 2 : 0) + h + Math.random() })) }).sort((a, b) => b.w - a.w)
}
// Sprawy organizacyjne z notatek (egzamin, dyżury) to nie materiał do gry
export const ORG = /egzamin|informacje (wprow|organiz|o przedm)|(warunki|forma) zalicz|zaliczenie przedm|dyżur|literatura/i
export const abc = p => p.filter(({ q }) => !ORG.test((q.sec || '') + ' ' + (/„(.+)”\?$/.exec(q.q)?.[1] || ''))).filter(({ q }) => q.type === 'tf' || (q.type === 'abcd' && q.wrong?.some(w => w !== q.answer)))
const id = x => ({ nid: x.nid, id: x.q.id }), any = a => a[Math.floor(Math.random() * a.length)], alt = q => (q.type === 'tf' ? (q.answer === 'Prawda' ? 'Fałsz' : 'Prawda') : any((q.wrong || []).filter(w => w !== q.answer)))
export const gates = p => p.filter(({ q }) => /abcd|tf/.test(q.type) && q.q.length <= 230 && q.answer.length <= 48).map(x => ({ ...id(x), due: x.due, q: x.q.q, answer: x.q.answer, wrong: alt(x.q) })).filter(x => x.wrong && x.wrong.length <= 60)
export const truths = p => p.filter(({ q }) => /abcd|tf/.test(q.type)).map(x => { const { q } = x; if (q.type === 'tf') return { ...id(x), t: 'Czy to prawda?', b: q.q, ok: q.answer === 'Prawda', why: q.explain || q.answer }; const w = alt(q), ok = !w || Math.random() < 0.5; return { ...id(x), t: q.q, b: ok ? q.answer : w, ok, why: q.answer } })
// Pary do pamięci: pojęcie i opis wyjęte z pytań o definicje, a z własnych i dopisanych przez AI krótkie pytanie i odpowiedź
export function memo(p) {
  const T = new Set(), B = new Set(), out = []
  for (const x of p) {
    const { q } = x, m = /^Co oznacza: (.+)\?$/.exec(q.q) || /^Wyjaśnij: (.+)$/.exec(q.q), d = /^Którego pojęcia dotyczy opis: „(.+)”$/s.exec(q.q) || /^Wpisz pojęcie: (.+)$/s.exec(q.q)
    const [t, b] = m ? [m[1], q.answer] : d ? [q.answer, d[1]] : !/tf|obraz/.test(q.type) && !/^(Co (NIE )?należy|Wymień)/.test(q.q) ? [q.q, q.answer] : ['', '']
    const s = short(m ? mask(b, t) : b, 88), k = fold(t); if (!t || t.length > 60 || s.length < 2 || T.has(k) || B.has(s)) continue
    T.add(k); B.add(s); out.push({ ...id(x), t, b: s })
  }
  return out
}
// Do łapania najpierw działy, w których najwięcej czeka na naukę
export const ranked = (notes, p) => { const s = new Map(); p.forEach(({ q, w }) => { if (w > 3) [q.sec, /„(.+)”/.exec(q.q)?.[1]].forEach(k => k && s.set(k, (s.get(k) || 0) + 1)) }); return shuffle(groups(notes.map(n => n.doc))).sort((a, b) => (s.get(b.head) || 0) - (s.get(a.head) || 0)) }
