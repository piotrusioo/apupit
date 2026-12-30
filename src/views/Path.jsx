import React, { useEffect, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { ensureQuestions, get, go, setDb, useStore } from '../store.js'
import { Kotek, Zywy, react } from '../cat.jsx'
import { usePet } from '../ui-pet.jsx'
import { useDroga } from '../ui-droga.jsx'
import { Bar, mark, sound } from '../ui-gra.jsx'
import { wear } from '../lib/pokoj.js'
import { shuffle } from '../lib/quiz.js'
import { plural } from '../lib/learn.js'
import { DROGA, ILE, awans, stopien, zdane, zestaw } from '../lib/droga.js'
import { Profesor } from './Trial.jsx'
const upTo = i => DROGA.slice(0, i + 1).reduce((a, s) => s.stroj.reduce(wear, a), []).filter(k => i < 1 || k !== 'plecak')
export default function Path() {
  const { db } = useStore(), pet = usePet(), d = useDroga(), [qs, setQs] = useState(null), [end, setEnd] = useState(null)
  useEffect(() => { get().notes.forEach(n => ensureQuestions(n.id)) }, [])
  const start = () => { setEnd(null); setQs(zestaw(get().notes).map(({ nid, q }) => ({ nid, id: q.id, t: q.q, a: q.answer, why: q.explain, opts: q.type === 'tf' ? ['Prawda', 'Fałsz'] : shuffle([...new Set([q.answer, ...q.wrong])].slice(0, 5)) }))) }
  const done = r => { const ok = zdane(r.good, r.all); if (ok) { setDb(x => awans(x, wear)); sound('wygrana') } setQs(null); setEnd({ ...r, ok }) }
  if (qs) return <Exam qs={qs} next={d.next} pet={pet} onDone={done} />
  if (end) { const s = DROGA[stopien(db)]; return <div className="page gra-start"><header className="head"><button className="ghost" title="Wróć do drogi" onClick={() => setEnd(null)}><I.ArrowLeft size={20} /></button><h1>{end.ok ? 'Awans!' : 'Egzamin na awans'}</h1></header>
    <section className={`panel ${end.ok ? 'dyplom-p' : ''}`}>{end.ok ? <><Zywy m={Math.max(3, pet.m)} w={190} /><p className="dp-k">Komisja postanawia, że</p><h2>{pet.name}</h2><p className="dp-k">zostaje {s.z}</p><p>Wynik: {end.good} z {end.all}. Nowe rzeczy są w szafie i w pokoju.</p></> : <><h2>{end.quit ? 'Egzamin przerwany' : `${end.good} z ${end.all}`}</h2><p>Do awansu trzeba {Math.ceil(end.all * 0.7)}. Możesz podejść jeszcze raz, pytania będą inne.</p><Zywy m={pet.m} w={130} /></>}
      <div className="row">{end.ok ? <><button className="btn primary" autoFocus onClick={() => go('pokoj')}>Zobacz pokój</button><button className="btn" onClick={() => setEnd(null)}>Dalsza droga</button></> : <><button className="btn primary" autoFocus onClick={start}>Jeszcze raz</button><button className="btn" onClick={() => setEnd(null)}>Wróć</button></>}</div>
      {end.bad.length > 0 && <><h3>Wróci do powtórki</h3><ul className="plain">{end.bad.slice(0, 8).map((b, i) => <li key={i}><span><b>{b.t}</b> {b.d}</span></li>)}</ul></>}</section></div> }
  return <div className="page droga"><header className="head"><button className="ghost" title="Wróć do pokoju" onClick={() => go('pokoj')}><I.ArrowLeft size={20} /></button><h1>Droga do zawodu</h1></header>
    <section className="panel dr-top"><div className="dr-kot"><Zywy m={pet.m} w={170} /><p className="dymek-p">{pet.down ? 'Ratunku.' : d.me.mowi}</p></div><div className="dr-info"><h2>{pet.name}: {d.me.n}</h2>{d.next ? <><p>Do {d.next.d}: <b>{d.pct}%</b>{d.kiedy && `, w tym tempie ${d.kiedy}`}</p><progress max="100" value={d.pct} aria-label="Do awansu" />
      <ul className="dr-w">{d.rows.map(r => <li key={r.k} className={r.ok ? 'ok' : ''}>{r.ok ? <I.CircleCheck size={20} /> : <I.Circle size={20} />}<span>{r.nazwa}{r.malo && <small>Masz za mało materiału. Dodaj notatki{r.k === 'roz' ? ' z kolejnego przedmiotu' : ''}.</small>}</span><b>{r.mam} z {r.chce}</b>{!r.ok && <button className="btn small" onClick={() => go(r.malo ? 'notatki' : r.cel)}>{r.malo ? 'Notatki' : r.cel === 'quiz' ? 'Quiz' : 'Mapa'}</button>}</li>)}</ul>
      {pet.down ? <p>{pet.name} leży bez sił. Najpierw {pet.need} odpowiedzi.</p> : <button className="btn primary" disabled={!d.ready} onClick={start}><I.Stamp size={18} /> Zdawaj na {d.next.d}</button>}<p className="hint">Egzamin to {ILE} pytań z różnych działów, zdajesz od 70%. Utrwalone pytanie to takie, na które odpowiadasz dobrze także po przerwie. Zdobyty stopień nie spada.</p></> : <p>To najwyższy stopień. Teraz inni uczą się z orzeczeń, które wydał {pet.name}.</p>}</div></section>
    <ol className="dr-l">{DROGA.map((s, i) => <li key={s.n} className={i < d.i ? 'byl' : i === d.i ? 'jest' : ''} aria-current={i === d.i ? 'step' : undefined}><Kotek m={2} w={104} on={upTo(i)} still /><div><b>{s.n}</b><span>{i === d.i ? 'Tu jesteś' : i < d.i ? 'Zdobyte' : opis(s.chce)}</span></div>{i < d.i ? <I.Check size={20} /> : i > d.i ? <I.Lock size={18} /> : <I.MapPin size={20} />}</li>)}</ol></div>
}
const opis = c => [c.odp && `${c.odp} odpowiedzi`, c.umie && `${c.umie} utrwalonych pytań`, c.dzial && `${c.dzial} ${plural(c.dzial, 'dział', 'działy', 'działów')}`, c.roz && `${c.roz} ${plural(c.roz, 'rozprawa', 'rozprawy', 'rozpraw')}`].filter(Boolean).join(', ')
function Exam({ qs, next, pet, onDone }) {
  const [i, setI] = useState(0), [got, setGot] = useState(null), [res, setRes] = useState([]), G = useRef({ good: 0, bad: [], over: false }), nx = useRef(), x = qs[i]
  const end = quit => { const g = G.current; if (g.over) return; g.over = true; onDone({ good: g.good, bad: g.bad, all: qs.length, quit }) }
  useEffect(() => { G.current.over = false; if (!qs.length) end(true) }, []); useEffect(() => { if (got != null) nx.current?.focus() }, [got])
  const pick = o => { if (got != null) return; const ok = o === x.a; mark(x, ok); react(ok ? 'tak' : 'nie'); sound(ok ? 'dobrze' : 'zle'); if (ok) G.current.good++; else G.current.bad.push({ t: x.t, d: x.a }); setGot(o); setRes([...res, ok]) }
  const dalej = () => { if (i + 1 >= qs.length) return end(); setGot(null); setI(i + 1) }
  useEffect(() => { const f = e => { if (e.key === 'Escape') end(true); const n = +e.key; if (n && x?.opts[n - 1]) pick(x.opts[n - 1]) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  if (!x) return null
  return <div className="gra rozprawa"><Bar onQuit={() => end(true)} right={`${i + 1}/${qs.length}`}><b>Egzamin na {next?.d}</b></Bar><div className="sala"><div className="lawa"><Profesor key={i + String(got)} st={got == null ? '' : got === x.a ? 'oj' : 'ha'} w={110} /><div><span className="kropki" role="img" aria-label={`Dobrze: ${res.filter(Boolean).length}`}>{qs.map((_, n) => <i key={n} className={res[n] == null ? (n === i ? 'cel' : '') : res[n] ? 'ok' : 'zle'} />)}</span><span className="hint">Do zdania: {Math.ceil(qs.length * 0.7)} z {qs.length}</span></div><Zywy m={Math.max(1, pet.m)} w={96} /></div>
    <article className="qcard"><h2 className={x.t.length > 90 ? 'long' : ''}>{x.t}</h2><div className="pyt-o">{x.opts.map(o => <button key={o} disabled={got != null && o !== x.a && o !== got} className={got == null ? '' : o === x.a ? 'good' : o === got ? 'bad' : ''} onClick={() => pick(o)}>{o}</button>)}</div>{got != null && <div className="pyt-d">{got !== x.a && x.why && x.why !== x.a && <p>{x.why.length > 220 ? x.why.slice(0, 220) + '…' : x.why}</p>}<button ref={nx} className="btn primary" onClick={dalej}>{i + 1 < qs.length ? 'Dalej' : 'Wynik'}</button></div>}</article></div></div>
}
