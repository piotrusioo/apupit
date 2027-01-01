import React, { useRef, useState } from 'react'
import * as I from 'lucide-react'
import { useStore, editNote, ensureQuestions, get, go, setDb, setSettings, toast } from '../store.js'
import { answer, plural } from '../lib/learn.js'
import { shuffle } from '../lib/quiz.js'
import { nowe, pakuj, porownaj, punkty, wynik } from '../lib/wyzwanie.js'
import { pickFiles } from '../lib/import.js'
import { Run } from './Quiz.jsx'

const uloz = l => l.map(x => ({ ...x, opts: x.q.type === 'abcd' ? shuffle([x.q.answer, ...x.q.wrong]) : ['Prawda', 'Fałsz'] }))
const czas = s => (s < 60 ? `${s} s` : `${Math.round(s / 60)} min`)
const Glowa = ({ t = 'Wspólna nauka', wstecz }) => <header className="head"><button className="ghost" title="Wróć" onClick={wstecz}><I.ArrowLeft size={20} /></button><h1>{t}</h1></header>
export default function Wyzwanie({ view }) {
  const { db, notes } = useStore(), [na, setNa] = useState(view.id || null), [run, setRun] = useState(null), [sel, setSel] = useState(view.ids || []), [ile, setIle] = useState(10), [kto, setKto] = useState(db.settings.imie || ''), t0 = useRef(0)
  const z = db.wyzwania.find(x => x.id === na)
  const start = (w, list) => { if (!kto.trim()) return toast('Wpisz imię, żeby było wiadomo, czyj to wynik.'); setSettings({ imie: kto.trim() }); t0.current = Date.now(); setNa(w.id); setRun({ c: { nids: [] }, at: Date.now(), before: {}, list: uloz(list || w.pytania.map(q => ({ q, zapis: () => {} }))), koniec: r => {
    setRun(null); if (r.length < w.pytania.length) return toast('Wynik liczy się dopiero po wszystkich pytaniach.')
    const x = wynik(kto, r.map(y => y.ok === true), Math.round((Date.now() - t0.current) / 1000)); setDb(d => ({ wyzwania: d.wyzwania.map(y => (y.id === w.id ? { ...y, moj: x.rid, wyniki: [...y.wyniki, x] } : y)) })) } }) }
  const utworz = () => {
    const pool = sel.flatMap(id => ensureQuestions(id).questions.filter(q => /abcd|tf|wpisz/.test(q.type)).map(q => ({ nid: id, q }))), l = shuffle(pool).slice(0, ile)
    if (l.length < 5) return toast('Za mało pytań na zestaw. Zaznacz więcej notatek.')
    if (!kto.trim()) return toast('Wpisz imię, żeby było wiadomo, czyj to wynik.')
    const ns = sel.map(id => notes.find(n => n.id === id)?.title).filter(Boolean), w = nowe(ns.length === 1 ? ns[0] : `${ns[0]} i ${ns.length - 1} ${plural(ns.length - 1, 'inna', 'inne', 'innych')}`, l.map(x => x.q))
    setDb(d => ({ wyzwania: [w, ...d.wyzwania] })); start(w, l.map(x => ({ q: x.q, stan: () => x.q, zapis: ok => editNote(x.nid, n => ({ questions: n.questions.map(q => (q.id === x.q.id ? answer(q, ok) : q)) })) })))
  }
  const wyslij = async () => { try { const p = await window.api.saveAs({ name: `${z.title} (wspólna nauka)`, ext: 'apupit', data: pakuj(z) }); if (p) toast(z.wyniki.length > 1 ? 'Gotowe. Odeślij ten plik, a druga osoba zobaczy porównanie.' : 'Zestaw gotowy. Wyślij plik komuś, kto ma apupit.') } catch (e) { toast('Nie udało się zapisać pliku: ' + e.message) } }
  const usun = w => { setDb(d => ({ wyzwania: d.wyzwania.filter(x => x.id !== w.id) })); setNa(null); toast(`Usunięto „${w.title}”`, { label: 'Cofnij', run: () => setDb(d => ({ wyzwania: [w, ...d.wyzwania] })) }) }
  const imie = <label className="fld">Twoje imię<input value={kto} maxLength={30} placeholder="Tak podpiszemy wynik" onChange={e => setKto(e.target.value)} /></label>
  if (run) return <Run key={run.at} run={run} onEnd={() => setRun(null)} />
  if (z) {
    const p = porownaj(z), obcy = z.wyniki.filter(w => w.rid !== z.moj), best = Math.max(0, ...z.wyniki.map(punkty)), lista = l => l.slice(0, 2).join(' i ')
    return <div className="page drill wyz"><Glowa t={z.title} wstecz={() => setNa(null)} />
      {!z.moj ? <section className="panel"><h2>{obcy.length ? `${obcy[0].kto} zaprasza do wspólnej nauki` : 'Zestaw czeka'}</h2><p>{z.pytania.length} {plural(z.pytania.length, 'pytanie', 'pytania', 'pytań')}. Wyniki zobaczysz dopiero po ostatnim.</p>{imie}<button className="btn primary" onClick={() => start(z)}><I.Play size={18} /> Zaczynam</button></section>
        : <><section className="panel"><h2>Wyniki</h2>{[...z.wyniki].sort((a, b) => punkty(b) - punkty(a) || a.sec - b.sec).map(w => <div className="wyz-w" key={w.rid}><b>{w.kto}{w.rid === z.moj && ' (Ty)'}</b><span className="level-bar"><i style={{ width: `${(100 * punkty(w)) / w.ok.length}%` }} /></span><span>{punkty(w)} z {w.ok.length}</span><small>{czas(w.sec)}</small>{punkty(w) === best && z.wyniki.length > 1 && <I.Trophy size={18} aria-label="Najlepszy wynik" />}</div>)}
          <p>{obcy.length ? 'Odeślij plik, żeby druga osoba też zobaczyła porównanie.' : 'Teraz wyślij ten zestaw. Gdy plik wróci z wynikiem, wczytaj go tutaj.'}</p><div className="row"><button className="btn primary" onClick={wyslij}><I.Send size={17} /> {obcy.length ? 'Odeślij wynik' : 'Wyślij zestaw'}</button><button className="btn" onClick={pickFiles}><I.FileUp size={17} /> Wczytaj odpowiedź</button><button className="btn" onClick={() => start(z)}><I.RotateCcw size={17} /> Jeszcze raz</button></div></section>
          {p.wszyscy.length > 0 && <section className="panel"><h2>Do powtórzenia razem</h2><p className="hint">Tu nikt nie odpowiedział dobrze.</p>{p.wszyscy.map(i => <div className="miss" key={i}><b>{z.pytania[i].q}</b><p className="pre">{z.pytania[i].answer}</p></div>)}</section>}
          {p.pomoc.length > 0 && <section className="panel"><h2>Wytłumaczcie to sobie</h2>{p.pomoc.map(x => <div className="miss" key={x.i}><b>{z.pytania[x.i].q}</b><span className="given">Umie: {lista(x.umie)}. Nie umie: {lista(x.nie)}.</span><p className="pre">{z.pytania[x.i].answer}</p></div>)}</section>}</>}
      <button className="link danger" onClick={() => usun(z)}><I.Trash2 size={16} /> Usuń ten zestaw</button></div>
  }
  const tog = id => setSel(sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id])
  return <div className="page wyz"><Glowa wstecz={() => go('quiz')} /><p className="hint trh">Rozwiązujesz zestaw, wysyłasz plik, a druga osoba odpowiada na te same pytania. Potem widzicie, co kto umie. Bez kont i bez internetu, plik wysyłasz czym chcesz.</p>
    <div className="two"><section className="panel"><h2>Nowy zestaw z notatek</h2>{notes.length ? notes.map(n => <label key={n.id} className={`pick ${sel.includes(n.id) ? 'on' : ''}`}><input type="checkbox" checked={sel.includes(n.id)} onChange={() => tog(n.id)} /><span className="nt">{n.title}</span></label>) : <p>Najpierw dodaj notatkę.</p>}</section>
      <section className="panel form"><h2>Ile pytań?</h2><div className="seg" role="radiogroup" aria-label="Liczba pytań">{[10, 20, 30].map(n => <button key={n} role="radio" aria-checked={ile === n} onClick={() => setIle(n)}>{n}</button>)}</div>{imie}<button className="btn primary wide" disabled={!sel.length} onClick={utworz}><I.Play size={18} /> Rozwiąż i przygotuj plik</button><button className="btn wide" onClick={pickFiles}><I.FileUp size={18} /> Wczytaj plik od znajomej osoby</button></section></div>
    {db.wyzwania.length > 0 && <section className="panel exl"><h2>Wasze zestawy</h2>{db.wyzwania.map(w => <button className="srow" key={w.id} onClick={() => setNa(w.id)}><b>{w.title}</b><small>{!w.moj ? 'czeka na Ciebie' : w.wyniki.length > 1 ? `wyniki: ${w.wyniki.length}` : 'czeka na odpowiedź'}</small><I.ChevronRight size={18} /></button>)}</section>}</div>
}
