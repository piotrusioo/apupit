import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { widgetData } from '../src/lib/widget.js'
const db = p => ({ settings: { goal: 20 }, days: {}, focus: {}, events: [], pet: { since: '2026-12-01', name: 'Kocyk' }, ...p })
test('widget: dzisiaj i następne dni bez otwierania programu', () => {
  const now = new Date(2026, 11, 10, 15), q = { seen: 1, box: 1, last: new Date(2026, 11, 10, 14).getTime() }
  const w = widgetData({ db: db({ days: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(d => [`2026-12-${String(d).padStart(2, '0')}`, 12])), events: [{ type: 'egzamin', title: 'Karne', date: '2026-12-12' }] }), notes: [{ questions: [q] }] }, now), d = w.dni
  assert.equal(Object.keys(d).length, 14); assert.equal(d['2026-12-10'].cel, 'Dzisiaj 12 z 20'); assert.equal(d['2026-12-10'].seria, '10 dni z rzędu'); assert.equal(d['2026-12-10'].liczba, '2'); assert.equal(d['2026-12-12'].liczba, 'dziś'); assert.equal(d['2026-12-13'].liczba, undefined)
  assert.equal(d['2026-12-12'].czeka, '1 pytanie czeka'); assert.equal(d['2026-12-11'].cel, 'Dzisiaj 0 z 20'); assert.equal(d['2026-12-12'].seria, '10 dni z rzędu'); assert.equal(d['2026-12-14'].seria, 'Zacznij nową serię'); assert.equal(d['2026-12-20'].m, -1); assert.equal(d['2026-12-10'].serca, '♥♥♥♥♥')
})
test('widget: każdy zasób i pole użyte w Javie istnieje', () => {
  const J = 'build/android-java/', R = 'build/android/', java = fs.readdirSync(J).map(f => fs.readFileSync(J + f, 'utf8')).join('\n'), xml = ['layout', 'xml', 'drawable', 'values'].flatMap(d => fs.readdirSync(R + d).map(f => fs.readFileSync(`${R}${d}/${f}`, 'utf8'))).join('\n')
  for (const [, t, n] of java.matchAll(/R\.(id|layout|drawable)\.(\w+)/g)) assert.ok(t === 'id' ? xml.includes(`@+id/${n}"`) : fs.existsSync(`${R}${t}/${n}.xml`), t + '/' + n)
  for (const [, t, n] of xml.matchAll(/"@(layout|drawable|string)\/(\w+)"/g)) assert.ok(t === 'string' ? xml.includes(`<string name="${n}">`) : fs.existsSync(`${R}${t}/${n}.xml`), t + '/' + n)
  const D = JSON.stringify(widgetData({ db: db({ events: [{ type: 'egzamin', date: '2099-01-01' }] }), notes: [] })); for (const [, k] of java.matchAll(/(?:dane|dzis)\.opt\w+\("(\w+)"/g)) assert.ok(D.includes(`"${k}"`), k)
})
