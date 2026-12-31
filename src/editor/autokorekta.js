// Autokorekta w edytorze: w trakcie pisania i dla całej notatki
import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { closeHistory } from '@tiptap/pm/history'
import { poprawki } from '../lib/korekta.js'
const KEY = new PluginKey('korekta'), tekst = n => n.textBetween(0, n.content.size, undefined, l => (l.type.name === 'hardBreak' ? '\n' : '\uFFFC'))
// przepisy, cytaty i kod zostają takie, jak są; w listach, tabelach i nagłówkach są hasła, więc bez wielkich liter
function rodzaj(doc, pos) {
  const $p = doc.resolve(pos); let zdania = $p.parent.type.name === 'paragraph'
  for (let d = $p.depth; d > 0; d--) { const n = $p.node(d); if (n.type.name === 'blockquote' || n.type.name === 'codeBlock' || (n.type.name === 'ramka' && n.attrs.kind === 'art')) return null; if (/^(listItem|taskItem|table)/.test(n.type.name)) zdania = false }
  return { zdania }
}
const wstaw = (tr, l) => { for (const e of [...l].sort((x, y) => y.a - x.a)) e.s ? tr.insertText(e.s, e.a, e.b) : tr.delete(e.a, e.b); return tr }
export function znajdz(ed) {
  const out = []; ed.state.doc.descendants((n, pos) => { if (!n.isTextblock) return true; const o = rodzaj(ed.state.doc, pos + 1), t = tekst(n); if (o) for (const e of poprawki(t, o)) out.push({ ...e, a: pos + 1 + e.a, b: pos + 1 + e.b, przed: e.a > 40 ? '…' + t.slice(e.a - 40, e.a).replace(/^\S*\s/, '') : t.slice(0, e.a), bylo: t.slice(e.a, e.b), po: t.length > e.b + 34 ? t.slice(e.b, e.b + 34).replace(/\s\S*$/, '') + '…' : t.slice(e.b) }); return false }); return out
}
export const zastosujW = (ed, l) => ed.view.dispatch(closeHistory(wstaw(ed.state.tr, l)))
export const Autokorekta = Extension.create({
  name: 'autokorekta', addOptions: () => ({ on: () => true }),
  addProseMirrorPlugins() {
    const { on } = this.options, juz = new Set(); let view, zegar, blysk
    const popraw = () => {
      if (!view || view.isDestroyed || !view.editable || view.composing || !on()) return
      const { state } = view, { $from, empty } = state.selection; if (!empty || !$from.parent.isTextblock) return
      // Enter zamyka poprzedni akapit
      let start = $from.start(), node = $from.parent, kon = $from.parentOffset, caly = false
      if (!kon) { const p = $from.depth === 1 && state.doc.resolve($from.before()).nodeBefore; if (!p?.isTextblock) return; start = $from.before() - p.nodeSize + 1; node = p; kon = p.content.size; caly = true }
      const o = rodzaj(state.doc, start); if (!o) return
      const t = tekst(node), glowa = t.slice(0, kon); if (!caly && !/[\s.,;:!?)"”]$/.test(glowa)) return
      // poprawiamy tylko to, co właśnie zostało napisane, i każde miejsce raz: cofnięta zmiana nie wraca
      const od = Math.max(0, glowa.trimEnd().length - 42), l = poprawki(glowa, o).filter(e => { if (e.b > kon || (e.a < od && !(e.g === 'wielka' && !e.a))) return false; if (e.g === 'odstep' && !e.s && /^ +$/.test(glowa.slice(e.a)) ) return false; const k = `${start}|${e.g}|${glowa.slice(0, e.a).trim().split(/\s+/).slice(-4).join(' ')}|${glowa.slice(e.a, e.b)}|${(glowa.slice(e.b).match(/[\p{L}\d]+/u) || [''])[0]}`; if (juz.has(k)) return false; juz.add(k); return true })
      if (!l.length) return
      const tr = wstaw(closeHistory(state.tr), l.map(e => ({ ...e, a: start + e.a, b: start + e.b }))), m = state.storedMarks; if (m) tr.setStoredMarks(m)
      let d = 0; const gdzie = l.map(e => { const a = start + e.a + d; d += e.s.length - (e.b - e.a); return [a, a + e.s.length] }).filter(([a, b]) => b > a)
      view.dispatch(tr.setMeta(KEY, gdzie)); clearTimeout(blysk); blysk = setTimeout(() => !view.isDestroyed && view.dispatch(view.state.tr.setMeta(KEY, []).setMeta('addToHistory', false)), 1500)
    }
    const potem = () => { clearTimeout(zegar); zegar = setTimeout(popraw, 0) }
    return [new Plugin({
      key: KEY,
      state: { init: () => DecorationSet.empty, apply: (tr, v) => { const g = tr.getMeta(KEY); return g ? DecorationSet.create(tr.doc, g.map(([a, b]) => Decoration.inline(a, b, { class: 'kor' }))) : v.map(tr.mapping, tr.doc) } },
      props: { decorations: s => KEY.getState(s), handleDOMEvents: { input: () => { potem(); return false }, compositionend: () => { setTimeout(potem, 30); return false }, keyup: (_v, e) => { if (e.key === 'Enter') potem(); return false } } },
      view: v => { view = v; return { destroy: () => { clearTimeout(zegar); clearTimeout(blysk) } } },
    })]
  },
})
