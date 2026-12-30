import test from 'node:test'
import assert from 'node:assert/strict'
import { improve } from '../src/lib/improve.js'
import { makeQuestions, facts, closeEnough, mergeQuestions } from '../src/lib/quiz.js'
import { fromNB, toNB } from '../src/lib/nb.js'
import { plain, T } from '../src/lib/inline.js'
import { answer, noteLevel, qLevel } from '../src/lib/learn.js'

const P = (...c) => ({ type: 'paragraph', content: c })
const li = (...c) => ({ type: 'listItem', content: [P(...c)] })
const red = { type: 'textStyle', attrs: { color: '#c00000' } }
const doc = { type: 'doc', content: [
  P(T('Prawo przykładowe – wykład', 'bold', red)),
  P(T('Funkcje umowy:', 'bold', red)),
  { type: 'bulletList', content: [li(T('Funkcja gwarancyjna – ', 'bold'), T('zapewnia stronom pewność, że zobowiązanie zostanie wykonane.')), li(T('Funkcja dowodowa', 'bold'), T(' – pozwala wykazać treść ustaleń przed sądem.')), li(T('Funkcja informacyjna', 'bold'), T(' – mówi stronom, jakie mają prawa i obowiązki.'))] },
  P(T('Wiek kandydatów', 'bold', red)),
  P(T('Cenzusy wieku są różne (sejm – 21, senat – 30, prezydent – 35), chyba że ustawa stanowi inaczej.')),
  P(T('Art. 4 ust. 1. ', 'bold', 'italic'), T('Władza zwierzchnia w Rzeczypospolitej Polskiej należy do Narodu.', 'italic')),
  P(T('Historia', 'bold', red)),
  { type: 'bulletList', content: [li(T('Kodeks z 1933 r. o zobowiązaniach')), li(T('Dekret z 1946 r. o prawie rzeczowym')), li(T('Ustawa z 1964 r. Kodeks cywilny'))] },
] }
const words = d => plain({ content: d.content }).toLowerCase().match(/[\p{L}\d]+/gu)
const all = d => JSON.stringify(d).toLowerCase()

test('poprawianie nie gubi żadnego słowa', () => {
  const out = improve(doc).doc, bag = all(out)
  for (const w of words(doc)) assert.ok(bag.includes(w), 'brakuje: ' + w)
})
test('poprawianie dodaje tabelę, wykres, ramkę przepisu i oś czasu', () => {
  const { doc: d, stats } = improve(doc), ty = d.content.map(n => n.type)
  assert.ok(ty.includes('table') && ty.includes('wykres') && ty.includes('ramka') && ty.includes('mapa'))
  assert.equal(stats.osie, 1)
  assert.deepEqual(d.content.find(n => n.type === 'wykres').attrs.rows, [['sejm', 21], ['senat', 30], ['prezydent', 35]])
  assert.equal(d.content.find(n => n.attrs?.kind === 'art').attrs.title, 'Art. 4 ust. 1')
})
test('ponowne poprawianie nie dubluje dodatków', () => {
  const a = improve(doc).doc, b = improve(a).doc, n = d => d.content.filter(x => x.attrs?.auto).length
  assert.equal(d1(a), d1(b)); assert.ok(n(b) <= n(a))
  function d1(d) { return d.content.filter(x => x.type === 'heading').length }
})
test('quiz: poprawna odpowiedź nie powtarza się wśród błędnych', () => {
  const q = makeQuestions(doc); assert.ok(q.length >= 5)
  for (const x of q) if (x.type === 'abcd') { assert.equal(x.wrong.length, 3, x.q); assert.equal(new Set([x.answer, ...x.wrong]).size, 4, x.q) }
  assert.ok(facts(improve(doc).doc).defs.length >= 3)
})
test('zapis tekstowy w obie strony', () => {
  const s = '# Tytuł\n\n:::def Pojęcie\nTreść {art:art. 5} i **ważne**\n:::\n\n- a\n  - b\n- c\n\n| x | y |\n|---|---|\n| 1 | 2 |\n\n:::wykres kolo Głosy\nA; 3\nB; 7\n:::\n\n:::mapa \nX\n  Y\n:::\n\n- [x] gotowe'
  assert.equal(toNB(fromNB(s)).text, s)
})
test('poziom nauki rośnie po dobrych odpowiedziach i spada z czasem', () => {
  let q = { id: '1' }, t = Date.now(); assert.equal(noteLevel({ questions: [q] }), 0)
  for (let i = 0; i < 5; i++) { q = answer(q, true, t); t += 8 * 36e5 }
  const l = qLevel(q, t); assert.ok(l > 0.95); assert.ok(qLevel(q, t + 200 * 864e5) < 0.5)
  assert.ok(qLevel(answer(q, false, t), t) < l)
  assert.equal(mergeQuestions([q], [{ id: '1', src: 'auto' }])[0].box, q.box)
})
test('wpisywanie wybacza ogonki i literówkę', () => { assert.ok(closeEnough('zasada rownosci', 'Zasada równości')); assert.ok(!closeEnough('zasada jawności', 'Zasada wolności')) })

import { search, indexBook, pagesToDoc, ranges, splitPages } from '../src/lib/book.js'
import { readFileSync } from 'node:fs'
const K = JSON.parse(readFileSync(new URL('../src/data/konstytucja.json', import.meta.url)))
test('Konstytucja: komplet 243 artykułów', () => {
  const a = new Set([...K.pages.flatMap(p => p.nodes).map(plain).join(' ').matchAll(/(?:^|\s)Art\. (\d+)\.\s/g)].map(m => +m[1])); assert.equal(a.size, 243)
})
test('szukanie frazy: ogonki, odmiana, podświetlenie', () => {
  const ix = indexBook(K); assert.ok(search(ix, 'WOTUM NIEUFNOSCI').hits.length); assert.equal(search(ix, 'qwerty').hits.length, 0)
  const l = search(ix, 'liczbę ustawową posłów'); assert.ok(l.loose && l.hits.length)
  const s = 'Zasada równości, wolności.'; assert.deepEqual(ranges(s, ['rownosci wolnosci']).map(([a, b]) => s.slice(a, b)), ['równości, wolności'])
})
test('notatka ze stron: przepisy w ramkach, źródło, nic nie ginie w trybie całości', () => {
  const pg = K.pages.slice(18, 21), d = improve(pagesToDoc(K, pg)).doc, bag = all(d)
  assert.ok(d.content.filter(n => n.attrs?.kind === 'art').length > 8); assert.ok(bag.includes('źródło: konstytucja rp, s. 19–21')); assert.ok(bag.includes('(ciąg dalszy)'))
  for (const w of words({ content: pg.flatMap(p => p.nodes) })) assert.ok(bag.includes(w), 'brakuje: ' + w)
})
test('proza podręcznikowa: definicja, wyliczenie i skrót', () => {
  const P1 = s => ({ type: 'paragraph', content: [T(s)] })
  const { pages } = splitPages([P1('Mandat wolny to konstrukcja, w której poseł reprezentuje cały naród. Dawniej było inaczej. Miało to różne przyczyny.'), P1('Organ ma trzy zadania: 1) kontroluje rząd, 2) uchwala ustawy, 3) powołuje inne organy.')])
  const d = pagesToDoc({ title: 'X', pages }, pages); assert.equal(d.content.find(n => n.type === 'ramka').attrs.title, 'Mandat wolny'); assert.equal(d.content.find(n => n.type === 'orderedList').content.length, 3)
  assert.ok(plain(pagesToDoc({ title: 'X', pages }, pages, { mode: 'skrot' })).length < plain(d).length)
})
