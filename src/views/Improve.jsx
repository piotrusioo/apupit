import React, { useEffect, useMemo, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import * as I from 'lucide-react'
import { extensions, ZAK } from '../editor/extensions.jsx'
import { improve, OPTIONS, ALL } from '../lib/improve.js'
import { improveInput, readImproved } from '../lib/ai.js'
import { addNote, editNote, go, snapshot, toast, useStore } from '../store.js'
import { plural } from '../lib/learn.js'
import { base } from '../lib/names.js'
import { aiKto } from '../lib/ai.js'

export const View = ({ doc }) => { const ed = useEditor({ extensions, content: doc, editable: false, editorProps: { attributes: { class: 'paper' } } }, [doc]); return <EditorContent editor={ed} /> }

// images: zdjęcia jako data:image/jpeg. Bez klucza trzeba je dołączyć w czacie samemu
export function AiBox({ prompt, onText, label, images }) {
  const { db } = useStore(), { kto, model, firma } = aiKto(db.settings), [key, setKey] = useState(null), [busy, setBusy] = useState(0), [paste, setPaste] = useState(''), [err, setErr] = useState('')
  useEffect(() => { window.api.hasKey(kto).then(setKey); return window.api.on('ai:progress', n => setBusy(Math.max(1, n))) }, [kto])
  const take = t => { try { onText(t); setErr('') } catch (e) { setErr(e.message) } }
  const run = async () => { setErr(''); setBusy(1); const r = await window.api.ai({ prompt: prompt(), model, kto, ...(images ? { images: images.map(s => s.split(',')[1]) } : {}) }); setBusy(0); r.error ? setErr(r.error) : take(r.text) }
  const copy = async () => { await navigator.clipboard.writeText(prompt()); toast(images ? 'Skopiowano polecenie. Wklej je do czatu i dołącz tam te same zdjęcia.' : 'Skopiowano polecenie razem z notatką. Wklej je do czatu.') }
  return <div className="aibox">
    {key ? <div className="row">{busy ? <><span className="spin" /><span>{busy > 1 ? `Pisze… ${busy.toLocaleString('pl-PL')} znaków` : images ? 'Czyta pismo…' : 'Czyta notatkę…'}</span><button className="btn small" onClick={() => window.api.aiStop()}>Przerwij</button></> : <><button className="btn primary" onClick={run}><I.Sparkles size={18} /> {label}</button><span className="hint">{images ? 'Zdjęcia zostaną wysłane' : 'Notatka zostanie wysłana'} do {firma} na Twoim kluczu API.</span></>}</div>
      : <div className="steps"><div><b>1</b><p>{images ? 'Skopiuj polecenie, wklej je do ChatGPT, Claude albo Gemini i dołącz tam te same zdjęcia.' : 'Skopiuj polecenie z notatką i wklej je do ChatGPT, Claude albo Gemini.'} Wystarczy darmowe konto.</p><button className="btn" onClick={copy}><I.Copy size={16} /> Skopiuj polecenie</button></div><div><b>2</b><p>Skopiuj całą odpowiedź czatu i wklej ją tutaj.</p><textarea rows="3" value={paste} aria-label="Odpowiedź czatu" placeholder="Wklej odpowiedź" onChange={e => setPaste(e.target.value)} /><button className="btn primary" disabled={!paste.trim()} onClick={() => take(paste)}>Wczytaj odpowiedź</button></div><p className="hint pc">Masz klucz API Gemini albo Claude? <button className="inline" onClick={() => go('ustawienia')}>Dodaj go w Ustawieniach</button>, a program zrobi to jednym kliknięciem.</p></div>}
    {err && <p className="err" role="alert">{err}</p>}</div>
}

export default function Improve({ note }) {
  const [mode, setMode] = useState('szybko'), [o, setO] = useState(ALL), [ai, setAi] = useState(null), [full, setFull] = useState(false)
  const fast = useMemo(() => improve(note.doc, o), [note.id, o])
  const input = useMemo(() => improveInput(note.doc), [note.id])
  const res = mode === 'ai' ? ai : fast.doc, s = fast.stats
  const replace = () => { editNote(note.id, { ...snapshot(note, 'Przed poprawieniem'), doc: res }); go('notatka', { id: note.id }); toast('Notatka zastąpiona. Poprzednia wersja czeka we „Wcześniejszych wersjach”.') }
  const copy = () => { const n = addNote({ title: base(note.title) + ' (poprawiona)', subject: note.subject, doc: res }); go('notatka', { id: n.id }); toast(`Zapisano jako „${n.title}”`) }
  const sum = [[s.ramki, 'ramka', 'ramki', 'ramek'], [s.tabele, 'tabela', 'tabele', 'tabel'], [s.mapy + s.osie, 'mapa lub oś', 'mapy i osie', 'map i osi'], [s.wykresy, 'wykres', 'wykresy', 'wykresów'], [s.zakreslenia, 'zakreślenie', 'zakreślenia', 'zakreśleń']].filter(x => x[0]).map(([n, ...f]) => `${n} ${plural(n, ...f)}`).join(', ')
  return <div className="improve">
    <header className="ed-head"><button className="ghost" title="Wróć do notatki" onClick={() => go('notatka', { id: note.id })}><I.ArrowLeft size={20} /></button><h1>Popraw: {note.title}</h1>
      <button className="btn" disabled={!res} onClick={copy}>Zapisz jako kopię</button><button className="btn primary" disabled={!res} onClick={replace}><I.Check size={18} /> Zastąp notatkę</button></header>
    <div className="imp-bar"><div className="seg" role="tablist"><button role="tab" aria-selected={mode === 'szybko'} onClick={() => setMode('szybko')}><I.Zap size={16} /> Od razu, bez internetu</button><button role="tab" aria-selected={mode === 'ai'} onClick={() => setMode('ai')}><I.Sparkles size={16} /> Z pomocą AI</button></div>
      {mode === 'szybko' ? <div className="chips">{OPTIONS.map(([k, l, d]) => <label key={k} title={d}><input type="checkbox" checked={o[k]} onChange={e => setO({ ...o, [k]: e.target.checked })} />{l}</label>)}</div> : <AiBox label="Popraw z AI" prompt={() => input.prompt} onText={t => { setAi(readImproved(t, input.images)); toast('Propozycja gotowa. Sprawdź ją z podręcznikiem, AI może się mylić.') }} />}</div>
    <div className={`compare ${full ? 'full' : ''}`}><section className="before"><h2>Twoja notatka</h2><div className="pane"><View doc={note.doc} /></div></section>
      <section><h2>Propozycja <button className="ghost" title={full ? 'Pokaż obok siebie' : 'Powiększ propozycję'} onClick={() => setFull(!full)}>{full ? <I.Columns2 size={17} /> : <I.Maximize2 size={17} />}</button>{mode === 'szybko' && <small>{sum || 'Nic do poprawienia. Dodaj nagłówki albo pogrub pojęcia.'}</small>}</h2><div className="pane">{res ? <View doc={res} /> : <div className="empty"><p>Tu pojawi się wersja ułożona przez AI.</p></div>}</div></section></div>
    <footer className="legend">{Object.entries(ZAK).map(([k, l]) => <span key={k}><mark data-k={k}>{l}</mark></span>)}<span>{mode === 'szybko' ? 'Program tylko układa Twoją treść. Niczego nie dopisuje.' : 'Porównaj obie wersje przed zastąpieniem.'}</span></footer>
  </div>
}
