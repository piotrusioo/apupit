// Import prezentacji .pptx: slajd staje się działem, punkty listą, tabele i obrazki zostają
import JSZip from 'jszip'
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' }
const kid = (e, ...n) => n.reduce((x, k) => (x ? [...x.children].find(c => c.localName === k) : null), e)
const all = (e, n) => (e ? [...e.getElementsByTagNameNS('*', n)] : [])
const join = (base, t) => { const out = []; for (const p of (t.startsWith('/') ? t.slice(1) : base.replace(/[^/]*$/, '') + t).split('/')) p === '..' ? out.pop() : p !== '.' && out.push(p); return out.join('/') }
const P = c => ({ type: 'paragraph', ...(c?.length ? { content: c } : {}) })
const bare = s => s.toLowerCase().replace(/\s*[([]?\s*(cd\.?|c\.d\.?|ciąg dalszy|\d+\s*\/\s*\d+)\s*[)\]]?\s*$/, '').replace(/[\s:.–-]+$/, '').trim()

function runs(p) {
  const out = []
  for (const r of p.children) {
    if (r.localName === 'br') { out.push({ type: 'hardBreak' }); continue }
    if (!/^(r|fld)$/.test(r.localName)) continue
    const s = (kid(r, 't')?.textContent || '').replace(/[\u000b\n]/g, ' '), pr = kid(r, 'rPr'), marks = []; if (!s) continue
    if (/^(1|true)$/.test(pr?.getAttribute('b') || '')) marks.push({ type: 'bold' })
    if (/^(1|true)$/.test(pr?.getAttribute('i') || '')) marks.push({ type: 'italic' })
    if (!/^(none|)$/.test(pr?.getAttribute('u') || '')) marks.push({ type: 'underline' })
    const last = out.at(-1)
    if (last?.type === 'text' && JSON.stringify(last.marks || []) === JSON.stringify(marks)) last.text += s
    else out.push({ type: 'text', text: s, ...(marks.length ? { marks } : {}) })
  }
  while (out.at(-1)?.type === 'hardBreak') out.pop()
  return out
}
const say = c => c.map(n => n.text ?? ' ').join('').replace(/\s+/g, ' ').trim()

// Akapity z pola tekstowego: poziomy wcięcia zamieniają się w listy zagnieżdżone
function paras(body, bullets) {
  const rows = [...(body?.children || [])].filter(p => p.localName === 'p').map(p => {
    const pr = kid(p, 'pPr'), c = runs(p)
    return { c, lvl: +(pr?.getAttribute('lvl') || 0), li: kid(pr, 'buNone') ? false : kid(pr, 'buChar') || kid(pr, 'buAutoNum') || kid(pr, 'buBlip') ? true : bullets, num: !!kid(pr, 'buAutoNum') }
  }).filter(r => say(r.c))
  if (rows.length === 1) return [P(rows[0].c)]
  const res = []; let stack = []
  for (const r of rows) {
    if (!r.li) { stack = []; res.push(P(r.c)); continue }
    const type = r.num ? 'orderedList' : 'bulletList', li = { type: 'listItem', content: [P(r.c)] }
    while (stack.length && stack.at(-1).lvl > r.lvl) stack.pop()
    if (stack.at(-1)?.lvl === r.lvl && stack.at(-1).node.type !== type) stack.pop()
    if (stack.at(-1)?.lvl === r.lvl) { stack.at(-1).node.content.push(li); continue }
    const node = { type, content: [li] }
    if (stack.length) stack.at(-1).node.content.at(-1).content.push(node); else res.push(node)
    stack.push({ lvl: r.lvl, node })
  }
  return res
}

export async function importPptx(buf) {
  let zip; try { zip = await JSZip.loadAsync(buf) } catch { throw new Error('to nie jest plik PowerPointa (.pptx)') }
  const xml = async p => { const f = zip.file(p); return f ? new DOMParser().parseFromString(await f.async('string'), 'application/xml') : null }
  const links = async p => { const d = await xml(p.replace(/([^/]*)$/, '_rels/$1.rels')), m = {}; for (const r of d?.documentElement.children || []) if (r.getAttribute('TargetMode') !== 'External') m[r.getAttribute('Id')] = { to: join(p, r.getAttribute('Target')), kind: r.getAttribute('Type').split('/').pop() }; return m }
  const main = 'ppt/presentation.xml', pres = await xml(main)
  if (!pres) throw new Error('to nie jest plik PowerPointa (.pptx)')
  const rel = await links(main), slides = []
  for (const id of all(pres, 'sldId')) { const r = rel[id.getAttributeNS(R, 'id')]; if (!r) continue; const d = await xml(r.to); if (d) slides.push({ d, rels: await links(r.to) }) }
  if (!slides.length) throw new Error('w prezentacji nie ma slajdów')
  // logo uczelni i ozdobniki powtarzają się na wielu slajdach, więc nie trafiają do notatki
  const pics = {}, seen = {}
  for (const s of slides) {
    const here = new Set()
    for (const b of all(s.d, 'blip')) { const to = s.rels[b.getAttributeNS(R, 'embed')]?.to, mime = MIME[(to?.split('.').pop() || '').toLowerCase()], f = mime && zip.file(to); if (f) here.add(pics[to] ||= `data:${mime};base64,${await f.async('base64')}`) }
    for (const src of here) seen[src] = (seen[src] || 0) + 1
  }
  const content = []; let title = '', last = '', empty = 0
  for (const [i, s] of slides.entries()) {
    const heads = [], body = []; let words = 0
    const put = (x, ...n) => { if (x) words++; body.push(...n) }
    const walk = async tree => {
      for (const e of tree?.children || []) {
        if (e.localName === 'grpSp') { await walk(e); continue }
        if (e.localName === 'AlternateContent') { await walk(kid(e, 'Choice') || kid(e, 'Fallback')); continue }
        if (e.localName === 'sp') {
          const nv = kid(e, 'nvSpPr', 'nvPr', 'ph'), ph = nv ? nv.getAttribute('type') || 'body' : '', tx = kid(e, 'txBody')
          if (/^(sldNum|dt|ftr|hdr)$/.test(ph) || !tx) continue
          if (/^(title|ctrTitle)$/.test(ph)) { const t = [...tx.children].filter(p => p.localName === 'p').map(p => say(runs(p))).filter(Boolean).join(' '); if (t) heads.push(t); continue }
          const ps = paras(tx, ph === 'body' || ph === 'obj'); if (ps.length) put(1, ...ps)
        } else if (e.localName === 'pic') {
          const to = s.rels[kid(e, 'blipFill', 'blip')?.getAttributeNS(R, 'embed')]?.to, src = pics[to]
          if (src && !(slides.length >= 4 && seen[src] >= 3)) put(0, { type: 'image', attrs: { src } })
        } else if (e.localName === 'graphicFrame') {
          const tbl = all(e, 'tbl')[0], dgm = all(e, 'relIds')[0]
          if (tbl) {
            const rows = [...tbl.children].filter(r => r.localName === 'tr').map((r, y) => ({ type: 'tableRow', content: [...r.children].filter(c => c.localName === 'tc' && !/^(1|true)$/.test(c.getAttribute('hMerge') || '')).map(c => { const ps = [...(kid(c, 'txBody')?.children || [])].filter(p => p.localName === 'p').map(p => P(runs(p))); return { type: y ? 'tableCell' : 'tableHeader', attrs: { colspan: +(c.getAttribute('gridSpan') || 1), rowspan: 1, colwidth: null }, content: ps.length ? ps : [P()] } }) })).filter(r => r.content.length)
            if (rows.length) put(1, { type: 'table', content: rows })
          } else if (dgm) { // SmartArt: same teksty, po jednym w punkcie
            const d = await xml(s.rels[dgm.getAttributeNS(R, 'dm')]?.to || ''), c = all(d, 'pt').flatMap(pt => [...(kid(pt, 't')?.children || [])].filter(p => p.localName === 'p').map(runs)).filter(say)
            if (c.length) put(1, { type: 'bulletList', content: c.map(x => ({ type: 'listItem', content: [P(x)] })) })
          }
        }
      }
    }
    await walk(all(s.d, 'spTree')[0])
    const nt = Object.values(s.rels).find(r => r.kind === 'notesSlide'), nd = nt && await xml(nt.to)
    for (const sp of all(nd, 'sp')) if (kid(sp, 'nvSpPr', 'nvPr', 'ph')?.getAttribute('type') === 'body') { const ps = paras(kid(sp, 'txBody'), false); if (ps.length) put(1, ...ps) }
    let t = heads.join(' '); if (!t && !body.length) continue
    if (!words && !(t && !body.length)) empty++
    if (!i && t && !title) { title = t; content.push({ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: t }] }, ...body); last = bare(t); continue }
    if (t && bare(t) !== last) { content.push({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: t }] }); last = bare(t) }
    content.push(...body)
  }
  if (!content.length) throw new Error('slajdy są puste')
  return { title, doc: { type: 'doc', content }, slides: slides.length, empty }
}
