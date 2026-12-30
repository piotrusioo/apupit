// Import .docx z zachowaniem pogrubień, kolorów, list, tabel i obrazków
import JSZip from 'jszip'
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const kid = (e, n) => (e ? [...e.children].find(c => c.localName === n) : null)
const val = e => (e ? e.getAttributeNS(W, 'val') ?? e.getAttribute('w:val') : null)
const on = e => !!e && !/^(0|false|none)$/.test(val(e) || '1')
const HL = { yellow: 'def', green: 'licz', cyan: 'art', blue: 'art', magenta: 'wyj', red: 'wyj' }

export async function importDocx(buf, { pages = false } = {}) {
  const zip = await JSZip.loadAsync(buf)
  const xml = async p => { const f = zip.file(p); return f ? new DOMParser().parseFromString(await f.async('string'), 'application/xml') : null }
  const doc = await xml('word/document.xml')
  if (!doc) throw new Error('To nie jest plik Worda (.docx).')
  const rels = {}
  for (const r of (await xml('word/_rels/document.xml.rels'))?.documentElement.children || []) rels[r.getAttribute('Id')] = r.getAttribute('Target')
  const media = {}
  for (const [id, t] of Object.entries(rels)) {
    const ext = (t.split('.').pop() || '').toLowerCase()
    const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' }[ext]
    const f = mime && zip.file('word/' + t.replace(/^\/?(word\/)?/, ''))
    if (f) media[id] = `data:${mime};base64,${await f.async('base64')}`
  }
  const num = await xml('word/numbering.xml'), abs = {}, nums = {}
  if (num) for (const e of num.documentElement.children) {
    if (e.localName === 'abstractNum') abs[e.getAttributeNS(W, 'abstractNumId')] = Object.fromEntries([...e.children].filter(c => c.localName === 'lvl').map(l => [l.getAttributeNS(W, 'ilvl'), val(kid(l, 'numFmt'))]))
    if (e.localName === 'num') nums[e.getAttributeNS(W, 'numId')] = val(kid(e, 'abstractNumId'))
  }
  const styles = {}
  for (const s of (await xml('word/styles.xml'))?.getElementsByTagNameNS(W, 'style') || []) {
    const nm = (val(kid(s, 'name')) || '').toLowerCase(), h = nm.match(/^(?:heading|nagłówek) (\d)/)
    styles[s.getAttributeNS(W, 'styleId')] = { h: h ? +h[1] : nm === 'title' || nm === 'tytuł' ? 1 : 0, b: on(kid(kid(s, 'rPr'), 'b')) }
  }
  const runs = p => {
    const out = [], imgs = []
    const run = r => {
      const pr = kid(r, 'rPr'), marks = []
      if (on(kid(pr, 'b'))) marks.push({ type: 'bold' })
      if (on(kid(pr, 'i'))) marks.push({ type: 'italic' })
      if (on(kid(pr, 'u'))) marks.push({ type: 'underline' })
      if (on(kid(pr, 'strike'))) marks.push({ type: 'strike' })
      const hl = HL[val(kid(pr, 'highlight'))]; if (hl) marks.push({ type: 'zak', attrs: { kind: hl } })
      const c = val(kid(pr, 'color')); if (/^[0-9a-f]{6}$/i.test(c || '') && !/^(000000|ffffff)$/i.test(c)) marks.push({ type: 'textStyle', attrs: { color: '#' + c.toLowerCase() } })
      for (const c of r.children) {
        if (c.localName === 't' || c.localName === 'tab' || c.localName === 'noBreakHyphen') {
          const s = c.localName === 't' ? c.textContent : c.localName === 'tab' ? ' ' : '-'
          const last = out.at(-1)
          if (!s) continue
          if (last?.type === 'text' && JSON.stringify(last.marks || []) === JSON.stringify(marks)) last.text += s
          else out.push({ type: 'text', text: s, ...(marks.length ? { marks } : {}) })
        } else if (c.localName === 'br' || c.localName === 'cr') out.push({ type: 'hardBreak' })
        else for (const b of c.getElementsByTagNameNS('*', 'blip')) { const s = media[b.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed')]; if (s) imgs.push({ type: 'image', attrs: { src: s } }) }
      }
    }
    const go = e => { for (const c of e.children) { if (c.localName === 'r') run(c); else if (['hyperlink', 'ins', 'smartTag', 'sdt', 'sdtContent'].includes(c.localName)) go(c) } }
    go(p); return { out, imgs }
  }
  const body = root => {
    const res = []; let stack = []
    for (const e of root.children) {
      if (e.localName === 'sdt') { stack = []; res.push(...body(kid(e, 'sdtContent') || e)); continue }
      if (e.localName === 'tbl') {
        stack = []
        const rows = [...e.children].filter(c => c.localName === 'tr').map(tr => ({ type: 'tableRow', content: [...tr.children].filter(c => c.localName === 'tc').map(tc => ({ type: 'tableCell', attrs: { colspan: +(val(kid(kid(tc, 'tcPr'), 'gridSpan')) || 1), rowspan: 1, colwidth: null }, content: body(tc).length ? body(tc) : [{ type: 'paragraph' }] })) })).filter(r => r.content.length)
        if (rows.length) res.push({ type: 'table', content: rows })
        continue
      }
      if (e.localName !== 'p') continue
      if (pages && root.localName === 'body' && (e.getElementsByTagNameNS(W, 'lastRenderedPageBreak').length || [...e.getElementsByTagNameNS(W, 'br')].some(b => b.getAttributeNS(W, 'type') === 'page'))) { stack = []; res.push({ type: '_strona' }) }
      const pr = kid(e, 'pPr'), st = styles[val(kid(pr, 'pStyle'))] || {}, { out, imgs } = runs(e)
      const text = out.some(n => n.type === 'text' && n.text.trim())
      if (text) {
        const np = kid(pr, 'numPr'), id = val(kid(np, 'numId'))
        const para = { type: 'paragraph', content: out }
        if (st.h) { stack = []; res.push({ type: 'heading', attrs: { level: Math.min(3, st.h) }, content: out.filter(n => n.type === 'text') }) }
        else if (np && id !== '0') {
          const lvl = +(val(kid(np, 'ilvl')) || 0), fmt = abs[nums[id]]?.[lvl]
          const type = fmt && fmt !== 'bullet' && fmt !== 'none' ? 'orderedList' : 'bulletList'
          while (stack.length && stack.at(-1).lvl > lvl) stack.pop()
          const li = { type: 'listItem', content: [para] }
          if (stack.length && stack.at(-1).lvl === lvl && stack.at(-1).node.type === type) stack.at(-1).node.content.push(li)
          else {
            if (stack.length && stack.at(-1).lvl === lvl) stack.pop()
            const node = { type, content: [li] }
            if (stack.length) stack.at(-1).node.content.at(-1).content.push(node); else res.push(node)
            stack.push({ lvl, node })
          }
        } else { stack = []; res.push(para) }
      }
      if (imgs.length) { stack = []; res.push(...imgs) }
    }
    return res
  }
  const content = body(kid(doc.documentElement, 'body'))
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}
