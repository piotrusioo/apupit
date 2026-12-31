import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { Placeholder } from '@tiptap/extensions'
import * as I from 'lucide-react'
import { extensions } from '../editor/extensions.jsx'
import { Autokorekta } from '../editor/autokorekta.js'
import { AiBox, View } from './Improve.jsx'
import { GRUPY, ZWROTY, esej, essayPrompt, wskazowki } from '../lib/esej.js'
import { readImproved } from '../lib/ai.js'
import { toNB } from '../lib/nb.js'
import { addNote, editNote, get, go, snapshot, toast } from '../store.js'
import { base } from '../lib/names.js'
import { plural } from '../lib/learn.js'
const ext = [...extensions.filter(x => x.name !== 'placeholder'), Placeholder.configure({ placeholder: 'Pisz tak, jak mówisz. Obok od razu powstaje wersja w stylu eseju.' }), Autokorekta.configure({ on: () => get().db.settings.korekta !== false })]
// podgląd zmienia się w trakcie pisania, więc podmienia treść zamiast budować edytor od nowa
function Podglad({ doc }) { const ed = useEditor({ extensions, content: doc, editable: false, editorProps: { attributes: { class: 'paper' } } }, []); useEffect(() => { ed?.commands.setContent(doc, { emitUpdate: false }) }, [ed, doc]); return <EditorContent editor={ed} /> }
export default function Essay({ note }) {
  const own = useRef(note.doc)
  const [mode, setMode] = useState('szybko'), [gr, setGr] = useState({}), [off, setOff] = useState(new Set()), [ai, setAi] = useState(null), [mocno, setMocno] = useState(false), [zw, setZw] = useState(false), [side, setSide] = useState('moj')
  const ed = useEditor({ extensions: ext, content: note.doc, editorProps: { attributes: { class: 'paper', spellcheck: 'true', lang: 'pl', 'aria-label': 'Twój tekst' } }, onUpdate: ({ editor }) => editNote(note.id, { doc: (own.current = editor.getJSON()) }) }, [note.id])
  // treść zmieniona na drugim urządzeniu
  useEffect(() => { if (!ed || own.current === note.doc) return; own.current = note.doc; const p = ed.state.selection.from; ed.commands.setContent(note.doc, { emitUpdate: false }); ed.commands.setTextSelection(Math.min(p, ed.state.doc.content.size)) }, [ed, note.doc])
  const doc = useDeferredValue(note.doc), r = useMemo(() => esej(doc, gr, off), [doc, gr, off]), w = useMemo(() => wskazowki(doc), [doc]), res = mode === 'ai' ? ai : r.doc, done = r.zmiany.filter(z => !off.has(z.k)).reduce((s, z) => s + z.n, 0)
  const cur = () => get().notes.find(n => n.id === note.id)
  const replace = () => { editNote(note.id, { ...snapshot(cur(), 'Przed zmianą na esej'), doc: res }); go('notatka', { id: note.id }); toast('Esej gotowy. Twój pierwszy tekst jest we „Wcześniejszych wersjach”.') }
  const copy = () => { const n = addNote({ title: base(note.title) + ' (esej)', nameBy: 'ja', subject: note.subject, doc: res }); go('notatka', { id: n.id }); toast(`Zapisano jako „${n.title}”`) }
  const flip = k => { const x = new Set(off); x.has(k) ? x.delete(k) : x.add(k); setOff(x) }
  return <div className="improve esej"><header className="ed-head"><button className="ghost" title="Wróć do notatki" onClick={() => go('notatka', { id: note.id })}><I.ArrowLeft size={20} /></button><input className="title" value={note.title} aria-label="Tytuł eseju" onChange={e => editNote(note.id, { title: e.target.value, nameBy: 'ja' })} /><button className="btn" disabled={!res || !w.words} onClick={copy}>Zapisz jako kopię</button><button className="btn primary" disabled={!res || !w.words} onClick={replace}><I.Check size={18} /> Użyj tej wersji</button></header>
    <div className="imp-bar"><div className="seg" role="tablist" aria-label="Sposób poprawiania"><button role="tab" aria-selected={mode === 'szybko'} onClick={() => setMode('szybko')}><I.Zap size={16} /> Od razu, bez internetu</button><button role="tab" aria-selected={mode === 'ai'} onClick={() => { setMode('ai'); setSide('nowy') }}><I.Sparkles size={16} /> Z pomocą AI</button></div>
      {mode === 'szybko' ? <div className="chips">{GRUPY.map(([k, l, d]) => <label key={k} title={d}><input type="checkbox" checked={gr[k] !== false} onChange={e => setGr({ ...gr, [k]: e.target.checked })} />{l}</label>)}</div>
        : ai ? <button className="btn small" onClick={() => setAi(null)}><I.RotateCcw size={15} /> Zrób jeszcze raz</button> : <><div className="seg" role="radiogroup" aria-label="Jak mocno zmienić"><button role="radio" aria-checked={!mocno} onClick={() => setMocno(false)}>Tylko język</button><button role="radio" aria-checked={mocno} onClick={() => setMocno(true)}>Język i układ</button></div><AiBox label="Zrób esej z AI" prompt={() => essayPrompt(toNB(cur().doc).text, mocno)} onText={t => { setAi(readImproved(t, toNB(cur().doc).images)); setSide('nowy'); toast('Gotowe. Przeczytaj całość i uzupełnij miejsca w [nawiasach].') }} /><p className="hint">Jeśli to praca na ocenę, sprawdź, czy prowadzący pozwala korzystać z AI.</p></>}</div>
    <div className="seg strony" role="tablist" aria-label="Wersja"><button role="tab" aria-selected={side === 'moj'} onClick={() => setSide('moj')}>Twój tekst</button><button role="tab" aria-selected={side === 'nowy'} onClick={() => setSide('nowy')}>Esej{mode === 'szybko' && done > 0 && ` (${done})`}</button></div>
    <div className={`compare s-${side}`}><section className="moj"><h2>Twój tekst <small>{w.words.toLocaleString('pl-PL')} {plural(w.words, 'słowo', 'słowa', 'słów')}</small><button className="btn small" aria-expanded={zw} onClick={() => setZw(!zw)}><I.Quote size={15} /> Gotowe zwroty</button></h2>{zw && <div className="zwroty">{Object.entries(ZWROTY).map(([k, l]) => <div key={k}><b>{k}</b>{l.map(z => <button key={z} onMouseDown={e => e.preventDefault()} onClick={() => ed.chain().focus().insertContent(z).run()}>{z.trim()}…</button>)}</div>)}</div>}<div className="pane"><EditorContent editor={ed} /></div></section>
      <section className="nowy"><h2>Wersja eseju {mode === 'szybko' && w.words > 0 && <small>{done ? `${done} ${plural(done, 'zmiana', 'zmiany', 'zmian')}, podświetlone na zielono` : 'nic do zamiany'}</small>}</h2>
        {mode === 'szybko' && r.zmiany.length > 0 && <div className="zmiany" aria-label="Zmiany">{r.zmiany.map(z => <button key={z.k} aria-pressed={!off.has(z.k)} title={off.has(z.k) ? 'Przywróć zmianę' : 'Cofnij tę zmianę'} onClick={() => flip(z.k)}><s>{z.from}</s> {z.to || 'usunięte'}{z.n > 1 && <small> ×{z.n}</small>}</button>)}</div>}
        <div className="pane">{mode === 'ai' ? (ai ? <View doc={ai} /> : <div className="empty"><p>Tu pojawi się esej napisany z Twojego tekstu.</p></div>) : w.words ? <Podglad doc={r.pokaz} /> : <div className="empty"><p>Zacznij pisać, a tu pojawi się wersja w stylu eseju.</p></div>}
          {w.out.length > 0 && <div className="wskaz"><h3><I.Lightbulb size={18} /> Co jeszcze poprawić</h3><ul>{w.out.map((x, i) => <li key={i}><b>{x.t}</b> {x.d}</li>)}</ul></div>}</div></section></div></div>
}
