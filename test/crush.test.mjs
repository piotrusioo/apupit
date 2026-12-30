import test from 'node:test'
import assert from 'node:assert/strict'
import { H, W, blast, board, fall, gift, hints, levelOf, mix, runs, step, trade, unseal } from '../src/lib/crush.js'
const rnd = s => () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
const draw = rows => rows.join('').split('').map((c, i) => ({ id: 1000 + i, c: +c, s: '', z: false }))
const BASE = ['0123401', '1234012', '2340123', '3401234', '4012340', '0123401', '1234012', '2340123']
test('crush: plansza startowa bez gotowych trójek, za to z ruchem', () => { for (let s = 1; s < 40; s++) { const b = board(s % 10, rnd(s)); assert.equal(b.length, W * H); assert.equal(runs(b).length, 0); assert.ok(hints(b).length); assert.equal(b.filter(t => t.z).length, s % 10) } })
test('crush: moce z czwórki, piątki i krzyża', () => {
  const put = (b, c, ...i) => { i.forEach(k => { b[k].c = c }); return b }, made = b => step(b).made.map(m => m.s)
  assert.deepEqual(made(put(draw(BASE), 9, 0, 1, 2, 3)), ['v']); assert.deepEqual(made(put(draw(BASE), 9, 0, 1, 2, 3, 4)), ['p']); assert.deepEqual(made(put(draw(BASE), 9, 0, 1, 2, 7, 14)), ['b']); assert.deepEqual(made(put(draw(BASE), 9, 0, 1, 2)), [])
})
test('crush: wybuchy idą łańcuchem, a pieczęci i kart nie ruszają', () => {
  const b = draw(BASE); b[0].s = 'h'; b[3].s = 'v'; b[5].s = 'k'; b[H * W - 4].z = true; const hit = blast(b, [0])
  assert.ok(hit.has(6) && hit.has(10) && hit.has(24)); assert.ok(!hit.has(5) && !hit.has(H * W - 4))
})
test('crush: długa gra nie gubi pól, a pieczęcie zostają na dnie', () => {
  for (let s = 1; s < 25; s++) { const r = rnd(s * 77); let b = board(9, r); for (let k = 0; k < 40; k++) { const h = hints(b); if (!h.length) { b = mix(b, r); continue } const t = trade(b, ...h[Math.floor(r() * h.length)], r); b = t.b; let q = t.first || step(b, [], r), n = 0; while (q && n++ < 60) { b = fall(b, q, r, true); q = step(b, [], r) } if (k % 5 === 4) b = gift(unseal(b, 1), r); assert.equal(b.filter(Boolean).length, W * H); assert.equal(new Set(b.map(t => t.id)).size, W * H); for (let i = 0; i < W * (H - 1); i++) if (b[i].z) assert.ok(b[i + W].z) } }
})
test('crush: poziomy mają różne cele i nie maleją', () => { for (let n = 1; n < 40; n++) { const l = levelOf(n); assert.notEqual(l.goal[0][0], l.goal[1][0]); assert.ok(l.seals <= 9 && levelOf(n + 1).goal[0][1] >= l.goal[0][1]) } })
