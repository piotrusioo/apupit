// Oś czasu do układania: karta po karcie wstawiana we właściwe miejsce
import { numbers, sequences } from './drill.js'
import { fold, shuffle } from './quiz.js'
import { short } from './inline.js'
const JEDN = [[/^[\s-]*(godzin|h\b)/i, 1 / 24], [/^[\s-]*(dni|dzień|dnia)/i, 1], [/^[\s-]*tygod/i, 7], [/^[\s-]*miesi/i, 30.4], [/^[\s-]*(lat|lata|rok)/i, 365]]
// Karty z notatki: osie czasu, procedury i terminy podane liczbą
export function zNotatki(doc) {
  const out = [], walk = n => { if (n.type === 'mapa' && n.attrs.kind === 'os') { const it = n.attrs.text.split('\n').filter(l => l.includes('|')).map(l => { const [a, ...b] = l.split('|'); return { kiedy: a.trim(), co: b.join('|').trim() } }).filter(x => x.co); if (it.length >= 3) out.push({ title: n.attrs.title || 'Oś czasu', it: it.slice(0, 12).map((x, i, l) => ({ ...x, v: l.findIndex(y => y.kiedy && y.kiedy === x.kiedy) >= 0 ? l.findIndex(y => y.kiedy === x.kiedy) : i })) }) } (n.content || []).forEach(walk) }; walk(doc)
  for (const s of sequences(doc)) if (s.sure && !out.some(o => o.it.some(x => x.co && s.items.some(y => fold(y) === fold(short(x.co, 150)))))) out.push({ title: s.head, it: s.items.map((co, v) => ({ kiedy: '', co, v })) })
  const seen = new Set(), term = numbers(doc).map(x => { const j = JEDN.find(([re]) => re.test(x.after)), n = +x.answer.replace(/\D/g, ''); if (!j || x.answer.includes('/') || !n || /^[\s-]*(lat|rok)\S*\s+(życia|pozbaw)/i.test(x.after)) return null; return { kiedy: x.answer + ' ' + x.after.trim().match(/^[-\s]*[\p{L}]+/u)[0], co: short(`${x.before}…${x.after.replace(/^[-\s]*[\p{L}]+/u, '')}`, 130), v: n * j[1] } }).filter(x => x && !seen.has(x.co) && seen.add(x.co))
  if (new Set(term.map(x => x.v)).size >= 4) out.push({ title: 'Terminy i okresy z notatki', it: shuffle(term).slice(0, 10).sort((a, b) => a.v - b.v) })
  return out
}
export const gotowa = o => ({ id: o.id, title: o.title, opis: o.opis, law: o.law, it: o.it.map(([kiedy, co, art, v], i) => ({ kiedy, co, art, v: v ?? i })) })
// miejsce p na osi (0 = przed pierwszą kartą) pasuje, gdy po lewej nie ma nic późniejszego, a po prawej nic wcześniejszego
export const pasuje = (os, x, p) => os.slice(0, p).every(y => y.v <= x.v) && os.slice(p).every(y => y.v >= x.v)
export const wstaw = (os, x) => { let p = 0; while (p < os.length && os[p].v <= x.v) p++; return [...os.slice(0, p), x, ...os.slice(p)] }
