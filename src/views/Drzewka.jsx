import React, { useMemo, useState } from 'react'
import * as I from 'lucide-react'
import { addNote, editNote, get, go, logAnswer, snapshot, toast, zaplac } from '../store.js'
import { DRZEWKA } from '../data/drzewka.js'
import { czytaj, czytajAI, drzewkoPrompt, zNotatki } from '../lib/drzewko.js'
import { lawOfSubject } from '../lib/laws.js'
import { toNB } from '../lib/nb.js'
import { plural } from '../lib/learn.js'
import { Diagram } from '../lib/figures.jsx'
import { Dialog, Tag } from '../ui.jsx'
import { Klikaj } from '../ui-drzewko.jsx'
import { AiBox } from './Improve.jsx'
import { Head } from './Drill.jsx'

export default function Drzewka({ notes }) {
  const [x, setX] = useState(null), [tryb, setTryb] = useState('klik'), [nr, setNr] = useState(0), [raz, setRaz] = useState(0), [kon, setKon] = useState(null), [ai, setAi] = useState(false), [nid, setNid] = useState(notes[0]?.id || '')
  const moje = useMemo(() => notes.flatMap(n => zNotatki(n.doc).map((t, i) => ({ ...t, id: n.id + i, nid: n.id, subject: n.subject, law: lawOfSubject(n.subject || ''), note: n.title }))), [notes])
  const otworz = t => { setX(t); setTryb('klik'); setNr(0); setKon(null); setRaz(raz + 1) }, tr = t => { setTryb(t); setKon(null); setRaz(raz + 1) }
  const wNotatce = () => { const wezel = { type: 'mapa', attrs: { kind: 'drzewko', title: x.title, text: x.text, auto: false } }, n = addNote({ title: x.title, nameBy: 'ja', subject: x.subject, doc: { type: 'doc', content: [{ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: x.title }] }, wezel, { type: 'paragraph' }] } }); go('notatka', { id: n.id }); toast('Drzewko jest w nowej notatce. Możesz je zmienić po swojemu.') }
  if (x) {
    const d = czytaj(x.text), k = x.cases?.[nr]
    return <div className="page drill"><header className="head"><button className="ghost" title="Wszystkie drzewka" onClick={() => setX(null)}><I.ArrowLeft size={20} /></button><h1>{x.title}</h1><Tag s={x.subject} /></header>
      <div className="seg" role="tablist">{[['klik', 'Krok po kroku'], ...(x.cases ? [['kazus', 'Kazusy']] : []), ['calosc', 'Całe drzewko']].map(([t, l]) => <button key={t} role="tab" aria-selected={tryb === t} onClick={() => tr(t)}>{l}</button>)}</div>
      {tryb === 'klik' && <section className="panel"><Klikaj key={raz} d={d} def={x.law} /></section>}
      {tryb === 'calosc' && <section className="panel"><div className="drz"><Diagram kind="drzewko" title="" text={x.text} /></div>{!x.nid && <button className="btn" onClick={wNotatce}><I.NotebookPen size={17} /> Zapisz jako notatkę</button>}{x.nid && !x.auto && <button className="btn" onClick={() => go('notatka', { id: x.nid })}>Otwórz notatkę</button>}</section>}
      {tryb === 'kazus' && <section className="panel"><p className="hint">Kazus {nr + 1} z {x.cases.length}</p><p className="kaz">{k[0]}</p><Klikaj key={raz + '-' + nr} d={d} def={x.law} wzor={k[1].split(' ')} onKoniec={b => { setKon(b); logAnswer(); zaplac([[`dr${x.id}${nr}`, b ? 1 : 3]]) }} />
        {kon !== null && <><p className={kon ? '' : 'ok'}>{kon ? `Pomyłki po drodze: ${kon}. Sprawdź je wyżej.` : 'Cała droga bez pomyłki.'}</p><div className="row">{nr + 1 < x.cases.length ? <button className="btn primary" onClick={() => { setNr(nr + 1); setKon(null) }}>Następny kazus</button> : <button className="btn primary" onClick={() => setX(null)}>Inne drzewko</button>}<button className="btn" onClick={() => { setKon(null); setRaz(raz + 1) }}>Jeszcze raz</button></div></>}</section>}</div>
  }
  const karta = t => <button className="srow" key={t.id} onClick={() => otworz(t)}><b>{t.title}</b><small>{t.cases ? `${t.cases.length} ${plural(t.cases.length, 'kazus', 'kazusy', 'kazusów')}` : t.auto ? 'z listy przesłanek' : t.note}</small><I.ChevronRight size={18} /></button>
  const dodaj = t => { const text = czytajAI(t), n = get().notes.find(z => z.id === nid); editNote(nid, { ...snapshot(n, 'Przed dodaniem drzewka'), doc: { ...n.doc, content: [...n.doc.content, { type: 'mapa', attrs: { kind: 'drzewko', title: '', text, auto: false } }] } }); setAi(false); otworz({ id: 'ai', nid, title: czytaj(text).t, text, subject: n.subject, law: lawOfSubject(n.subject || '') }); toast('Drzewko jest na końcu notatki. AI może się mylić, sprawdź je z podręcznikiem.') }
  return <div className="page drill"><Head k="drzewka"><button className="btn" disabled={!notes.length} onClick={() => setAi(true)}><I.Sparkles size={18} /> Drzewko z notatki (AI)</button></Head><p className="hint trh">Odpowiadasz „tak” albo „nie”, a drzewko prowadzi do rozwiązania. Tak samo rozwiązuje się kazus.</p>
    {moje.length > 0 && <section className="panel"><h2>Z Twoich notatek</h2>{moje.slice(0, 20).map(karta)}</section>}
    <section className="panel"><h2>Gotowe</h2>{DRZEWKA.map(karta)}<p className="hint">Uproszczone do nauki schematu. Przepis przy rozwiązaniu możesz kliknąć i przeczytać.</p></section>
    {ai && <Dialog wide title="Drzewko z Twojej notatki" onClose={() => setAi(false)}><label className="fld">Notatka<select value={nid} onChange={e => setNid(e.target.value)}>{notes.map(n => <option key={n.id} value={n.id}>{n.title}</option>)}</select></label><AiBox key={nid} label="Zrób drzewko" prompt={() => drzewkoPrompt(toNB(get().notes.find(n => n.id === nid).doc).text)} onText={dodaj} /></Dialog>}</div>
}
