import test from 'node:test'
import assert from 'node:assert/strict'
import { merge } from '../src/lib/merge.js'
const doc = t => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] })
const base = () => ({ events: [], tasks: [], quizzes: [], kazusy: [], exams: [], pary: [], days: {}, focus: {}, cases: {}, badges: {}, pet: null, rekord: null, settings: {} })
const N = (p = {}) => ({ id: 'a', title: 'A', rev: 1, updatedAt: 10, doc: doc('stare'), versions: [], questions: [{ id: 'q1', src: 'auto', box: 1, last: 5, seen: 1 }, { id: 'q2', src: 'auto' }], ...p })
test('łączenie: nowsza treść wygrywa, starsza zostaje w wersjach, postęp z obu stron', () => {
  const pc = { notes: [N({ updatedAt: 20, doc: doc('nowe') })], db: { ...base(), days: { d1: 5, d2: 3 } } }
  const tel = { notes: [N({ questions: [{ id: 'q1', src: 'auto', box: 3, last: 9, seen: 4 }, { id: 'q2', src: 'auto' }, { id: 'ai', src: 'ai' }] }), N({ id: 'b' })], db: { ...base(), days: { d1: 8, d3: 1 }, pet: { kind: 'chomik' } } }
  const m = merge(pc, tel), a = m.notes.find(n => n.id === 'a')
  assert.deepEqual([m.added, m.changed], [1, 1]); assert.deepEqual(a.doc, doc('nowe')); assert.equal(a.questions[0].box, 3); assert.equal(a.questions.length, 3)
  assert.deepEqual(a.versions.map(v => v.doc), [doc('stare')]); assert.deepEqual(m.db.days, { d1: 8, d2: 3, d3: 1 }); assert.equal(m.db.pet.kind, 'chomik')
  const back = merge(tel, pc), b = back.notes.find(n => n.id === 'a'); assert.deepEqual(b.doc, doc('nowe')); assert.equal(b.questions[0].box, 3)
})
test('łączenie: ten sam plik drugi raz niczego nie zmienia', () => {
  const pc = { notes: [N({ updatedAt: 20, doc: doc('nowe') })], db: { ...base(), days: { d1: 5 }, exams: [{ at: 1 }] } }, tel = { notes: [N(), N({ id: 'b' })], db: { ...base(), days: { d1: 7 }, exams: [{ at: 1 }, { at: 2 }] } }
  const m = merge(pc, tel), now = { notes: [...pc.notes.filter(n => !m.notes.some(x => x.id === n.id)), ...m.notes], db: m.db }, again = merge(now, tel)
  assert.deepEqual([again.added, again.changed], [0, 0]); assert.deepEqual(again.db, m.db); assert.equal(m.db.exams.length, 2)
})
