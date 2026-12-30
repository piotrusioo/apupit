import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { digest, marks, qrText, readQr, seal, snap, sync, trim, unseal, untrim } from '../src/lib/sync.js'
const wifi = createRequire(import.meta.url)('../electron/wifi.cjs')
const doc = t => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] }), N = (id, t = 'a', p = {}) => ({ id, title: id, subject: '', rev: 1, updatedAt: 1, doc: doc(t), versions: [], questions: [{ id: 'q', src: 'auto', box: 0, last: 0 }], ...p })
const D = (p = {}) => ({ events: [], tasks: [], quizzes: [], kazusy: [], exams: [], pary: [], days: {}, focus: {}, cases: {}, badges: {}, szafa: [], pet: null, rekord: null, settings: {}, ...p })
const put = (s, r) => ({ notes: [...s.notes.filter(n => !r.gone.includes(n.id) && !r.put.some(x => x.id === n.id)), ...r.put], db: r.db })
// pełna rozmowa tak jak w programie: telefon wysyła, komputer łączy, telefon przyjmuje
function talk(pc, tel, base) { const pc2 = put(pc, sync(pc, { notes: untrim(trim(tel.notes, marks(pc.notes)), pc.notes), db: tel.db }, base)), tel2 = put(tel, sync(tel, { notes: untrim(trim(pc2.notes, marks(tel.notes)), tel.notes), db: pc2.db }, snap(tel))); return [pc2, tel2, snap(tel2)] }
const ids = s => s.notes.map(n => n.id).sort().join(), T = (s, id) => s.notes.find(n => n.id === id)
test('wifi: pierwsze połączenie sumuje, potem usunięcia i zmiany idą w obie strony', () => {
  let pc = { notes: [N('a'), N('b')], db: D({ tasks: [{ id: 't', done: false }], pet: { kind: 'kotek' }, days: { x: 4 } }) }, tel = { notes: [N('c')], db: D({ days: { x: 6 } }) }, base
  ;[pc, tel, base] = talk(pc, tel, null); assert.equal(ids(pc), 'a,b,c'); assert.equal(ids(tel), 'a,b,c'); assert.equal(tel.db.pet.kind, 'kotek'); assert.equal(pc.db.days.x, 6)
  tel = { notes: tel.notes.filter(n => n.id !== 'a').map(n => (n.id === 'b' ? { ...n, doc: doc('z telefonu'), updatedAt: 5 } : n)), db: { ...tel.db, tasks: [{ id: 't', done: true }] } }
  pc = { ...pc, notes: pc.notes.map(n => (n.id === 'c' ? { ...n, title: 'Nowa nazwa' } : n)) }
  ;[pc, tel, base] = talk(pc, tel, base); for (const s of [pc, tel]) { assert.equal(ids(s), 'b,c'); assert.deepEqual(T(s, 'b').doc, doc('z telefonu')); assert.equal(T(s, 'c').title, 'Nowa nazwa'); assert.equal(s.db.tasks[0].done, true); assert.equal(T(s, 'b').versions.length, 0) }
})
test('wifi: konflikt zostawia nowszą i chowa starszą, zmieniona nie ginie przez usunięcie', () => {
  let pc = { notes: [N('a'), N('b')], db: D() }, tel = { notes: [N('a'), N('b')], db: D() }, base = snap(tel)
  pc = { ...pc, notes: [N('a', 'komputer', { updatedAt: 9 }), N('b', 'zmieniona', { updatedAt: 9 })] }; tel = { ...tel, notes: [N('a', 'telefon', { updatedAt: 7 })] }
  ;[pc, tel, base] = talk(pc, tel, base); for (const s of [pc, tel]) { assert.deepEqual(T(s, 'a').doc, doc('komputer')); assert.deepEqual(T(s, 'a').versions[0].doc, doc('telefon')); assert.ok(T(s, 'b')) }
  const [p2] = talk(pc, tel, base); assert.equal(digest(p2), digest(pc))
})
test('wifi: zgubiona odpowiedź niczego nie psuje', () => {
  let pc = { notes: [N('a')], db: D() }, tel = { notes: [N('a')], db: D() }; const base = snap(tel)
  tel = { ...tel, notes: [N('a', 'telefon', { updatedAt: 5 })] }; pc = put(pc, sync(pc, tel, base)) // odpowiedź nie dotarła
  pc = { ...pc, notes: pc.notes.map(n => ({ ...n, doc: doc('komputer po'), updatedAt: 8 })) }
  const [p, t] = talk(pc, tel, base); assert.deepEqual(T(p, 'a').doc, doc('komputer po')); assert.deepEqual(T(t, 'a').doc, doc('komputer po'))
})
test('wifi: puste urządzenie nie kasuje notatek drugiego', () => { const s = { notes: ['a', 'b', 'c', 'd', 'e'].map(x => N(x)), db: D() }, r = sync(s, { notes: [], db: D() }, snap(s)); assert.deepEqual(r.gone, []) })
test('wifi: szyfrowanie zgodne po obu stronach, zły kod i zły kierunek odrzucone', async () => {
  const c = 'ABCDEFGH23456789', x = { a: 'zażółć', n: 1 }; assert.deepEqual(wifi.unseal(c, await seal(c, x, 'pytanie'), 'pytanie'), x); assert.deepEqual(await unseal(c, wifi.seal(c, x, 'odpowiedz'), 'odpowiedz'), x)
  const s = await seal(c, x, 'pytanie'); assert.throws(() => wifi.unseal('ABCDEFGH23456788', s, 'pytanie')); assert.throws(() => wifi.unseal(c, s, 'odpowiedz'))
  const q = { code: c, hosts: ['192.168.1.5', 'KOMP.local'], port: 47615 }; assert.deepEqual(readQr(qrText(q)), q); assert.equal(readQr('https://x.pl'), null)
})
