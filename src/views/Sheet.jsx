import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { go, toast } from '../store.js'
import { cheat } from '../lib/sheet.js'
import { plural } from '../lib/learn.js'
const H = { def: 'Definicje', licz: 'Liczby i daty', wyj: 'Wyjątki i pułapki' }
export default function Sheet({ note }) {
  const all = useMemo(() => cheat(note.doc), [note.doc]), [off, setOff] = useState([]), [size, setSize] = useState(10.5), [cut, setCut] = useState(0), box = useRef()
  const kinds = Object.keys(H), list = kinds.flatMap(k => all[k].filter(x => !off.includes(x.id)).map(x => ({ ...x, k })))
  // najpierw mniejsza czcionka, dopiero potem mniej treści: skracamy po równo z końca każdej grupy
  const kept = useMemo(() => { const g = Object.fromEntries(kinds.map(k => [k, list.filter(x => x.k === k)])); for (let i = 0; i < cut; i++) { const k = kinds.reduce((a, b) => (g[b].length > g[a].length ? b : a)); g[k] = g[k].slice(0, -1) } return g }, [all, off, cut])
  useLayoutEffect(() => { setSize(10.5); setCut(0) }, [all, off])
  useLayoutEffect(() => { const b = box.current; if (!b) return; if (b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2) { if (size > 7.5) setSize(s => s - 0.5); else if (cut < list.length) setCut(c => c + Math.max(1, Math.round((list.length - c) * 0.06))) } })
  const pdf = async () => { const p = await window.api.saveAs({ name: `${note.title} (ściąga)`, ext: 'pdf', data: 'pdf' }).catch(e => { toast('Nie udało się zapisać: ' + e.message) }); if (p) toast('Zapisano: ' + p) }
  return <div className="sheetv"><header className="ed-head"><button className="ghost" title="Wróć do notatki" onClick={() => go('notatka', { id: note.id })}><I.ArrowLeft size={20} /></button><h1>Ściąga: {note.title}</h1>{off.length > 0 && <button className="btn" onClick={() => setOff([])}><I.RotateCcw size={17} /> Przywróć usunięte ({off.length})</button>}<button className="btn" disabled={!list.length} onClick={() => window.print()}><I.Printer size={18} /> Drukuj</button><button className="btn primary" disabled={!list.length} onClick={pdf}><I.FileDown size={18} /> Zapisz PDF</button></header>
    {!list.length ? <div className="empty"><p>W tej notatce nie widzę definicji, liczb ani wyjątków.</p><button className="btn primary" onClick={() => go('popraw', { id: note.id })}>Popraw notatkę</button></div> : <div className="desk-area"><p className="hint tip">Jedna strona A4. Kliknij pozycję, żeby ją usunąć.{cut > 0 && ` Nie zmieściło się: ${Math.min(cut, list.length)} ${plural(cut, 'pozycja', 'pozycje', 'pozycji')}. Usuń mniej ważne, a wskoczą.`}</p>
      <article className="a4"><h1>{note.title}</h1><div className="cols" ref={box} style={{ fontSize: size + 'pt' }}>{kinds.map(k => kept[k].length > 0 && <section key={k} className={`c-${k}`}><h2>{H[k]}</h2>{kept[k].map(x => <button key={x.id} title="Usuń ze ściągi" onClick={() => setOff([...off, x.id])}>{x.head && <b>{x.head}</b>}{x.head && ' '}{x.t}</button>)}</section>)}</div></article></div>}</div>
}
