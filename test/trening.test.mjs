import test from 'node:test'
import assert from 'node:assert/strict'
import { fromNB } from '../src/lib/nb.js'
import { cards, draw, mix, numbers, oral, pairQuiz, readPairs, sequences, sheets, similar, terms } from '../src/lib/drill.js'
const N = numbers, D = s => fromNB(s)
test('liczby: terminy, ułamki, tabele, bez numerów artykułów', () => {
  const n = N(D('# T\n\nPrezydent podpisuje ustawę w ciągu 21 dni od przekazania.\n\nSejm odrzuca weto większością 3/5 głosów.\n\nZgodnie z art. 10 członkowie rady działają wspólnie.\n\nPod projektem musi być 100 000 podpisów obywateli.\n\n| Kara | Granice |\n|---|---|\n| Grzywna | od 10 do 540 stawek |'))
  assert.deepEqual(n.map(x => x.answer), ['21', '3/5', '100 000', '540'])
  for (const x of n) { assert.equal(new Set([x.answer, ...x.wrong]).size, 4); assert.equal(x.before + x.answer + x.after, x.full) }
})
test('kolejność: procedury na początku, zwykłe listy oznaczone jako niepewne', () => {
  const s = sequences(D('## Zasady postępowania\n\n1. jawność\n2. równość\n3. szybkość\n\n## Etapy uchwalania ustawy\n\n1. inicjatywa\n2. trzy czytania\n3. Senat\n4. podpis\n\n## Kolory\n\n- a1\n- b1\n- c1\n\n:::os Dzieje\n1921 | marcowa\n1935 | kwietniowa\n1997 | obecna\n:::'))
  assert.deepEqual(s.map(x => [x.head, x.sure]), [['Etapy uchwalania ustawy', true], ['Dzieje', true], ['Zasady postępowania', false]])
  assert.deepEqual(s[1].items, ['marcowa', 'kwietniowa', 'obecna'])
  for (let i = 0; i < 20; i++) assert.notDeepEqual(mix(['a', 'b']), ['a', 'b'])
})
const def = '## Immunitet\n\n- **Immunitet materialny** – brak odpowiedzialności za działalność w ramach mandatu.\n- **Immunitet formalny** – do pociągnięcia do odpowiedzialności potrzebna jest zgoda izby.\n- **Kworum** – najmniejsza liczba obecnych potrzebna do podjęcia uchwały.'
test('podobne pojęcia: propozycje i quiz nie zdradza nazwy', () => {
  const p = similar(terms(D(def))); assert.equal(p.length, 1)
  const t = (...x) => similar(x.map(term => ({ term, body: 'opis pojęcia' }))).map(z => z.a + '/' + z.b); assert.deepEqual(t('Sprawstwo', 'Współsprawstwo'), ['Sprawstwo/Współsprawstwo']); assert.deepEqual(t('Wotum nieufności', 'Wyrażenie wotum nieufności'), []); assert.deepEqual(t('Funkcja kreacyjna', 'Funkcja kontrolna', 'Funkcja europejska', 'Funkcja programowa'), [])
  assert.deepEqual([p[0].a, p[0].b], ['Immunitet materialny', 'Immunitet formalny'])
  const q = pairQuiz(p); assert.equal(q.length, 2); for (const x of q) { assert.ok(x.opts.includes(x.answer)); assert.ok(!/immunitet|materialn|formaln/i.test(x.text)) }
  assert.equal(readPairs('tekst {"pary":[{"a":"TK","ta":"bada ustawy","b":"TS","tb":"sądzi","roznica":"x"},{"a":"","b":"y"}]}').length, 1); assert.throws(() => readPairs('nic'))
})
test('ustny i fiszki: zestaw bez powtórek, tyły trafiają za przody', () => {
  const o = oral(D(def)); assert.ok(o.some(x => x.kind === 'dzial' && x.pts.length === 3)); const d = draw(o); assert.equal(d.length, 3); assert.equal(new Set(d.map(x => x.q)).size, 3)
  const c = cards(D(def)); assert.ok(c.length >= 3); const [f, b] = sheets(c.slice(0, 3), true)
  f.forEach((x, k) => x.c && assert.equal(b[k % 2 ? k - 1 : k + 1].c, x.c)); assert.equal(sheets(c.slice(0, 3), false)[0].length, 6)
})
