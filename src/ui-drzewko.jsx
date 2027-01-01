import React, { useMemo, useState } from 'react'
import * as I from 'lucide-react'
import { czytaj, idz } from './lib/drzewko.js'
import { LawText } from './ui-law.jsx'
// Przechodzenie drzewka klik po kliku. droga: wzór z kazusu; przy pomyłce program mówi od razu i prowadzi dobrą drogą
export function Klikaj({ d, def = '', wzor, onKoniec }) {
  const [dr, setDr] = useState([]), [zle, setZle] = useState([]), n = idz(d, dr), kon = n && !n.odp.length
  const wybierz = i => {
    const dobra = wzor ? n.odp.findIndex(o => o.l.toLowerCase() === wzor[dr.length]) : i, ok = dobra === i, nowa = [...dr, dobra], bledy = ok ? zle : [...zle, dr.length]
    setDr(nowa); setZle(bledy); if (!idz(d, nowa).odp.length) onKoniec?.(bledy.length)
  }
  const wroc = k => { setDr(dr.slice(0, k)); setZle(zle.filter(x => x < k)) }
  return <div className="klik">
    <ol className="klik-d">{dr.map((i, k) => { const w = idz(d, dr.slice(0, k)); return <li key={k} className={zle.includes(k) ? 'zle' : ''}>{wzor ? <span>{w.t}</span> : <button title="Wróć do tego pytania" onClick={() => wroc(k)}>{w.t}</button>}<b className={`odp-${w.odp[i].l.toLowerCase()}`}>{w.odp[i].l}</b>{zle.includes(k) && <small>tu była pomyłka</small>}</li> })}</ol>
    <div key={dr.join()} className={kon ? 'klik-k' : 'klik-p'} role="status">{kon ? <><I.Flag size={22} /><p><LawText def={def}>{n.t}</LawText></p></> : <><h3><LawText def={def}>{n.t}</LawText></h3><div className="row">{n.odp.map((o, i) => <button key={i} className={`btn ${/^tak$/i.test(o.l) ? 'good' : /^nie$/i.test(o.l) ? 'bad' : ''}`} onClick={() => wybierz(i)}>{o.l[0].toUpperCase() + o.l.slice(1)}</button>)}</div></>}</div>
    {dr.length > 0 && !wzor && <div className="row"><button className="btn small" onClick={() => wroc(dr.length - 1)}><I.Undo2 size={16} /> Cofnij</button><button className="btn small" onClick={() => wroc(0)}><I.RotateCcw size={16} /> Od początku</button></div>}</div>
}
// Przycisk pod drzewkiem w notatce
export function Przejdz({ text }) {
  const [on, setOn] = useState(false), d = useMemo(() => czytaj(text), [text]); if (!d?.odp.length) return null
  return <div className="przejdz" contentEditable={false}>{on ? <Klikaj d={d} /> : null}<button className="btn small" onClick={() => setOn(!on)}>{on ? <><I.X size={16} /> Zwiń</> : <><I.Play size={16} /> Przejdź krok po kroku</>}</button></div>
}
