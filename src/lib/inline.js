// Narzędzia do pracy na tekście z formatowaniem (węzły inline TipTapa)
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const T = (text, ...marks) => ({ type: 'text', text, ...(marks.length ? { marks: marks.map(m => (typeof m === 'string' ? { type: m } : m)) } : {}) })
export const zak = kind => ({ type: 'zak', attrs: { kind } })

const BLOCKS = new Set(['paragraph', 'heading', 'listItem', 'taskItem', 'tableRow', 'tableCell', 'tableHeader', 'blockquote', 'codeBlock', 'ramka'])
export function plain(n) {
  if (!n) return ''
  if (n.type === 'text') return n.text
  if (n.type === 'hardBreak') return '\n'
  const inner = (n.content || []).map(plain).join('')
  return BLOCKS.has(n.type) ? inner + '\n' : inner
}
export const txt = inl => (inl || []).map(n => (n.type === 'text' ? n.text : n.type === 'hardBreak' ? '\n' : '')).join('')
export const has = (n, type) => (n.marks || []).some(m => m.type === type)

export function slice(inl, a, b = Infinity) {
  const out = []
  let i = 0
  for (const n of inl) {
    const s = n.type === 'text' ? n.text : '\n'
    const from = Math.max(a - i, 0), to = Math.min(b - i, s.length)
    if (to > from) out.push(n.type === 'text' ? { ...n, text: s.slice(from, to) } : n)
    i += s.length
  }
  return out
}
export function trim(inl) {
  const t = txt(inl)
  return slice(inl, t.length - t.trimStart().length, t.trimEnd().length)
}
export function splitBreaks(inl) {
  const t = txt(inl), out = []
  let a = 0
  for (let i = 0; i <= t.length; i++) if (i === t.length || t[i] === '\n') { const s = trim(slice(inl, a, i)); if (s.length) out.push(s); a = i + 1 }
  return out
}
// Dodaje znacznik do wskazanych przedziałów; nie nakłada dwóch zakreślaczy na siebie
export function markRanges(inl, ranges, mark) {
  let out = inl
  for (const [a, b] of ranges) {
    const mid = slice(out, a, b)
    if (mid.some(n => has(n, mark.type))) continue
    out = [...slice(out, 0, a), ...mid.map(n => (n.type === 'text' ? { ...n, marks: [...(n.marks || []), mark] } : n)), ...slice(out, b)]
  }
  return out
}
export const dropMarks = (inl, test) => inl.map(n => {
  if (!n.marks) return n
  const marks = n.marks.filter(m => !test(m))
  const { marks: _, ...rest } = n
  return marks.length ? { ...rest, marks } : rest
})
export const boldShare = inl => {
  let b = 0, all = 0
  for (const n of inl) if (n.type === 'text') { const l = n.text.replace(/\s/g, '').length; all += l; if (has(n, 'bold')) b += l }
  return all ? b / all : 0
}
export const colored = inl => inl.some(n => (n.marks || []).some(m => m.type === 'textStyle' && m.attrs?.color && !/^#?(000000|auto)$/i.test(m.attrs.color)))

const ABBR = /(?:^|[\s(„"])(?:np|tzw|art|ust|pkt|poz|nr|r|w|m\.in|itd|itp|tj|prof|dr|hab|mgr|al|ul|św|ok|tys|mln|mld|zł|k\.c|k\.k|k\.p\.k|k\.p\.c|k\.r\.o|k\.p\.a|k\.w|k\.s\.h|k\.z|por|zob|wyr|sygn|lit|cz|t|s|str|red|wyd|ww|w\/w|Dz|U|Art|Ust|Prof|[A-ZŁŚŻ])\.$/
export function sentences(t) {
  const cuts = []
  let start = 0
  const re = /[.!?;]["”)]?\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ0-9„"(])/g
  let m
  while ((m = re.exec(t))) {
    const end = m.index + m[0].trimEnd().length
    if (m[0][0] === '.' && ABBR.test(t.slice(start, m.index + 1))) continue
    if (m[0][0] === ';') continue
    cuts.push([start, end]); start = m.index + m[0].length
  }
  if (start < t.length) cuts.push([start, t.length])
  return cuts
}
export const short = (s, n = 160) => { s = s.replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n * 0.6)).replace(/[,;:–-]+$/, '') + '…' }
