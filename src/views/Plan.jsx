import React, { useEffect, useState } from 'react'
import * as I from 'lucide-react'
import { useStore, go, ensureQuestions, setSettings } from '../store.js'
import { Desk, Plate } from '../ui.jsx'
import { SpotMap } from '../ui-map.jsx'
import { Form } from './Calendar.jsx'
import { BIG, TYPES, daysTo, iso, nice, plural } from '../lib/learn.js'
import { examPlan } from '../lib/plan.js'

const VERDICT = { spokojnie: ['Zdążysz spokojnie', I.CircleCheck], mocniej: ['Zdążysz, ale przyspiesz', I.Gauge], ciasno: ['Będzie ciasno', I.TriangleAlert], pusto: ['Brakuje pytań', I.TriangleAlert] }
const GOALS = [10, 20, 30, 50, 80]
export const planFor = (ev, notes, goal) => examPlan(ev, notes.filter(n => ev.noteIds?.includes(n.id)), goal)
export default function Plan({ view }) {
  const { db, notes } = useStore(), [form, setForm] = useState(null), goal = db.settings.goal || 20
  const evs = db.events.filter(e => BIG.includes(e.type) && daysTo(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)), [id, setId] = useState(view.id)
  const ev = evs.find(e => e.id === id) || evs.find(e => e.noteIds?.length) || evs[0], mine = ev ? notes.filter(n => ev.noteIds?.includes(n.id)) : []
  useEffect(() => { mine.forEach(n => { if (n.qRev !== n.rev) ensureQuestions(n.id) }) }, [mine.map(n => n.id + n.rev).join()])
  const fresh = () => { const d = new Date(); d.setDate(d.getDate() + 14); setForm({ type: 'egzamin', title: '', date: iso(d), time: '', subject: '', noteIds: [], checklist: [] }) }
  const p = ev && planFor(ev, notes, goal), top = p && Math.max(1, p.peak), V = p && VERDICT[p.state], up = p && GOALS.find(g => g >= p.avg)
  return <div className="page plan"><header className="head"><h1>Plan do egzaminu</h1><button className="btn primary" onClick={fresh}><I.CalendarPlus size={18} /> Dodaj egzamin</button></header>
    {!ev ? <div className="empty"><Desk /><p>Podaj datę i notatki. Program rozpisze, ile zrobić każdego dnia, i powie, czy zdążysz.</p><button className="btn primary" onClick={fresh}>Zaplanuj pierwszy egzamin</button></div> : <>
      {evs.length > 1 && <div className="seg evs">{evs.map(e => <button key={e.id} aria-selected={e.id === ev.id} onClick={() => setId(e.id)}>{e.title}</button>)}</div>}
      <div className="home-top"><Plate as="button" className="count" title="Zmień termin albo notatki" onClick={() => setForm(ev)}><strong>{p.D}</strong><span><b>{p.D === 0 ? 'To dzisiaj' : plural(p.D, 'dzień', 'dni', 'dni')}</b><span>{TYPES[ev.type][0]}: {ev.title}</span><small>{nice(ev.date, { weekday: 'long', day: 'numeric', month: 'long' })}</small></span></Plate>
        <section className={`panel verdict v-${p.state}`}><h2>{React.createElement(V[1], { size: 26 })} {V[0]}</h2>{p.state === 'pusto' ? <><p>{mine.length ? 'Z tych notatek nie powstały żadne pytania. Popraw je albo dołóż pytania z AI.' : 'Wybierz notatki, które obowiązują na tym egzaminie.'}</p><button className="btn primary" onClick={() => (mine.length ? go('popraw', { id: mine[0].id }) : setForm(ev))}>{mine.length ? 'Popraw notatkę' : 'Wybierz notatki'}</button></> : <>
          <p>Wychodzi średnio <b>{p.avg}</b> {plural(p.avg, 'pytanie', 'pytania', 'pytań')} dziennie, a Twój cel to {goal}. Umiesz teraz <b>{p.level}%</b>, nowych zostało {p.left} z {p.total}.</p>
          {p.avg > goal && (up ? <button className="link" onClick={() => setSettings({ goal: up })}><I.Target size={16} /> Podnieś cel dzienny do {up}</button> : <p className="hint">Zacznij od działów czerwonych na mapie niżej. Odpuść te, które są mniej ważne.</p>)}
          {p.today.length ? <button className="btn primary" onClick={() => go('quiz', { plan: ev.id })}><I.Play size={17} /> Zrób dzisiejszą porcję ({p.today.length})</button> : <p className="ok"><I.CircleCheck size={18} /> Dzisiejsza porcja zrobiona</p>}</>}</section></div>
      {p.state !== 'pusto' && <><section className="panel"><h2>Dzień po dniu</h2><p className="wleg"><span><i className="d-new" />Nowe pytania</span><span><i className="d-rev" />Powtórki</span></p>
        <div className="days" role="table">{p.days.map((d, i) => <div key={d.date} role="row" className={`pday ${i ? '' : 'now'}`}><b role="cell">{i === 0 ? 'Dzisiaj' : i === 1 ? 'Jutro' : nice(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b><span role="cell" className="dbar" title={`Nowe: ${d.fresh}, powtórki: ${d.rev}`}>{d.fresh > 0 && <i className="d-new" style={{ width: `${(100 * d.fresh) / top}%` }} />}{d.rev > 0 && <i className="d-rev" style={{ width: `${(100 * d.rev) / top}%` }} />}</span><em role="cell">{d.fresh + d.rev || 'wolne'}</em><span role="cell" className="dsec">{d.extra && <b>{d.extra}{d.secs.length ? '. ' : ''}</b>}{d.secs.slice(0, 3).join(', ')}{d.secs.length > 3 && ` i ${d.secs.length - 3} więcej`}</span></div>)}</div><p className="hint">Plan przelicza się sam po każdym quizie. Liczba powtórek to prognoza przy dobrych odpowiedziach. Błędy wracają szybciej.</p></section>
        <section className="panel"><h2>Mapa słabych punktów</h2><SpotMap notes={mine} /></section><div className="row"><button className="btn" onClick={() => go('quiz', { exam: mine.map(n => n.id) })}><I.GraduationCap size={18} /> Egzamin próbny z tych notatek</button><button className="btn" onClick={() => go('sciaga', { id: mine[0].id })}><I.ScrollText size={18} /> Ściąga na jedną stronę</button></div></>}</>}
    {form && <Form ev={form} plain onClose={() => setForm(null)} />}</div>
}
