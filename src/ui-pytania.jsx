import React, { useState } from 'react'
import * as I from 'lucide-react'
import { editNote, toast, useStore } from './store.js'
import { Dialog } from './ui.jsx'
import { fix, hidden, hide, show } from './lib/pytania.js'
import { fold } from './lib/quiz.js'
import { uid } from './lib/inline.js'
export const RODZAJ = { abcd: 'Wybór', tf: 'Prawda czy fałsz', wpisz: 'Wpisywanie', fiszka: 'Fiszka', kazus: 'Kazus', obraz: 'Obrazek' }
export function hideQ(nid, q, after) {
  editNote(nid, n => hide(n, q.id)); toast('Pytanie ukryte. Nie wróci, nawet gdy zmienisz notatkę.', { label: 'Cofnij', run: () => { editNote(nid, n => (n.ukryte?.[q.id]?.off ? show(n, q.id) : {})); after?.() } })
}
// q bez id to nowe, własne pytanie
export function QEdit({ nid, q, onSave, onClose }) {
  const [t, setT] = useState(q.q || ''), [a, setA] = useState(q.answer || ''), [w, setW] = useState(() => [...(q.wrong || []), '', '', ''].slice(0, Math.max(3, q.wrong?.length || 0))), [ex, setEx] = useState(q.explain || ''), [type, setType] = useState(q.type || 'fiszka'), [err, setErr] = useState('')
  const save = e => {
    e.preventDefault(); const p = { q: t.trim(), answer: a.trim(), explain: ex.trim() }, wrong = [...new Set(w.map(x => x.trim()).filter(x => x && x !== p.answer))]
    if (!p.q || !p.answer) return setErr('Wpisz pytanie i poprawną odpowiedź.')
    if (type === 'abcd') { if (!wrong.length) return setErr('Dodaj co najmniej jedną złą odpowiedź, inną niż poprawna.'); p.wrong = wrong }
    if (type === 'tf' && !/^(Prawda|Fałsz)$/.test(p.answer)) p.answer = 'Prawda'
    if (q.id) editNote(nid, n => fix(n, q.id, p)); else editNote(nid, n => ({ questions: [...(n.questions || []), { id: 'm' + uid(), src: 'moje', type, ...p, mod: Date.now() }] }))
    onSave?.({ ...q, type, ...p }); toast(q.id ? 'Pytanie poprawione' : 'Pytanie dodane'); onClose()
  }
  return <Dialog firm title={q.id ? 'Popraw pytanie' : 'Nowe pytanie'} onClose={onClose}><form className="form" onSubmit={save}>
    {!q.id && <div className="seg" role="radiogroup" aria-label="Rodzaj pytania">{['fiszka', 'abcd', 'tf', 'wpisz'].map(k => <button key={k} type="button" role="radio" aria-checked={type === k} onClick={() => { setType(k); setErr(''); if (k === 'tf') setA('Prawda'); else if (type === 'tf') setA('') }}>{RODZAJ[k]}</button>)}</div>}
    <label className="fld">{type === 'tf' ? 'Zdanie do oceny' : 'Pytanie'}<textarea rows={3} value={t} onChange={e => setT(e.target.value)} /></label>
    {type === 'tf' ? <label className="fld">To jest<select value={a} onChange={e => setA(e.target.value)}><option>Prawda</option><option>Fałsz</option></select></label> : <label className="fld">Poprawna odpowiedź<textarea rows={type === 'wpisz' ? 1 : 3} value={a} onChange={e => setA(e.target.value)} /></label>}
    {type === 'abcd' && <fieldset className="wrongs"><legend>Złe odpowiedzi</legend>{w.map((x, i) => <input key={i} value={x} aria-label={`Zła odpowiedź ${i + 1}`} onChange={e => setW(w.map((y, k) => (k === i ? e.target.value : y)))} />)}</fieldset>}
    {type !== 'fiszka' && type !== 'kazus' && <label className="fld">Wyjaśnienie po odpowiedzi (możesz zostawić puste)<textarea rows={2} value={ex} onChange={e => setEx(e.target.value)} /></label>}
    {err && <p className="err" role="alert">{err}</p>}<div className="row end"><button type="button" className="btn" onClick={onClose}>Anuluj</button><button className="btn primary">{q.id ? 'Zapisz' : 'Dodaj pytanie'}</button></div></form></Dialog>
}
export function QList({ nids, onClose }) {
  const { notes } = useStore(), [f, setF] = useState(''), [ed, setEd] = useState(null), [off, setOff] = useState(false), [max, setMax] = useState(60), ns = nids.map(id => notes.find(n => n.id === id)).filter(Boolean)
  const gone = ns.flatMap(n => hidden(n).map(q => ({ n, q }))), all = ns.flatMap(n => (n.questions || []).map(q => ({ n, q }))), w = fold(f).split(' '), list = (off ? gone : all).filter(({ q }) => { const s = fold(q.q + ' ' + q.answer); return w.every(x => s.includes(x)) })
  if (ed) return <QEdit key={ed.q.id || 'nowe'} nid={ed.nid} q={ed.q} onClose={() => setEd(null)} />
  return <Dialog wide title="Pytania" onClose={onClose}><div className="qlist"><div className="row"><label className="search"><I.Search size={17} /><input value={f} onChange={e => { setF(e.target.value); setMax(60) }} placeholder="Szukaj pytania" aria-label="Szukaj pytania" /></label>
    <span className="seg" role="tablist"><button role="tab" aria-selected={!off} onClick={() => setOff(false)}>W quizach ({all.length})</button><button role="tab" aria-selected={off} onClick={() => setOff(true)}>Ukryte ({gone.length})</button></span>{ns.length === 1 && <button className="btn" onClick={() => setEd({ nid: ns[0].id, q: {} })}><I.Plus size={17} /> Dodaj własne</button>}</div>
    {ns.length > 1 && <p className="hint">Własne pytanie dodasz, gdy zaznaczysz jedną notatkę.</p>}
    {!list.length && <p className="hint">{f ? 'Żadne pytanie nie pasuje.' : off ? 'Nic nie jest ukryte. Dziwne pytanie ukryjesz tutaj albo w trakcie quizu.' : 'Z tych notatek nie ma jeszcze pytań.'}</p>}
    <ul className="plain">{list.slice(0, max).map(({ n, q }) => <li key={n.id + q.id}><span><b>{q.q}</b><small className="pre">{q.answer}</small><small>{RODZAJ[q.type]}{ns.length > 1 && `, ${n.title}`}{q.own ? ', poprawione przez Ciebie' : q.src === 'moje' ? ', Twoje pytanie' : ''}</small></span>{off ? <button className="btn small" onClick={() => editNote(n.id, x => show(x, q.id))}>Przywróć</button> : <span className="btns">{q.type !== 'obraz' && <button className="ghost" title="Popraw pytanie" onClick={() => setEd({ nid: n.id, q })}><I.Pencil size={17} /></button>}<button className="ghost" title="Ukryj pytanie" onClick={() => editNote(n.id, x => hide(x, q.id))}><I.EyeOff size={17} /></button></span>}</li>)}</ul>
    {list.length > max && <button className="btn" onClick={() => setMax(max + 100)}>Pokaż więcej ({list.length - max})</button>}</div></Dialog>
}
