// Książki: odczyt stron, wyszukiwanie fraz i zamiana wybranych stron na materiał do notatki
import { T, txt, plain, sentences, slice, trim, short } from './inline.js'

const BOLD = { type: 'bold' }
export async function readPdf(lib, data, progress = () => {}) {
  const pdf = await lib.getDocument({ data, verbosity: 0, isEvalSupported: false }).promise, raw = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const pg = await pdf.getPage(n), c = await pg.getTextContent()
    try { await pg.getOperatorList() } catch { /* bez nazw krojów też się uda */ }
    const bold = {}
    for (const f of Object.keys(c.styles)) { try { bold[f] = /bold|black|heavy|-bd/i.test(pg.commonObjs.get(f)?.name || '') } catch { bold[f] = false } }
    const lines = []
    for (const it of c.items) {
      if (!it.str) continue
      const x = it.transform[4], y = it.transform[5], h = it.height || Math.abs(it.transform[3])
      let l = lines.at(-1)
      if (!l || Math.abs(l.y - y) > Math.max(3, h * 0.45)) { if (!it.str.trim()) continue; l = { x, y, h, end: x, seg: [] }; lines.push(l) }
      const gap = x - l.end, last = l.seg.at(-1), pad = gap > h * 0.18 && last && !/\s$/.test(last[0]) && !/^\s/.test(it.str) ? ' ' : ''
      if (last && last[1] === !!bold[it.fontName]) last[0] += pad + it.str; else l.seg.push([pad + it.str, !!bold[it.fontName]])
      l.end = Math.max(l.end, x + it.width); if (it.str.trim()) l.h = Math.max(l.h, h)
    }
    raw.push(lines.map(l => ({ ...l, t: l.seg.map(s => s[0]).join('').trim() })).filter(l => l.t)); pg.cleanup(); progress(n, pdf.numPages)
    if (n % 4 === 0) await new Promise(r => setTimeout(r))
  }
  const info = await pdf.getMetadata().catch(() => null)
  // żywa pagina i numery stron powtarzają się w tym samym miejscu
  const key = l => Math.round(l.y / 4) + '|' + l.t.replace(/\d+/g, '#'), seen = {}
  raw.forEach(p => new Set(p.map(key)).forEach(k => (seen[k] = (seen[k] || 0) + 1)))
  const min = Math.max(3, raw.length * 0.2), sizes = {}
  const pages = raw.map(p => p.filter((l, i) => !(seen[key(l)] >= min || ((i === 0 || i === p.length - 1) && /^[-–\s]*\d{1,4}[-–\s]*$/.test(l.t)))))
  pages.flat().forEach(l => { const s = Math.round(l.h * 2) / 2; sizes[s] = (sizes[s] || 0) + l.t.length })
  const body = +(Object.entries(sizes).sort((a, b) => b[1] - a[1])[0]?.[0] || 11)
  return { title: info?.info?.Title?.trim() || '', pages: pages.map((p, i) => ({ n: i + 1, nodes: paragraphs(p, body) })) }
}
function paragraphs(lines, body) {
  if (!lines.length) return []
  const xs = {}; lines.forEach(l => { const k = Math.round(l.x / 3) * 3; xs[k] = (xs[k] || 0) + 1 })
  const left = Math.min(...Object.entries(xs).filter(e => e[1] >= Math.max(2, lines.length * 0.12)).map(e => +e[0]), Infinity)
  const right = Math.max(...lines.map(l => l.end)), out = []
  let cur = null, prev = null
  for (const l of lines) {
    const big = l.h > body * 1.18, allB = l.seg.every(s => s[1] || !s[0].trim())
    const mid = l.x > left + 30 && l.end < right - 30 && Math.abs(l.x - left - (right - l.end)) < 26 && l.t.length < 100 && /^[\p{Lu}\d]/u.test(l.t) && !/[,;]$/.test(l.t)
    const indent = !mid && l.x > left + 7 && l.x < left + 60, gap = prev ? prev.y - l.y : 0
    const fresh = !cur || mid || cur.mid || big !== cur.big || allB !== cur.allB || gap > prev.h * 2.1 || gap < 0 || (indent && !cur.ind) || (indent && prev.x > left + 7 && /[.;:,]$/.test(prev.t)) || (prev.end < right - 70 && /[.;:!?]$/.test(prev.t)) || /^(?:Art\.\s*\d|§\s*\d|\d+[a-z]?[).]\s|[a-z]\)\s|[•–-]\s)/.test(l.t)
    if (fresh) { cur = { big, allB, mid, ind: indent, seg: [] }; out.push(cur) }
    const last = cur.seg.at(-1)
    l.seg.forEach(([s, b], i) => {
      if (i === 0) { s = s.trimStart(); if (last) { if (/[\p{L}]-$/u.test(last[0]) && /^\p{Ll}/u.test(s)) last[0] = last[0].slice(0, -1); else if (!/\s$/.test(last[0])) s = ' ' + s } }
      const q = cur.seg.at(-1); if (q && q[1] === b) q[0] += s; else cur.seg.push([s, b])
    }); prev = l
  }
  return out.map(p => {
    const c = p.seg.map(([s, b]) => ({ type: 'text', text: s.replace(/\s+/g, ' '), ...(b ? { marks: [BOLD] } : {}) })).filter(s => s.text), t = txt(c)
    return (p.big || p.mid) && t.length < 160 ? { type: 'heading', attrs: { level: 2 }, content: c.map(({ marks, ...r }) => r) } : { type: 'paragraph', content: c }
  }).filter(n => txt(n.content).trim())
}
export function splitPages(nodes, size = 2400) {
  const pages = [], real = nodes.some(n => n.type === '_strona')
  let cur = [], len = 0
  const cut = () => { if (cur.length) pages.push({ n: pages.length + 1, nodes: cur }); cur = []; len = 0 }
  for (const n of nodes) { if (n.type === '_strona') { cut(); continue } const l = plain(n).length; if (!real && len && len + l > size) cut(); cur.push(n); len += l }
  cut(); return { pages, real }
}

// ---------- wyszukiwanie ----------
const FOLD = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' }
export function foldMap(s) {
  let out = ''; const map = []
  for (let i = 0; i < s.length; i++) { let c = s[i].toLowerCase(); c = FOLD[c] || c; if (/[\p{L}\d]/u.test(c)) { out += c[0]; map.push(i) } else if (out && !out.endsWith(' ')) { out += ' '; map.push(i) } }
  return { out, map }
}
export function ranges(s, phrases) {
  const { out, map } = foldMap(s), r = []
  for (const p of phrases) { const f = foldMap(p).out.trim(); if (f.length < 2) continue; let i = -1; while ((i = out.indexOf(f, i + 1)) >= 0) if (i === 0 || out[i - 1] === ' ') r.push([map[i], map[i + f.length - 1] + 1]) }
  return r.sort((a, b) => a[0] - b[0]).filter((x, i, a) => !i || x[0] >= a[i - 1][1])
}
export const indexBook = b => b.pages.map(p => { const t = p.nodes.map(plain).join(' ').replace(/\s+/g, ' '); return { n: p.n, t, f: ' ' + foldMap(t).out } })
export function search(idx, q) {
  const f = foldMap(q).out.trim(); if (f.length < 2) return { hits: [], loose: false, words: [] }
  const snip = (t, words) => { const r = ranges(t, words)[0] || [0, 0], a = Math.max(0, r[0] - 60); return (a ? '…' : '') + t.slice(a, r[1] + 90) + '…' }
  let hits = idx.filter(p => p.f.includes(' ' + f)).map(p => ({ n: p.n, s: snip(p.t, [q]), k: p.f.split(' ' + f).length - 1 }))
  if (hits.length) return { hits, loose: false, words: [q] }
  // odmiana wyrazów: „zasadę równości” znajdzie „zasada równości”
  const stems = f.split(' ').filter(w => w.length > 2).map(w => (w.length > 5 ? w.slice(0, -2) : w.length > 3 ? w.slice(0, -1) : w))
  if (!stems.length) return { hits: [], loose: false, words: [] }
  hits = idx.filter(p => stems.every(w => p.f.includes(' ' + w))).map(p => ({ n: p.n, s: snip(p.t, [stems.reduce((a, b) => (b.length > a.length ? b : a))]), k: 1 }))
  return { hits, loose: true, words: stems }
}

// ---------- strony → materiał do notatki ----------
const TERM = /^((?!(?:To|Jest|Tym|Ten|Ta|Te|Nie|W|We|Na|Z|Ze|Do|Od|O|Po|Za|Jego|Jej|Ich|Są|Co|Kto|Jeżeli|Jeśli|Gdy|Taki|Taka|Takie|Istotą|Zadaniem|Celem|Przykładem|Należy|Można|Przez|Pod)\s)[A-ZĄĆĘŁŃÓŚŹŻ][^,.;:()]{2,58}?)\s+(?:to|jest to|są to|oznaczają?|polegają? na|nazywa się|definiuje się jako|rozumie się jako)\s/
const TERM2 = /^(?:Przez|Pod pojęciem|Pojęcie|Pojęciem|Termin)\s+(.{3,60}?)\s+(?:rozumie się|należy rozumieć|rozumiemy|oznacza|określa się)\s/
const para = c => ({ type: 'paragraph', content: c })
const KEY = /\b(zasad\w*|obowiąz\w*|kompetencj\w*|funkcj\w*|wyróżni\w*|podstaw\w*|należy|musi|nie może|wyłącznie|najważniejsz\w*|charakteryzuj\w*|skutk\w*|wymaga\w*|przysługuj\w*)\b/i

export function pagesToDoc(book, pages, { mode = 'calosc', title } = {}) {
  const flat = []
  // strona zaczyna się w środku artykułu: odszukaj jego numer na wcześniejszych stronach
  const first = pages[0].nodes[0], prevArt = first && /^\s*(\d+[a-z]?[.)]|[a-z]\))\s/.test(plain(first)) && book.pages.filter(p => p.n < pages[0].n && p.n >= pages[0].n - 4).flatMap(p => p.nodes).map(n => plain(n).match(/^\s*(Art\.\s*\d+[a-z]*)\./)?.[1]).filter(Boolean).at(-1)
  for (const p of pages) for (const n of p.nodes) {
    const last = flat.at(-1), t = plain(n).trim()
    if (last?.type === 'paragraph' && n.type === 'paragraph' && !/[.;:!?”")]\s*$/.test(plain(last)) && /^[\p{Ll}(,]/u.test(t)) last.content = [...(last.content || []), T(' '), ...(n.content || [])]
    else flat.push({ ...n, ...(n.content ? { content: [...n.content] } : {}) })
  }
  const out = [], text = flat.map(plain).join(' ')
  const freq = {}; for (const w of foldMap(text).out.split(' ')) if (w.length > 5) { const k = w.slice(0, 7); freq[k] = (freq[k] || 0) + 1 }
  const score = s => { const w = foldMap(s).out.split(' ').filter(x => x.length > 5); return (w.reduce((a, x) => a + Math.min(6, freq[x.slice(0, 7)] || 0), 0) / Math.max(6, w.length)) + (KEY.test(s) ? 1.6 : 0) + (/\bart\.|\d/.test(s) ? 1.2 : 0) + (TERM.test(s) || TERM2.test(s) ? 3 : 0) + (/wyjąt|chyba że|jednak/.test(s) ? 1 : 0) }
  let art = null
  if (prevArt) { art = { type: 'ramka', attrs: { kind: 'art', title: prevArt + ' (ciąg dalszy)', auto: false }, content: [] }; out.push(art) }
  for (const n of flat) {
    if (n.type !== 'paragraph') { art = null; const pr = out.at(-1); if (n.type === 'heading' && pr?.type === 'heading' && /^Rozdział\s+\S+$/.test(plain(pr).trim())) { pr.content = [T(`${plain(pr).trim()}. ${plain(n).trim()}`)]; continue } out.push(n.type === 'heading' ? { ...n, attrs: { level: Math.max(2, n.attrs.level) } } : n); continue }
    const c = trim((n.content || []).filter(x => x.type === 'text' || x.type === 'hardBreak').map(x => (x.type === 'hardBreak' ? T(' ') : x))), t = txt(c)
    if (!t) continue
    const m = t.match(/^\s*(Art\.\s*\d+[a-z]*)\.?\s*/)
    if (m && m[0].length <= 16) {
      art = { type: 'ramka', attrs: { kind: 'art', title: m[1], auto: false }, content: [] }; out.push(art)
      const rest = trim(slice(c, m[0].length)); if (rest.length) art.content.push(para(rest)); continue
    }
    if (art) {
      const e = t.match(/^(\d+[a-z]?|[a-z])\)\s*/)
      if (e) { const l = art.content.at(-1), li = { type: 'listItem', content: [para(trim(slice(c, e[0].length)))] }; if (l?.type === 'orderedList') l.content.push(li); else art.content.push({ type: 'orderedList', content: [li] }); continue }
      if (/^\d+[a-z]?\.\s/.test(t) || !art.content.length) { art.content.push(para(c)); continue }
      art = null
    }
    if (t.length < 120 && c.every(x => (x.marks || []).some(k => k.type === 'bold') || !x.text.trim()) && !/[.,;]$/.test(t)) { out.push({ type: 'heading', attrs: { level: 3 }, content: [T(t)] }); continue }
    // wyliczenia zapisane ciągiem: 1) …, 2) …, 3) …
    const marks = [...t.matchAll(/(?:^|[\s:;,(])(\d{1,2}|[a-h])\)\s+/g)], seq = marks.length >= 3 && marks.every((x, i) => (/\d/.test(x[1]) ? +x[1] === i + 1 : x[1].charCodeAt(0) === 97 + i))
    if (seq) {
      const at = marks.map(x => [x.index, x.index + x[0].length]), lead = trim(slice(c, 0, at[0][0] + 1))
      if (txt(lead).replace(/[\d)]/g, '').trim()) out.push(para(lead))
      out.push({ type: 'orderedList', content: at.map((x, i) => ({ type: 'listItem', content: [para(trim(slice(c, x[1], at[i + 1]?.[0] ?? Infinity)))] })) }); continue
    }
    let ss = sentences(t)
    if (mode === 'skrot' && ss.length > 2) { const r = ss.map(x => [x, score(t.slice(...x))]), k = Math.max(1, Math.round(ss.length * 0.42)), top = [...r].sort((a, b) => b[1] - a[1]).slice(0, k); ss = r.filter(x => top.includes(x)).map(x => x[0]) }
    let buf = []
    const push = () => { if (buf.length) out.push(para(buf)); buf = [] }
    for (const x of ss) {
      const s = t.slice(...x), d = s.match(TERM2) || s.match(TERM), piece = trim(slice(c, ...x))
      if (d && d[1].split(' ').length <= 6 && s.length < 420) { push(); const w = d[1].replace(/^(pojęciem|pojęcie|termin)\s+/i, ''); out.push({ type: 'ramka', attrs: { kind: 'def', title: w[0].toUpperCase() + w.slice(1), auto: false }, content: [para(piece)] }) }
      else buf.push(...(buf.length ? [T(' ')] : []), ...piece)
    }
    push()
  }
  const a = pages[0].n, b = pages.at(-1).n, src = `Źródło: ${book.title}${book.author ? `, ${book.author}` : ''}, s. ${a === b ? a : `${a}–${b}`}`
  // przepisy jednego działu jako mapa: numer i początek treści
  for (let i = 0; i < out.length; i++) if (out[i].type === 'heading') {
    const run = []; for (let j = i + 1; out[j]?.type === 'ramka' && out[j].attrs.kind === 'art'; j++) run.push(out[j])
    if (run.length >= 3) out.splice(++i, 0, { type: 'mapa', attrs: { kind: 'mapa', title: '', auto: false, text: [plain(out[i - 1]).trim(), ...run.slice(0, 9).flatMap(r => ['  ' + r.attrs.title, '    ' + short(r.content.map(plain).join(' ').replace(/^\s*1\.\s*/, ''), 75)])].join('\n') } })
  }
  out.forEach(n => { if (n.type === 'ramka' && !n.content.length) n.content.push({ type: 'paragraph' }) })
  return { type: 'doc', content: [{ type: 'heading', attrs: { level: 1 }, content: [T(title || `${book.title}, s. ${a === b ? a : `${a}–${b}`}`)] }, { type: 'paragraph', content: [T(src, 'italic')] }, ...out] }
}
