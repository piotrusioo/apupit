// Warstwa nad notatką: klikalne przepisy i zasłanianie zakreśleń. Nic nie zmienia w treści.
import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { findRefs } from '../lib/laws.js'
import { showLaw } from '../ui-law.jsx'

const refsKey = new PluginKey('przepisy'), hideKey = new PluginKey('zaslona')
let cache = new WeakMap()
export const Refs = Extension.create({
  name: 'przepisy', addOptions: () => ({ law: () => '' }), addStorage() { return { law: this.options.law } },
  addProseMirrorPlugins() {
    const law = this.options.law
    const make = doc => {
      const d = law(), out = []
      doc.descendants((n, pos) => {
        if (!n.isTextblock) return true
        let c = cache.get(n); if (!c || c.d !== d) { c = { d, r: findRefs(n.textBetween(0, n.content.size, '\n', '\n'), d) }; cache.set(n, c) }
        c.r.forEach(r => out.push(Decoration.inline(pos + 1 + r.a, pos + 1 + r.b, { class: 'ref', 'data-law': r.law, 'data-art': r.art, title: 'Kliknij, żeby zobaczyć treść przepisu' })))
        return false
      })
      return DecorationSet.create(doc, out)
    }
    return [new Plugin({ key: refsKey, state: { init: (_c, s) => make(s.doc), apply: (tr, old) => (tr.docChanged || tr.getMeta(refsKey) ? make(tr.doc) : old) }, props: { decorations: s => refsKey.getState(s), handleDOMEvents: { click: (v, e) => { const r = e.target.closest?.('.ref'); if (r && !e.target.closest('.zas') && v.state.selection.empty) showLaw(r, r.dataset.law, r.dataset.art, r.textContent); return false } } } })]
  },
})
export const refreshRefs = ed => ed.view.dispatch(ed.state.tr.setMeta(refsKey, true))

// Hasło na marginesie: pogrubiony albo zakreślony początek akapitu lub punktu. Treść notatki się nie zmienia
const haslaKey = new PluginKey('hasla')
export function hasla(doc) {
  const out = []
  const one = (p, pos, end, nr) => {
    if (p?.type.name !== 'paragraph') return
    let text = '', kind = '', bold = false, i = 0
    for (; i < p.childCount; i++) {
      const n = p.child(i), z = n.marks.find(m => m.type.name === 'zak')?.attrs.kind, b = n.marks.some(m => m.type.name === 'bold')
      if (!n.isText || !(b || (z === 'def' && (!i || bold)))) break
      text += n.text; bold = true; kind ||= z || ''
    }
    const all = p.textBetween(0, p.content.size, '\n', '\n'), rest = all.slice(text.length), cue = text.trim().replace(/[\s:,;.–—-]+$/, '')
    if (cue.length < 2 || cue.length > 90 || /^[\p{L}\d]/u.test(rest) && !/\s$/.test(text)) return
    const sep = rest.match(/^\s*[:,;.–—-]?\s*/)[0].length
    if (rest.length - sep < 3) return
    const a = pos + 1
    out.push({ pos, a, sep: a + text.length + sep, end, text: (nr ? nr + '. ' : '') + cue, kind })
  }
  // lista numerowana zostaje listą, jeśli choć jeden punkt nie ma hasła
  doc.forEach((n, pos) => {
    let gap = false; const from = out.length
    if (n.type.name === 'paragraph') one(n, pos, pos + n.nodeSize - 1)
    else if (/^(bullet|ordered)List$/.test(n.type.name)) n.forEach((li, off, i) => { const at = pos + 1 + off, k = out.length; one(li.firstChild, at + 1, at + li.nodeSize - 1, n.type.name === 'orderedList' && (n.attrs.start || 1) + i); if (out.length > k) out.at(-1).li = [at, at + li.nodeSize]; else if (n.type.name === 'orderedList') gap = true })
    if (gap) out.length = from
  })
  return out
}
const margin = (h, law) => () => {
  const s = document.createElement('span'); s.className = `haslo h-${h.kind || 'b'}`; let i = 0
  for (const r of findRefs(h.text, law)) { s.append(h.text.slice(i, r.a)); const e = document.createElement('span'); e.className = 'ref'; e.dataset.law = r.law; e.dataset.art = r.art; e.textContent = h.text.slice(r.a, r.b); s.append(e); i = r.b }
  s.append(h.text.slice(i)); return s
}
export const Hasla = Extension.create({
  name: 'hasla', addOptions: () => ({ law: () => '' }),
  addProseMirrorPlugins() {
    const make = doc => DecorationSet.create(doc, hasla(doc).flatMap(h => [
      Decoration.widget(h.a, margin(h, this.options.law()), { side: -1, key: h.kind + h.text }), Decoration.inline(h.a, h.sep, { class: 'w-haslo' }),
      h.li ? Decoration.node(h.li[0], h.li[1], { class: 'z-haslem' }) : Decoration.node(h.pos, h.end + 1, { class: 'z-haslem' })]))
    return [new Plugin({ key: haslaKey, state: { init: () => null, apply: (tr, old) => { const m = tr.getMeta(haslaKey); return m !== undefined ? (m ? make(tr.doc) : null) : old && tr.docChanged ? make(tr.doc) : old } }, props: { decorations: s => haslaKey.getState(s) } })]
  },
})
export const setHasla = (ed, on) => ed.view.dispatch(ed.state.tr.setMeta(haslaKey, on))
// Prawa strona: wyjaśnienia obok haseł, treść ramek i komórki tabel poza pierwszą kolumną
export function prawa(doc) {
  const out = hasla(doc).map(h => ({ id: 'h' + h.pos, pos: h.pos, a: h.sep, b: h.end }))
  doc.forEach((n, pos) => {
    if (n.type.name === 'ramka') out.push({ id: 'k' + pos, pos, a: pos + 1, b: pos + n.nodeSize - 1 })
    if (n.type.name === 'table') n.forEach((r, off) => { const at = pos + 1 + off; let head = true; r.forEach(c => { if (c.type.name !== 'tableHeader') head = false }); if (!head && r.childCount > 1) out.push({ id: 't' + at, pos: at, a: at + 1 + r.firstChild.nodeSize, b: at + r.nodeSize - 1 }) })
  })
  return out.sort((x, y) => x.pos - y.pos)
}

// zakreślenia jednego rodzaju stojące obok siebie to jedna zasłona
export function spots(doc, kinds) {
  const out = []
  doc.descendants((n, pos) => {
    if (n.type.name === 'ramka' && n.attrs.kind === 'def' && n.attrs.title && kinds.includes('def')) out.push({ id: 'r' + pos, pos, node: n.nodeSize })
    if (!n.isText) return true
    const k = n.marks.find(m => m.type.name === 'zak')?.attrs.kind, l = out.at(-1)
    if (!k || !kinds.includes(k)) return
    if (l && !l.node && l.b === pos && l.k === k) l.b += n.nodeSize; else out.push({ id: 'm' + pos, pos, a: pos, b: pos + n.nodeSize, k })
  })
  return out
}
export const Hide = Extension.create({
  name: 'zaslona', addOptions: () => ({ onTap: () => {} }),
  addProseMirrorPlugins() {
    const tap = this.options.onTap
    return [new Plugin({ key: hideKey, state: { init: () => null, apply: (tr, old) => { const m = tr.getMeta(hideKey); return m !== undefined ? m : tr.docChanged ? null : old } },
      props: {
        decorations: s => { const h = hideKey.getState(s); return h && DecorationSet.create(s.doc, h.list.map(x => (x.node ? Decoration.node(x.pos, x.pos + x.node, { class: h.shown.has(x.id) ? 'zas-r on' : 'zas-r', 'data-zas': x.id }) : Decoration.inline(x.a, x.b, { class: h.shown.has(x.id) ? 'zas on' : 'zas', 'data-zas': x.id })))) },
        handleDOMEvents: { click: (v, e) => { if (!hideKey.getState(v.state)) return false; const z = e.target.closest?.('.zas') || (e.target.closest?.('.ramka-head') && e.target.closest('.zas-r')); if (z) tap(z.dataset.zas); return !!z } },
      } })]
  },
})
export const setHide = (ed, h) => ed.view.dispatch(ed.state.tr.setMeta(hideKey, h))
