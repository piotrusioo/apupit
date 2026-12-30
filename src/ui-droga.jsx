import React, { useEffect, useMemo, useState } from 'react'
import * as I from 'lucide-react'
import { go, setSettings, useStore } from './store.js'
import { droga } from './lib/droga.js'
import { iso, nice, parse, plural } from './lib/learn.js'
export function useDroga() { const { db, notes } = useStore(); return useMemo(() => droga({ db, notes }), [notes, db.rekordy, db.days]) }
// Pasek „ile zostało”: na pulpicie i w pokoju
export function DrogaPasek({ name }) {
  const d = useDroga()
  return <button className="droga-p" onClick={() => go('droga')}><span className="dp-g"><b>{name}: {d.me.n}</b>{d.next && <em>{d.pct}%</em>}</span>{d.next && <progress max="100" value={d.pct} aria-label={`Do awansu na ${d.next.d}`} />}<span className="hint">{!d.next ? 'Najwyższy stopień zdobyty.' : d.ready ? `Może zdawać na ${d.next.d}!` : `Do ${d.next.d} brakuje: ${d.brak}`}</span></button>
}
// Licznik do wakacji, tylko na komputerze. Domyślnie najbliższy 1 lipca
export function Wakacje() {
  const { db } = useStore(), [now, setNow] = useState(Date.now()), [edit, setEdit] = useState(false); useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const n = new Date(now), lip = y => `${y}-07-01`, day = db.settings.wakacje || (iso(n) > lip(n.getFullYear()) ? lip(n.getFullYear() + 1) : lip(n.getFullYear())), s = Math.max(0, Math.floor((parse(day) - now) / 1000)), P = [[Math.floor(s / 86400), 'dzień', 'dni', 'dni'], [Math.floor(s / 3600) % 24, 'godzina', 'godziny', 'godzin'], [Math.floor(s / 60) % 60, 'minuta', 'minuty', 'minut'], [s % 60, 'sekunda', 'sekundy', 'sekund']]
  return <section className="wakacje" aria-label="Licznik do wakacji"><I.TreePalm size={34} /><div className="wk-t"><b>{s ? 'Do wakacji' : 'Są wakacje!'}</b>{edit ? <input type="date" autoFocus aria-label="Początek wakacji" value={day} onChange={e => e.target.value && setSettings({ wakacje: e.target.value })} onBlur={() => setEdit(false)} onKeyDown={e => /Enter|Escape/.test(e.key) && setEdit(false)} /> : <button className="inline" title="Zmień datę" onClick={() => setEdit(true)}>{nice(day, { day: 'numeric', month: 'long', year: 'numeric' })}</button>}</div>{s > 0 && <div className="wk-l" role="timer">{P.map(([v, ...f]) => <span key={f[0]}><strong>{v}</strong>{plural(v, ...f)}</span>)}</div>}</section>
}
