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
