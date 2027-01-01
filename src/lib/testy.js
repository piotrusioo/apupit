// Pytania z państwowych egzaminów wstępnych na aplikacje: zestawy i klucze Ministerstwa Sprawiedliwości
import { isDue, qLevel } from './learn.js'
import { findRefs } from './laws.js'
export const ZESTAWY = {
  ar26: ['Aplikacja adwokacka i radcowska', '26 września 2026'], no26: ['Aplikacja notarialna', '26 września 2026'],
  ko26: ['Aplikacja komornicza', '26 września 2026'], ar25: ['Aplikacja adwokacka i radcowska', '27 września 2025'],
}
export const ZRODLO = 'https://www.gov.pl/web/sprawiedliwosc/zestawy-pytan-testowych'
export const ZALICZA = 100
export const rozpakuj = d => d.pytania.map(([z, n, a, q, opts, k, art]) => { const id = `${z}-${n}`, akt = d.akty[a]; return { id, z, n, akt, q: { id, type: 'abcd', q, answer: opts[k], wrong: opts.filter((_, i) => i !== k), opts, explain: `Podstawa prawna: ${art}`, sec: akt } } })
let all = null
export const wczytaj = () => (all ||= import('../data/testy.json').then(x => rozpakuj(x.default)))
export const akty = l => { const m = new Map(); l.forEach(x => m.set(x.akt, [...(m.get(x.akt) || []), x])); return [...m].map(([akt, p]) => ({ akt, p, law: findRefs(p[0].q.explain)[0]?.law || '' })).sort((a, b) => b.p.length - a.p.length) }
// nowe i zapominane najpierw, potem najsłabsze
export const wybierz = (l, post = {}, n = 15, now = Date.now(), los = Math.random) => l.map(x => { const s = post[x.id] || {}; return { x, k: !s.seen ? 1 : isDue(s, now) ? 0 : 2 + qLevel(s, now), r: los() } }).sort((a, b) => a.k - b.k || a.r - b.r).slice(0, n).map(a => a.x)
export const postep = (l, post = {}) => { const s = l.filter(x => post[x.id]?.seen); return { bylo: s.length, umiem: Math.round((100 * l.reduce((a, x) => a + qLevel(post[x.id] || {}), 0)) / Math.max(1, l.length)) } }
// ten sam test na telefonie i komputerze: liczy się późniejsza odpowiedź
export const lacz = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) if (!o[k] || (b[k].last || 0) > (o[k].last || 0)) o[k] = b[k]; return o }
