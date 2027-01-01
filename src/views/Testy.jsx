import React, { useEffect, useState } from 'react'
import * as I from 'lucide-react'
import { useStore, get, go, setDb } from '../store.js'
import { answer, plural } from '../lib/learn.js'
import { LAWS, lawOfSubject } from '../lib/laws.js'
import { shuffle } from '../lib/quiz.js'
import { ZALICZA, ZESTAWY, ZRODLO, akty, postep, wczytaj, wybierz } from '../lib/testy.js'
import { Run } from './Quiz.jsx'
import Exam, { liveExam, startExam } from './Exam.jsx'

const zapisz = (id, ok) => setDb(d => ({ testy: { ...d.testy, [id]: answer(d.testy?.[id] || {}, ok) } }))
const wiersz = (x, los = true) => ({ q: x.q, law: '', stan: () => get().db.testy?.[x.id] || {}, zapis: ok => zapisz(x.id, ok), opts: los ? shuffle(x.q.opts) : x.q.opts })
export default function Testy({ view }) {
  const { db, notes } = useStore(), [all, setAll] = useState(null), [run, setRun] = useState(null), [exam, setExam] = useState(!!liveExam()), [wiecej, setWiecej] = useState(false)
  useEffect(() => { wczytaj().then(l => { setAll(l); if (view.akt) cwicz(l.filter(x => x.akt === view.akt)) }, () => setAll([])) }, [])
  const cwicz = l => setRun({ c: { nids: [] }, at: Date.now(), before: {}, list: wybierz(l, get().db.testy, 15).map(x => wiersz(x)) })
  const egzamin = (z, n) => { const l = all.filter(x => x.z === z), w = n < l.length ? shuffle(l).slice(0, n).sort((a, b) => a.n - b.n) : l; startExam(w.map(x => wiersz(x, false)), n, [], { name: `${ZESTAWY[z][0]}, ${ZESTAWY[z][1].slice(-4)}`, prog: ZALICZA / 150 }); setExam(true) }
  if (exam) return <Exam onEnd={() => setExam(false)} />
  if (run) return <Run key={run.at} run={run} wroc="Inna ustawa" onEnd={() => setRun(null)} again={w => setRun({ ...run, at: Date.now(), list: w.map(x => ({ ...x, opts: shuffle(x.q.opts) })) })} />
  const glowa = <header className="head"><button className="ghost" title="Wróć do quizów" onClick={() => go('quiz')}><I.ArrowLeft size={20} /></button><h1>Pytania z egzaminów</h1></header>
  if (!all) return <div className="page">{glowa}<span className="spin" /></div>
  const moje = new Set(notes.map(n => lawOfSubject(n.subject || '')).filter(Boolean)), a = akty(all), duze = [...a.filter(x => moje.has(x.law)), ...a.filter(x => !moje.has(x.law) && x.p.length >= 10)], male = a.filter(x => !duze.includes(x))
  const rzad = x => { const p = postep(x.p, db.testy); return <button className="srow" key={x.akt} onClick={() => cwicz(x.p)}><b>{x.akt}</b><small>{p.bylo ? `umiesz ${p.umiem}%, było ${p.bylo} z ${x.p.length}` : `${x.p.length} ${plural(x.p.length, 'pytanie', 'pytania', 'pytań')}`}</small><I.ChevronRight size={18} /></button> }
  return <div className="page testy">{glowa}<p className="hint trh">Prawdziwe pytania z egzaminów na aplikacje, z oficjalnym kluczem. Są trudniejsze niż na studiach, więc 50% na początek to dobry wynik.</p>
    <div className="two"><section className="panel"><h2>Ćwicz jedną ustawę</h2><p className="hint">Po 15 pytań, od razu z odpowiedzią i przepisem.{moje.size > 0 && ' Na górze są Twoje przedmioty.'}</p>{duze.map(rzad)}{wiecej ? male.map(rzad) : <button className="link" onClick={() => setWiecej(true)}><I.ChevronDown size={16} /> Pokaż pozostałe ustawy ({male.length})</button>}</section>
      <section className="panel"><h2>Cały egzamin</h2><p className="hint">150 pytań w 150 minut. Zalicza {ZALICZA} dobrych odpowiedzi.</p>{Object.entries(ZESTAWY).map(([z, [t, d]]) => <div className="zest" key={z}><b>{t}</b><small>{d}</small><div className="row"><button className="btn small primary" onClick={() => egzamin(z, 150)}>Cały</button><button className="btn small" onClick={() => egzamin(z, 30)}>Próbka: 30 pytań</button></div></div>)}</section></div>
    <p className="hint">Źródło: Ministerstwo Sprawiedliwości, <button className="inline" onClick={() => window.api.external(ZRODLO)}>gov.pl</button>, licencja CC BY-SA 4.0. Klucz jest zgodny z prawem z dnia egzaminu, później przepisy mogły się zmienić. Przepisy na niebiesko otworzysz od razu: {Object.values(LAWS).length} ustaw jest w programie.</p></div>
}
