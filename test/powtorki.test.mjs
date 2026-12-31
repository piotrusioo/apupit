import test from 'node:test'
import assert from 'node:assert/strict'
import { hold, step } from '../src/lib/powtorki.js'
import { answer, isDue, iso, sleeps, streak } from '../src/lib/learn.js'
import { petLife } from '../src/lib/plan.js'
import { fix, hidden, hide, show } from '../src/lib/pytania.js'
import { makeQuestions, mergeQuestions } from '../src/lib/quiz.js'
import { obrazDla } from '../src/lib/zaslony.js'
import { sync, snap } from '../src/lib/sync.js'
import { reminders } from '../src/lib/przypomnij.js'
const DAY = 864e5, T0 = +new Date(2026, 0, 1)
// liczby porównane z biblioteką ts-fsrs 3.5.7 (te same parametry)
test('FSRS: odstępy zgodne z wzorcem', () => {
  const run = l => { let q = {}, t = T0; return l.map(g => { q = answer(q, g === 3 ? true : g === 2 ? 'prawie' : false, t); t += Math.max(1, Math.round(q.s)) * DAY; return q.s }) }, near = (a, b) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 0.03, a + ' / ' + b))
  near(run([3, 3, 3, 3]), [3.71, 14.81, 49.46, 145.67].map((x, i) => (i === 3 ? 145.7 : x))); near(run([3, 1, 3, 3, 2]), [3.71, 1.43, 3.74, 11.63, 16.31]); near(run([1, 3, 3, 1, 3]), [0.49, 2.42, 6, 1.85, 3.8])
})
test('powtórki: stare pytania, ta sama sesja, pomyłka', () => {
  const old = { seen: 3, box: 3, last: T0 }; assert.equal(hold(old), 7); assert.ok(!isDue(old, T0 + 6 * DAY) && isDue(old, T0 + 7 * DAY)); assert.ok(answer(old, true, T0 + 7 * DAY).s > 14)
  const a = answer({}, true, T0), b = answer(a, true, T0 + 6e4); assert.equal(b.s, a.s); assert.ok(answer(a, false, T0 + 6e4).s < 1.5); assert.ok(step({ seen: 1, s: 300, last: T0 }, true, T0 + 400 * DAY).s <= 365)
})
test('sen zwierzaka: 2 dni przerwy na 7 nie zrywają serii, trzeci tak', () => {
  const now = new Date(2026, 11, 30), d = x => iso(new Date(2026, 11, 30 - x)), S = (...l) => streak(Object.fromEntries(l.map(x => [d(x), 5])), now)
  assert.deepEqual([S(1, 2, 3).now, S(2, 3, 4).now, S(3, 4).now, S(4, 5).now], [3, 3, 2, 0]); assert.equal(S(2, 3).sen, true); assert.equal(S(0, 2, 3).sen, false); assert.equal(S(0, 2, 4, 6).now, 1); assert.equal(S(0, 1, 2, 3, 4, 5, 6, 8, 10).now, 9)
  assert.equal(S(2, 3).zostalo, 1); assert.equal(sleeps(() => 0, d(5), d(0)).size, 0)
  const p = petLife({ since: d(4) }, { [d(4)]: 30, [d(3)]: 30 }, {}, now); assert.equal(p.life, 100); assert.equal(p.sen, true); assert.equal(petLife({ since: d(6) }, { [d(6)]: 30 }, {}, now).life, 40)
})
const doc = { type: 'doc', content: [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Organy' }] }, { type: 'image', attrs: { src: 'data:image/png;base64,AA', zaslony: [{ id: 'z1', x: 10, y: 10, w: 20, h: 10, t: 'Sejm' }, { id: 'z2', x: 40, y: 10, w: 20, h: 10, t: '' }, { id: 'zły id', x: 1 }] } }, ...['Władza ustawodawcza', 'Władza wykonawcza', 'Władza sądownicza', 'Trybunał Stanu'].map((t, i) => ({ type: 'paragraph', content: [{ type: 'text', text: `${t} – organ numer ${'abcd'[i]}, który wykonuje zadania zapisane w Konstytucji.` }] }))] }
test('zasłony: pytanie na każdy fragment, obrazek z notatki', () => {
  const q = makeQuestions(doc).filter(x => x.type === 'obraz'); assert.deepEqual(q.map(x => [x.id, x.answer, x.sec]), [['obrz1', 'Sejm', 'Organy'], ['obrz2', 'Zobacz na obrazku', 'Organy']]); assert.equal(obrazDla(doc, 'z2').pola.length, 2); assert.equal(obrazDla(doc, 'nie'), null)
})
test('pytania: poprawka i ukrycie przeżywają zmianę notatki i łączenie urządzeń', () => {
  const qs = makeQuestions(doc), [a, b] = qs; assert.ok(b)
  let n = { id: 'n1', title: 'N', subject: '', doc, questions: qs.map(q => ({ ...q })), versions: [] }; const other = structuredClone(n), base = snap({ notes: [n], db: { settings: {} } })
  n = { ...n, ...fix(n, a.id, { answer: 'Moja odpowiedź' }) }; n = { ...n, ...hide(n, b.id) }
  assert.equal(hidden(n)[0].id, b.id); const m = mergeQuestions(n.questions, makeQuestions(doc), n.ukryte); assert.equal(m.find(q => q.id === a.id).answer, 'Moja odpowiedź'); assert.ok(!m.some(q => q.id === b.id))
  const db = { settings: {} }, w = (l, r) => sync({ notes: [l], db }, { notes: [r], db }, base).put[0] || l
  for (const x of [w(n, other), w(other, n)]) { assert.equal(x.questions.find(q => q.id === a.id).answer, 'Moja odpowiedź'); assert.ok(!x.questions.some(q => q.id === b.id)) }
  const s = { ...n, ...show(n, b.id, Date.now() + 5) }; for (const x of [w(n, s), w(s, n)]) assert.ok(x.questions.some(q => q.id === b.id))
})
test('przypomnienia na telefon: termin, powtórki i cisza, gdy cel zrobiony', () => {
  const now = new Date(2026, 11, 10, 12), q = { seen: 1, s: 2, last: +new Date(2026, 11, 10, 9) }, db = p => ({ settings: { goal: 20, remindAt: '18:00' }, days: {}, events: [], ...p }), notes = [{ questions: [q] }]
  const r = reminders({ db: db({ events: [{ type: 'egzamin', title: 'Karne', date: '2026-12-13' }] }), notes }, now)
  assert.deepEqual(r.map(x => iso(new Date(x.at))), ['2026-12-10', '2026-12-12', ...Array.from({ length: 11 }, (_, i) => `2026-12-${13 + i}`)]); assert.equal(r[0].title, 'Egzamin za 3 dni'); assert.equal(r[1].title, 'Egzamin jutro'); assert.match(r[3].title, /^1 pytanie czeka$/)
  assert.equal(reminders({ db: db({}), notes: [] }, now).length, 0); assert.equal(new Date(r[0].at).getHours(), 18)
})
