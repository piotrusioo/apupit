import test from 'node:test'
import assert from 'node:assert/strict'
import { esej, essayPrompt, wskazowki } from '../src/lib/esej.js'
const D = (...l) => ({ type: 'doc', content: l.map(t => (typeof t === 'string' ? { type: 'paragraph', content: [{ type: 'text', text: t }] } : t)) }), txt = n => n.text || (n.content || []).map(txt).join(''), f = (t, ...a) => txt(esej(D(t), ...a).doc)
test('esej: potoczny tekst na styl eseju, z zachowaną gramatyką i wielką literą', () => {
  for (const [a, b] of [
    ['Uważam, że sąd źle zrobił bo złamał prawo.', 'Należy uznać, że sąd źle zrobił, ponieważ naruszył prawo.'],
    ['Po prostu ten przepis jest głupi. Ale jest też ważny!', 'Ten przepis jest nietrafny. Jednak jest również ważny.'],
    ['Art. 148 k.k. mówi, że grozi za to kara więzienia.', 'Art. 148 k.k. stanowi, że grozi za to kara pozbawienia wolności.'],
    ['No więc to jest mega fajne rozwiązanie.', 'Zatem to jest bardzo korzystne rozwiązanie.'],
    ['Sprawca dostał wyrok, np. grzywnę.', 'Sprawca otrzymał wyrok, na przykład grzywnę.'],
    ['Można to zrobić, żeby pomóc, a poza tym ma to sens.', 'Można to zrobić, aby pomóc, a ponadto ma to sens.'],
    ['Sąd powiedział, że to na pewno jest umowa.', 'Sąd stwierdził, że to z pewnością jest umowa.'], ['Znam tą ustawę.', 'Znam tę ustawę.'],
  ]) assert.equal(f(a), b)
})
test('esej: nie psuje tego, co jest poprawne', () => {
  for (const t of ['Umowa jest ważna, chyba że ustawa stanowi inaczej.', 'Dostał się na studia.', 'Zapłacił w sumie 500 złotych.', 'Kupił albo wynajął dom.', 'Napisał: „uważam, że to bo tak, po prostu”.', 'Zobowiązanie wygasa.', 'Wiadomo, że prawo się zmienia.']) assert.equal(f(t), t)
  const q = { type: 'ramka', attrs: { kind: 'art' }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'też żeby' }] }] }; assert.equal(txt(esej(D(q)).doc), 'też żeby')
})
test('esej: zmianę można odrzucić, a podświetlenie nie trafia do zapisu', () => {
  const t = 'To też jest ważne, bo tak.', r = esej(D(t)); assert.deepEqual(r.zmiany.map(z => z.k).sort(), ['bo→ponieważ', 'też→również']); assert.equal(f(t, {}, new Set(['też→również'])), 'To też jest ważne, ponieważ tak.'); assert.equal(f(t, { potoczne: false }), t)
  assert.ok(!JSON.stringify(r.doc).includes('zak')); assert.ok(JSON.stringify(r.pokaz).includes('"kind":"licz"')); assert.ok(!/[\uE000-\uE002]/.test(JSON.stringify([r.doc, r.pokaz]))); assert.equal(txt(esej(r.doc).doc), txt(r.doc))
})
test('esej: wskazówki i polecenie dla AI', () => {
  const l = wskazowki(D('Facet kupił mieszkanie i nie dostał kluczy od sprzedającego. ' + 'Strona ma swoje racje w tej sprawie. '.repeat(14))).out.map(x => x.t).join(' '); for (const x of ['Facet', 'tezy', 'zakończenia', 'podstawy prawnej', 'kontrargumentu']) assert.ok(l.includes(x), x)
  assert.equal(wskazowki(D('Krótko.')).out.length, 0); assert.match(essayPrompt('abc', true), /kontrargument/); assert.match(essayPrompt('abc'), /Nie dopisuj przepisów/)
})
