import test from 'node:test'
import assert from 'node:assert/strict'
import { career, reached, record, routes, stars } from '../src/lib/kariera.js'
import { pile } from '../src/lib/pokoj.js'
const note = (id, subject, secs) => ({ id, subject, title: id, questions: secs.flatMap(([d, n]) => Array.from({ length: n }, (_, i) => ({ id: d + i, type: 'abcd', q: d + i, answer: 'a', wrong: ['b', 'c'], sec: d }))) })
test('kariera: działy łączą się w poziomy, a organizacyjne odpadają', () => {
  const n = [note('n', 'Karne', [['A', 6], ['B', 2], ['C', 3], ['Egzamin i zaliczenie', 9], ['D', 7], ['E', 1]]), note('m', 'Cywilne', [['X', 3]])], t = routes(n, pile(n))
  assert.equal(t.length, 1); assert.deepEqual(t[0].levels.map(l => l.names), [['A'], ['B', 'C'], ['D', 'E']]); assert.equal(t[0].boss.qs.length, 19)
})
test('kariera: następny poziom otwiera się po zaliczeniu, gwiazdki nie maleją', () => {
  const n = [note('n', 'Karne', [['A', 6], ['B', 6]])], [t] = routes(n, pile(n)); let r = {}
  assert.equal(reached(r, t), 0); r = record(r, t.levels[0], 3); assert.equal(reached(r, t), 1); r = record(r, t.levels[0], 1); assert.equal(stars(r, t.levels[0]), 3)
  r = record(r, t.levels[1], 2); assert.equal(reached(r, t), 2); r = record(r, t.boss, 1); assert.equal(reached(r, t), 3); assert.equal(career(r, [t]).n, 6); assert.equal(career(r, [t]).name, 'Praktykant')
})
test('kariera: dopisanie działu nie kasuje zdobytych gwiazdek', () => { const a = [note('n', 'K', [['A', 3], ['B', 3], ['C', 5]])], [t] = routes(a, pile(a)), r = record({}, t.levels[0], 2), b = [note('n', 'K', [['Nowy', 2], ['A', 3], ['B', 3], ['C', 5]])], [z] = routes(b, pile(b)); assert.equal(stars(r, z.levels[0]), 2) })
test('kariera: długi przedmiot mieści się na mapie', () => { const a = [note('n', 'K', Array.from({ length: 40 }, (_, i) => ['D' + i, 5]))], [t] = routes(a, pile(a)); assert.ok(t.levels.length <= 14) })
test('gry: pytania organizacyjne odpadają także po nazwie grupy', async () => { const { abc } = await import('../src/lib/pokoj.js'), q = (t, sec) => ({ nid: 'n', q: { type: 'abcd', q: t, answer: 'a', wrong: ['b'], sec } }); assert.equal(abc([q('Co NIE należy do grupy „Informacje wprowadzające i egzamin”?', 'Wstęp'), q('x', 'Egzamin'), q('Co należy do grupy „Informacje niejawne”?', 'Tajemnice')]).length, 1) })
