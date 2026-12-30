// Sprowadza dowolną notatkę (także wklejoną z Worda) do prostych bloków: nagłówek, akapit, lista, surowy węzeł
import { txt, trim, slice, splitBreaks, boldShare, colored, has } from './inline.js'

export const ART = /^\s*((?:Art|art)\.?\s*\d+[a-z]*(?:\s*\(\d+\))?(?:\.?\s*(?:u\.|ust\.?|§|pkt\.?)\s*\d+[a-z]?\.?)*(?:\s*(?:[Kk]\.\s?[a-z]\.(?:\s?[a-z]\.)?|Konstytucji(?: RP)?|KSH|KPA|KPC|KPK|KK|KC))?)\s*(?:\([^)]{0,40}\))?\s*[.:–-]*\s*/
const HEADISH = 110

export function headingLevel(inl, first) {
  const t = txt(inl).trim()
  if (!t || t.length > HEADISH || ART.test(t)) return 0
  if (boldShare(inl) < 0.9) return 0
  if (/[.;,]$/.test(t) && !/\b(r|cz)\.$/.test(t)) return 0
  if (/[–-]$/.test(t)) return 0
  if (first) return 1
  return colored(inl) || (t.length > 5 && t === t.toUpperCase()) ? 2 : 3
}

export function toBlocks(doc) {
  const out = []
  const nodes = doc?.content || []
  const inlOf = n => (n.content || []).filter(c => c.type === 'text' || c.type === 'hardBreak')
  const list = n => {
    const items = []
    for (const li of n.content || []) {
      const kids = [], paras = []
      for (const c of li.content || []) {
        if (c.type === 'paragraph' && !kids.length) paras.push(...splitBreaks(inlOf(c)))
        else if (/List$/.test(c.type)) kids.push(list(c))
        else kids.push(...toBlocks({ content: [c] }))
      }
      if (!paras.length && !kids.length) continue
      items.push({ inl: paras[0] || [], kids: [...paras.slice(1).map(inl => ({ t: 'p', inl })), ...kids], checked: li.attrs?.checked })
    }
    return { t: 'list', kind: n.type, items }
  }
  for (const n of nodes) {
    if (n.type === 'paragraph') {
      if ((n.content || []).some(c => c.type !== 'text' && c.type !== 'hardBreak')) { out.push({ t: 'raw', node: n }); continue }
      for (const inl of splitBreaks(inlOf(n))) {
        const lvl = headingLevel(inl, !out.length)
        out.push(lvl ? { t: 'h', lvl, inl } : { t: 'p', inl })
      }
    } else if (n.type === 'heading') {
      const inl = trim(inlOf(n)); if (inl.length) out.push({ t: 'h', lvl: n.attrs?.level || 2, inl })
    } else if (/^(bullet|ordered|task)List$/.test(n.type)) {
      const l = list(n)
      if (!l.items.length) continue
      const one = l.items.length === 1 && l.items[0]
      const lvl = one && n.type !== 'taskList' && headingLevel(one.inl, false)
      if (lvl) { out.push({ t: 'h', lvl, inl: one.inl }); out.push(...one.kids) } else out.push(l)
    } else out.push({ t: 'raw', node: n })
  }
  return out
}

const P = inl => ({ type: 'paragraph', ...(inl.length ? { content: inl } : {}) })
export function fromBlocks(blocks) {
  const one = b => {
    if (b.t === 'h') return { type: 'heading', attrs: { level: Math.min(b.lvl, 3) }, content: b.inl }
    if (b.t === 'p') return P(b.inl)
    if (b.t === 'raw') return b.node
    const task = b.kind === 'taskList'
    return { type: b.kind, content: b.items.map(i => ({ type: task ? 'taskItem' : 'listItem', ...(task ? { attrs: { checked: !!i.checked } } : {}), content: [P(i.inl), ...i.kids.map(one)] })) }
  }
  return { type: 'doc', content: blocks.length ? blocks.map(one) : [{ type: 'paragraph' }] }
}

// „Pojęcie – wyjaśnienie” → { term, body }
export function defOf(inl) {
  const t = txt(inl)
  if (ART.test(t)) return null
  let n = 0
  for (const x of inl) { if (x.type === 'text' && (has(x, 'bold') || (x.marks || []).some(m => m.type === 'zak' && m.attrs.kind === 'def') || !x.text.trim())) n += x.text.length; else break }
  let end = -1, body = -1
  if (n > 1) {
    const head = t.slice(0, n), m1 = head.match(/^(.{2,90}?)\s*(?:\s[–—-]|:)\s*$/) || head.match(/^(.{2,70}?)(?:\s[–—-]\s|:\s)/)
    const m2 = t.slice(n).match(/^\s*(?:\([^)]{0,90}\)\s*)?(?:[–—-]|:)\s*/)
    if (m1) { end = m1[1].length; body = m1[0].length } else if (m2 && head.trim().length <= 90) { end = n + m2[0].replace(/[–—:-]\s*$/, '').trimEnd().length; body = n + m2[0].length }
  }
  if (end < 0) {
    const m = t.match(/^([^–—.:;!?]{3,60}?)\s+[–—]\s+(?=.{12,})/)
    if (m && m[1].split(/\s+/).length <= 6 && !/^(jest|są|to|nie|ale|w|na|jeśli|jeżeli)\b/i.test(m[1])) { end = m[1].length; body = m[0].length }
  }
  if (end < 0) return null
  const term = trim(slice(inl, 0, end)), bd = trim(slice(inl, body))
  if (!term.length || txt(bd).length < 12 || /^(Zalety|Wady|Uwaga|Np)\b/i.test(txt(term))) return null
  return { term, body: bd }
}
export const cleanHead = s => s.replace(/\s+/g, ' ').replace(/[\s:–-]+$/, '').replace(/^\d+[.)]\s*/, '').trim()
export function itemLabel(it) {
  const d = defOf(it.inl)
  const s = cleanHead(txt(d ? d.term : it.inl)).replace(/[,;.]+$/, '')
  return s.replace(/^[^\p{L}\p{N}„"]+/u, '')
}
