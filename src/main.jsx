import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as I from 'lucide-react'
import './fonts.css'
import './styles.css'
import { useStore, init, go, closeToast, setDb, toast as say } from './store.js'
import { Plate, Dialog } from './ui.jsx'
import kotek from './img/kotek.jpg'
import { importFiles } from './lib/import.js'
import { dueCount } from './lib/learn.js'
import Home from './views/Home.jsx'
import Notes from './views/Notes.jsx'
import Editor from './views/Editor.jsx'
import Improve from './views/Improve.jsx'
import Books from './views/Books.jsx'
import Quiz from './views/Quiz.jsx'
import Calendar from './views/Calendar.jsx'
import Settings from './views/Settings.jsx'
import Plan from './views/Plan.jsx'
import Cases from './views/Cases.jsx'
import Sheet from './views/Sheet.jsx'
import Awards, { stats } from './views/Awards.jsx'
import { BADGES } from './lib/plan.js'
import { LawPop } from './ui-law.jsx'
import { FocusBox } from './ui-focus.jsx'

class Guard extends React.Component { state = {}; static getDerivedStateFromError(e) { return { e } } render() { return this.state.e ? <div className="page"><h1>Ten widok się wysypał</h1><p>Notatki są bezpieczne na dysku. Szczegóły: {String(this.state.e.message)}</p><button className="btn primary" onClick={() => { this.setState({ e: null }); go('start') }}>Wróć na pulpit</button></div> : this.props.children } }
const NAV = [['start', 'Pulpit', I.LayoutDashboard], ['notatki', 'Notatki', I.NotebookText], ['ksiazki', 'Książki', I.LibraryBig], ['quiz', 'Quiz', I.BrainCircuit], ['kazusy', 'Kazusy', I.Gavel], ['plan', 'Plan', I.Route], ['kalendarz', 'Kalendarz', I.CalendarDays], ['odznaki', 'Odznaki', I.Medal], ['ustawienia', 'Ustawienia', I.Settings]]
function App() {
  const s = useStore(), { view, toast } = s, [drag, setDrag] = useState(false), clicks = useRef([]), [cat, setCat] = useState(false)
  useEffect(() => { init() }, [])
  useEffect(() => { document.documentElement.dataset.theme = s.db.settings.theme }, [s.db.settings.theme])
  useEffect(() => {
    if (!s.ready) return
    const x = stats(s), got = BADGES.filter(b => !s.db.badges[b[0]] && b[3](x)); if (!got.length) return
    setDb(d => ({ badges: { ...d.badges, ...Object.fromEntries(got.map(b => [b[0], Date.now()])) } }))
    say(got.length === 1 ? `Nowa odznaka: ${got[0][1]}` : `Nowe odznaki: ${got.map(b => b[1]).join(', ')}`, { label: 'Zobacz', run: () => go('odznaki') })
  }, [s.ready, s.db.days, s.db.exams, s.db.cases, s.db.focus, s.notes])
  if (!s.ready) return null
  const note = view.id && s.notes.find(n => n.id === view.id), on = { notatka: 'notatki', popraw: 'notatki', sciaga: 'notatki' }[view.name] || view.name
  const due = s.notes.reduce((a, n) => a + dueCount(n), 0), key = view.name + (view.id || '') + (view.date || '') + (view.sec || '') + (view.plan || '') + (view.exam || '') + (view.page || '') + (view.due ? 'd' : '')
  const files = e => [...e.dataTransfer.types].includes('Files') && !['notatka', 'ksiazki'].includes(view.name)
  const drop = async e => { if (!files(e)) return; e.preventDefault(); setDrag(false); importFiles(await Promise.all([...e.dataTransfer.files].map(async f => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })))) }
  return <div className="app" onDragOver={e => { if (files(e)) { e.preventDefault(); setDrag(true) } }} onDragLeave={e => e.relatedTarget || setDrag(false)} onDrop={drop}>
    <nav className="side"><Plate className="logo" onClick={() => { const t = Date.now(); clicks.current = [...clicks.current.filter(x => t - x < 2500), t]; if (clicks.current.length >= 5) { clicks.current = []; setCat(true) } }}><span className="par">§</span><span>apupit</span></Plate>{NAV.map(([k, l, Ic]) => <button key={k} className={on === k ? 'on' : ''} aria-current={on === k ? 'page' : undefined} onClick={() => go(k)}><Ic size={20} />{l}{k === 'quiz' && due > 0 && <em title="Pytania do powtórki">{due}</em>}{k === 'ustawienia' && /jest|gotowa/.test(s.update?.state) && <em title="Jest aktualizacja">1</em>}</button>)}<span className="sp" /><FocusBox />{/jest|gotowa/.test(s.update?.state) ? <button className="newv" onClick={() => go('ustawienia')}><I.Gift size={18} /> Nowa wersja {s.update.version}</button> : <small>Wersja {s.version}</small>}</nav>
    <main><Guard key={key}>{view.name === 'start' && <Home />}{view.name === 'notatki' && <Notes />}{view.name === 'notatka' && (note ? <Editor key={note.id} note={note} /> : <Notes />)}{view.name === 'popraw' && note && <Improve key={note.id} note={note} />}{view.name === 'ksiazki' && <Books view={view} />}{view.name === 'quiz' && <Quiz view={view} />}{view.name === 'kalendarz' && <Calendar view={view} />}{view.name === 'plan' && <Plan view={view} />}{view.name === 'kazusy' && <Cases />}{view.name === 'odznaki' && <Awards />}{view.name === 'sciaga' && note && <Sheet key={note.id} note={note} />}{view.name === 'ustawienia' && <Settings />}</Guard></main>
    <LawPop />
    {drag && <div className="dropzone"><I.FileUp size={40} />Upuść notatki .docx</div>}
    {cat && <Dialog title="Sesja? Jaka sesja?" onClose={() => setCat(false)}><div className="cat"><img src={kotek} alt="Smutny kotek zawinięty w kocyk" /><p>Kotek też jeszcze nie zaczął się uczyć.</p><button className="btn primary" onClick={() => { setCat(false); go('quiz') }}>Dobra, jeden quiz</button></div></Dialog>}
    {toast && <div className="toast" role="status"><span>{toast.text}</span>{toast.action && <button onClick={() => { toast.action.run(); closeToast() }}>{toast.action.label}</button>}<button className="ghost" title="Zamknij" onClick={closeToast}><I.X size={16} /></button></div>}
  </div>
}
createRoot(document.getElementById('root')).render(<App />)
