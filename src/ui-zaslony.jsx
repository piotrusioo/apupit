import React, { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Trash2 } from 'lucide-react'
import { Dialog } from './ui.jsx'
import { uid } from './lib/inline.js'
const pos = z => ({ left: z.x + '%', top: z.y + '%', width: z.w + '%', height: z.h + '%' }), lim = (x, a, b) => Math.min(b, Math.max(a, x))
// W quizie zasłonięte jest wszystko, a pytanie dotyczy jednego pola. Pozostałe nie zdradzają odpowiedzi
export const Obraz = ({ src, pola, focus, odkryj }) => <div className="zasl"><img src={src} alt="Obrazek z notatki z zasłoniętymi fragmentami" />{pola.map(z => (z.id === focus ? <i key={z.id} className={odkryj ? 'odk' : 'zapyt'} style={pos(z)}>{!odkryj && '?'}</i> : <i key={z.id} style={pos(z)} />))}</div>
export function Zaslony({ src, pola, onSave, onClose }) {
  const [l, setL] = useState(pola), [on, setOn] = useState(null), [rys, setRys] = useState(null), box = useRef(), d = useRef(null), at = e => { const r = box.current.getBoundingClientRect(); return [lim((100 * (e.clientX - r.left)) / r.width, 0, 100), lim((100 * (e.clientY - r.top)) / r.height, 0, 100)] }
  const down = e => {
    if (d.current || e.button > 0) return; const [x, y] = at(e), id = e.target.dataset?.id, z = l.find(q => q.id === id); e.preventDefault(); box.current.setPointerCapture(e.pointerId)
    if (z) { d.current = { id, x, y, z, how: e.target.dataset.rog ? 'rog' : 'ruch' }; setOn(id) } else { const n = { id: uid(), x, y, w: 0, h: 0, t: '' }; d.current = { id: n.id, x, y, z: n, how: 'nowe' }; setL([...l, n]); setRys(n.id); setOn(n.id) }
  }
  const move = e => {
    const c = d.current; if (!c) return; const [x, y] = at(e), { z } = c, dx = x - c.x, dy = y - c.y
    const p = c.how === 'ruch' ? { x: lim(z.x + dx, 0, 100 - z.w), y: lim(z.y + dy, 0, 100 - z.h) } : c.how === 'rog' ? { w: lim(z.w + dx, 2, 100 - z.x), h: lim(z.h + dy, 2, 100 - z.y) } : { x: Math.min(x, c.x), y: Math.min(y, c.y), w: Math.abs(dx), h: Math.abs(dy) }
    setL(l => l.map(q => (q.id === c.id ? { ...q, ...p } : q)))
  }
  // lista pod obrazkiem rośnie dopiero po puszczeniu, bo inaczej obrazek uciekałby spod palca
  // samo kliknięcie nie robi zasłony
  const up = () => { const c = d.current; d.current = null; setRys(null); if (c?.how === 'nowe') setL(l => l.filter(q => q.id !== c.id || (q.w >= 1.5 && q.h >= 1.5))) }
  const del = id => setL(l.filter(q => q.id !== id))
  // osobno od paska narzędzi, żeby nie brać jego wyglądu
  return createPortal(<Dialog wide firm title="Zasłoń fragmenty obrazka" onClose={onClose}><p>Przeciągnij po obrazku, żeby zasłonić podpis albo kawałek schematu. Każda zasłona to jedno pytanie w quizie.</p>
    <div className="zaslbox"><div className="zasl edyt" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><img src={src} alt="Obrazek z notatki" draggable={false} />{l.map((z, i) => <i key={z.id} data-id={z.id} className={on === z.id ? 'on' : ''} style={pos(z)}>{i + 1}<u data-id={z.id} data-rog="1" /></i>)}</div></div>
    {l.some(z => z.id !== rys) && <ol className="zlista">{l.map((z, i) => z.id !== rys && <li key={z.id} className={on === z.id ? 'on' : ''}><b>{i + 1}</b><input value={z.t} maxLength={200} placeholder="Co jest pod spodem? (możesz zostawić puste)" aria-label={`Odpowiedź do zasłony ${i + 1}`} onFocus={() => setOn(z.id)} onChange={e => setL(l.map(q => (q.id === z.id ? { ...q, t: e.target.value } : q)))} /><button className="ghost" title="Usuń zasłonę" onClick={() => del(z.id)}><Trash2 size={17} /></button></li>)}</ol>}
    <div className="row end"><button className="btn" onClick={onClose}>Anuluj</button><button className="btn primary" onClick={() => onSave(l.map(z => ({ ...z, x: +z.x.toFixed(2), y: +z.y.toFixed(2), w: +z.w.toFixed(2), h: +z.h.toFixed(2), t: z.t.trim() })))}>Zapisz zasłony</button></div></Dialog>, document.body)
}
