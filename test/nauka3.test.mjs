import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fromNB, toNB } from '../src/lib/nb.js'
import { makeQuestions } from '../src/lib/quiz.js'
import { dzial, plan } from '../src/lib/sesja.js'
import { akty, lacz, postep, rozpakuj, wybierz, ZESTAWY } from '../src/lib/testy.js'
import * as W from '../src/lib/wyzwanie.js'
import { czytaj, czytajAI, idz, zNotatki as drzewa, zPrzeslanek } from '../src/lib/drzewko.js'
import { gotowa, pasuje, wstaw, zNotatki as osie } from '../src/lib/os.js'
import { DRZEWKA } from '../src/data/drzewka.js'
import { OSIE } from '../src/data/osie.js'
import { findRefs, indexLaw } from '../src/lib/laws.js'
import { merge } from '../src/lib/merge.js'
import { digest, snap, sync } from '../src/lib/sync.js'
import { niepewne, zdjeciePrompt } from '../src/lib/zdjecie.js'
import g from '../electron/gemini.cjs'
const json = f => JSON.parse(fs.readFileSync(new URL('../src/data/' + f, import.meta.url))), idx = {}, prawo = k => (idx[k] ||= indexLaw(json((k === 'kon' ? 'konstytucja' : k) + '.json')))
const DAY = 864e5, NOW = 1.8e12
const NB = `# Organy\n\n## Sejm i Senat\n\n- **Sejm** – izba niższa parlamentu, liczy 460 posłów i uchwala ustawy.\n- **Senat** – izba wyższa parlamentu, liczy 100 senatorów i poprawia ustawy.\n- **Zgromadzenie Narodowe** – Sejm i Senat obradujące wspólnie w szczególnych sprawach.\n- **Marszałek** – kieruje pracami izby i pilnuje porządku obrad.\n\n## Prezydent\n\n- **Weto** – odmowa podpisania ustawy i przekazanie jej do ponownego rozpatrzenia.\n- **Kontrasygnata** – podpis premiera potrzebny do ważności aktu urzędowego głowy państwa.\n- **Prerogatywa** – uprawnienie, które głowa państwa wykonuje bez podpisu premiera.`
const nota = (id, p = {}) => { const doc = fromNB(NB); return { id, title: id, updatedAt: 1, doc, questions: makeQuestions(doc), ...p } }
test('Ucz mnie: powtórki od najbardziej spóźnionych, potem jeden dział z treścią i pytaniami z tego działu', () => {
  const a = nota('a'), b = nota('b', { updatedAt: 9 }); a.questions = a.questions.map((q, i) => (i < 3 ? { ...q, seen: 1, box: 1, last: NOW - (i + 5) * DAY } : q))
  const p = plan([a, b], { now: NOW, pierwsze: ['a'] }); assert.equal(p.powtorki.length, 3); assert.ok(p.powtorki[0].q.last < p.powtorki[2].q.last); assert.equal(p.temat.nid, 'a')
  assert.ok(p.temat.pytania.every(x => x.q.sec === p.temat.sec && !p.powtorki.some(y => y.q.id === x.q.id))); assert.equal(p.temat.doc.content[0].type, 'heading'); assert.ok(p.min >= 1)
  const n = plan([a, b], { now: NOW }); assert.ok(['a', 'b'].includes(n.temat.nid)); assert.ok(plan([a, b], { now: NOW, min: 10 }).temat.pytania.length <= plan([a, b], { now: NOW, min: 45 }).temat.pytania.length)
  const umie = nota('c'); umie.questions = umie.questions.map(q => ({ ...q, seen: 5, box: 5, last: NOW, s: 90, d: 5 })); assert.equal(plan([umie], { now: NOW }).temat, null); assert.equal(plan([], { now: NOW }).temat, null)
})
test('dział notatki: od nagłówka do następnego nagłówka', () => {
  const d = dzial(fromNB(NB), 'Prezydent'); assert.match(JSON.stringify(d), /Weto/); assert.ok(!/Marszałek/.test(JSON.stringify(d))); assert.equal(dzial(fromNB(NB), 'Nie ma'), null)
})
const L = rozpakuj(json('testy.json'))
test('testy z egzaminów: 4 pełne zestawy, trzy różne odpowiedzi, przepisy istnieją w ustawach z programu', () => {
  assert.equal(L.length, 600); assert.equal(new Set(L.map(x => x.id)).size, 600); for (const z in ZESTAWY) assert.deepEqual(L.filter(x => x.z === z).map(x => x.n), Array.from({ length: 150 }, (_, i) => i + 1))
  let n = 0; for (const x of L) { assert.equal(new Set([x.q.answer, ...x.q.wrong]).size, 3, x.id); assert.ok(x.q.q.length > 15 && /^Podstawa prawna: (art|§|ust|pkt)/i.test(x.q.explain), x.id + x.q.explain); for (const r of findRefs(x.q.explain)) { n++; assert.ok(prawo(r.law).has(r.art), x.id + r.art) } }
  assert.ok(n > 250); assert.ok(!L.some(x => x.akt === 'Inne')); assert.equal(akty(L)[0].law, 'kc')
})
test('testy: najpierw zapominane i nowe, postęp łączy się po ostatniej odpowiedzi', () => {
  const l = L.slice(0, 4), post = { [l[0].id]: { seen: 2, box: 4, last: NOW, s: 30, d: 5 }, [l[1].id]: { seen: 1, box: 0, last: NOW - 30 * DAY, s: 1, d: 5 } }
  assert.deepEqual(wybierz(l, post, 4, NOW, () => 0).map(x => x.id), [l[1].id, l[2].id, l[3].id, l[0].id]); assert.equal(postep(l, post).bylo, 2)
  assert.deepEqual(lacz({ a: { last: 1 }, b: { last: 5 } }, { a: { last: 3 }, b: { last: 2 }, c: { last: 1 } }), { a: { last: 3 }, b: { last: 5 }, c: { last: 1 } })
})
const Q = [{ type: 'tf', q: 'Sejm ma 460 posłów', answer: 'Prawda', wrong: [] }, { type: 'abcd', q: 'Ilu senatorów?', answer: '100', wrong: ['50', '460', '200'] }, { type: 'wpisz', q: 'Kto podpisuje ustawy?', answer: 'Prezydent', wrong: [] }]
test('wspólna nauka: plik tam i z powrotem, wyniki się dokładają, porównanie', () => {
  const a = W.nowe('Zestaw', Q); a.wyniki = [W.wynik('Ala', [1, 0, 0], 40, 1)]; const plik = W.pakuj({ ...a, moj: 'tajne' }); assert.ok(W.czyWyzwanie(plik)); assert.ok(!plik.includes('tajne'))
  const b = W.rozpakuj(plik); assert.equal(b.id, a.id); assert.equal(b.moj, undefined); b.wyniki.push(W.wynik('Ola', [1, 1, 0], 30, 2)); const r = W.razem(a, W.rozpakuj(W.pakuj(b))); assert.deepEqual(r.wyniki.map(x => x.kto), ['Ala', 'Ola']); assert.equal(W.razem(r, r).wyniki.length, 2)
  const p = W.porownaj(r); assert.deepEqual(p.wszyscy, [2]); assert.deepEqual(p.pomoc, [{ i: 1, umie: ['Ola'], nie: ['Ala'] }]); assert.equal(W.punkty(r.wyniki[1]), 2)
  for (const z of ['x', '{"apupit":"wyzwanie"}', W.pakuj({ ...a, pytania: [{ type: 'fiszka', q: 'a', answer: 'b' }] }), W.pakuj({ ...a, pytania: [] })]) assert.throws(() => W.rozpakuj(z))
  const zly = W.rozpakuj(W.pakuj({ ...a, wyniki: [{ rid: 'x', ok: [1] }, { rid: 'abcdefgh1', kto: 'X'.repeat(99), ok: [1, 1, 1], sec: 'a' }] })); assert.equal(zly.wyniki.length, 1); assert.equal(zly.wyniki[0].kto.length, 30)
})
test('telefon i komputer: testy i wspólne zestawy łączą się z obu stron', () => {
  const baza = p => ({ events: [], tasks: [], quizzes: [], kazusy: [], exams: [], pary: [], zakupy: [], days: {}, focus: {}, cases: {}, badges: {}, pet: null, rekord: null, settings: {}, testy: {}, wyzwania: [], ...p }), a = W.nowe('Z', Q)
  const pc = { notes: [], db: baza({ testy: { q1: { last: 5 } }, wyzwania: [{ ...a, moj: 'r1aaaaaaa', wyniki: [W.wynik('Ala', [1, 1, 1], 9, 1)] }] }) }, tel = { notes: [], db: baza({ testy: { q1: { last: 9 }, q2: { last: 1 } }, wyzwania: [{ ...a, wyniki: [W.wynik('Ola', [0, 1, 1], 9, 2)] }] }) }
  for (const d of [merge(pc, tel).db, sync(pc, tel, snap({ notes: [], db: baza({ wyzwania: [a] }) })).db]) { assert.deepEqual(d.testy, { q1: { last: 9 }, q2: { last: 1 } }); assert.equal(d.wyzwania.length, 1); assert.equal(d.wyzwania[0].wyniki.length, 2); assert.equal(d.wyzwania[0].moj, 'r1aaaaaaa') }
  const s = sync(pc, tel, null).db, t = sync(tel, pc, null).db; assert.equal(digest({ notes: [], db: s }), digest({ notes: [], db: t }))
  const stary = baza(); delete stary.testy; delete stary.wyzwania; assert.equal(sync(pc, { notes: [], db: stary }, null).db.wyzwania.length, 1); assert.equal(merge(pc, { notes: [], db: stary }).db.wyzwania.length, 1)
})
test('drzewka: zapis, droga, z przesłanek i z odpowiedzi AI', () => {
  const d = czytaj('Czy A?\n  nie: Koniec (art. 1 k.c.)\n  tak: Czy B?\n    nie: Źle\n    tak:\n      Dobrze'); assert.deepEqual(d.odp.map(o => o.l), ['nie', 'tak']); assert.equal(idz(d, [1, 1]).t, 'Dobrze'); assert.equal(idz(d, [0]).odp.length, 0)
  const n = fromNB('## Przesłanki odpowiedzialności\n\n- szkoda\n- wina\n- związek przyczynowy\n\n:::drzewko Moje\nCzy A?\n  tak: x\n  nie: y\n:::'), z = drzewa(n); assert.deepEqual(z.map(x => x.title), ['Moje', 'Przesłanki odpowiedzialności']); assert.match(idz(czytaj(z[1].text), [1, 1, 1]).t, /^Wszystko spełnione/); assert.match(toNB(n).text, /:::drzewko Moje\nCzy A\?\n {2}tak: x/)
  assert.ok(czytaj(zPrzeslanek('H', ['a', 'b', 'c'])).odp.length === 2); assert.match(czytajAI('Jasne!\n```\nCzy A?\n  tak: x\n  nie: y\n```'), /^Czy A\?/); assert.throws(() => czytajAI('nie wiem'))
})
test('gotowe drzewka: każda droga kazusu kończy się rozwiązaniem, a przepisy istnieją', () => {
  const lisc = n => (n.odp.length ? n.odp.flatMap(o => lisc(o.n)) : [n.t])
  for (const t of DRZEWKA) { const d = czytaj(t.text); for (const l of lisc(d)) { const r = findRefs(l); assert.ok(r.length, t.id + l); for (const x of r) assert.ok(prawo(x.law).has(x.art), l) }
    for (const [f, w] of t.cases) { const n = w.split(' ').reduce((a, o) => a.odp.find(y => y.l === o)?.n, d); assert.ok(n && !n.odp.length, t.id + f) } }
})
test('oś czasu: miejsca, równe terminy, karty z notatki, przepisy w gotowych osiach', () => {
  const o = [{ v: 1 }, { v: 7 }, { v: 30 }]; assert.deepEqual([0, 1, 2, 3].map(p => pasuje(o, { v: 7 }, p)), [false, true, true, false]); assert.deepEqual(wstaw(o, { v: 14 }).map(x => x.v), [1, 7, 14, 30])
  for (const s of OSIE.map(gotowa)) { assert.deepEqual(s.it.map(x => x.v), [...s.it.map(x => x.v)].sort((a, b) => a - b), s.id); assert.equal(new Set(s.it.map(x => x.co)).size, s.it.length); for (const x of s.it) { const r = findRefs('art. ' + x.art, s.law)[0]; assert.ok(r && prawo(r.law).has(r.art), s.id + x.art) } }
  const z = osie(fromNB(':::os Dzieje\n1921 | marcowa\n1935 | kwietniowa\n1997 | obecna\n:::\n\n## Terminy\n\nApelację wnosi się w ciągu 14 dni od doręczenia wyroku.\n\nZażalenie wnosi się w ciągu 7 dni od ogłoszenia postanowienia.\n\nSkargę kasacyjną wnosi się w ciągu 2 miesięcy od doręczenia.\n\nRoszczenie przedawnia się po upływie 6 lat od wymagalności.'))
  assert.deepEqual(z.map(x => x.title), ['Dzieje', 'Terminy i okresy z notatki']); assert.deepEqual(z[1].it.map(x => x.kiedy), ['7 dni', '14 dni', '2 miesięcy', '6 lat']); assert.ok(z[1].it.every(x => !x.co.includes(x.kiedy)))
})
test('zdjęcie notatek: polecenie, liczenie niepewnych miejsc, obrazki w zapytaniu do Gemini', async () => {
  assert.match(zdjeciePrompt(2), /kolejne strony \(2\)/); assert.match(zdjeciePrompt(), /\[\?\][\s\S]*Zapis notatki:/); assert.ok(!zdjeciePrompt().includes('<notatka>')); assert.equal(niepewne('a [?] b[?]'), 2)
  let b; await g.gemini({ key: 'K', model: 'm', prompt: 'p', images: ['QUJD'], fetch: async (_u, o) => { b = JSON.parse(o.body); return { ok: true, body: [] } } }); assert.deepEqual(b.contents[0].parts, [{ inline_data: { mime_type: 'image/jpeg', data: 'QUJD' } }, { text: 'p' }])
})
test('kodeks rodzinny ma artykuły z małą cyfrą', () => { assert.ok(prawo('kro').has('61²') && prawo('kro').has('119¹')); assert.ok(prawo('kpa').has('39¹')); assert.equal(prawo('kro').size, 245) })
