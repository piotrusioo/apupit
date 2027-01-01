import { Presentation } from 'lucide-react'
import { pickSlides } from '../lib/import.js'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { useStore, go, ensureQuestions, editNote, get, logAnswer, toast, saveQuiz, editQuiz, removeQuiz, zaplac, zaPytanie } from '../store.js'
import { answer, dueCount, isDue, iso, nextGoal, noteLevel, plural, qLevel, seenPct, streak } from '../lib/learn.js'
import { closeEnough, mergeQuestions, shuffle } from '../lib/quiz.js'
import { quizPrompt, readQuiz } from '../lib/ai.js'
import { toNB } from '../lib/nb.js'
import { quizName } from '../lib/names.js'
import { Level, Dialog, Tag, Desk, Know, Rename, Streak } from '../ui.jsx'
import { AiBox } from './Improve.jsx'
import { Zywy, react } from '../cat.jsx'
import { usePet } from '../ui-pet.jsx'
import { QEdit, QList, hideQ } from '../ui-pytania.jsx'
import { Obraz } from '../ui-zaslony.jsx'
import { obrazDla } from '../lib/zaslony.js'
import kotek from '../img/kotek.jpg'
import Exam, { liveExam, startExam } from './Exam.jsx'
import { planFor } from './Plan.jsx'
import { LawText } from '../ui-law.jsx'
import { lawOfSubject } from '../lib/laws.js'

const TRENINGI = [['pary', 'Nie myl z…', 'Podobne pojęcia obok siebie i quiz „które to?”', I.Columns2], ['liczby', 'Liczby i terminy', 'Szybka runda: dni, głosy, lata', I.Hash], ['kolejnosc', 'Ułóż kolejność', 'Poukładaj etapy i procedury', I.ListOrdered], ['ustny', 'Egzamin ustny', 'Losujesz pytania i mówisz na głos', I.Mic], ['os', 'Oś czasu', 'Wstaw etap albo termin we właściwe miejsce', I.Milestone], ['drzewka', 'Drzewka decyzji', 'Od pytania do pytania aż do rozwiązania', I.Split], ['fiszki', 'Fiszki do druku', 'Hasło z przodu, wyjaśnienie z tyłu', I.Scissors]]
const NAMES = { abcd: 'Wybierz odpowiedź', tf: 'Prawda czy fałsz?', wpisz: 'Wpisz odpowiedź', fiszka: 'Odpowiedz w myślach', kazus: 'Kazus', obraz: 'Zasłonięty fragment' }
export default function Quiz({ view }) {
  const { notes, db } = useStore(), [ren, setRen] = useState(null)
  const [sel, setSel] = useState(() => (view.exam ? view.exam : view.id ? [view.id] : view.due ? notes.filter(dueCount).map(n => n.id) : [])), [mode, setMode] = useState(view.exam ? 'egzamin' : view.due ? 'powtorka' : 'wszystko'), [count, setCount] = useState(15), [run, setRun] = useState(null), [ai, setAi] = useState(false), [exam, setExam] = useState(!!liveExam()), [tempo, setTempo] = useState(60), [ql, setQl] = useState(false)
  const start = (only, c = { nids: sel, mode, count }) => {
    const { nids, mode, count } = c, pool = []
    for (const id of nids) { const n = ensureQuestions(id); n.questions.forEach(q => pool.push({ nid: id, q })) }
    if (!only && mode === 'egzamin') {
      const q = shuffle(pool.filter(x => /abcd|tf|wpisz/.test(x.q.type))).slice(0, count)
      if (q.length < 5) return toast('Za mało pytań na egzamin. Dołóż notatki albo popraw tę, żeby program wyłapał więcej pojęć.')
      startExam(q.map(x => ({ ...x, opts: x.q.type === 'abcd' ? shuffle([x.q.answer, ...x.q.wrong]) : ['Prawda', 'Fałsz'] })), Math.max(1, Math.round((q.length * tempo) / 60)), nids); return setExam(true)
    }
    let p = only || (mode === 'powtorka' ? pool.filter(x => x.q.seen && isDue(x.q)) : mode === 'slabe' ? pool.filter(x => x.q.seen && qLevel(x.q) < 0.6) : pool)
    if (!p.length) return toast(!pool.length ? 'Z tej notatki nie da się jeszcze ułożyć pytań. Dodaj definicje „pojęcie – opis” albo listy, lub kliknij „Popraw notatkę”.' : mode === 'powtorka' ? 'Nic nie czeka na powtórkę. Wybierz „Wszystkie pytania”.' : 'Nie masz słabych pytań w tych notatkach.')
    p = shuffle(p); if (!only && mode === 'wszystko') p.sort((a, b) => (isDue(b.q) - isDue(a.q)))
    const qid = only || view.due ? only && run?.qid : saveQuiz(c)
    setRun({ c, qid, only: !!only, at: Date.now(), list: (only ? p : p.slice(0, count)).map(x => ({ ...x, opts: x.q.type === 'abcd' ? shuffle([x.q.answer, ...x.q.wrong]) : ['Prawda', 'Fałsz'] })), before: Object.fromEntries(nids.map(id => [id, noteLevel(get().notes.find(n => n.id === id))])) })
  }
  useEffect(() => {
    if (exam) return
    if (view.sec) { const n = ensureQuestions(view.id); start(n.questions.filter(q => (q.sec || 'Bez działu') === view.sec).sort((a, b) => qLevel(a) - qLevel(b)).slice(0, 20).map(q => ({ nid: n.id, q }))) }
    else if (view.plan) { const ev = db.events.find(e => e.id === view.plan), nids = (ev?.noteIds || []).filter(id => notes.some(n => n.id === id)); nids.forEach(ensureQuestions); const t = ev && planFor(ev, get().notes, db.settings.goal)?.today; if (t?.length) start(t, { nids, mode: 'wszystko', count: 999 }) }
    else if (view.due && sel.length) start()
  }, [])
  if (exam) return <Exam onEnd={() => setExam(false)} />
  if (run) return <Run key={run.at} run={run} onEnd={() => setRun(null)} again={w => start(w, run.c)} back={view.plan ? 'plan' : ''} />
  const tog = id => setSel(sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id])
  const mine = db.quizzes.map(q => ({ ...q, nids: q.nids.filter(id => notes.some(n => n.id === id)) })).filter(q => q.nids.length).sort((a, b) => (b.runs[0]?.at || b.at) - (a.runs[0]?.at || a.at))
  return <div className="page quiz-set"><header className="head"><h1>Quiz</h1><button className="btn" onClick={pickSlides}><Presentation size={18} /> Quiz z prezentacji</button></header>
    {notes.length > 0 && <section className="panel motiv"><Streak /></section>}
    {mine.length > 0 && <><h2 className="mh">Moje quizy</h2><div className="sheets mine">{mine.map(q => { const ns = q.nids.map(id => notes.find(n => n.id === id)), all = { questions: ns.flatMap(n => n.questions || []) }, l = q.runs[0], best = Math.max(0, ...q.runs.map(x => Math.round((100 * x.good) / x.total))), name = quizName(q, notes); return <article key={q.id} className="sheet quizc"><button className="open" onClick={() => start(null, q)}><b>{name}</b><span>{l ? `Ostatnio ${l.good} z ${l.total}, rekord ${best}%, podejścia: ${q.runs.length}` : 'Jeszcze nieukończony'}</span></button><Know n={all} /><footer><button className="btn small primary" onClick={() => start(null, q)}><I.Play size={15} /> Zagraj</button><span className="sp" /><button className="ghost" title="Zmień nazwę quizu" onClick={() => setRen(q)}><I.Pencil size={17} /></button><button className="ghost" title="Usuń quiz" onClick={() => removeQuiz(q.id, name)}><I.Trash2 size={17} /></button></footer></article> })}</div><h2 className="mh">Nowy quiz</h2></>}
    {ren && <Rename what="quizu" value={quizName(ren, notes)} suggest={quizName({ ...ren, name: '' }, notes)} onSave={t => editQuiz(ren.id, () => ({ name: t.trim() === quizName({ ...ren, name: '' }, notes) ? '' : t.trim() }))} onClose={() => setRen(null)} />}
    {!notes.length ? <div className="empty"><Desk /><p>Najpierw dodaj notatkę. Quiz powstaje z jej treści.</p><button className="btn primary" onClick={() => go('notatki')}>Przejdź do notatek</button></div> : <div className="two"><section className="panel"><h2>Z których notatek?</h2>{notes.map(n => <label key={n.id} className={`pick ${sel.includes(n.id) ? 'on' : ''}`}><input type="checkbox" checked={sel.includes(n.id)} onChange={() => tog(n.id)} /><span className="nt">{n.title}</span><Tag s={n.subject} /><span className="two-p"><b>{noteLevel(n)}%</b> umiesz<br /><b>{seenPct(n)}%</b> przerobione</span></label>)}</section>
      <section className="panel"><h2>Jakie pytania?</h2><div className="radios">{[['wszystko', 'Wszystkie pytania', 'Najpierw nowe i te, które pora powtórzyć'], ['powtorka', 'Tylko powtórki', 'Pytania, które właśnie zaczynasz zapominać'], ['slabe', 'Moje słabe punkty', 'To, na czym się mylisz'], ['egzamin', 'Egzamin próbny', 'Na czas, bez podpowiedzi, z oceną od 2 do 5']].map(([k, l, d]) => <label key={k}><input type="radio" name="tryb" checked={mode === k} onChange={() => setMode(k)} /><span><b>{l}</b><small>{d}</small></span></label>)}</div>
        <label className="fld">Liczba pytań<select value={count} onChange={e => setCount(+e.target.value)}>{[10, 15, 25, 40, 999].map(x => <option key={x} value={x}>{x === 999 ? 'Bez limitu' : x}</option>)}</select></label>
        {mode === 'egzamin' && <label className="fld">Tempo<select value={tempo} onChange={e => setTempo(+e.target.value)}>{[[90, 'Spokojne: 90 sekund na pytanie'], [60, 'Zwykłe: minuta na pytanie'], [40, 'Ostre: 40 sekund na pytanie']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>}<button className="btn primary wide" disabled={!sel.length} onClick={() => start()}>{mode === 'egzamin' ? <><I.GraduationCap size={18} /> Zacznij egzamin</> : <><I.Play size={18} /> Zacznij quiz</>}</button><button className="btn wide" disabled={sel.length !== 1} title={sel.length !== 1 ? 'Wybierz jedną notatkę' : ''} onClick={() => setAi(true)}><I.Sparkles size={18} /> Dołóż pytania i kazusy z AI</button><button className="btn wide" disabled={!sel.length} title={!sel.length ? 'Zaznacz notatkę' : ''} onClick={() => { sel.forEach(ensureQuestions); setQl(true) }}><I.ListChecks size={18} /> Przejrzyj i popraw pytania</button><p className="hint">Pytania powstają z definicji, wyliczeń, przepisów i liczb w notatce. Im lepiej ułożona notatka, tym lepsze pytania.</p></section></div>}
    {notes.length > 0 && <><h2 className="mh">Treningi</h2><p className="hint trh">{sel.length ? `Z zaznaczonych notatek: ${sel.length}.` : 'Ze wszystkich notatek. Zaznacz wyżej, jeśli chcesz tylko z wybranych.'}</p><div className="trs">{TRENINGI.map(([k, l, d, Ic]) => <button key={k} className={k === 'fiszki' ? 'pc' : ''} onClick={() => go(k === 'fiszki' ? 'fiszki' : 'trening', { kind: k, ids: sel.length ? sel : notes.map(n => n.id), back: 'quiz' })}><Ic size={26} /><b>{l}</b><span>{d}</span></button>)}</div></>}
    <h2 className="mh">Coś więcej</h2><div className="trs duze"><button onClick={() => go('testy')}><I.Scale size={26} /><b>Pytania z prawdziwych egzaminów</b><span>600 pytań Ministerstwa Sprawiedliwości z kluczem i przepisami</span></button><button onClick={() => go('wyzwanie', { ids: sel })}><I.Users size={26} /><b>Wspólna nauka</b><span>Wyślij komuś swój zestaw i porównajcie wyniki</span></button></div>
    {db.exams.length > 0 && <section className="panel exl"><h2>Egzaminy próbne</h2>{db.exams.slice(0, 5).map(e => <div className="srow" key={e.at}><b className={`gr ${e.grade === 'nzal' || (e.grade !== 'zal' && e.p < 50) ? 'low' : ''}`}>{e.name ? `${e.p}%` : e.grade}</b><span>{e.name || e.nids.map(id => notes.find(n => n.id === id)?.title).filter(Boolean).join(', ') || 'Usunięte notatki'}</span><span>{e.name ? (e.grade === 'zal' ? 'zaliczony' : 'niezaliczony') : `${e.p}%`}</span><small>{new Date(e.at).toLocaleDateString('pl-PL')}</small></div>)}</section>}
    {ql && <QList nids={sel} onClose={() => setQl(false)} />}
    {ai && <Dialog wide title="Pytania i kazusy z AI" onClose={() => setAi(false)}><AiBox label="Ułóż pytania" prompt={() => quizPrompt(toNB(get().notes.find(n => n.id === sel[0]).doc).text)} onText={t => { const q = readQuiz(t), n = ensureQuestions(sel[0]); editNote(sel[0], { questions: mergeQuestions(n.questions.filter(x => !q.some(y => y.id === x.id)), [...n.questions.filter(x => x.src === 'auto'), ...q.map(y => n.questions.find(x => x.id === y.id) || y)]) }); setAi(false); toast(`Dodano pytania: ${q.length}. AI może się mylić, sprawdzaj odpowiedzi z podręcznikiem.`) }} /></Dialog>}
  </div>
}

// run.koniec: wynik odbiera inny widok (sesja, wyzwanie); x.zapis: pytanie spoza notatek samo zapisuje postęp
export function Run({ run, onEnd, again, back, wroc }) {
  const [i, setI] = useState(0), [got, setGot] = useState(null), [res, setRes] = useState([]), [text, setText] = useState(''), nextB = useRef(), [list, setList] = useState(run.list), [ed, setEd] = useState(false)
  const x = list[i], done = i >= list.length
  const fixed = q => setList(list.map((y, k) => (k === i ? { ...y, q, opts: q.type === 'abcd' ? shuffle([q.answer, ...q.wrong]) : y.opts } : y)))
  // ukryte pytanie znika z tego quizu; już zaliczone zostaje w wyniku
  const drop = () => { hideQ(x.nid, x.q); if (got) return next(); if (list.length === 1) return onEnd(); setText(''); setList(list.filter((_, k) => k !== i)) }
  const grade = (ok, given) => { if (got) return; const m = zaplac([zaPytanie(x, ok)]); setGot({ ok, given }); setRes([...res, { ...x, ok, given, m }]); x.zapis ? x.zapis(ok) : editNote(x.nid, n => ({ questions: n.questions.map(q => (q.id === x.q.id ? answer(q, ok) : q)) })); logAnswer(); react(ok ? 'tak' : 'nie'); if (/fiszka|kazus|obraz/.test(x.q.type)) next() }
  const next = () => { setGot(null); setText(''); setI(i + 1) }
  const [show, setShow] = useState(false), pet = usePet()
  useEffect(() => { setShow(false) }, [i, x?.q.id])
  useEffect(() => { got && nextB.current?.focus() }, [got])
  useEffect(() => { const f = e => { if (done || document.querySelector('dialog[open]') || /TEXTAREA|INPUT/.test(e.target.tagName)) return; const k = +e.key; if (!got && /abcd|tf/.test(x.q.type) && k >= 1 && k <= x.opts.length) grade(x.opts[k - 1] === x.q.answer, x.opts[k - 1]) }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) })
  useEffect(() => { if (done && run.qid && !run.only && res.length) editQuiz(run.qid, q => ({ runs: [{ at: Date.now(), good: res.filter(r => r.ok === true).length, total: res.length }, ...q.runs].slice(0, 30) })) }, [done])
  useEffect(() => { if (done && run.koniec) run.koniec(res) }, [done])
  let combo = 0; while (combo < res.length && res[res.length - 1 - combo].ok === true) combo++
  if (done && run.koniec) return null
  if (done) {
    const good = res.filter(r => r.ok === true).length, bad = res.filter(r => r.ok !== true), ids = Object.keys(run.before), redo = bad.map(b => b.zapis ? { ...b, given: undefined, ok: undefined } : ({ nid: b.nid, q: get().notes.find(n => n.id === b.nid)?.questions.find(q => q.id === b.q.id) })).filter(b => b.q)
    return <div className="page result"><h1>{good} z {res.length} dobrze</h1>{res.some(r => r.m) && <p className="zarobek"><I.Coins size={18} /> +{res.reduce((a, r) => a + (r.m || 0), 0)} dla {pet.name} <button className="inline" onClick={() => go('pokoj')}>Do pokoju</button></p>}{res.length >= 5 && good / res.length < 0.3 && <div className="cat small"><img src={kotek} alt="Smutny kotek zawinięty w kocyk" /><p>Kotek w Ciebie wierzy. Powtórz błędy i będzie lepiej.</p></div>}{ids.map(id => { const n = get().notes.find(z => z.id === id); if (!n) return null; const now = noteLevel(n), df = now - run.before[id], g = nextGoal(n); return <div className="lv" key={id}><b>{n.title}</b><Level p={now} big /><span className="hint">{df > 0 ? `+${df} punktów` : df < 0 ? `${df} punktów` : 'bez zmian'}{g && <><br />ok. {g.left} do „{g.name}”</>}</span></div> })}<section className="panel"><Streak /></section>
      <div className="row">{redo.length > 0 && <button className="btn primary" onClick={() => again(redo)}><I.RotateCcw size={17} /> Powtórz błędy ({redo.length})</button>}<button className="btn" onClick={onEnd}>{wroc || 'Nowy quiz'}</button><button className="btn" onClick={() => go(back || 'start')}>{back ? 'Wróć do planu' : 'Na pulpit'}</button></div>
      {bad.length > 0 && <section className="panel"><h2>Do poprawy</h2>{bad.map((b, k) => <div className="miss" key={k}><b>{b.q.q}</b><p className="pre">{b.q.answer}</p></div>)}</section>}</div>
  }
  const law = x.law ?? lawOfSubject(get().notes.find(n => n.id === x.nid)?.subject || ''), q = x.q, open = /fiszka|kazus|obraz/.test(q.type), im = q.type === 'obraz' && obrazDla(get().notes.find(n => n.id === x.nid)?.doc, q.pole)
  return <div className="page run">{run.pasek}<div className="prog"><button className="ghost" title={run.pasek ? 'Przejdź dalej' : 'Zakończ quiz'} onClick={() => (res.length ? setI(list.length) : onEnd())}><I.X size={20} /></button><progress max={list.length} value={i} aria-label="Postęp quizu" />{combo > 1 && <span className="combo" role="status"><I.Flame size={18} /> {combo} z rzędu</span>}<span>{i + 1} z {list.length}</span></div>
    <div className="kibic" aria-hidden="true"><Zywy m={pet.m} w={84} /></div><article className="qcard"><p className="hint">{NAMES[q.type]}{q.sec && ` (${q.sec})`}</p><h1 className={q.q.length > 140 ? 'long' : ''}>{q.q}</h1>{im && <Obraz {...im} focus={q.pole} odkryj={show} />}
      {/abcd|tf/.test(q.type) && <div className="opts">{x.opts.map((o, k) => <button key={k} disabled={!!got} className={got ? (o === q.answer ? 'good' : o === got.given ? 'bad' : '') : ''} onClick={() => grade(o === q.answer, o)}><kbd>{k + 1}</kbd><span>{o}</span>{got && o === q.answer && <I.Check size={20} aria-label="Poprawna" />}{got && o === got.given && o !== q.answer && <I.X size={20} aria-label="Twoja odpowiedź" />}</button>)}</div>}
      {q.type === 'wpisz' && !got && <form className="row" onSubmit={e => { e.preventDefault(); text.trim() && grade(closeEnough(text, q.answer), text) }}><input autoFocus value={text} onChange={e => setText(e.target.value)} aria-label="Twoja odpowiedź" /><button className="btn primary">Sprawdź</button><button type="button" className="btn" onClick={() => grade(false, '')}>Nie wiem</button></form>}
      {open && (!show ? <button className="btn primary" autoFocus onClick={() => setShow(true)}>Pokaż odpowiedź</button> : <><div className="ans pre"><LawText def={law}>{q.answer}</LawText></div><div className="row"><button className="btn bad" onClick={() => grade(false)}>Nie umiem</button><button className="btn" onClick={() => grade('prawie')}>Prawie</button><button className="btn good" onClick={() => grade(true)}>Umiem</button></div></>)}
      {got && <div className={`fb ${got.ok ? 'ok' : 'no'}`} role="status"><b>{got.ok ? 'Dobrze' : q.type === 'wpisz' ? `Poprawna odpowiedź: ${q.answer}` : 'Źle'}</b>{q.explain && <p><LawText def={law}>{q.explain}</LawText></p>}<button ref={nextB} className="btn primary" onClick={next}>{i + 1 < list.length ? 'Dalej' : 'Zobacz wynik'}</button></div>}
      {x.nid && <div className="qtools">{q.type !== 'obraz' && <button className="link" onClick={() => setEd(true)}><I.Pencil size={15} /> Popraw pytanie</button>}<button className="link" onClick={drop}><I.EyeOff size={15} /> Ukryj</button></div>}
    </article>{ed && <QEdit nid={x.nid} q={q} onSave={fixed} onClose={() => setEd(false)} />}</div>
}
