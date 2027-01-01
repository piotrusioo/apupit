import React, { useState, useSyncExternalStore } from 'react'
import { Mark, Node, mergeAttributes } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { TextStyleKit } from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import Image from '@tiptap/extension-image'
import { TaskList, TaskItem } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import { Placeholder } from '@tiptap/extensions'
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewContent } from '@tiptap/react'
import { Pencil, Trash2, Plus, Check, BookMarked, Scale, TriangleAlert, Gavel, Pill } from 'lucide-react'
import { Chart, Diagram } from '../lib/figures.jsx'
import { findRefs } from '../lib/laws.js'
import { Przejdz } from '../ui-drzewko.jsx'
import { showLaw } from '../ui-law.jsx'

// Obrazek pamięta zasłonięte fragmenty, z których powstają pytania
const Obrazek = Image.extend({ addAttributes() { return { ...this.parent?.(), zaslony: { default: null, parseHTML: e => { try { return JSON.parse(e.dataset.zaslony || 'null') } catch { return null } }, renderHTML: a => (a.zaslony?.length ? { 'data-zaslony': JSON.stringify(a.zaslony) } : {}) } } } })
export const ZAK = { def: 'Pojęcie', art: 'Przepis', licz: 'Liczba lub data', wyj: 'Wyjątek' }
export const Zak = Mark.create({
  name: 'zak', inclusive: false,
  addAttributes: () => ({ kind: { default: 'def', parseHTML: e => e.dataset.k || 'def', renderHTML: a => ({ 'data-k': a.kind }) } }),
  parseHTML: () => [{ tag: 'mark' }],
  renderHTML: ({ HTMLAttributes }) => ['mark', HTMLAttributes, 0],
  addCommands() { return { zakresl: kind => ({ commands, editor }) => (editor.isActive('zak', { kind }) ? commands.unsetMark('zak') : commands.setMark('zak', { kind })) } },
  addKeyboardShortcuts() { return Object.fromEntries(Object.keys(ZAK).map((k, i) => [`Alt-${i + 1}`, () => this.editor.commands.zakresl(k)])) },
})

// czytanie i pisanie to dwa tryby tej samej notatki; ramki i grafiki muszą o zmianie wiedzieć
const useCan = ed => useSyncExternalStore(f => { ed.on('tryb', f); return () => ed.off('tryb', f) }, () => ed.isEditable)
export const setCan = (ed, on) => { ed.setEditable(on, false); ed.emit('tryb') }

export const RAMKI = { def: ['Definicja', BookMarked], art: ['Przepis', Scale], wyj: ['Uwaga', TriangleAlert], kazus: ['Kazus', Gavel], pig: ['W pigułce', Pill] }
function RamkaView({ node, updateAttributes, editor, deleteNode }) {
  const can = useCan(editor), { kind, title } = node.attrs, [name, Icon] = RAMKI[kind] || RAMKI.def
  const ref = kind === 'art' && findRefs(title, editor.storage.przepisy?.law?.() || '')[0]
  return <NodeViewWrapper className={`ramka r-${kind}`}>
    <div className="ramka-head" contentEditable={false}>
      <Icon size={18} aria-label={name} />
      {can ? <textarea rows={1} value={title} placeholder={name} aria-label="Tytuł ramki" onChange={e => updateAttributes({ title: e.target.value.replace(/\n/g, ' ') })} /> : <strong>{title || name}</strong>}
      {kind === 'art' && ref && <button className="ref" onClick={e => showLaw(e.currentTarget, ref.law, ref.art, title)}>Pokaż treść</button>}
      {can && <span className="node-tools"><select aria-label="Rodzaj ramki" value={kind} onChange={e => updateAttributes({ kind: e.target.value })}>{Object.entries(RAMKI).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select><button title="Usuń ramkę" onClick={deleteNode}><Trash2 size={15} /></button></span>}
    </div><NodeViewContent className="ramka-body" />
  </NodeViewWrapper>
}
const json = (k, d) => ({ default: d, parseHTML: e => { try { return JSON.parse(e.getAttribute('data-' + k)) ?? d } catch { return d } }, renderHTML: a => ({ ['data-' + k]: JSON.stringify(a[k]) }) })
export const Ramka = Node.create({
  name: 'ramka', group: 'block', content: 'block+', defining: true,
  addAttributes: () => ({ kind: json('kind', 'def'), title: json('title', ''), auto: json('auto', false) }),
  parseHTML: () => [{ tag: 'div[data-ramka]' }], renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-ramka': '' }), 0],
  addNodeView: () => ReactNodeViewRenderer(RamkaView, { stopEvent: ({ event }) => /INPUT|SELECT|BUTTON|TEXTAREA/.test(event.target.tagName) }),
})

function Tools({ edit, setEdit, del }) {
  return <span className="node-tools fig-tools"><button title={edit ? 'Gotowe' : 'Edytuj'} onClick={() => setEdit(!edit)}>{edit ? <Check size={16} /> : <Pencil size={16} />}</button><button title="Usuń" onClick={del}><Trash2 size={16} /></button></span>
}
function WykresView({ node, updateAttributes: up, editor, deleteNode, selected }) {
  const can = useCan(editor), a = node.attrs, [edit, setEdit] = useState(!a.rows.length)
  const row = (i, j, v) => up({ rows: a.rows.map((r, k) => (k === i ? (j ? [r[0], v] : [v, r[1]]) : r)) })
  return <NodeViewWrapper className={`figura ${selected ? 'sel' : ''}`} data-drag-handle>
    {can && <Tools edit={edit} setEdit={setEdit} del={deleteNode} />}
    <Chart {...a} rows={a.rows.map(r => [r[0], parseFloat(String(r[1]).replace(',', '.'))])} />
    {edit && can && <div className="fig-edit" contentEditable={false}>
      <div className="row"><input value={a.title} placeholder="Tytuł wykresu" aria-label="Tytuł wykresu" onChange={e => up({ title: e.target.value })} /><select aria-label="Rodzaj wykresu" value={a.kind} onChange={e => up({ kind: e.target.value })}><option value="slupki">Słupki</option><option value="kolo">Koło</option><option value="linia">Linia</option></select><input className="tiny" value={a.unit} placeholder="Jednostka" aria-label="Jednostka" onChange={e => up({ unit: e.target.value })} /></div>
      {a.rows.map((r, i) => <div className="row" key={i}><input value={r[0]} placeholder="Etykieta" aria-label="Etykieta" onChange={e => row(i, 0, e.target.value)} /><input className="tiny" value={r[1]} placeholder="Liczba" aria-label="Liczba" inputMode="decimal" onChange={e => row(i, 1, e.target.value)} /><button className="ghost" title="Usuń wiersz" onClick={() => up({ rows: a.rows.filter((_, k) => k !== i) })}><Trash2 size={15} /></button></div>)}
      <button className="btn small" onClick={() => up({ rows: [...a.rows, ['', '']] })}><Plus size={15} /> Dodaj wiersz</button>
    </div>}
  </NodeViewWrapper>
}
const FIG_STOP = { stopEvent: ({ event }) => /INPUT|SELECT|BUTTON|TEXTAREA|svg|path/.test(event.target.tagName) && !/drag|drop/.test(event.type) }
export const Wykres = Node.create({
  name: 'wykres', group: 'block', atom: true, draggable: true,
  addAttributes: () => ({ kind: json('kind', 'slupki'), title: json('title', ''), unit: json('unit', ''), rows: json('rows', []), auto: json('auto', false) }),
  parseHTML: () => [{ tag: 'div[data-wykres]' }], renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-wykres': '' })],
  addNodeView: () => ReactNodeViewRenderer(WykresView, FIG_STOP),
})
const HINT = { mapa: 'Pierwsza linia to temat. Gałęzie wetnij dwiema spacjami, szczegóły czterema.', schemat: 'Każdy krok w osobnej linii.', os: 'W każdej linii: data | wydarzenie', drzewko: 'Pierwsza linia to pytanie. Niżej, z wcięciem dwóch spacji, odpowiedzi: „tak: …” i „nie: …”. Po dwukropku wpisz następne pytanie albo rozwiązanie.' }
function MapaView({ node, updateAttributes: up, editor, deleteNode, selected }) {
  const can = useCan(editor), a = node.attrs, [edit, setEdit] = useState(!a.text)
  const tab = e => { if (e.key === 'Tab') { e.preventDefault(); const t = e.target, s = t.selectionStart, v = a.text.slice(0, s) + '  ' + a.text.slice(t.selectionEnd); up({ text: v }); requestAnimationFrame(() => t.setSelectionRange(s + 2, s + 2)) } }
  return <NodeViewWrapper className={`figura ${selected ? 'sel' : ''}`} data-drag-handle>
    {can && <Tools edit={edit} setEdit={setEdit} del={deleteNode} />}
    <Diagram {...a} />
    {a.kind === 'drzewko' && !edit && <Przejdz text={a.text} />}
    {edit && can && <div className="fig-edit" contentEditable={false}>
      <div className="row"><input value={a.title} placeholder="Tytuł (opcjonalnie)" aria-label="Tytuł" onChange={e => up({ title: e.target.value })} /><select aria-label="Rodzaj grafiki" value={a.kind} onChange={e => up({ kind: e.target.value })}><option value="mapa">Mapa myśli</option><option value="schemat">Schemat krok po kroku</option><option value="os">Oś czasu</option><option value="drzewko">Drzewko decyzji</option></select></div>
      <textarea rows={Math.min(14, a.text.split('\n').length + 2)} value={a.text} aria-label="Treść grafiki" onChange={e => up({ text: e.target.value })} onKeyDown={tab} /><p className="hint">{HINT[a.kind]}</p>
    </div>}
  </NodeViewWrapper>
}
export const Mapa = Node.create({
  name: 'mapa', group: 'block', atom: true, draggable: true,
  addAttributes: () => ({ kind: json('kind', 'mapa'), title: json('title', ''), text: json('text', ''), auto: json('auto', false) }),
  parseHTML: () => [{ tag: 'div[data-mapa]' }], renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-mapa': '' })],
  addNodeView: () => ReactNodeViewRenderer(MapaView, FIG_STOP),
})

export const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false } }), TextStyleKit, Zak, Ramka, Wykres, Mapa,
  TextAlign.configure({ types: ['heading', 'paragraph'] }), Obrazek.configure({ allowBase64: true, resize: { enabled: true, alwaysPreserveAspectRatio: true, minWidth: 60, minHeight: 40 } }),
  TaskList, TaskItem.configure({ nested: true }), TableKit.configure({ table: { resizable: true } }),
  Placeholder.configure({ placeholder: 'Pisz notatkę albo wklej ją z Worda. Potem kliknij „Popraw notatkę”.' }),
]
