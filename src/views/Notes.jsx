import React, { useMemo, useState } from 'react'
import * as I from 'lucide-react'
import { useStore, go, addNote, newEssay, removeNote, renameNote, subjColor } from '../store.js'
import { Level, Desk, Know, RenameNote } from '../ui.jsx'
import { dueCount, noteLevel, plural } from '../lib/learn.js'
import { plain } from '../lib/inline.js'
import { pickFiles } from '../lib/import.js'
import { Kosz } from '../ui-kosz.jsx'
import { fold } from '../lib/quiz.js'
import { ZeZdjecia } from '../ui-zdjecie.jsx'

export default function Notes() {
  const { notes } = useStore(), [q, setQ] = useState(''), [ren, setRen] = useState(null), [zdj, setZdj] = useState(false)
  const idx = useMemo(() => new Map(notes.map(n => [n.id, fold(n.title + ' ' + n.subject + ' ' + (n.doc.content || []).map(plain).join(' '))])), [notes])
  const list = notes.filter(n => fold(q).split(' ').every(w => idx.get(n.id).includes(w)))
  const groups = [...new Set(list.map(n => n.subject || ''))].sort((a, b) => (a ? (b ? a.localeCompare(b, 'pl') : -1) : 1))
  return <div className="page"><header className="head"><h1>Notatki</h1><label className="search"><I.Search size={17} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Szukaj także w treści" aria-label="Szukaj" /></label><button className="btn pc" title="Tu program zapisuje notatki jako pliki Worda" onClick={() => window.api.deskOpen()}><I.FolderOpen size={18} /> Folder na pulpicie</button><button className="btn" title="Word, PowerPoint, .md lub .txt" onClick={pickFiles}><I.FileUp size={18} /> Wczytaj plik</button><button className="btn" title="Zdjęcie strony z zeszytu zamienia się w notatkę" onClick={() => setZdj(true)}><I.Camera size={18} /> Ze zdjęcia</button><button className="btn" title="Piszesz po swojemu, a program zmienia to na styl eseju" onClick={() => go('esej', { id: newEssay().id })}><I.Feather size={18} /> Nowy esej</button><button className="btn primary" onClick={() => go('notatka', { id: addNote().id })}><I.Plus size={18} /> Nowa notatka</button></header>
    {!notes.length && <div className="empty"><Desk /><p>Przeciągnij tu notatki z Worda lub prezentację albo zacznij pisać.</p></div>}{notes.length > 0 && !list.length && <p className="hint">Nic nie pasuje do „{q}”.</p>}
    {groups.map(g => { const it = list.filter(n => (n.subject || '') === g).sort((a, b) => b.updatedAt - a.updatedAt), avg = Math.round(it.reduce((s, n) => s + noteLevel(n), 0) / it.length); return <section key={g} className="shelf" style={{ '--enamel': g ? subjColor(g) : '#5a6b85' }}><h2><span className="tag">{g || 'Bez przedmiotu'}</span><Level p={avg} /></h2><div className="sheets">{it.map(n => { const due = dueCount(n), head = (n.doc.content || []).filter(x => x.type === 'heading').map(plain).slice(0, 3), text = (n.doc.content || []).filter(x => x.type !== 'heading').map(plain).join(' ').slice(0, 150); return <article key={n.id} className="sheet"><button className="open" onClick={() => go('notatka', { id: n.id })}><b>{n.title}</b><span>{head.length > 1 ? head.join(', ') : text || 'Pusta notatka'}</span></button><Know n={n} /><footer>{due > 0 && <small>{due} {plural(due, 'powtórka', 'powtórki', 'powtórek')}</small>}<span className="sp" /><button className="ghost" title="Zmień nazwę" onClick={() => setRen(n)}><I.Pencil size={17} /></button><button className="ghost" title="Quiz z tej notatki" onClick={() => go('quiz', { id: n.id })}><I.BrainCircuit size={17} /></button><button className="ghost" title="Popraw notatkę" onClick={() => go('popraw', { id: n.id })}><I.Highlighter size={17} /></button><button className="ghost" title="Usuń" onClick={() => removeNote(n.id)}><I.Trash2 size={17} /></button></footer></article> })}</div></section> })}
    <Kosz />{zdj && <ZeZdjecia onClose={() => setZdj(false)} />}
    {ren && <RenameNote note={ren} onSave={t => renameNote(ren.id, t)} onClose={() => setRen(null)} />}
  </div>
}
