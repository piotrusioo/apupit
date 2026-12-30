import test from 'node:test'
import assert from 'node:assert/strict'
import { makeQuestions } from '../src/lib/quiz.js'
import { fromNB } from '../src/lib/nb.js'
import { SHOP, belly, gates, memo, truths, groups, level, pile, rounds, wallet, wear } from '../src/lib/pokoj.js'
import { digest, snap, sync } from '../src/lib/sync.js'
const H = 36e5, T0 = new Date('2026-12-01T12:00').getTime(), D = p => ({ events: [], tasks: [], quizzes: [], exams: [], pary: [], kazusy: [], days: {}, focus: {}, badges: {}, zakupy: [], monety: {}, gra: {}, pokoj: {}, settings: {}, pet: { since: '2026-12-01' }, ...p })
test('pokój: portfel, poziom, brzuszek i limit gier', () => {
  const db = D({ monety: { d: { pc: 100, tel: 20 } }, badges: { a: 1 }, zakupy: [{ id: '1', co: 'jablko', cena: 5, at: T0 + 10 * H }] })
  assert.equal(wallet(db), 50 + 120 + 20 - 5); assert.equal(level(db).l, 3); assert.equal(belly(D(), T0), 70); assert.equal(belly(db, T0 + 10 * H), 65); assert.equal(belly(db, T0 + 99 * H), 0)
  assert.equal(rounds(D({ gra: { x: { pc: 2, tel: 1 } } }), 'x').left, 0); assert.equal(rounds(D({ gra: { x: { pc: 3 } }, days: { x: 40 } }), 'x').left, 2); assert.equal(new Set(SHOP.map(s => s[0])).size, SHOP.length)
})
test('pokój: monety i zakupy z obu urządzeń się sumują', () => {
  const a = { notes: [], db: D({ monety: { d: { pc: 10 } }, zakupy: [{ id: '1', co: 'pilka', cena: 20 }], pokoj: { zabawka: 'pilka' } }) }, b = { notes: [], db: D({ monety: { d: { tel: 7, pc: 4 } }, zakupy: [{ id: '2', co: 'kaktus', cena: 25 }] }) }
  const r = sync(a, b, null).db; assert.deepEqual(r.monety, { d: { pc: 10, tel: 7 } }); assert.equal(r.zakupy.length, 2); assert.equal(sync(b, { notes: [], db: r }, snap(b)).db.pokoj.zabawka, 'pilka')
})
test('gra: grupy z notatek nie mieszają dobrych ze złymi', () => {
  const g = groups([fromNB('## Etapy ustawy\n\n1. inicjatywa\n2. trzy czytania\n3. Senat\n4. podpis\n\n## Zasady prawa karnego\n\n- wina\n- humanitaryzm\n- odpowiedzialność osobista')])
  assert.ok(g.length >= 2); for (const x of g) { assert.ok(x.good.length >= 3 && x.bad.length >= 3); assert.ok(!x.bad.some(b => x.good.includes(b))) }
  assert.deepEqual(groups([fromNB('Samo zdanie.')]), [])
})
test('wifi: inna kolejność notatek, pól i wpisów to nie zmiana', () => {
  const a = { id: 'a', title: 'A', doc: { type: 'doc', content: [] } }, b = { id: 'b', title: 'B', doc: { content: [], type: 'doc' } }
  const z = [{ id: '1', co: 'x' }, { id: '2', co: 'y' }], one = digest({ notes: [a, b], db: D({ zakupy: z, days: { p: 1, q: 2 } }) })
  assert.equal(one, digest({ notes: [b, { doc: { content: [], type: 'doc' }, title: 'A', id: 'a' }], db: D({ zakupy: [z[1], z[0]], days: { q: 2, p: 1 } }) }))
  assert.notEqual(one, digest({ notes: [{ ...a, title: 'C' }, b], db: D({ zakupy: z, days: { p: 1, q: 2 } }) }))
})
test('ubrania: jedno na jedno miejsce, reszta zostaje', () => {
  assert.deepEqual(wear(['beret', 'szalik', 'kokardka'], 'korona'), ['szalik', 'kokardka', 'korona']); assert.deepEqual(wear(['korona', 'toga'], 'korona'), ['toga']); assert.deepEqual(wear(['kokardka'], 'sluchawki'), ['kokardka', 'sluchawki'])
})
test('gry: pytania z quizów, najpierw do powtórki', () => {
  const doc = fromNB('## Pojęcia\n\n' + ['Umowa – zgodne oświadczenie woli co najmniej dwóch stron', 'Zadatek – kwota dana przy zawarciu umowy na jej zabezpieczenie', 'Zastaw – prawo rzeczowe na rzeczy ruchomej', 'Hipoteka – prawo na nieruchomości zabezpieczające wierzytelność', 'Służebność – obciążenie nieruchomości na rzecz innej osoby', 'Poręczenie – zobowiązanie do wykonania cudzego długu'].join('\n\n'))
  const now = Date.now(), qs = makeQuestions(doc), old = qs.at(-1).id, known = qs[0].id, n = { id: 'n', subject: 'Prawo cywilne', doc, questions: qs.map(q => (q.id === old ? { ...q, seen: 2, box: 0, last: now - 9 * 864e5 } : q.id === known ? { ...q, seen: 5, box: 5, last: now } : q)) }, p = pile([n], [], now)
  assert.equal(p[0].q.id, old); assert.equal(p[0].due, true); assert.equal(p.at(-1).q.id, known)
  assert.ok(memo(p).length >= 6); assert.equal(new Set(memo(p).map(x => x.b)).size, memo(p).length)
  for (const g of gates(p)) { assert.notEqual(g.answer, g.wrong); assert.ok(qs.some(q => q.id === g.id && q.answer === g.answer)) }
  for (const x of truths(p)) { const q = qs.find(q => q.id === x.id); assert.equal(x.ok, q.type === 'tf' ? q.answer === 'Prawda' : x.b === q.answer) }
  const far = { ...n, id: 'm', subject: 'Prawo karne', questions: qs }, d = new Date(now + 3 * 864e5), hot = pile([{ ...n, questions: qs }, far], [{ type: 'egzamin', subject: 'Prawo karne', date: d.toLocaleDateString('sv') }], now)
  assert.ok(hot.slice(0, qs.length).every(x => x.nid === 'm'))
  assert.deepEqual([memo([]), truths([]), gates([])], [[], [], []])
})
