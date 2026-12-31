import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { findRefs, indexLaw, lawOfSubject } from '../src/lib/laws.js'
const J = n => indexLaw(JSON.parse(fs.readFileSync(new URL(`../src/data/${n}.json`, import.meta.url))))
const f = (s, d) => findRefs(s, d).map(r => `${r.law}:${r.art}:${s.slice(r.a, r.b)}`)
test('odwołania do przepisów', () => {
  assert.deepEqual(f('zob. art. 10 ust. 1 Konstytucji RP oraz art. 8 k.c.'), ['kon:10:art. 10 ust. 1 Konstytucji RP', 'kc:8:art. 8 k.c.'])
  assert.deepEqual(f('Art. 148 § 2 pkt 1 kk'), ['kk:148:Art. 148 § 2 pkt 1 kk'])
  assert.deepEqual(f('art. 43[1] k.c. i art. 33^1 k.c.'), ['kc:43¹:art. 43[1] k.c.', 'kc:33¹:art. 33^1 k.c.'])
  assert.deepEqual(f('art. 156 k.p.a., art. 5 k.p.c., art. 23 k.r.o., art. 249 § 1 kpk, art. 3 k.k.w., art. 2 ustawy, art. 5 k.p.w.', 'kc').map(x => x.split(':').slice(0, 2).join()), ['kpa,156', 'kpc,5', 'kro,23', 'kpk,249'])
  assert.deepEqual(['Postępowanie cywilne', 'Postępowanie karne', 'Postępowanie administracyjne', 'Prawo rodzinne', 'Prawo administracyjne', 'Prawo karne'].map(lawOfSubject), ['kpc', 'kpk', 'kpa', 'kro', '', 'kk'])
  assert.deepEqual(f('Art. 4. u. 1. Władza', 'kon').map(x => x.slice(0, 5)), ['kon:4'])
  assert.deepEqual(f('art. 9 mówi'), []); assert.deepEqual(f('wart. 9', 'kc'), [])
})
test('kodeksy: numeracja i treść', () => {
  const kc = J('kc'), kk = J('kk'), kon = J('konstytucja')
  assert.equal(kon.size, 243); assert.ok(kc.size > 1150, 'kc ' + kc.size); assert.ok(kk.size > 400, 'kk ' + kk.size)
  const [kpc, kpk, kro, kpa] = ['kpc', 'kpk', 'kro', 'kpa'].map(J); assert.ok(kpc.size > 2000 && kpk.size > 900 && kro.size > 170 && kpa.size > 290)
  assert.match(kpc.get('187').text[0], /Pozew powinien/); assert.match(kpk.get('5').text[0], /uważa się za niewinnego/); assert.match(kro.get('23').text[0], /równe prawa i obowiązki/); assert.match(kpa.get('7').text[0], /na straży praworządności/)
  for (const m of [kpc, kpk, kro, kpa]) { let p = 0; for (const a of m.values()) { assert.ok(!/Kancelaria Sejmu|Opracowano/.test(a.text.join(' ')), a.art); const n = parseInt(a.art); assert.ok(n >= p && n - p < 60, `${p} → ${a.art}`); p = n } }
  assert.match(kc.get('5').text.join(' '), /społeczno-gospodarczym przeznaczeniem.*nie korzysta z ochrony\.$/)
  assert.match(kc.get('43¹').text[0], /^Przedsiębiorcą jest osoba fizyczna/); assert.ok(kc.get('415') && !kc.get('431')?.text[0].startsWith('Przedsiębiorcą'))
  assert.match(kk.get('148').text[0], /Kto zabija człowieka/); assert.match(kk.get('25').text.join(' '), /obronie koniecznej/)
  for (const m of [kc, kk]) for (const a of m.values()) assert.ok(!/Dz\. Urz|Kancelaria Sejmu|Opracowano/.test(a.text.join(' ')), a.art)
  // numery rosną: nic nie skleiło się w złe artykuły
  for (const m of [kc, kk]) { let p = 0; for (const a of m.keys()) { const n = parseInt(a); assert.ok(n >= p && n - p < 60, `${p} → ${a}`); p = n } }
})
