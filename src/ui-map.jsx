import React from 'react'
import { KOLOR, sections } from './lib/plan.js'
import { go } from './store.js'
import { plural } from './lib/learn.js'
// Mapa słabych punktów: kafel to dział, szerokość to liczba pytań, kolor to poziom
export function SpotMap({ notes }) {
  const all = notes.map(n => [n, sections(n)]).filter(x => x[1].length)
  if (!all.length) return <p className="hint">Mapa pojawi się, gdy z notatek powstaną pytania.</p>
  return <div className="wmap">{all.map(([n, ss]) => <div key={n.id}>{notes.length > 1 && <h3>{n.title}</h3>}<div className="tiles">{ss.map(s => <button key={s.sec} className={`tile w-${s.k}`} style={{ flexGrow: s.all }} title={`${s.sec}: ${KOLOR[s.k].toLowerCase()}, ${s.all} ${plural(s.all, 'pytanie', 'pytania', 'pytań')}. Kliknij, żeby poćwiczyć.`} onClick={() => go('quiz', { id: n.id, sec: s.sec })}><b>{s.sec}</b><span>{s.seen ? `${s.p}%` : 'nowe'}</span></button>)}</div></div>)}<Legend /></div>
}
export const Legend = () => <p className="wleg">{Object.entries(KOLOR).map(([k, l]) => <span key={k}><i className={`w-${k}`} />{l}</span>)}</p>
