import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import * as I from 'lucide-react'
import { get, go, setSettings, toast, useStore, watch } from './store.js'
import { Kotek } from './cat.jsx'
import { widgetData } from './lib/widget.js'
import { iso } from './lib/learn.js'
// Android nie narysuje SVG w widgecie, więc dostaje gotowy obrazek zwierzaka w dzisiejszym ubraniu
async function picture(m) {
  const box = document.createElement('div'), root = createRoot(box); flushSync(() => root.render(<Kotek m={m} w={360} still />))
  const svg = box.querySelector('svg'); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('height', 360); const src = new XMLSerializer().serializeToString(svg); root.unmount()
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src); await img.decode()
  const c = document.createElement('canvas'); c.width = c.height = 360; c.getContext('2d').drawImage(img, 0, 0, 360, 360); return c.toDataURL('image/png').split(',')[1]
}
let last = '', timer, busy = false
async function push() {
  if (busy || !get().ready) return; busy = true
  try {
    const { db } = get(), d = widgetData(get()), key = JSON.stringify([d, db.pet?.kind, db.settings.ubrania]); if (key === last) return
    const obrazki = {}; for (const m of new Set(Object.values(d.dni).map(x => x.m))) obrazki[m] = await picture(m)
    await window.api.widget('zapisz', { dane: JSON.stringify(d), obrazki }); last = key
  } catch (e) { console.warn('widget', e) } finally { busy = false }
}
const later = (ms = 2500) => { clearTimeout(timer); timer = setTimeout(push, ms) }
// Dotknięcie widgetu otwiera od razu właściwe miejsce
async function goal() { const { cel } = await window.api.widget('cel').catch(() => ({})) || {}; if (cel === 'quiz') go('quiz', get().notes.some(n => (n.questions || []).some(q => q.seen)) ? { due: true } : undefined); else if (cel === 'pokoj' || cel === 'plan') go(cel) }
export function initWidget() {
  if (!window.api.phone || window.api.web) return
  watch(() => later()); later(600); goal()
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); push() } else { later(600); setTimeout(goal, 150) } })
}
const KINDS = [['zwierzak', 'Zwierzak', 'Humor i życie'], ['nauka', 'Nauka na dziś', 'Powtórki, cel i seria'], ['licznik', 'Do egzaminu', 'Ile dni zostało']]
export function WidgetBox() {
  const s = useStore(), { db } = s, d = widgetData(s), t = d.dni[iso(new Date())], [can, setCan] = useState(true); useEffect(() => { window.api.widget('stan').then(r => setCan(r?.dodawanie !== false)) }, [])
  const add = async rodzaj => { await push(); const r = await window.api.widget('dodaj', { rodzaj }).catch(() => ({})); if (!r?.ok) toast('Przytrzymaj puste miejsce na ekranie głównym, wybierz „Widgety” i znajdź apupit.') }
  const face = k => k === 'licznik' ? <><strong>{t.liczba || '§'}</strong><span>{t.opis || 'Dodaj egzamin w kalendarzu'}</span></> : k === 'zwierzak' ? <><Kotek m={t.m} w={78} still /><b>{d.imie}</b><span>{d.droga}</span><i>{t.serca}</i></> : <><Kotek m={t.m} w={66} still /><div><b>{t.czeka}</b><progress max={d.ile} value={t.zrobione} aria-label="Cel dnia" /><span>{t.cel}</span><span>{t.seria}</span></div></>
  return <><p>Zwierzak, powtórki i odliczanie na ekranie głównym telefonu. Dotknięcie widgetu otwiera pokój, powtórkę albo plan.</p>
    <div className="seg" role="radiogroup" aria-label="Tło widgetu">{[['ciemny', 'Granat'], ['jasny', 'Papier'], ['szklo', 'Szkło']].map(([v, l]) => <button key={v} role="radio" aria-checked={d.styl === v} onClick={() => setSettings({ widget: v })}>{l}</button>)}</div>
    <div className="widy">{KINDS.map(([k, n, o]) => <div key={k}><div className={`wid w-${k} s-${d.styl}`} aria-hidden="true">{face(k)}</div><div><b>{n}</b><span className="hint">{o}</span></div><button className="btn small" onClick={() => add(k)}><I.Plus size={16} /> Dodaj</button></div>)}</div>
    {!can && <p className="hint">Ten ekran główny nie pozwala dodać widgetu przyciskiem. Przytrzymaj puste miejsce, wybierz „Widgety” i znajdź apupit.</p>}<p className="hint">Widget odświeża się po każdej zmianie w programie i sam co pół godziny.</p></>
}
