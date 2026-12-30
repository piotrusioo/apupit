// Pokój zwierzaka: monety za naukę, jedzenie, meble i gra. Stan liczy się z historii, więc telefon i komputer zawsze się zgodzą
import { facts } from './quiz.js'
import { iso } from './learn.js'
const sum = o => Object.values(o || {}).reduce((a, d) => a + Object.values(d).reduce((x, y) => x + y, 0), 0)
export const START = 50, ZA_ODZNAKE = 20
export const FOOD = [['jablko', 'Jabłko', 5, 15], ['kanapka', 'Kanapka', 8, 25], ['rybka', 'Rybka', 12, 40], ['tort', 'Tort', 25, 80]]
// [id, nazwa, miejsce, cena, od poziomu]
export const SHOP = [
  ['paski', 'Tapeta w paski', 'sciana', 30, 1], ['gwiazdki', 'Nocne niebo', 'sciana', 50, 2], ['lisc', 'Tapeta w liście', 'sciana', 60, 3],
  ['kafelki', 'Szachownica', 'podloga', 40, 1], ['wykladzina', 'Miękka wykładzina', 'podloga', 45, 2],
  ['dywan', 'Okrągły dywan', 'dywan', 35, 1], ['paragraf', 'Dywan z paragrafem', 'dywan', 70, 3],
  ['kaktus', 'Kaktus', 'roslina', 25, 1], ['monstera', 'Monstera', 'roslina', 60, 2],
  ['waga', 'Obraz z wagą', 'obraz', 40, 1], ['dyplom', 'Dyplom', 'obraz', 90, 4],
  ['lampa', 'Lampa do nauki', 'swiatlo', 50, 1], ['lampki', 'Lampki na ścianie', 'swiatlo', 80, 3],
  ['pilka', 'Piłka', 'zabawka', 20, 1], ['mlotek', 'Młotek sędziego', 'zabawka', 65, 3],
  ['polka', 'Półka na notatki', 'regal', 55, 2], ['regal', 'Regał z kodeksami', 'regal', 140, 5],
  ['muszka', 'Muszka', 'ubranie', 40, 1], ['beret', 'Beret', 'ubranie', 60, 2], ['sluchawki', 'Słuchawki', 'ubranie', 90, 4],
]
export const wallet = db => Math.max(0, START + sum(db.monety) + ZA_ODZNAKE * Object.keys(db.badges || {}).length - (db.zakupy || []).reduce((a, z) => a + z.cena, 0))
export function level(db) { const xp = sum(db.monety), l = Math.floor(Math.sqrt(xp / 30)) + 1; return { l, xp, from: 30 * (l - 1) ** 2, to: 30 * l ** 2 } }
export const owned = db => new Set((db.zakupy || []).map(z => z.co))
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
