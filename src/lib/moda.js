// Sklep dnia: te same rzeczy w tysiącach wersji. Zapis wersji to „rzecz~kolor~wzór”, oferta wynika z daty, więc na telefonie i komputerze jest ta sama
import { skrot } from './pokoj.js'
import { parse } from './learn.js'
export const KOLORY = { czerwony: '#c8344a', rozowy: '#e2779f', pomaranczowy: '#dd7a2e', zolty: '#e8be3c', zielony: '#3f8a59', mietowy: '#86cdb0', turkusowy: '#2f97a3', blekitny: '#7fb9e2', granatowy: '#28467f', fioletowy: '#74509f', liliowy: '#b79be0', brazowy: '#85593a', kremowy: '#efe2c4', szary: '#8b94a3', czarny: '#2a2d36', bialy: '#f6f5f0', bordowy: '#7a2440', oliwkowy: '#7d8445' }
export const RZADKIE = { zloty: ['#b48a00', '#ffe27a', '#d6a90f'], srebrny: ['#7d8797', '#f4f7fb', '#a9b3c2'], teczowy: ['#e2557c', '#f2b90f', '#4f9a51', '#3f7fb0', '#9a7ad0'] }
const PL = { rozowy: 'różowy', pomaranczowy: 'pomarańczowy', zolty: 'żółty', mietowy: 'miętowy', blekitny: 'błękitny', brazowy: 'brązowy', bialy: 'biały', zloty: 'złoty', teczowy: 'tęczowy' }
export const WZORY = { '': '', kratka: 'w kratkę', paski: 'w paski', kropki: 'w kropki', gwiazdki: 'w gwiazdki', serduszka: 'w serduszka', paragrafy: 'w paragrafy', kwiatki: 'w kwiatki', lapki: 'w łapki', zygzak: 'w zygzak' }
// nazwa, rodzaj (m, f, n, pl), miejsce, cena, kolory główne, kolory cienia; 7. pole: najpierw trzeba zdobyć zwykłą
export const BAZY = {
  beret: ['Beret', 'm', 'ubranie', 60, ['#8d2f45'], ['#6d2235']], czapka: ['Czapka', 'f', 'ubranie', 50, ['#3a7ca5'], ['#2c6286']], muszka: ['Muszka', 'f', 'ubranie', 40, ['#2f5590'], ['#1d3763']],
  krawat: ['Krawat', 'm', 'ubranie', 45, ['#a8323f'], ['#741f2a']], sweter: ['Sweter', 'm', 'ubranie', 75, ['#3f7d8c'], ['#2f6370']], pelerynka: ['Peleryna', 'f', 'ubranie', 110, ['#7a2440'], ['#5a1830']],
  sluchawki: ['Słuchawki', 'pl', 'ubranie', 90, ['#e2557c'], ['#a93d68']], dzwonek: ['Obroża', 'f', 'ubranie', 50, ['#d6486a'], ['#9c2b48']], skrzydla: ['Skrzydła', 'pl', 'ubranie', 160, ['#fdfdff'], ['#b9c8e4']],
  szalik: ['Szalik', 'm', 'ubranie', 50, ['#cf4450'], ['#b8323f'], 1], kokardka: ['Kokardka', 'f', 'ubranie', 40, ['#d95f8d'], ['#a93d68'], 1], toga: ['Toga', 'f', 'ubranie', 120, ['#23262e'], ['#3b404c'], 1],
  bluza: ['Bluza uczelni', 'f', 'ubranie', 80, ['#28467f'], ['#1b3161'], 1], plecak: ['Plecak', 'm', 'ubranie', 60, ['#c2553a'], ['#8a3520'], 1],
  dywan: ['Dywan', 'm', 'dywan', 45, ['#a8464f'], []], zaslony: ['Zasłony', 'pl', 'okno', 50, ['#a8464f'], []], lampa: ['Lampa', 'f', 'swiatlo', 55, ['#e8b84a'], []], pilka: ['Piłka', 'f', 'zabawka', 25, ['#e2557c'], []],
  klebek: ['Kłębek', 'm', 'zabawka', 30, ['#9a7ad0'], ['#7c5cb0']], miska: ['Miska', 'f', 'miska', 35, ['#4a7fb8'], []], regal: ['Regał', 'm', 'regal', 120, ['#7d5330'], ['#4f3218']], polka: ['Półka', 'f', 'regal', 55, ['#9a6a3e'], []],
  zegar: ['Zegar', 'm', 'obraz', 55, ['#2f5590'], []], tapeta: ['Tapeta', 'f', 'sciana', 60, [], []], wykladzinaw: ['Wykładzina', 'f', 'podloga', 55, [], []],
}
export const baza = id => String(id || '').split('~')[0]
export function rozbij(id) { const [b, k, w = ''] = String(id || '').split('~'); return k && BAZY[b] && (KOLORY[k] || RZADKIE[k]) && w in WZORY ? { b, k, w, rz: !!RZADKIE[k] } : null }
export const nazwa = id => { const v = rozbij(id); if (!v) return ''; const [n, r] = BAZY[v.b], k = PL[v.k] || v.k; return [n, r === 'm' ? k : k.slice(0, -1) + (r === 'f' ? 'a' : 'e'), WZORY[v.w]].filter(Boolean).join(' ') }
export const cena = id => { const v = rozbij(id), c = BAZY[v.b][3]; return v.rz ? c * 3 : c + (v.w ? 20 : 0) }
export const miejsce = id => BAZY[baza(id)]?.[2]
export const najpierw = id => !!BAZY[baza(id)]?.[6]
const los = (s, l) => l[parseInt(skrot(s), 36) % l.length], B = Object.keys(BAZY), W = Object.keys(WZORY)
const zwykla = (n, i) => { const p = B.filter(b => (i ? miejsce(b) !== 'ubranie' : miejsce(b) === 'ubranie')); return [los(`b${n}.${i}`, p), los(`k${n}.${i}`, Object.keys(KOLORY)), los(`w${n}.${i}`, W)].join('~') }
const rzadka = n => `${los('rb' + n, B)}~${los('rk' + n, Object.keys(RZADKIE))}~`
export const WRACA = 14
// Codziennie dwie nowe rzeczy i dwie sprzed dwóch tygodni. Co trzeci dzień piąta, rzadka; ona też raz wraca, po 15 dniach
export function sklepDnia(day) {
  const d = parse(day), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), r = n / 3, out = [[0, 0], [0, 1], [WRACA, 0], [WRACA, 1]].map(([t, i]) => zwykla(n - t, i))
  return [...new Set([...out, ...(n % 3 ? [] : [rzadka(r % 2 ? r - 5 : r)])])]
}
