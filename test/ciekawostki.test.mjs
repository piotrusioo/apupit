import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { indexLaw } from '../src/lib/laws.js'
import { CIEKAWOSTKI, naDzis } from '../src/data/ciekawostki.js'
test('ciekawostki: każda ma pokrycie w przepisie, na który się powołuje', () => {
  const F = { kon: 'konstytucja', kc: 'kc', kk: 'kk', kro: 'kro', kpa: 'kpa', kpc: 'kpc', kpk: 'kpk' }, M = {}
  for (const [law, art, t, key] of CIEKAWOSTKI) { M[law] ||= indexLaw(JSON.parse(fs.readFileSync(new URL(`../src/data/${F[law]}.json`, import.meta.url)))); assert.ok(M[law].get(art)?.text.join(' ').includes(key), `${law} ${art}: ${key}`); assert.ok(t.length < 190, t) }
  assert.equal(new Set(CIEKAWOSTKI.map(x => x[2])).size, CIEKAWOSTKI.length)
})
test('ciekawostki: codziennie inna i żadna nie wraca przed końcem listy, także przez zmianę czasu', () => {
  const N = CIEKAWOSTKI.length, l = Array.from({ length: N }, (_, i) => naDzis(new Date(2026, 9, 1 + i, 23, 50))); assert.equal(new Set(l).size, N); assert.equal(naDzis(new Date(2026, 9, 25, 0, 5)), naDzis(new Date(2026, 9, 25, 23, 55)))
})
