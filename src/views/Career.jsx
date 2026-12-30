import React, { useEffect, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { earn, ensureQuestions, get, go, setDb, useStore } from '../store.js'
import { usePet } from '../ui-pet.jsx'
import { Zywy } from '../cat.jsx'
import { Stars, startPlay } from '../ui-gra.jsx'
import { memo, pile } from '../lib/pokoj.js'
import { career, reached, record, routes, stars } from '../lib/kariera.js'
import { plural } from '../lib/learn.js'
import { Crush } from './Crush.jsx'
import { Profesor, Trial } from './Trial.jsx'
const STEP = 124, xOf = i => 50 + Math.sin(i * 1.05) * 27
const load = () => { const l = get().notes.map(n => ensureQuestions(n.id) || n); return routes(l, pile(l, get().db.events)) }
export default function Career() {
  const { db } = useStore(), pet = usePet(), [ts, setTs] = useState(null), [s, setS] = useState(0), [run, setRun] = useState(null), [end, setEnd] = useState(null), [box, setBox] = useState(null), paid = useRef(true), now = useRef()
  useEffect(() => { setTs(load()) }, []); useEffect(() => { now.current?.scrollIntoView({ block: 'center' }) }, [ts, s, run, end])
  const back = <button className="ghost" title="Wróć do gier" onClick={() => go('gra')}><I.ArrowLeft size={20} /></button>
  if (!ts) return null
  if (pet.down) return <div className="page"><div className="empty"><Zywy m={-1} w={150} /><p>{pet.name} leży bez sił. Zrób dzisiaj {pet.need} odpowiedzi, a wstanie na rozprawę.</p><button className="btn primary" onClick={() => go('quiz')}>Zrób quiz</button></div></div>
  if (!ts.length) return <div className="page"><header className="head">{back}<h1>Kariera prawnika</h1></header><div className="empty"><Zywy m={pet.m} w={150} /><p>Trasa powstaje z działów Twoich notatek. Dodaj notatkę, w której jest co najmniej pięć pojęć albo wyliczeń.</p><button className="btn primary" onClick={() => go('notatki')}>Otwórz notatki</button></div></div>
  const t = ts[Math.min(s, ts.length - 1)], all = [...t.levels, t.boss], at = reached(db.rekordy, t), me = career(db.rekordy, ts)
  const start = i => { setBox(null); setEnd(null); paid.current = startPlay(); setRun(i) }
  const done = r => { const l = all[run], was = career(get().db.rekordy, ts).name, coins = paid.current ? Math.min(15, r.coins) : 0; earn(coins); if (r.ok) setDb(d => ({ rekordy: record(d.rekordy, l, r.stars) })); const is = career(get().db.rekordy, ts).name; setEnd({ ...r, coins, i: run, up: is !== was ? is : '' }); setTs(load()); setRun(null) }
  if (run != null) { const l = all[run]; return l.boss ? <Trial key={run} all={l.qs} subject={t.subject} pet={pet} onDone={done} /> : <Crush key={run} all={l.qs} words={memo(l.qs).filter(x => x.b.length > 11 && !x.t.startsWith('Uzupełnij'))} level={run + 1} title={l.name} pet={pet} onDone={done} /> }
  if (end) { const more = end.ok && end.i + 1 < all.length; return <div className="page gra-start"><header className="head"><button className="ghost" title="Wróć na mapę" onClick={() => setEnd(null)}><I.ArrowLeft size={20} /></button><h1>{all[end.i].name}</h1></header><section className="panel"><h2>{end.title}</h2>{end.ok && <Stars n={end.stars} size={38} />}{end.up && <p className="awans"><I.Award size={22} /> Awans! Od dziś: <b>{end.up}</b></p>}<p>{paid.current ? `${pet.name} dostaje ${end.coins} ${plural(end.coins, 'monetę', 'monety', 'monet')}.` : 'Monety na dziś już zebrane, ale gwiazdki się liczą.'}</p>
    <Zywy m={pet.m} w={120} /><div className="row"><button className="btn primary" autoFocus onClick={() => start(more ? end.i + 1 : end.i)}><I.Play size={17} /> {more ? (all[end.i + 1].boss ? 'Na rozprawę' : 'Następny poziom') : 'Jeszcze raz'}</button><button className="btn" onClick={() => setEnd(null)}>Mapa</button></div>{end.bad.length > 0 && <><h3>Wróci do powtórki</h3><ul className="plain">{end.bad.slice(0, 6).map((b, i) => <li key={i}><span><b>{b.t}</b> {b.d}</span></li>)}</ul></>}</section></div> }
  const H = all.length * STEP + 30, path = all.map((_, i) => [xOf(i), i * STEP + 62]).reduce((a, [x, y], i, l) => a + (i ? `C${l[i - 1][0]} ${y - STEP / 2} ${x} ${y - STEP / 2} ${x} ${y}` : `M${x} ${y}`), '')
  return <div className="page kariera"><header className="head">{back}<h1>Kariera prawnika</h1></header>
    <section className="panel ranga"><Zywy m={pet.m} w={72} /><div><h2>{me.name}</h2><progress max={me.next ? me.next[0] - me.from : 1} value={me.next ? me.n - me.from : 1} aria-label="Do awansu" /><span className="hint">{me.next ? `${me.next[1]} za ${me.next[0] - me.n} ${plural(me.next[0] - me.n, 'gwiazdkę', 'gwiazdki', 'gwiazdek')}` : 'Wyżej już się nie da.'}</span></div><b className="ile"><I.Star size={22} /> {me.n}</b></section>
    {ts.length > 1 && <div className="seg trasy" role="tablist" aria-label="Przedmiot">{ts.map((x, i) => <button key={x.subject} role="tab" aria-selected={x === t} onClick={() => { setS(i); setBox(null) }}>{x.subject}</button>)}</div>}
    <div className="mapa" style={{ height: H }}><svg viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" aria-hidden="true"><path d={path} /><path className="tor2" d={path} /></svg>
      {all.map((l, i) => { const x = xOf(i), n = stars(db.rekordy, l), open = i <= at; return <React.Fragment key={l.keys[0]}><button className={`stacja ${l.boss ? 'szef' : ''} ${n ? 'ma' : ''} ${i === at ? 'tu' : ''}`} ref={i === at ? now : null} disabled={!open} style={{ left: x + '%', top: i * STEP + 62 }} aria-label={`${l.boss ? 'Rozprawa z profesorem' : `Poziom ${i + 1}: ${l.name}`}${open ? '' : ', zamknięty'}`} onClick={() => setBox(i)}>{!open ? <I.Lock size={24} /> : l.boss ? <Profesor w={72} /> : <b>{i + 1}</b>}</button>
        {i === at && <span className="pionek" style={{ left: x + '%', top: i * STEP + 26 }}><Zywy m={pet.m} w={58} /></span>}<div className={`opis-s ${x > 50 ? 'lewo' : ''}`} style={{ top: i * STEP + 62, ...(x > 50 ? { right: `calc(${100 - x}% + 50px)` } : { left: `calc(${x}% + 50px)` }) }}><span>{l.boss ? 'Rozprawa z profesorem' : l.name}</span>{open && <Stars n={n} />}</div></React.Fragment> })}</div>
    {box != null && <div className="start-p" role="dialog" aria-label="Zacząć poziom?"><div><b>{all[box].boss ? 'Rozprawa z profesorem' : `${box + 1}. ${all[box].name}`}</b><span className="hint">{all[box].boss ? 'Pyta z całego przedmiotu, najpierw z tego, co idzie Ci najgorzej.' : `Pytania w tym dziale: ${all[box].qs.length}`}</span></div><button className="btn primary" autoFocus onClick={() => start(box)}><I.Play size={17} /> Gram</button><button className="ghost" title="Zamknij" onClick={() => setBox(null)}><I.X size={20} /></button></div>}</div>
}
