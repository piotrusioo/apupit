import test from 'node:test'
import assert from 'node:assert/strict'
import { clean, smartName, quizName, isEmpty } from '../src/lib/names.js'
import { streak, nextGoal, noteLevel, seenPct, answer, iso } from '../src/lib/learn.js'
const doc = (...c) => ({ type: 'doc', content: c.map(([t, l]) => ({ type: l ? 'heading' : 'paragraph', attrs: { level: l }, content: t ? [{ type: 'text', text: t }] : [] })) })
test('nazwy z plików są czytelne', () => {
  assert.equal(clean('moje p. konstytucyjne (wykład)'), 'Prawo konstytucyjne – wykład')
  assert.equal(clean('moje prawo karne (ćwiczenia).docx'), 'Prawo karne – ćwiczenia')
  assert.equal(clean('moje p. konstytucyjne (wykład) (poprawiona) (poprawiona)'), 'Prawo konstytucyjne – wykład (poprawiona)')
  assert.equal(clean('Konstytucja RP, s. 1–15'), 'Konstytucja RP, s. 1–15')
  assert.equal(clean('prawo_cywilne final (1)'), 'Prawo cywilne')
  assert.equal(clean('Fotokopia'), 'Fotokopia')
})
test('pusta nazwa bierze temat z treści, nazwy się nie powtarzają', () => {
  assert.equal(smartName('Nowa notatka', doc(['wstęp'], ['ZASADY USTROJU RP', 2])), 'Zasady ustroju RP')
  assert.equal(smartName('Dokument1', doc([''])), 'Nowa notatka')
  assert.equal(smartName('X y (poprawiona)', doc(['a']), ['X y (poprawiona)']), 'X y (poprawiona 2)')
  assert.equal(smartName('Karne', doc(['a']), ['Karne', 'Karne (2)']), 'Karne (3)')
  assert.ok(isEmpty(doc(['']))); assert.ok(!isEmpty(doc(['a'])))
})
test('nazwa quizu', () => {
  const n = [{ id: 'a', title: 'Karne', subject: 'Prawo karne' }, { id: 'b', title: 'Cywilne', subject: '' }, { id: 'c', title: 'Z', subject: '' }]
  assert.equal(quizName({ nids: ['a'], mode: 'slabe' }, n), 'Karne (słabe punkty)')
  assert.equal(quizName({ nids: ['a', 'b', 'c'], mode: 'wszystko' }, n), 'Miks, notatki: 3')
  assert.equal(quizName({ name: 'Moja', nids: ['a'] }, n), 'Moja')
})
test('seria i cel', () => {
  const t = new Date(2026, 11, 30), d = x => iso(new Date(2026, 11, 30 - x))
  assert.equal(streak({}, t).now, 0)
  assert.equal(streak({ [d(1)]: 3, [d(2)]: 1 }, t).now, 2)
  assert.equal(streak({ [d(0)]: 3, [d(1)]: 3, [d(3)]: 1, [d(4)]: 1, [d(5)]: 1 }, t).now, 2)
  assert.equal(streak({ [d(0)]: 3, [d(1)]: 3, [d(3)]: 1, [d(4)]: 1, [d(5)]: 1 }, t).best, 3)
  const n = { questions: Array.from({ length: 10 }, (_, i) => ({ id: i })) }
  const g = nextGoal(n); assert.equal(g.name, 'Coś świta'); assert.equal(seenPct(n), 0)
  let m = n; for (let i = 0; i < g.left; i++) m = { questions: m.questions.map((q, k) => (k === i ? answer(q, true) : q)) }
  assert.ok(noteLevel(m) >= 15); assert.equal(seenPct(m), g.left * 10)
})
