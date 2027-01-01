import './phone.js'
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import * as I from 'lucide-react'
import './fonts.css'
import './styles.css'
import { useStore, init, get, go, closeToast, setDb, toast as say } from './store.js'
import { Plate, Dialog } from './ui.jsx'
import kotek from './img/kotek.jpg'
import { importFiles } from './lib/import.js'
import { dueCount } from './lib/learn.js'
import { METAL, nowe } from './lib/pamiatki.js'
import Search from './views/Search.jsx'
import { initCare } from './lib/opieka.js'
import Home from './views/Home.jsx'
import Notes from './views/Notes.jsx'
import Editor from './views/Editor.jsx'
import Improve from './views/Improve.jsx'
import Essay from './views/Essay.jsx'
import Books from './views/Books.jsx'
import Quiz from './views/Quiz.jsx'
import Calendar from './views/Calendar.jsx'
import Settings from './views/Settings.jsx'
import Plan from './views/Plan.jsx'
import Ucz from './views/Ucz.jsx'
import Testy from './views/Testy.jsx'
import Wyzwanie from './views/Wyzwanie.jsx'
import Cases from './views/Cases.jsx'
import Sheet from './views/Sheet.jsx'
import Awards, { stats } from './views/Awards.jsx'
import { BADGES, CLOTHES } from './lib/plan.js'
import { LawPop } from './ui-law.jsx'
import Drill from './views/Drill.jsx'
import Room from './views/Room.jsx'
import { Install, initWeb, needInstall } from './ui-web.jsx'
import { initWidget } from './ui-widget.jsx'
import Path from './views/Path.jsx'
import Career from './views/Career.jsx'
import Games from './views/Games.jsx'
import Cards from './views/Cards.jsx'
import { PetPicker } from './ui-pet.jsx'
import { FocusBox } from './ui-focus.jsx'
import { useFocus } from './lib/focus.js'

class Guard extends React.Component { state = {}; static getDerivedStateFromError(e) { return { e } } render() { return this.state.e ? <div className="page"><h1>Ten widok się wysypał</h1><p>Notatki są bezpieczne na dysku. Szczegóły: {String(this.state.e.message)}</p><button className="btn primary" onClick={() => { this.setState({ e: null }); go('start') }}>Wróć na pulpit</button></div> : this.props.children } }
const NAV = [['start', 'Pulpit', I.LayoutDashboard], ['notatki', 'Notatki', I.NotebookText], ['quiz', 'Quiz', I.BrainCircuit], ['plan', 'Plan', I.Route]]
const MORE = [['szukaj', 'Szukaj', I.Search], ['pokoj', 'Zwierzak', I.PawPrint], ['ksiazki', 'Książki', I.LibraryBig], ['kazusy', 'Kazusy', I.Gavel], ['kalendarz', 'Kalendarz', I.CalendarDays], ['odznaki', 'Odznaki', I.Medal], ['ustawienia', 'Ustawienia', I.Settings]]
const narrow = matchMedia('(max-width:720px)')
function App() {
  const timer = useFocus(), small = useSyncExternalStore(f => (narrow.addEventListener('change', f), () => narrow.removeEventListener('change', f)), () => narrow.matches)
  const s = useStore(), { view, toast } = s, [drag, setDrag] = useState(false), clicks = useRef([]), [cat, setCat] = useState(false), [more, setMore] = useState(false), [later, setLater] = useState(false), [inst, setInst] = useState(needInstall)
  useEffect(() => { init() }, [])
  useEffect(() => { document.documentElement.dataset.theme = s.db.settings.theme; document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--side').trim()) }, [s.db.settings.theme])
  useEffect(() => {
    if (!s.ready) return
    const x = stats(s), had = s.db.szafa || [], neu = CLOTHES.filter(c => !had.includes(c[0]) && c[3](x))
    if (neu.length) { setDb(d => ({ szafa: [...(d.szafa || []), ...neu.map(c => c[0])] })) }
    const got = BADGES.filter(b => !s.db.badges[b[0]] && b[3](x)); if (!got.length && !neu.length) return
    if (got.length) setDb(d => ({ badges: { ...d.badges, ...Object.fromEntries(got.map(b => [b[0], Date.now()])) } }))
    say([got.length && `${got.length === 1 ? 'Nowa odznaka' : 'Nowe odznaki'}: ${got.map(b => b[1]).join(', ')}`, neu.length && `${s.db.pet?.name || 'Zwierzak'} ma nowe ubranie: ${neu.map(c => c[1].toLowerCase()).join(', ')}`].filter(Boolean).join('. '), { label: 'Zobacz', run: () => go('odznaki') })
  }, [s.ready, s.db.days, s.db.exams, s.db.cases, s.db.focus, s.db.rekordy, s.notes])
  // Pamiątki za działy: sprawdzane chwilę po ostatniej odpowiedzi, żeby nie przerywać quizu
  useEffect(() => {
    if (!s.ready) return
    const t = setTimeout(() => { const up = nowe(get().notes, get().db.rekordy), k = Object.keys(up); if (!k.length) return; setDb(d => ({ rekordy: { ...d.rekordy, ...up } })); say(k.length === 1 ? `Nowa pamiątka (${METAL[up[k[0]]].toLowerCase()}): ${k[0].slice(k[0].indexOf('|') + 1)}` : `Nowe pamiątki: ${k.length}`, { label: 'Zobacz', run: () => go('pokoj', { tab: 'pamiatki' }) }) }, 1500)
    return () => clearTimeout(t)
  }, [s.ready, s.notes])
  useEffect(() => { if (s.ready) { initWidget(); initWeb(); initCare() } }, [s.ready])
  useEffect(() => { const f = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) { e.preventDefault(); go('szukaj') } }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [])
  if (!s.ready) return null
  if (inst) return <Install onTry={() => setInst(false)} />
  const note = view.id && s.notes.find(n => n.id === view.id), on = { notatka: 'notatki', popraw: 'notatki', esej: 'notatki', sciaga: 'notatki', trening: 'quiz', ucz: 'start', testy: 'quiz', wyzwanie: 'quiz', fiszki: 'quiz', gra: 'pokoj', kariera: 'pokoj', droga: 'pokoj' }[view.name] || view.name
  const due = s.notes.reduce((a, n) => a + dueCount(n), 0), key = view.name + (view.id || '') + (view.date || '') + (view.sec || '') + (view.plan || '') + (view.exam || '') + (view.page || '') + (view.kind || '') + (view.akt || '') + (view.due ? 'd' : '')
  const files = e => [...e.dataTransfer.types].includes('Files') && !['notatka', 'ksiazki'].includes(view.name)
  const drop = async e => { if (!files(e)) return; e.preventDefault(); setDrag(false); importFiles(await Promise.all([...e.dataTransfer.files].map(async f => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })))) }
  const logo = <Plate className="logo" onClick={() => { const t = Date.now(); clicks.current = [...clicks.current.filter(x => t - x < 2500), t]; if (clicks.current.length >= 5) { clicks.current = []; setCat(true) } }}><span className="par">§</span><span>apupit</span></Plate>
  const tab = ([k, l, Ic]) => <button key={k} className={on === k ? 'on' : ''} aria-current={on === k ? 'page' : undefined} onClick={() => { setMore(false); go(k) }}><Ic size={22} /><span>{l}</span>{k === 'quiz' && due > 0 && <em title="Pytania do powtórki">{due}</em>}</button>, rest = MORE.filter(x => x[0] !== 'ksiazki'), side = MORE.slice(1), find = <button className={on === 'szukaj' ? 'on' : ''} title="Szukaj wszędzie (Ctrl+K)" onClick={() => go('szukaj')}><I.Search size={20} />Szukaj</button>
  return <div className="app" onDragOver={e => { if (files(e)) { e.preventDefault(); setDrag(true) } }} onDragLeave={e => e.relatedTarget || setDrag(false)} onDrop={drop}>
    {small && view.name === 'start' && <header className="top">{logo}<button className="lupa" title="Szukaj wszędzie" onClick={() => go('szukaj')}><I.Search size={22} /></button></header>}
    {small ? <nav className="tabs">{NAV.map(tab)}<button className={rest.some(x => x[0] === on) ? 'on' : ''} onClick={() => setMore(true)}><I.Ellipsis size={22} /><span>Więcej</span></button></nav> : <nav className="side">{logo}{find}{[...NAV, null, ...(more || side.some(x => x[0] === on) ? side : [])].map(x => { if (!x) return <button key="wiecej" className="more" aria-expanded={more || side.some(x => x[0] === on)} onClick={() => setMore(!more)}><I.Ellipsis size={20} />Więcej</button>; const [k, l, Ic] = x; return <button key={k} className={on === k ? 'on' : ''} aria-current={on === k ? 'page' : undefined} onClick={() => go(k)}><Ic size={20} />{l}{k === 'quiz' && due > 0 && <em title="Pytania do powtórki">{due}</em>}{k === 'ustawienia' && /jest|gotowa/.test(s.update?.state) && <em title="Jest aktualizacja">1</em>}</button> })}<span className="sp" /><FocusBox />{/jest|gotowa/.test(s.update?.state) ? <button className="newv" onClick={() => go('ustawienia')}><I.Gift size={18} /> Nowa wersja {s.update.version}</button> : <small>Wersja {s.version}</small>}</nav>}
    {small && more && <Dialog title="Więcej" onClose={() => setMore(false)}><div className="moreg">{rest.map(tab)}</div>{!timer && <FocusBox />}</Dialog>}
    {small && timer && <div className="ftop"><FocusBox /></div>}
    <main><Guard key={key}>{view.name === 'start' && <Home />}{view.name === 'kariera' && <Career />}{view.name === 'droga' && <Path />}{view.name === 'notatki' && <Notes />}{view.name === 'notatka' && (note ? <Editor key={note.id} note={note} /> : <Notes />)}{view.name === 'popraw' && note && <Improve key={note.id} note={note} />}{view.name === 'esej' && (note ? <Essay key={note.id} note={note} /> : <Notes />)}{view.name === 'ksiazki' && <Books view={view} />}{view.name === 'quiz' && <Quiz view={view} />}{view.name === 'kalendarz' && <Calendar view={view} />}{view.name === 'ucz' && <Ucz view={view} />}{view.name === 'testy' && <Testy view={view} />}{view.name === 'wyzwanie' && <Wyzwanie view={view} />}{view.name === 'plan' && <Plan view={view} />}{view.name === 'kazusy' && <Cases />}{view.name === 'odznaki' && <Awards />}{view.name === 'pokoj' && <Room view={view} />}{view.name === 'gra' && <Games view={view} />}{view.name === 'trening' && <Drill view={view} />}{view.name === 'fiszki' && <Cards view={view} />}{view.name === 'sciaga' && note && <Sheet key={note.id} note={note} />}{view.name === 'szukaj' && <Search />}{view.name === 'ustawienia' && <Settings />}</Guard></main>
    <LawPop />
    {drag && <div className="dropzone"><I.FileUp size={40} />Upuść notatki z Worda lub prezentację</div>}
    {!s.db.pet && !later && <PetPicker onClose={() => setLater(true)} />}
    {cat && <Dialog title="Sesja? Jaka sesja?" onClose={() => setCat(false)}><div className="cat"><img src={kotek} alt="Smutny kotek zawinięty w kocyk" /><p>Kotek też jeszcze nie zaczął się uczyć.</p><button className="btn primary" onClick={() => { setCat(false); go('quiz') }}>Dobra, jeden quiz</button></div></Dialog>}
    {toast && <div className="toast" role="status"><span>{toast.text}</span>{toast.action && <button onClick={() => { toast.action.run(); closeToast() }}>{toast.action.label}</button>}<button className="ghost" title="Zamknij" onClick={closeToast}><I.X size={16} /></button></div>}
  </div>
}
createRoot(document.getElementById('root')).render(<App />)
