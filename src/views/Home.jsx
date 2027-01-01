import React, { useEffect, useMemo, useState } from 'react'
import { plan } from '../lib/sesja.js'
import { bliskie } from './Ucz.jsx'
import { naDzis } from '../data/ciekawostki.js'
import { LAWS } from '../lib/laws.js'
import { showLaw } from '../ui-law.jsx'
import * as I from 'lucide-react'
import { useStore, go, setDb, addNote } from '../store.js'
import { Plate, Tag, Level, Desk, Streak } from '../ui.jsx'
import { BIG, TYPES, daysTo, dueCount, inDays, iso, nice, noteLevel, plural } from '../lib/learn.js'
import { uid } from '../lib/inline.js'
import { pickFiles } from '../lib/import.js'
import { Zywy, moodText } from '../cat.jsx'
import { meow } from '../ui-gra.jsx'
import { Hearts, usePet } from '../ui-pet.jsx'
import { DrogaPasek, Wakacje } from '../ui-droga.jsx'
import { planFor } from './Plan.jsx'
import { sample } from '../lib/sample.js'

export function Tasks() {
  const { db } = useStore(), [t, setT] = useState('')
  const add = e => { e.preventDefault(); if (t.trim()) setDb(d => ({ tasks: [...d.tasks, { id: uid(), text: t.trim(), done: false }] })); setT('') }
  return <div className="tasks">{db.tasks.map(x => <div className={`task ${x.done ? 'done' : ''}`} key={x.id}><label><input type="checkbox" checked={x.done} onChange={() => setDb(d => ({ tasks: d.tasks.map(y => (y.id === x.id ? { ...y, done: !y.done } : y)) }))} /><span>{x.text}</span></label><button className="ghost" title="Usuń z listy" onClick={() => setDb(d => ({ tasks: d.tasks.filter(y => y.id !== x.id) }))}><I.X size={15} /></button></div>)}
    <form onSubmit={add} className="row"><input value={t} onChange={e => setT(e.target.value)} placeholder="Co masz do zrobienia?" aria-label="Nowe zadanie" /><button className="btn small" type="submit" title="Dodaj zadanie"><I.Plus size={16} /></button></form></div>
}
function Ciekawostka() {
  const [now, setNow] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => setNow(new Date()), 6e4); return () => clearInterval(t) }, [])
  const [law, art, text] = naDzis(now)
  return <section className="panel ciek"><I.Lightbulb size={26} aria-hidden="true" /><div><h2>Ciekawostka na dziś</h2><p>{text}</p><button className="ref link" onClick={e => showLaw(e.currentTarget, law, art)}>Zobacz art. {art}, {LAWS[law].short}</button></div></section>
}
export default function Home() {
  const { notes, db } = useStore()
  const ev = db.events.filter(e => daysTo(e.date) >= 0).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
  const big = ev.find(e => BIG.includes(e.type)), d = big && daysTo(big.date)
  const due = notes.map(n => [n, dueCount(n)]).filter(x => x[1]).sort((a, b) => b[1] - a[1])
  const total = due.reduce((s, x) => s + x[1], 0), today = db.days[iso(new Date())] || 0
  const pl = big?.noteIds?.length && planFor(big, notes, db.settings.goal), part = pl && pl.state !== 'pusto' ? pl.today.length : 0, pet = usePet()
  const ses = useMemo(() => plan(notes, { pierwsze: bliskie(db) }), [notes, db.events])
  const last = [...notes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5)
  if (!notes.length && !db.events.length) return <div className="page first"><Desk w={380} /><h1>Zacznij od jednej notatki</h1><p>Wczytaj swoją z Worda, prezentację z wykładu albo napisz nową. Program ułoży ją tak, żeby dało się jej uczyć wzrokiem, a potem zrobi z niej quiz.</p><div className="row"><button className="btn primary" onClick={pickFiles}><I.FileUp size={18} /> Wczytaj plik</button><button className="btn" onClick={() => go('notatka', { id: addNote().id })}><I.Plus size={18} /> Nowa notatka</button><button className="btn" onClick={() => go('popraw', { id: addNote({ title: 'Przykład: zasady ustroju', subject: 'Prawo konstytucyjne', doc: sample() }).id })}><I.Eye size={18} /> Pokaż na przykładzie</button></div></div>
  return <div className="page home">
    <div className="home-top">
      {big ? <Plate as="button" className="count" onClick={() => go('plan', { id: big.id })}><strong>{d}</strong><span><b>{d === 0 ? 'To dzisiaj' : plural(d, 'dzień', 'dni', 'dni')}</b><span>{TYPES[big.type][0]}: {big.title}</span><small>{nice(big.date, { weekday: 'long', day: 'numeric', month: 'long' })}{big.time && `, ${big.time}`}</small></span></Plate>
        : <Plate as="button" className="count" onClick={() => go('plan')}><strong>§</strong><span><b>Kiedy pierwszy egzamin?</b><span>Podaj datę, a dostaniesz plan i odliczanie.</span></span></Plate>}
      <section className="panel today"><h2>Dzisiaj</h2>{notes.length > 0 && <div className="uczm"><button className="btn primary wide" onClick={() => go('ucz')}><I.GraduationCap size={20} /> Ucz mnie</button><small>{ses.temat ? `Ok. ${ses.min} min: ${ses.powtorki.length ? 'powtórki, potem ' : ''}„${ses.temat.sec || ses.temat.tytul}”.` : ses.powtorki.length ? `Ok. ${ses.min} min powtórek.` : 'Gotowa sesja, niczego nie wybierasz.'} <button className="inline" onClick={() => go('ucz', { min: 10 })}>Mam tylko 10 minut</button></small></div>}{total ? <p><b className="n">{total}</b> {plural(total, 'pytanie czeka', 'pytania czekają', 'pytań czeka')} na powtórkę. <button className="inline" onClick={() => go('quiz', { due: true })}>Same powtórki</button></p> : <p>{today ? 'Powtórki zrobione.' : 'Nic nie czeka na powtórkę.'} <button className="inline" onClick={() => go('quiz')}>Wybierz quiz</button></p>}{part > 0 && <button className="btn" onClick={() => go('quiz', { plan: big.id })}><I.Route size={17} /> Porcja z planu ({part})</button>}<div className="kot"><button className="catb" title={`${pet.sen ? `${pet.name} przesypia dzień bez nauki, więc seria trwa.` : moodText(pet.m, pet.name)} Wejdź do pokoju`} onClick={() => { if (!pet.down) meow(); go('pokoj') }}><Zywy m={pet.m} w={92} sleep={pet.sen} /><b>{pet.name}</b><Hearts /></button><Streak /></div><DrogaPasek name={pet.name} /></section>
    </div>
    <Ciekawostka />
    {!window.api.phone && <Wakacje />}
    <div className="home-grid">
      <section className="panel"><h2>Ostatnie notatki</h2>{last.length ? last.map(n => <button key={n.id} className="nrow" onClick={() => go('notatka', { id: n.id })}><span className="nt">{n.title}</span><Tag s={n.subject} /><Level p={noteLevel(n)} /></button>) : <p className="hint">Nie masz jeszcze notatek.</p>}<div className="row"><button className="btn small" onClick={() => go('notatka', { id: addNote().id })}><I.Plus size={16} /> Nowa</button><button className="btn small" title="Word, PowerPoint, .md lub .txt" onClick={pickFiles}><I.FileUp size={16} /> Wczytaj plik</button></div></section>
      <section className="panel"><h2>Do zrobienia</h2><Tasks /></section>
      <section className="panel"><h2>Najbliższe terminy</h2>{ev.length ? ev.slice(0, 6).map(e => <button key={e.id} className="erow" onClick={() => go('kalendarz', { date: e.date })}><i style={{ background: TYPES[e.type][1] }} /><span><b>{e.title}</b><small>{TYPES[e.type][0]}, {nice(e.date)}</small></span><em>{inDays(daysTo(e.date))}</em></button>) : <p className="hint">Kalendarz jest pusty. Dodaj kolokwia i egzaminy.</p>}</section>
    </div></div>
}
