import test from 'node:test'
import assert from 'node:assert/strict'
import { DROGA, awans, droga, stopien, zdane, zestaw } from '../src/lib/droga.js'
import { wear, owned } from '../src/lib/pokoj.js'
import { V, G, metry, start, tick } from '../src/lib/skok.js'
const note = (id, subject, secs, box = 0) => ({ id, subject, title: id, questions: secs.flatMap(([d, n]) => Array.from({ length: n }, (_, i) => ({ id: d + i, type: 'abcd', q: d + i, answer: 'a', wrong: ['b', 'c'], sec: d, box, seen: box }))) })
const db = p => ({ days: {}, rekordy: {}, settings: { ubrania: [] }, ...p })
test('droga: warunki, procent i czego brakuje', () => {
  const notes = [note('n', 'Karne', [['A', 6], ['B', 6]])], a = droga({ db: db({ days: { '2026-12-01': 10 } }), notes })
  assert.equal(a.me.n, 'Kandydat na prawo'); assert.equal(a.pct, 25); assert.equal(a.ready, false); assert.equal(a.brak, '10 odpowiedzi i 1 działu')
  const b = droga({ db: db({ days: { '2026-12-01': 20 }, rekordy: { 'k:Karne|A': 2 } }), notes }); assert.equal(b.ready, true); assert.equal(b.pct, 100)
  const c = droga({ db: db({ rekordy: { stopien: 2 } }), notes }); assert.equal(c.rows.find(r => r.k === 'dzial').malo, true); assert.equal(c.pct, 0)
  assert.equal(droga({ db: db({ rekordy: { stopien: 6 } }), notes }).next, null)
})
test('droga: czas liczy się z tempa utrwalania', () => { const notes = [note('n', 'K', [['A', 10]], 3), note('m', 'K', [['B', 60]])], x = droga({ db: db({ days: { '2026-12-01': 9 }, rekordy: { stopien: 2 } }), notes }, new Date(2026, 11, 10)); assert.equal(x.mam.umie, 10); assert.equal(x.kiedy, 'ok. 3 tygodnie') })
test('droga: egzamin bierze pytania z wielu działów, próg to 70%', () => { const z = zestaw([note('n', 'K', Array.from({ length: 20 }, (_, i) => ['D' + i, 5]))]); assert.equal(z.length, 15); assert.equal(new Set(z.map(x => x.q.sec)).size, 15); assert.equal(zdane(10, 15), false); assert.equal(zdane(11, 15), true); assert.equal(zdane(0, 0), false) })
test('droga: awans ubiera, daje rzeczy i nie nadpisuje pokoju', () => {
  let d = db({ pokoj: { obraz: 'waga' } }); for (let i = 1; i < DROGA.length; i++) { d = { ...d, ...awans(d, wear) }; assert.equal(stopien(d), i); DROGA[i].stroj.forEach(k => assert.ok(d.settings.ubrania.includes(k), k)); DROGA[i].rzecz.forEach(r => assert.ok(owned(d).has(r[1]), r[1])) }
  assert.equal(d.pokoj.obraz, 'waga'); assert.equal(d.pokoj.biurko, 'biurko'); assert.equal(stopien({ ...d, ...awans(d, wear) }), 6)
})
const rng = n => () => ((n = (n * 16807) % 2147483647) / 2147483647)
// Gracz, który celuje w najwyższą półkę w zasięgu skoku
const bot = (seed, W, H, mind) => {
  const s = start(W, H, rng(seed)), log = { dobrze: 0, zle: 0, spadek: 0 }; let cel = W / 2
  for (let i = 0; i < 120 * 400 && !s.over; i++) { const top = s.y + (s.v > 0 ? (s.v * s.v) / (2 * G) : 0), l = s.list.filter(p => !p.dead && p.y < top - 12 && (p.k !== 'bramka' || p.ok === mind)).sort((a, b) => b.y - a.y)[0]; if (l && (s.v < 300 || l.y > s.y)) cel = l.x; for (const e of tick(s, 1 / 120, cel)) if (e.e in log) log[e.e]++ }
  return { ...log, over: s.over, m: metry(s), left: s.lives }
}
test('skok: dobry gracz zawsze może dojść do togi', () => { let win = 0; for (let i = 1; i <= 40; i++) for (const [W, H] of [[480, 760], [370, 640], [480, 300]]) if (bot(i * 7919, W, H, true).over === 'toga') win++; assert.ok(win >= 114, 'wygrane ' + win + ' z 120') })
test('skok: zła odpowiedź zabiera życie, a zwykły skok nie omija pytania', () => { for (let i = 1; i <= 20; i++) { const r = bot(i * 104729, 480, 760, false); assert.ok(r.zle > 0); assert.equal(r.left <= 3 - Math.min(3, r.zle), true) } assert.ok((V * 1.36) ** 2 / (2 * G) < 400 + 165) })
