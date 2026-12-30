import React, { useState } from 'react'
import * as I from 'lucide-react'
import { useStore, SUBJECTS } from './store.js'
import { Dialog } from './ui.jsx'
import { hm, start, stop, useFocus } from './lib/focus.js'
import { iso } from './lib/learn.js'
export function FocusBox() {
  const f = useFocus(), { db, notes } = useStore(), [ask, setAsk] = useState(false), subs = [...new Set([...notes.map(n => n.subject).filter(Boolean), ...Object.keys(SUBJECTS)])]
  const [s, setS] = useState(''), [t, setT] = useState('25/5'), today = Object.values(db.focus[iso(new Date())] || {}).reduce((a, b) => a + b, 0)
  if (f) { const l = Math.max(0, Math.ceil((f.end - f.now) / 1000)), rest = f.phase === 'przerwa'; return <div className={`focus ${rest ? 'rest' : ''}`} role="timer" aria-label={rest ? 'Przerwa' : 'Nauka'}><span>{rest ? 'Przerwa' : f.subject}</span><b>{Math.floor(l / 60)}:{String(l % 60).padStart(2, '0')}</b><span className="level-bar"><i style={{ width: `${(100 * (f.now - f.from)) / (f.end - f.from)}%` }} /></span><button className="btn small" onClick={stop}>{rest ? 'Pomiń przerwę' : 'Zakończ'}</button></div> }
  return <><button onClick={() => { setS(s || subs[0]); setAsk(true) }}><I.Timer size={20} />Skupienie{today > 0 && <small className="ft">{hm(today)}</small>}</button>
    {ask && <Dialog title="Tryb skupienia" onClose={() => setAsk(false)}><form className="form" onSubmit={e => { e.preventDefault(); const [min, rest] = t.split('/').map(Number); start({ subject: s, min, rest }); setAsk(false) }}><p>Licznik zostaje w menu, a Ty możesz pisać, czytać albo robić quiz. Na koniec dostaniesz powiadomienie.</p><label className="fld">Czego się uczysz?<select value={s} onChange={e => setS(e.target.value)}>{subs.map(x => <option key={x}>{x}</option>)}<option>Inne</option></select></label><div className="radios">{[['25/5', '25 minut nauki, 5 przerwy'], ['50/10', '50 minut nauki, 10 przerwy'], ['15/3', '15 minut nauki, 3 przerwy']].map(([k, l]) => <label key={k}><input type="radio" name="tempo" checked={t === k} onChange={() => setT(k)} /><span><b>{l}</b></span></label>)}</div><div className="row end"><button className="btn primary"><I.Play size={17} /> Zaczynam</button></div></form></Dialog>}</>
}
