import test from 'node:test'
import assert from 'node:assert/strict'
import { answer, pamieta } from '../src/lib/learn.js'
import { SHOP, skrot, stawka, wear, wyplata } from '../src/lib/pokoj.js'
import { BAZY, KOLORY, WRACA, WZORY, baza, cena, nazwa, rozbij, sklepDnia } from '../src/lib/moda.js'
import { gdzie, postaw, sale } from '../src/lib/dom.js'
import { blisko, dzialy, metal, nowe, zdobyte } from '../src/lib/pamiatki.js'
import { merge } from '../src/lib/merge.js'
import { digest, snap, sync } from '../src/lib/sync.js'
const DAY = 864e5, T = 1.8e12, baza0 = p => ({ events: [], tasks: [], quizzes: [], kazusy: [], exams: [], pary: [], zakupy: [], days: {}, focus: {}, cases: {}, badges: {}, pet: null, rekord: null, settings: {}, testy: {}, wyzwania: [], pokoj: {}, pokoje: {}, ...p })
test('monety: nowe i na czas 2, przed czasem 1, to samo raz dziennie', () => {
  assert.equal(stawka({}, true, T), 2); const q = answer({}, true, T); assert.equal(stawka(q, true, T + 1000), 1); assert.equal(stawka(q, true, T + 30 * DAY), 2); assert.equal(stawka(q, 'prawie', T), 1); assert.equal(stawka(q, false, T), 0)
  const a = wyplata(undefined, [['x', 2], ['y', 1], ['x', 2], ['z', 0]], 'd1'); assert.equal(a.suma, 3); assert.equal(wyplata(a.platne, [['x', 2], ['z', 2]], 'd1').suma, 2); assert.equal(wyplata(a.platne, [['x', 2]], 'd2').suma, 2)
  assert.notEqual(skrot('Zgodnie z Kodeksem cywilnym, a'), skrot('Zgodnie z Kodeksem cywilnym, b'))
})
test('pamiętanie: liczy się czas bez pomyłki, stare pytania od ostatniej odpowiedzi', () => {
  let q = answer({}, true, T); assert.equal(pamieta(q), 0); q = answer(q, true, T + 8 * DAY); assert.equal(pamieta(q), 8); q = answer(q, 'prawie', T + 9 * DAY); assert.equal(pamieta(q), 9)
  q = answer(q, false, T + 10 * DAY); assert.equal(pamieta(q), 0); q = answer(q, true, T + 11 * DAY); assert.equal(pamieta(q), 0)
  assert.equal(pamieta(answer({ seen: 3, box: 3, last: T, s: 9, d: 5 }, true, T + 10 * DAY)), 10)
})
test('pamiątki: brąz, srebro, złoto; nie spadają; małe działy i sprawy organizacyjne odpadają', () => {
  const Q = (sec, n, f) => Array.from({ length: n }, (_, i) => ({ id: sec + i, sec, ...f(i) })), br = () => ({ seen: 2, box: 2, last: T, od: T }), sr = () => ({ seen: 3, box: 3, last: T, od: T - 8 * DAY }), zl = () => ({ seen: 4, box: 5, last: T, od: T - 31 * DAY })
  const n = [{ id: 'a', subject: 'Prawo karne', questions: [...Q('Wina', 5, i => (i < 4 ? br() : {})), ...Q('Kara', 5, i => (i < 3 ? br() : {})), ...Q('Czyn', 4, sr), ...Q('Zamiar', 3, zl), ...Q('Mały', 2, zl), ...Q('Egzamin', 4, zl)] }]
  assert.equal(dzialy(n).length, 4); assert.deepEqual(nowe(n), { 'p:Prawo karne|Wina': 1, 'p:Prawo karne|Czyn': 2, 'p:Prawo karne|Zamiar': 3 }); assert.deepEqual(nowe(n, { 'p:Prawo karne|Wina': 3, 'p:Prawo karne|Czyn': 2, 'p:Prawo karne|Zamiar': 3 }), {})
  const z = zdobyte({ 'p:Prawo karne|Wina': 1, 'p:Prawo cywilne|Zastaw | inne': 3, stopien: 4, 'k:x|y': 2 }); assert.deepEqual(z.map(x => [x.subject, x.sec, x.m]), [['Prawo cywilne', 'Zastaw | inne', 3], ['Prawo karne', 'Wina', 1]]); assert.equal(metal(n[0].questions.slice(5, 10)), 0)
  const b = blisko(n, { 'p:Prawo karne|Zamiar': 3 }); assert.ok(!b.some(x => x.sec === 'Zamiar')); assert.ok(b.every(x => x.ma <= x.z))
})
test('sklep dnia: ten sam dla daty, wraca po 2 tygodniach, tysiące wersji, poprawne nazwy i ceny', () => {
  const dzien = i => { const d = new Date(2027, 0, 1 + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }, rok = Array.from({ length: 365 }, (_, i) => sklepDnia(dzien(i)))
  assert.deepEqual(sklepDnia('2027-03-28'), sklepDnia('2027-03-28')); rok.forEach((l, i) => { assert.ok(l.length >= 4 && l.length <= 5, String(i)); for (const id of l) { assert.ok(rozbij(id), id); assert.ok(cena(id) >= 25); assert.ok(!/undefined|  /.test(nazwa(id))) } })
  for (let i = 0; i + WRACA < 365; i++) for (const id of rok[i].slice(0, 2)) assert.ok(rok[i + WRACA].includes(id))
  const rz = rok.map((l, i) => [i, l.find(id => rozbij(id).rz)]).filter(x => x[1]); assert.ok(rz.length > 110); assert.ok(rz.filter(([i, id]) => rok[i + 15]?.includes(id)).length > 50); assert.ok(new Set(rok.flat()).size > 650)
  assert.ok(Object.keys(BAZY).length * Object.keys(KOLORY).length * Object.keys(WZORY).length > 4000); assert.equal(nazwa('beret~zloty~'), 'Beret złoty'); assert.equal(nazwa('toga~czerwony~kratka'), 'Toga czerwona w kratkę'); assert.equal(nazwa('zaslony~mietowy~kropki'), 'Zasłony miętowe w kropki'); assert.equal(rozbij('beret'), null); assert.equal(rozbij('zly~x~y'), null); assert.equal(baza('beret~a~b'), 'beret')
  const plain = new Set(SHOP.map(s => s[0])); for (const b in BAZY) if (!BAZY[b][6] && !/tapeta|wykladzinaw/.test(b)) assert.ok(plain.has(b), b)
})
test('ubrania: wersja zastępuje to, co jest w tym samym miejscu', () => { assert.deepEqual(wear(['korona', 'toga'], 'beret~zloty~'), ['toga', 'beret~zloty~']); assert.deepEqual(wear(['sluchawki'], 'sluchawki~bialy~'), ['sluchawki~bialy~']); assert.deepEqual(wear(['beret~zloty~'], 'beret~zloty~'), []) })
test('dom: rzecz stoi w jednym pokoju, pokoje z notatek', () => {
  let d = { pokoj: { dywan: 'dywan' }, pokoje: {} }; d = postaw(d, 'Prawo karne', 'dywan', 'dywan'); assert.equal(d.pokoj.dywan, null); assert.equal(d.pokoje['Prawo karne'].dywan, 'dywan'); assert.equal(gdzie(d, 'dywan'), 'Prawo karne'); d = postaw(d, 'Prawo karne', 'dywan', 'dywan'); assert.equal(gdzie(d, 'dywan'), null); d = postaw(d, '', 'dywan', 'dywan'); assert.equal(gdzie(d, 'dywan'), '')
  assert.deepEqual(sale([{ subject: 'Prawo karne' }, { subject: 'Prawo karne' }, {}], { 'Prawo UE': { dywan: 'x' }, 'Prawo pracy': { dywan: null } }), ['', 'Prawo karne', 'Prawo UE'])
})
test('synchronizacja: pokoje z obu stron, a starsza wersja programu niczego nie kasuje', () => {
  const a = { notes: [], db: baza0({ pokoje: { A: { dywan: 'x' } }, wyzwania: [{ id: 'w', wyniki: [] }], testy: { t: { last: 1 } } }) }, b = { notes: [], db: baza0({ pokoje: { B: { dywan: 'y' } } }) }
  assert.deepEqual(Object.keys(sync(a, b, null).db.pokoje).sort(), ['A', 'B']); assert.deepEqual(Object.keys(merge(a, b).db.pokoje).sort(), ['A', 'B'])
  const x = { notes: [], db: sync(a, b, null).db }, zm = { notes: [], db: { ...x.db, pokoje: { ...x.db.pokoje, A: { dywan: 'z' } } } }; assert.equal(sync(x, zm, snap(x)).db.pokoje.A.dywan, 'z'); assert.equal(sync(zm, x, snap(x)).db.pokoje.A.dywan, 'z'); assert.equal(digest(x), digest({ notes: [], db: structuredClone(x.db) }))
  const stary = baza0(); delete stary.pokoje; delete stary.wyzwania; delete stary.testy; const r = sync(a, { notes: [], db: stary }, snap(a)).db; assert.equal(r.wyzwania.length, 1); assert.equal(r.pokoje.A.dywan, 'x'); assert.equal(r.testy.t.last, 1)
  assert.equal(sync(a, { notes: [], db: baza0() }, snap(a)).db.wyzwania.length, 0)
})
