import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { get, go, logAnswer, setDb, toast, useStore, zaplac } from '../store.js'
import { draw, mix, numbers, oral, pairId, pairQuiz, pairsPrompt, readPairs, sequences, similar, terms } from '../lib/drill.js'
import { fold, shuffle } from '../lib/quiz.js'
import { grade } from '../lib/plan.js'
import { plural } from '../lib/learn.js'
import { uid } from '../lib/inline.js'
import { toNB } from '../lib/nb.js'
import { Dialog } from '../ui.jsx'
import { Zywy, react } from '../cat.jsx'
import { usePet } from '../ui-pet.jsx'
import { skrot } from '../lib/pokoj.js'
import { AiBox } from './Improve.jsx'
import Os from './Os.jsx'
import Drzewka from './Drzewka.jsx'

const T = { os: 'Oś czasu', drzewka: 'Drzewka decyzji', liczby: 'Liczby i terminy', kolejnosc: 'Ułóż kolejność', pary: 'Nie myl z…', ustny: 'Egzamin ustny' }
const back = () => go('quiz')
export const Head = ({ k, children }) => <header className="head"><button className="ghost" title="Wróć do quizów" onClick={back}><I.ArrowLeft size={20} /></button><h1>{T[k]}</h1>{children}</header>
const None = ({ k, children }) => <div className="page drill"><Head k={k} /><div className="empty"><p>{children}</p><button className="btn primary" onClick={back}>Wróć do quizów</button></div></div>
const mmss = s => `${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`

export default function Drill({ view }) {
  const { notes } = useStore(), [ids] = useState(view.ids || notes.map(n => n.id)), use = useMemo(() => get().notes.filter(n => ids.includes(n.id)), [])
  const V = { liczby: Nums, kolejnosc: Order, pary: Pairs, ustny: Oral, os: Os, drzewka: Drzewka }[view.kind]; return V ? <V notes={use} /> : null
}

// Pytanie z przyciskami: dobra odpowiedź sama idzie dalej, zła zatrzymuje się na wyjaśnieniu
function Rounds({ k, list, onDone, ask, why, onEnd }) {
  const [i, setI] = useState(0), [got, setGot] = useState(null), res = useRef([]), nb = useRef(), pet = usePet(), x = list[i], live = useRef(true)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  const next = () => { if (!live.current) return; setGot(null); i + 1 < list.length ? setI(i + 1) : onDone(res.current) }
  const pick = o => { if (got) return; const ok = o === x.answer; setGot(o); res.current.push({ ...x, ok, given: o }); logAnswer(); zaplac([['dr' + skrot(k + (x.q || x.before || '') + x.answer + (x.after || '')), ok ? 2 : 0]]); react(ok ? 'tak' : 'nie'); if (ok) setTimeout(next, 650) }
  useEffect(() => { got && got !== x.answer && nb.current?.focus() }, [got])
  useEffect(() => { const f = e => { const n = +e.key; if (n >= 1 && n <= x.opts.length) pick(x.opts[n - 1]) }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) })
  return <div className="page run"><div className="prog"><button className="ghost" title="Zakończ" onClick={() => (res.current.length ? onDone(res.current) : onEnd())}><I.X size={20} /></button><progress max={list.length} value={i} aria-label="Postęp" /><span>{i + 1} z {list.length}</span></div>
    <div className="kibic" aria-hidden="true"><Zywy m={pet.m} w={84} /></div><article className="qcard" key={i}><p className="hint">{T[k]}{x.sec && ` (${x.sec})`}</p><h1 className="long">{ask(x, got)}</h1>
      <div className="opts">{x.opts.map((o, n) => <button key={o} disabled={!!got} className={got ? (o === x.answer ? 'good' : o === got ? 'bad' : '') : ''} onClick={() => pick(o)}><kbd>{n + 1}</kbd><span>{o}</span>{got && o === x.answer && <I.Check size={20} aria-label="Poprawna" />}</button>)}</div>
      {got && got !== x.answer && <div className="fb no" role="status"><b>Źle</b>{why(x)}<button ref={nb} className="btn primary" onClick={next}>{i + 1 < list.length ? 'Dalej' : 'Zobacz wynik'}</button></div>}</article></div>
}

function Nums({ notes }) {
  const all = useMemo(() => notes.flatMap(n => numbers(n.doc)), []), { db } = useStore(), mk = l => shuffle(l).slice(0, 15).map(x => ({ ...x, opts: shuffle([x.answer, ...x.wrong]) }))
  const [run, setRun] = useState(null), [end, setEnd] = useState(null), t0 = useRef(0), best = db.rekord
  const start = l => { t0.current = Date.now(); setEnd(null); setRun(mk(l)) }
  const done = r => {
    const s = Math.round((Date.now() - t0.current) / 1000), good = r.filter(x => x.ok).length, full = r.length === 15, rec = full && (!best || good > best.good || (good === best.good && s < best.s))
    if (rec) setDb(() => ({ rekord: { good, s, at: Date.now() } })); setRun(null); setEnd({ r, s, good, rec })
  }
  if (all.length < 4) return <None k="liczby">W tych notatkach jest za mało liczb i terminów. Potrzebne są choć cztery, na przykład „w ciągu 21 dni”.</None>
  if (run) return <Rounds k="liczby" list={run} onDone={done} onEnd={() => setRun(null)} ask={(x, got) => <>{x.before}<b>{got ? x.answer : '____'}</b>{x.after}</>} why={x => <p>{x.full}</p>} />
  const bad = end?.r.filter(x => !x.ok) || []
  return <div className="page drill"><Head k="liczby" />{end ? <section className="panel"><h2>{end.good} z {end.r.length} w {mmss(end.s)}</h2>{end.rec && <p className="ok"><I.Trophy size={18} /> Nowy rekord!</p>}<div className="row">{bad.length > 0 && <button className="btn primary" onClick={() => start(bad)}>Powtórz błędy ({bad.length})</button>}<button className={`btn ${bad.length ? '' : 'primary'}`} onClick={() => start(all)}>Następna runda</button></div></section>
    : <section className="panel"><h2>15 liczb na czas</h2><p>W zdaniu z notatki brakuje liczby. Wybierz ją jak najszybciej{window.api.phone ? '' : ', także klawiszami 1–4'}. W notatkach jest {all.length} {plural(all.length, 'liczba', 'liczby', 'liczb')} do ćwiczenia.</p>{best && <p className="hint">Rekord: {best.good} z 15 w {mmss(best.s)}</p>}<button className="btn primary" autoFocus onClick={() => start(all)}><I.Play size={18} /> Start</button></section>}
    {bad.length > 0 && <section className="panel"><h2>Do zapamiętania</h2>{bad.map((b, k) => <div className="miss" key={k}><span>{b.before}<b>{b.answer}</b>{b.after}</span></div>)}</section>}</div>
}

function Order({ notes }) {
  const all = useMemo(() => notes.flatMap(n => sequences(n.doc).map(s => ({ ...s, note: n.title }))).sort((a, b) => b.sure - a.sure), []), [at, setAt] = useState(-1), [list, setList] = useState([]), [ok, setOk] = useState(null), [drag, setDrag] = useState(-1), [done, setDone] = useState([])
  const open = i => { setAt(i); setList(mix(all[i].items)); setOk(null) }
  const move = (a, b) => { if (ok || b < 0 || b >= list.length || a === b) return; const l = [...list]; l.splice(b, 0, l.splice(a, 1)[0]); setList(l) }
  if (!all.length) return <None k="kolejnosc">Nie widzę tu procedur. Dodaj do notatki listę numerowaną, na przykład etapy uchwalania ustawy.</None>
  if (at < 0) return <div className="page drill"><Head k="kolejnosc" />{[[true, 'Procedury i osie czasu'], [false, 'Inne listy numerowane']].map(([s, h]) => all.some(x => x.sure === s) && <section className="panel" key={h}><h2>{h}</h2>{!s && <p className="hint">Tu kolejność może nie mieć znaczenia. Wybierz te, w których ma.</p>}{all.map((x, i) => x.sure === s && <button className="srow" key={i} onClick={() => open(i)}><b>{x.head}</b><small>{x.items.length} {plural(x.items.length, 'krok', 'kroki', 'kroków')}{done.includes(i) && ', ułożone'}</small><I.ChevronRight size={18} /></button>)}</section>)}</div>
  const x = all[at], check = () => { const good = list.filter((t, i) => t === x.items[i]).length; setOk({ good }); logAnswer(); zaplac([['ko' + skrot(x.head + x.items[0]), good === list.length ? 3 : 0]]); if (good === list.length) setDone([...done, at]) }, rest = all.findIndex((z, i) => i > at && z.sure === x.sure)
  return <div className="page drill"><Head k="kolejnosc" /><section className="panel"><h2>{x.head}</h2><p className="hint">{ok ? `Na swoim miejscu: ${ok.good} z ${list.length}` : window.api.phone ? 'Przesuwaj strzałkami.' : 'Przeciągnij albo użyj strzałek.'}{x.more > 0 && ` Tu jest pierwszych 8 z ${x.more + 8}.`}</p>
    <ol className="ord">{list.map((t, i) => <li key={t} draggable={!ok} className={`${drag === i ? 'drag' : ''} ${ok ? (t === x.items[i] ? 'ok-r' : 'no-r') : ''}`} onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t); setDrag(i) }} onDragOver={e => { if (drag < 0) return; e.preventDefault(); if (drag !== i) { move(drag, i); setDrag(i) } }} onDrop={e => e.preventDefault()} onDragEnd={() => setDrag(-1)}><b>{i + 1}</b><span>{t}</span>{ok ? t !== x.items[i] && <small>powinno być {x.items.indexOf(t) + 1}</small> : <><button className="ghost" title="W górę" disabled={!i} onClick={() => move(i, i - 1)}><I.ArrowUp size={18} /></button><button className="ghost" title="W dół" disabled={i === list.length - 1} onClick={() => move(i, i + 1)}><I.ArrowDown size={18} /></button></>}</li>)}</ol>
    <div className="row">{!ok ? <button className="btn primary" onClick={check}>Sprawdź</button> : <>{ok.good < list.length && <button className="btn primary" onClick={() => open(at)}>Jeszcze raz</button>}{rest >= 0 && <button className={`btn ${ok.good === list.length ? 'primary' : ''}`} onClick={() => open(rest)}>Następna</button>}</>}<button className="btn" onClick={() => setAt(-1)}>Lista</button></div></section>
    {ok && ok.good < list.length && <section className="panel"><h2>Dobra kolejność</h2><ol>{x.items.map(t => <li key={t}>{t}</li>)}</ol></section>}</div>
}

const EMPTY = { a: '', ta: '', b: '', tb: '', roz: '' }
function Pairs({ notes }) {
  const { db } = useStore(), defs = useMemo(() => notes.flatMap(n => terms(n.doc)), []), [run, setRun] = useState(null), [end, setEnd] = useState(null), [f, setF] = useState(null), [ai, setAi] = useState(false)
  const pary = db.pary, has = p => pary.some(x => pairId(x.a, x.b) === pairId(p.a, p.b)), sug = useMemo(() => similar(defs), []).filter(p => !has(p))
  const add = l => { const n = l.filter(p => !has(p)).map(p => ({ id: uid(), a: p.a.trim(), ta: p.ta.trim(), b: p.b.trim(), tb: p.tb.trim(), roz: (p.roz || '').trim() })); setDb(d => ({ pary: [...d.pary, ...n] })); return n.length }
  const del = p => { setDb(d => ({ pary: d.pary.filter(x => x.id !== p.id) })); toast(`Usunięto parę „${p.a}” i „${p.b}”`, { label: 'Cofnij', run: () => setDb(d => ({ pary: [...d.pary, p] })) }) }
  // po wpisaniu pojęcia z notatki opis podstawia się sam
  const term = (k, v) => { const d = defs.find(x => fold(x.term) === fold(v)); setF(s => ({ ...s, [k]: v, ...(d && !s['t' + k] ? { ['t' + k]: d.body } : {}) })) }
  const save = e => { e.preventDefault(); if (fold(f.a) === fold(f.b)) return toast('To dwa razy to samo pojęcie.'); if (!add([f])) return toast('Ta para już jest na liście.'); setF(null) }
  if (run) return <Rounds k="pary" list={run} onEnd={() => setRun(null)} onDone={r => { setRun(null); setEnd(r) }} ask={x => `Które to? ${x.text}`} why={x => <p><b>{x.answer}</b>{x.pair.roz && <><br />{x.pair.roz}</>}</p>} />
  const good = end?.filter(x => x.ok).length
  return <div className="page drill"><Head k="pary">{pary.length > 0 && <button className="btn primary" onClick={() => { setEnd(null); setRun(pairQuiz(pary).slice(0, 20)) }}><I.Play size={18} /> Które to?</button>}</Head>
    {end && <section className="panel"><h2>{good} z {end.length} dobrze</h2>{good < end.length && <p>Mylisz jeszcze: {[...new Set(end.filter(x => !x.ok).map(x => `${x.pair.a} i ${x.pair.b}`))].join('; ')}</p>}</section>}
    {pary.map(p => <section className="panel" key={p.id}><table className="para"><thead><tr><th>{p.a}</th><th>{p.b}</th></tr></thead><tbody><tr><td>{p.ta}</td><td>{p.tb}</td></tr></tbody></table>{p.roz && <p className="roz"><b>Różnica:</b> {p.roz}</p>}<button className="btn small" onClick={() => del(p)}><I.Trash2 size={16} /> Usuń parę</button></section>)}
    {f ? <section className="panel"><h2>Nowa para</h2><form className="pform" onSubmit={save}><datalist id="pojecia">{[...new Set(defs.map(d => d.term))].map(t => <option key={t} value={t} />)}</datalist>{['a', 'b'].map(k => <label className="fld" key={k}>{k === 'a' ? 'Pojęcie' : 'Nie myl z'}<input required list="pojecia" autoFocus={k === 'a'} value={f[k]} onChange={e => term(k, e.target.value)} /></label>)}{['ta', 'tb'].map(k => <label className="fld" key={k}>Opis<textarea required value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}<label className="fld full">Po czym je odróżnić (nieobowiązkowe)<input value={f.roz} onChange={e => setF({ ...f, roz: e.target.value })} /></label><div className="row"><button className="btn primary">Dodaj parę</button><button type="button" className="btn" onClick={() => setF(null)}>Anuluj</button></div></form></section>
      : <section className="panel"><h2>{pary.length ? 'Dodaj kolejną parę' : 'Wybierz pojęcia, które Ci się mylą'}</h2><div className="row"><button className="btn" onClick={() => setF(EMPTY)}><I.Plus size={18} /> Wpisz parę</button><button className="btn" disabled={notes.length !== 1} title={notes.length !== 1 ? 'Zaznacz w quizach jedną notatkę' : ''} onClick={() => setAi(true)}><I.Sparkles size={18} /> Znajdź pary z AI</button></div>
        {sug.length > 0 && <><p className="hint">Podobne nazwy w Twoich notatkach:</p>{sug.map(p => <div className="sugp" key={pairId(p.a, p.b)}><span><b>{p.a}</b> i <b>{p.b}</b></span><button className="btn small" onClick={() => add([p])}>Dodaj</button></div>)}</>}</section>}
    {ai && <Dialog wide title="Pary pojęć z AI" onClose={() => setAi(false)}><AiBox label="Znajdź pary" prompt={() => pairsPrompt(toNB(notes[0].doc).text)} onText={t => { const n = add(readPairs(t)); setAi(false); toast(`Dodano pary: ${n}. AI może się mylić, sprawdź opisy z notatką.`) }} /></Dialog>}</div>
}

const LIMIT = 120
function Oral({ notes }) {
  const all = useMemo(() => notes.flatMap(n => oral(n.doc)), []), [set, setSet] = useState(null), [i, setI] = useState(0), [st, setSt] = useState('czekaj'), [left, setLeft] = useState(LIMIT), [tick, setTick] = useState([]), [res, setRes] = useState([]), t0 = useRef(0)
  useEffect(() => { if (st !== 'mow') return; const f = () => setLeft(LIMIT - Math.round((Date.now() - t0.current) / 1000)), t = setInterval(f, 250); return () => clearInterval(t) }, [st])
  const start = () => { setSet(draw(all)); setI(0); setRes([]); setSt('czekaj'); setTick([]); setLeft(LIMIT) }
  if (all.length < 3) return <None k="ustny">Za mało materiału na zestaw. Dodaj do notatki definicje albo listy.</None>
  if (!set) return <div className="page drill"><Head k="ustny" /><section className="panel"><h2>Trzy pytania, jak na prawdziwym egzaminie</h2><p>Losujesz zestaw i odpowiadasz na głos, na każde pytanie masz 2 minuty. Potem porównujesz z notatką i zaznaczasz, co udało się powiedzieć. Program niczego nie nagrywa.</p><button className="btn primary" autoFocus onClick={start}><I.Dices size={18} /> Losuj zestaw</button></section></div>
  if (i >= set.length) { const p = Math.round(res.reduce((a, b) => a + b, 0) / res.length), g = grade(p); return <div className="page drill"><Head k="ustny" /><section className="panel"><h2>Ocena: {g[0]} ({g[1]})</h2><p>Średnio {p}% tego, co jest w notatkach. To Twoja własna ocena, więc tyle warta, ile szczerości.</p>{set.map((x, k) => <div className="srow" key={k}><span>{x.q}</span><b>{res[k]}%</b></div>)}<div className="row"><button className="btn primary" onClick={start}><I.Dices size={18} /> Następny zestaw</button><button className="btn" onClick={back}>Koniec</button></div></section></div> }
  const x = set[i], next = p => { setRes([...res, p]); logAnswer(); zaplac([['us' + skrot(x.q), p > 0 ? 2 : 0]]); setI(i + 1); setSt('czekaj'); setTick([]); setLeft(LIMIT) }
  return <div className="page drill"><Head k="ustny" /><section className="panel" key={i}><p className="hint">Pytanie {i + 1} z {set.length}</p><h2>{x.q}</h2>
    {st !== 'ocen' && <span className={`bigt ${left < 0 ? 'late' : ''}`} role="timer">{left < 0 ? '+' : ''}{mmss(left)}</span>}
    {st === 'czekaj' && <button className="btn primary" onClick={() => { t0.current = Date.now(); setSt('mow') }}><I.Mic size={18} /> Zaczynam mówić</button>}
    {st === 'mow' && <><p className="hint">{left < 0 ? 'Czas minął, zamknij myśl.' : 'Mów na głos, pełnymi zdaniami.'}</p><button className="btn primary" onClick={() => setSt('ocen')}>Skończone</button></>}
    {st === 'ocen' && (x.pts.length > 1 ? <><p className="hint">Zaznacz, co udało się powiedzieć:</p><div className="pts">{x.pts.map((p, k) => <label key={k}><input type="checkbox" checked={tick.includes(k)} onChange={() => setTick(tick.includes(k) ? tick.filter(z => z !== k) : [...tick, k])} /><span>{p}</span></label>)}</div><button className="btn primary" onClick={() => next(Math.round((100 * tick.length) / x.pts.length))}>{i + 1 < set.length ? 'Następne pytanie' : 'Zobacz ocenę'}</button></> : <><div className="ans pre">{x.pts[0]}</div><div className="row"><button className="btn bad" onClick={() => next(0)}>Nie umiem</button><button className="btn" onClick={() => next(50)}>Prawie</button><button className="btn good" onClick={() => next(100)}>Umiem</button></div></>)}</section></div>
}
