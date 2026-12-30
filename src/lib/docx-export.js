import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ImageRun, BorderStyle, ShadingType, LevelFormat } from 'docx'
import { renderToStaticMarkup } from 'react-dom/server'
import React from 'react'
import { Chart, Diagram } from './figures.jsx'
const HL = { def: 'FFF0A3', art: 'CBE3FF', licz: 'C9F0D2', wyj: 'FFD0DC' }
const BOX = { def: ['E8B800', 'FFFBE8'], art: ['1B4FAE', 'EEF4FE'], wyj: ['C8202F', 'FFF0F2'], kazus: ['6A4CE2', 'F4F1FE'], pig: ['15408F', 'EAF0FA'] }
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
async function png(src, k = 2) {
  const i = await load(src), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height)
  const b = await new Promise(r => c.toBlob(r, 'image/png')); return { data: await b.arrayBuffer(), w: i.width, h: i.height }
}
const pic = async src => { const p = await png(src), s = Math.min(1, 600 / p.w); return new Paragraph({ children: [new ImageRun({ type: 'png', data: p.data, transformation: { width: Math.round(p.w * s), height: Math.round(p.h * s) } })], spacing: { before: 120, after: 120 } }) }

export async function exportDocx(title, doc) {
  const runs = c => (c || []).flatMap(n => {
    if (n.type === 'hardBreak') return [new TextRun({ text: '', break: 1 })]
    if (n.type !== 'text') return []
    const o = { text: n.text }
    for (const m of n.marks || []) {
      if (m.type === 'bold') o.bold = true; if (m.type === 'italic') o.italics = true; if (m.type === 'underline') o.underline = {}; if (m.type === 'strike') o.strike = true
      if (m.type === 'zak') o.shading = { type: ShadingType.CLEAR, color: 'auto', fill: HL[m.attrs.kind] }
      if (m.type === 'textStyle') { const c = m.attrs.color?.replace('#', ''); if (/^[0-9a-f]{6}$/i.test(c || '')) o.color = c; const s = parseFloat(m.attrs.fontSize); if (s) o.size = Math.round(s * 1.5) }
    }
    return [new TextRun(o)]
  })
  const AL = { center: 'center', right: 'right', justify: 'both' }
  const blocks = async (nodes, base = {}) => {
    const out = []
    for (const n of nodes || []) {
      const p = { ...base, alignment: AL[n.attrs?.textAlign], spacing: { after: 100 } }
      if (n.type === 'paragraph') out.push(new Paragraph({ ...p, children: runs(n.content) }))
      else if (n.type === 'heading') out.push(new Paragraph({ ...p, heading: [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3][n.attrs.level - 1], children: runs(n.content), spacing: { before: 220, after: 100 } }))
      else if (/List$/.test(n.type)) out.push(...(await list(n, 0, base)))
      else if (n.type === 'image') { try { out.push(await pic(n.attrs.src)) } catch { /* uszkodzony obraz pomijamy */ } }
      else if (n.type === 'wykres' || n.type === 'mapa') out.push(await pic('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(renderToStaticMarkup(React.createElement(n.type === 'wykres' ? Chart : Diagram, n.attrs)).replace(/var\(--\w+,(#\w+)\)/g, '$1'))))
      else if (n.type === 'ramka') {
        const [c, f] = BOX[n.attrs.kind], none = { style: BorderStyle.NONE, size: 0, color: 'auto' }
        out.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: [new TableCell({ shading: { type: ShadingType.CLEAR, color: 'auto', fill: f }, margins: { top: 90, bottom: 90, left: 160, right: 120 }, borders: { top: none, bottom: none, right: none, left: { style: BorderStyle.SINGLE, size: 28, color: c } }, children: [new Paragraph({ children: [new TextRun({ text: n.attrs.title || '', bold: true, color: c })] }), ...(await blocks(n.content))] })] })] }), new Paragraph({}))
      } else if (n.type === 'table') {
        const rows = []
        for (const r of n.content) { const cells = []; for (const c of r.content) cells.push(new TableCell({ columnSpan: c.attrs?.colspan || 1, rowSpan: c.attrs?.rowspan || 1, margins: { top: 60, bottom: 60, left: 90, right: 90 }, shading: c.type === 'tableHeader' ? { type: ShadingType.CLEAR, color: 'auto', fill: 'DCE7F8' } : undefined, children: await blocks(c.content) })); rows.push(new TableRow({ children: cells })) }
        out.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }), new Paragraph({}))
      } else if (n.type === 'horizontalRule') out.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'B8C3D4', space: 1 } } }))
      else if (n.content) out.push(...(await blocks(n.content, { indent: { left: 400 } })))
    }
    return out
  }
  let inst = 0
  const list = async (n, lvl, base) => {
    const out = [], id = n.type === 'orderedList' ? ++inst : 0
    for (const li of n.content) for (const [i, c] of li.content.entries()) {
      if (/List$/.test(c.type)) out.push(...(await list(c, Math.min(lvl + 1, 5), base)))
      else if (i === 0 && c.type === 'paragraph') out.push(new Paragraph({ children: [...(n.type === 'taskList' ? [new TextRun(li.attrs.checked ? '☑ ' : '☐ ')] : []), ...runs(c.content)], spacing: { after: 50 }, ...(n.type === 'taskList' ? { indent: { left: 360 * (lvl + 1) } } : n.type === 'orderedList' ? { numbering: { reference: 'num', level: lvl, instance: id } } : { bullet: { level: lvl } }) }))
      else out.push(...(await blocks([c], { indent: { left: 720 * (lvl + 1) } })))
    }
    return out
  }
  const d = new Document({ title, creator: 'apupit', numbering: { config: [{ reference: 'num', levels: [0, 1, 2, 3, 4, 5].map(level => ({ level, format: LevelFormat.DECIMAL, text: `%${level + 1}.`, style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } } })) }] }, sections: [{ children: await blocks(doc.content) }] })
  return Packer.toBlob(d)
}
