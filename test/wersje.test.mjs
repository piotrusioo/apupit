import test from 'node:test'
import assert from 'node:assert/strict'
import { check, news, newer } from '../src/lib/wersje.js'
test('wersje: porównanie liczbami, nie tekstem', () => { assert.ok(newer('1.10.0', '1.9.9')); assert.ok(newer('v2.0.0', '1.9.9')); assert.ok(!newer('1.5.0', '1.5.0')); assert.ok(!newer('1.4.9', '1.5.0')) })
test('wersje: nowości bez znaczników i bez instrukcji', () => assert.equal(news('Nowości w 1.6.0:\n\n- **Gra:** opis\n- Drugie `x`\n\n**Windows:** pobierz'), '• Gra: opis\n• Drugie x'))
test('wersje: odpowiedzi GitHuba', async () => {
  const f = (status, data) => async () => ({ status, data }); assert.equal((await check(f(200, { tag_name: 'v1.6.0', body: '- a' }), '1.5.0')).state, 'jest'); assert.equal((await check(f(200, { tag_name: 'v1.5.0' }), '1.5.0')).state, 'brak')
  assert.equal((await check(f(403), '1.5.0')).state, 'blad'); assert.equal((await check(f(200, {}), '1.5.0')).state, 'blad'); assert.match((await check(async () => { throw Error('x') }, '1.5.0')).error, /internet/)
})
