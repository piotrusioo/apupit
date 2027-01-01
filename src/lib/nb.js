// Prosty zapis tekstowy notatki (Markdown + ramki, mapy, wykresy). Tym formatem rozmawiamy z AI i zapisujemy pliki .md
import { T, zak, txt } from './inline.js'
const KINDS = ['def', 'art', 'wyj', 'kazus', 'pig']
const CH = ['slupki', 'kolo', 'linia'], MAPS = ['mapa', 'os', 'schemat', 'drzewko']

export function inlineIn(s) {
  const out = []
  const go = (s, marks) => {
    const re = /\*\*(.+?)\*\*|\{(def|art|licz|wyj):([^{}]+)\}|<u>(.+?)<\/u>|~~(.+?)~~|(?<![*\w])\*([^*\n]+?)\*(?![*\w])/g
    let i = 0, m
    while ((m = re.exec(s))) {
      if (m.index > i) out.push(T(s.slice(i, m.index), ...marks))
      if (m[1]) go(m[1], [...marks, 'bold']); else if (m[2]) go(m[3], [...marks, zak(m[2])]); else if (m[4]) go(m[4], [...marks, 'underline']); else if (m[5]) go(m[5], [...marks, 'strike']); else go(m[6], [...marks, 'italic'])
      i = m.index + m[0].length
    }
    if (i < s.length) out.push(T(s.slice(i), ...marks))
  }
  go(s, []); return out.filter(n => n.text)
}
const P = s => { const c = inlineIn(s.trim()); return { type: 'paragraph', ...(c.length ? { content: c } : {}) } }

export function fromNB(src, images = []) {
  const L = src.replace(/\r/g, '').replace(/^```\w*\n|\n```\s*$/g, '').split('\n')
  let i = 0
  const used = new Set()
  const block = stop => {
    const out = []
    while (i < L.length) {
      const l = L[i], t = l.trim()
      if (stop && t === ':::') { i++; break }
      if (!t) { i++; continue }
      let m
      if ((m = t.match(/^:::\s*(\w+)\s*(.*)$/))) {
        i++
        const [, k, title] = m
        if (KINDS.includes(k)) { const c = block(true); out.push({ type: 'ramka', attrs: { kind: k, title: title || { pig: 'W pigułce', wyj: 'Uwaga', kazus: 'Kazus' }[k] || '', auto: k === 'pig' }, content: c.length ? c : [{ type: 'paragraph' }] }); continue }
        const body = []; while (i < L.length && L[i].trim() !== ':::') body.push(L[i++]); i++
        if (k === 'wykres') {
          const [kind, ...r] = title.split(/\s+/)
          const ok = CH.includes(kind)
          const rows = body.map(b => b.split(/[;|]/)).filter(b => b.length >= 2 && isFinite(parseFloat(b[1].replace(',', '.')))).map(b => [b[0].trim(), parseFloat(b[1].replace(',', '.'))])
          if (rows.length) out.push({ type: 'wykres', attrs: { kind: ok ? kind : 'slupki', title: (ok ? r.join(' ') : title), unit: '', rows, auto: false } })
        } else if (MAPS.includes(k)) { const x = body.filter(b => b.trim()); if (x.length) out.push({ type: 'mapa', attrs: { kind: k, title, text: x.join('\n'), auto: false } }) } else body.forEach(b => b.trim() && out.push(P(b)))
        continue
      }
      if ((m = t.match(/^(#{1,6})\s+(.*)$/))) { const c = inlineIn(m[2].replace(/\*\*/g, '')); i++; if (c.length) out.push({ type: 'heading', attrs: { level: Math.min(3, m[1].length) }, content: c }); continue }
      if (/^(-{3,}|\*{3,})$/.test(t)) { out.push({ type: 'horizontalRule' }); i++; continue }
      if ((m = t.match(/^\[\[obraz:(\d+)\]\]$/))) { if (images[m[1]]) { out.push(images[m[1]]); used.add(+m[1]) } i++; continue }
      if (t.startsWith('|')) {
        const rows = []
        while (i < L.length && L[i].trim().startsWith('|')) { const r = L[i++].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()); if (!r.every(c => /^:?-+:?$/.test(c))) rows.push(r) }
        const w = Math.max(...rows.map(r => r.length))
        out.push({ type: 'table', content: rows.map((r, ri) => ({ type: 'tableRow', content: Array.from({ length: w }, (_, c) => ({ type: ri ? 'tableCell' : 'tableHeader', attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: (r[c] || '').split(/<br\s*\/?>/).map(P) })) })) })
        continue
      }
      if (/^>\s?/.test(t)) { const c = []; while (i < L.length && /^\s*>/.test(L[i])) c.push(P(L[i++].replace(/^\s*>\s?/, ''))); out.push({ type: 'blockquote', content: c }); continue }
      if (/^\s*([-*•]|\d+[.)])\s+/.test(l)) { out.push(...lists(l.match(/^\s*/)[0].length)); continue }
      out.push(P(t)); i++
    }
    return out
  }
  const lists = ind => {
    const res = []
    while (i < L.length) {
      const m = L[i].match(/^(\s*)([-*•]|\d+[.)])\s+(\[[ xX]\]\s+)?(.*)$/)
      if (!m || m[1].length < ind) break
      if (m[1].length > ind) { const li = res.at(-1)?.content.at(-1); const sub = lists(m[1].length); if (li) li.content.push(...sub); else res.push(...sub); continue }
      const type = m[3] ? 'taskList' : /\d/.test(m[2]) ? 'orderedList' : 'bulletList'
      if (res.at(-1)?.type !== type) res.push({ type, content: [] })
      res.at(-1).content.push({ type: m[3] ? 'taskItem' : 'listItem', ...(m[3] ? { attrs: { checked: /x/i.test(m[3]) } } : {}), content: [P(m[4])] })
      i++
    }
    return res
  }
  const content = block(false)
  images.forEach((im, k) => { if (!used.has(k)) content.push(im) })
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}

export function toNB(doc) {
  const images = []
  const inl = c => (c || []).map(n => {
    if (n.type === 'hardBreak') return ' '
    if (n.type !== 'text') return ''
    let s = n.text; const a = s.match(/^\s*/)[0], z = s.trim() ? s.match(/\s*$/)[0] : ''; s = s.trim(); if (!s) return a
    for (const m of n.marks || []) s = m.type === 'bold' ? `**${s}**` : m.type === 'italic' ? `*${s}*` : m.type === 'underline' ? `<u>${s}</u>` : m.type === 'strike' ? `~~${s}~~` : m.type === 'zak' ? `{${m.attrs.kind}:${s}}` : s
    return a + s + z
  }).join('')
  const list = (n, pad) => n.content.map((li, i) => {
    const mark = n.type === 'orderedList' ? `${i + 1}. ` : n.type === 'taskList' ? `- [${li.attrs?.checked ? 'x' : ' '}] ` : '- '
    return (li.content || []).map((c, k) => (/List$/.test(c.type) ? list(c, pad + '  ') : k === 0 ? pad + mark + inl(c.content) : blk(c).split('\n').map(x => pad + '  ' + x).join('\n'))).join('\n')
  }).join('\n')
  const blk = n => {
    if (n.type === 'heading') return '#'.repeat(n.attrs.level) + ' ' + inl(n.content)
    if (n.type === 'paragraph') return inl(n.content)
    if (/List$/.test(n.type)) return list(n, '')
    if (n.type === 'horizontalRule') return '---'
    if (n.type === 'blockquote') return n.content.map(c => '> ' + inl(c.content)).join('\n')
    if (n.type === 'ramka') return `:::${n.attrs.kind} ${n.attrs.title || ''}\n${n.content.map(blk).join('\n')}\n:::`
    if (n.type === 'wykres') return `:::wykres ${n.attrs.kind} ${n.attrs.title || ''}\n${n.attrs.rows.map(r => r.join('; ')).join('\n')}\n:::`
    if (n.type === 'mapa') return `:::${n.attrs.kind} ${n.attrs.title || ''}\n${n.attrs.text}\n:::`
    if (n.type === 'image') { images.push(n); return `[[obraz:${images.length - 1}]]` }
    if (n.type === 'table') return n.content.map((r, i) => '| ' + r.content.map(c => c.content.map(p => inl(p.content)).join('<br>').replace(/\|/g, '/')).join(' | ') + ' |' + (i ? '' : '\n|' + r.content.map(() => '---').join('|') + '|')).join('\n')
    return (n.content || []).map(blk).join('\n')
  }
  return { text: (doc.content || []).map(blk).join('\n\n'), images }
}
