import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { examPlan, sections, grade, mood, BADGES, CLOTHES, petLife, petMood } from '../src/lib/plan.js'
import { pack, unpack } from '../src/lib/share.js'
import { cheat } from '../src/lib/sheet.js'
import { sample } from '../src/lib/sample.js'
import { makeQuestions } from '../src/lib/quiz.js'
import { readCases } from '../src/lib/ai.js'
import { dueCount, iso } from '../src/lib/learn.js'
import { KAZUSY } from '../src/data/kazusy.js'
const { reminder } = createRequire(import.meta.url)('../electron/remind.cjs')
const inD = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d) }
const Q = (n, p = {}) => Array.from({ length: n }, (_, i) => ({ id: 'q' + i, type: 'tf', q: 'p' + i, answer: 'Prawda', sec: 'D' + (i % 4), ...p }))
test('plan rozkłada wszystkie pytania i zostawia czas na powtórki', () => {
  for (const [D, n] of [[10, 100], [1, 30], [0, 12], [2, 7], [30, 40], [5, 3]]) {
    const p = examPlan({ date: inD(D) }, [{ id: 'a', questions: Q(n) }], 20)
    assert.equal(p.days.reduce((s, d) => s + d.fresh, 0), n, `D=${D}`); assert.equal(p.days.length, Math.max(1, D))
    if (D >= 5) assert.equal(p.days.at(-1).fresh, 0)
    assert.equal(p.today.length, p.days[0].fresh + p.days[0].rev)
  }
  assert.equal(examPlan({ date: inD(-1) }, []), null)
  assert.equal(examPlan({ date: inD(20) }, [{ id: 'a', questions: Q(40) }], 20).state, 'spokojnie')
  assert.equal(examPlan({ date: inD(2) }, [{ id: 'a', questions: Q(200) }], 20).state, 'ciasno')
  assert.equal(examPlan({ date: inD(2) }, [], 20).state, 'pusto')
})
test('po zrobieniu dzisiejszej porcji plan nie dokłada nowych', () => {
  const q = Q(50), p = examPlan({ date: inD(10) }, [{ id: 'a', questions: q }], 20), ids = new Set(p.today.map(x => x.q.id))
  const p2 = examPlan({ date: inD(10) }, [{ id: 'a', questions: q.map(x => (ids.has(x.id) ? { ...x, seen: 1, ok: 1, box: 1, last: Date.now() } : x)) }], 20)
  assert.equal(p2.today.length, 0); assert.equal(p2.left, 50 - ids.size)
})
test('mapa, oceny, odznaki', () => {
  const s = sections({ questions: [...Q(4), { id: 'x', sec: 'Z', seen: 3, box: 5, last: Date.now() }, { id: 'y', sec: 'C', seen: 1, box: 0, last: Date.now() }] })
  assert.equal(s.find(x => x.sec === 'Z').k, 'zielony'); assert.equal(s.find(x => x.sec === 'C').k, 'czerwony'); assert.equal(s.find(x => x.sec === 'D0').k, 'szary')
  assert.deepEqual([49, 50, 60, 70, 80, 90].map(p => grade(p)[0]), ['2', '3', '3+', '4', '4+', '5']); assert.deepEqual([0, 1, 3, 7, 14, 30].map(mood), [0, 1, 2, 3, 4, 5])
  assert.equal(new Set(BADGES.map(b => b[0])).size, BADGES.length)
})
test('paczka: tam i z powrotem, bez postępu i bez niczego obcego', () => {
  const doc = sample(), questions = makeQuestions(doc).map(q => ({ ...q, box: 3, seen: 4, last: 1 })), n = { id: 'a', title: 'T', subject: 'Prawo karne', doc, questions, versions: [{ doc }] }, t = pack(n), p = unpack(t)
  assert.ok(!/"box"|"seen"|"versions"/.test(t)); assert.deepEqual(p.questions.map(q => q.id), questions.map(q => q.id)); assert.equal(JSON.stringify(p.doc), JSON.stringify(doc))
  const evil = unpack(JSON.stringify({ apupit: 'paczka', doc: { type: 'doc', content: [{ type: 'image', attrs: { src: 'https://x/y.png' } }, { type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'link', attrs: { href: 'javascript:1' } }] }] }] } }))
  assert.ok(!/https|javascript/.test(JSON.stringify(evil.doc)))
  assert.throws(() => unpack('{}')); assert.throws(() => unpack('śmieci'))
})
test('ściąga i kazusy', () => {
  const c = cheat(sample()); assert.ok(c.def.length >= 3 && c.licz.length >= 1 && c.wyj.length >= 1, JSON.stringify(c))
  assert.ok(KAZUSY.every(k => k.key && k.rule && k.apply && k.end && k.facts)); assert.equal(readCases('ok {"kazusy":[{"title":"A","facts":"f","end":"e"},{"x":1}]} koniec').length, 1); assert.throws(() => readCases('nic'))
})
test('przypomnienia', () => {
  const at = (h, m = 0) => { const d = new Date(); d.setHours(h, m, 0, 0); return d }, old = Date.now() - 9 * 864e5, notes = [{ questions: Q(12, { seen: 1, box: 1, last: old }) }]
  assert.equal(dueCount(notes[0]), 12)
  assert.equal(reminder({}, notes, null, at(17, 59)), null); assert.match(reminder({}, notes, null, at(18)).title, /^12 pytań czeka/)
  assert.equal(reminder({}, notes, iso(new Date()), at(19)), null); assert.equal(reminder({ settings: { remind: false } }, notes, null, at(19)), null)
  assert.equal(reminder({ days: { [iso(new Date())]: 30 } }, notes, null, at(19)), null)
  const r = reminder({ events: [{ type: 'kolokwium', title: 'Karne', date: inD(3) }] }, [], null, at(19)); assert.equal(r.title, 'Kolokwium za 3 dni'); assert.equal(r.body, 'Karne')
  assert.equal(reminder({ events: [{ type: 'kolokwium', title: 'Karne', date: inD(5) }] }, [], null, at(19)), null)
})

test('kotek dostaje ubrania dokładnie na progach', () => {
  const got = x => CLOTHES.filter(c => c[3]({ answers: 0, best: 0, exam: 0, stopien: 0, ...x })).map(c => c[0]).filter(k => k !== 'plecak')
  assert.deepEqual(got({}), []); assert.deepEqual(got({ answers: 9, best: 2, exam: 49 }), [])
  assert.deepEqual(got({ answers: 10 }), ['kokardka']); assert.deepEqual(got({ best: 3 }), ['szalik']); assert.deepEqual(got({ answers: 100 }), ['kokardka', 'okulary']); assert.deepEqual(got({ exam: 50 }), ['toga']); assert.deepEqual(got({ stopien: 3 }), ['bluza', 'kubek', 'teczka'])
})

test('życie zwierzaka: spada bez nauki, wraca po nauce, mdleje i wstaje', () => {
  const now = new Date(2026, 9, 26, 23), day = n => { const d = new Date(2026, 9, 26 - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }, pet = n => ({ since: day(n) })
  const L = (n, days, focus) => petLife(pet(n), days, focus, now)
  assert.equal(L(0, {}).life, 100); assert.equal(L(1, {}).life, 80); assert.equal(L(4, {}).hearts, 1); assert.equal(L(4, {}).down, false)
  assert.equal(L(5, {}).down, true); assert.equal(L(5, { [day(0)]: 9 }).need, 1); assert.equal(L(5, { [day(0)]: 10 }).life, 40)
  assert.equal(L(3, { [day(0)]: 10 }).life, 60); assert.equal(L(3, {}, { [day(0)]: { 'Prawo karne': 50 } }).life, 60); assert.equal(L(2, { [day(9)]: 500 }).life, 60)
  assert.deepEqual([petMood({ down: true }, 30), petMood({ life: 40 }, 30), petMood({ life: 100 }, 0), petMood({ life: 100 }, 30)], [-1, 0, 1, 5])
})
