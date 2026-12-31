import React, { useState } from 'react'
import { createPortal } from 'react-dom'
import { Check } from 'lucide-react'
import { Dialog } from './ui.jsx'
import { NAZWY } from './lib/korekta.js'
import { zastosujW, znajdz } from './editor/autokorekta.js'
import { toast } from './store.js'
import { plural } from './lib/learn.js'
// Lista znalezionych miejsc: każde widać w zdaniu i każde można odznaczyć
export default function Korekta({ ed, onApply, onClose }) {
  const [l] = useState(() => znajdz(ed)), [off, setOff] = useState(new Set()), [max, setMax] = useState(60), n = l.length - off.size
  const flip = ks => { const x = new Set(off), all = ks.every(k => !x.has(k)); ks.forEach(k => (all ? x.add(k) : x.delete(k))); setOff(x) }
  const run = () => { onApply?.(); zastosujW(ed, l.filter((_, i) => !off.has(i))); toast(`Poprawiono ${n} ${plural(n, 'miejsce', 'miejsca', 'miejsc')}`, { label: 'Cofnij', run: () => ed.isDestroyed || ed.commands.undo() }); onClose() }
  const gr = Object.entries(NAZWY).map(([k, v]) => [k, v, l.map((e, i) => (e.g === k ? i : -1)).filter(i => i >= 0)]).filter(x => x[2].length)
  return createPortal(<Dialog wide title="Popraw pisownię" onClose={onClose}>{!l.length ? <p>Nic do poprawienia. Program sprawdza przecinki, odstępy, wielkie litery i częste literówki.</p> : <>
    <div className="chips">{gr.map(([k, v, ids]) => <label key={k}><input type="checkbox" checked={ids.every(i => !off.has(i))} onChange={() => flip(ids)} />{v} ({ids.length})</label>)}</div>
    <ul className="korl">{l.slice(0, max).map((e, i) => <li key={i}><label><input type="checkbox" checked={!off.has(i)} onChange={() => flip([i])} /><span>{e.przed}{e.bylo.trim() && <s>{e.bylo}</s>}{e.s ? <ins>{e.s === ' ' ? '\u2423' : e.s}</ins> : !e.bylo.trim() && <s>{'\u2423'}</s>}{e.po}</span></label></li>)}</ul>
    {l.length > max && <button className="link" onClick={() => setMax(max + 200)}>Pokaż więcej (jeszcze {l.length - max})</button>}
    <div className="row end"><button className="btn" onClick={onClose}>Anuluj</button><button className="btn primary" disabled={!n} onClick={run}><Check size={18} /> Popraw {n} {plural(n, 'miejsce', 'miejsca', 'miejsc')}</button></div></>}</Dialog>, document.body)
}
