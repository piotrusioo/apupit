// Kariera prawnika: każdy przedmiot to trasa, każdy dział to poziom, a na końcu czeka profesor. Gwiazdki leżą w db.rekordy, więc łączą się między urządzeniami
import { ORG, abc } from './pokoj.js'
export const RANKS = [[0, 'Student'], [6, 'Praktykant'], [15, 'Aplikant'], [30, 'Adwokat'], [55, 'Sędzia'], [90, 'Sędzia Sądu Najwyższego']]
export const LEAST = 5, MOST = 14
const key = (s, d) => `k:${s}|${d}`
export const stars = (r, l) => Math.max(0, ...l.keys.map(k => r?.[k] || 0))
export const record = (r, l, n) => ({ ...r, ...Object.fromEntries(l.keys.map(k => [k, Math.max(n, r?.[k] || 0)])) })
// p to stos z pile(): w środku poziomu pierwsze idą pytania, które najbardziej tego potrzebują
export function routes(notes, p) {
  const by = new Map(), ask = new Map(abc(p).map(x => [x.nid + x.q.id, x])), rank = new Map([...ask.values()].map((x, i) => [x, i]))
  for (const n of notes) { const s = n.subject || 'Inne notatki', secs = by.get(s) || new Map(); by.set(s, secs); for (const q of n.questions || []) { const x = ask.get(n.id + q.id), d = q.sec || n.title || 'Bez działu'; if (!x || ORG.test(d)) continue; secs.set(d, [...(secs.get(d) || []), x]) } }
  return [...by].map(([subject, secs]) => {
    const total = [...secs.values()].reduce((a, l) => a + l.length, 0), size = Math.max(LEAST, Math.ceil(total / MOST)), levels = []; let cur = null
    for (const [d, l] of secs) { cur ||= { names: [], keys: [], qs: [] }; cur.names.push(d); cur.keys.push(key(subject, d)); cur.qs.push(...l); if (cur.qs.length >= size) { levels.push(cur); cur = null } }
    if (cur && levels.length) { const z = levels.at(-1); z.names.push(...cur.names); z.keys.push(...cur.keys); z.qs.push(...cur.qs) }
    levels.forEach(l => { l.qs.sort((a, b) => rank.get(a) - rank.get(b)); l.name = l.names[0] + (l.names.length > 1 ? ` i ${l.names.length - 1} więcej` : '') })
    const all = levels.flatMap(l => l.qs).sort((a, b) => rank.get(a) - rank.get(b))
    return { subject, levels, boss: { boss: true, name: 'Rozprawa', keys: [key(subject, '#profesor')], qs: all } }
  }).filter(t => t.levels.length).sort((a, b) => b.levels.length - a.levels.length)
}
// Otwarty jest pierwszy niezaliczony poziom i wszystko przed nim
export const reached = (r, t) => { const i = [...t.levels, t.boss].findIndex(l => !stars(r, l)); return i < 0 ? t.levels.length + 1 : i }
export function career(r, ts) { const n = ts.reduce((a, t) => a + [...t.levels, t.boss].reduce((b, l) => b + stars(r, l), 0), 0), i = RANKS.findLastIndex(x => n >= x[0]); return { n, name: RANKS[i][1], from: RANKS[i][0], next: RANKS[i + 1] || null } }
