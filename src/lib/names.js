// Nazwy notatek i quizów: krótkie, po ludzku, bez śmieci z nazw plików
import { plain } from './inline.js'
export const NEW = 'Nowa notatka'
const GENERIC = /^(nowa notatka|notatka|notatki|dokument|document|nowy dokument.*|bez tytułu|bez nazwy|untitled|skan.*)?\s*\d*$/i
const KEEP = /^(RP|UE|KC|KK|KPC|KPK|KPA|KP|KSH|TK|SN|NSA|WSA|TSUE|ETPC|ONZ|BGB|ABGB|II|III|IV|VI|VII|VIII|IX|XI|XII|XIX|XX|XXI)$/
const cap = s => s && s[0].toUpperCase() + s.slice(1)
const calm = s => (s.length > 5 && s === s.toUpperCase() && /\p{L}{4}/u.test(s) ? cap(s.split(' ').map(w => (KEEP.test(w.replace(/[^\p{L}]/gu, '')) ? w : w.toLowerCase())).join(' ')) : s)
const cut = (s, n = 60) => { if (s.length <= n) return s; const x = s.slice(0, n + 1); return x.slice(0, Math.max(x.lastIndexOf(' '), 20)).replace(/[\s,;:–-]+$/, '') }
const FIXED = /\s*\(poprawiona(?: \d+)?\)/gi
export const base = s => s.replace(FIXED, '').trim()

export function clean(s) {
  let t = s.replace(/\.(docx?|pdf|md|txt)$/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim()
  const fixed = new RegExp(FIXED.source, 'i').test(t)
  t = base(t).replace(/(\s+[-–]?\s*(\(\d{1,2}\)|kopia|copy|final|ostateczn[ae]|v\d+))+$/i, '')
    .replace(/^(moje|moja|mój|moj)\s+(?=\S)/i, '').replace(/^(notatki|notatka)\s*[-–:]\s*(?=\S)/i, '')
    .replace(/(^|\s)pr?\.\s*(?=konst|karn|cyw|rzym|admin|prac|handl|gosp|finans|międz|ue|rodz|spadk|rzecz)/i, '$1prawo ')
    .replace(/\s*\((wykład|wykłady|ćwiczenia|konwersatorium|seminarium|repetytorium)\)$/i, (_m, x) => ' – ' + x.toLowerCase())
  t = cut(cap(calm(t.trim())))
  return t && fixed ? t + ' (poprawiona)' : t
}
export function topic(doc) {
  const c = doc?.content || [], h = c.filter(x => x.type === 'heading').sort((a, b) => a.attrs.level - b.attrs.level)
  const t = [...h, ...c].map(x => plain(x).split('\n')[0].trim()).find(x => x.replace(/[^\p{L}]/gu, '').length >= 3)
  return t ? cut(cap(calm(t.replace(/\s+/g, ' ').replace(/[:.;,]+$/, '')))) : ''
}
export function unique(name, taken) {
  if (!taken.includes(name)) return name
  const f = /\(poprawiona\)$/.test(name)
  for (let i = 2; ; i++) { const x = f ? name.replace(/\)$/, ` ${i})`) : `${name} (${i})`; if (!taken.includes(x)) return x }
}
export const isGeneric = s => GENERIC.test(base(s || '').trim())
export const smartName = (src, doc, taken = []) => unique((isGeneric(src) ? topic(doc) : clean(src)) || NEW, taken)
export const isEmpty = doc => !(doc?.content || []).some(x => x.type !== 'paragraph' || plain(x).trim() || (x.content || []).some(y => y.type !== 'text' && y.type !== 'hardBreak'))

const MODE = { wszystko: '', powtorka: ' (powtórki)', slabe: ' (słabe punkty)' }
export function quizName(q, notes) {
  if (q.name) return q.name
  const n = q.nids.map(id => notes.find(x => x.id === id)).filter(Boolean), subj = [...new Set(n.map(x => x.subject))]
  const b = n.length === 1 ? n[0].title : n.length === 2 ? n.map(x => cut(base(x.title), 34)).join(' + ') : `${subj.length === 1 && subj[0] ? subj[0] : 'Miks'}, notatki: ${n.length}`
  return b + (MODE[q.mode] || '')
}
