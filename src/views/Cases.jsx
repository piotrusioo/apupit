import React, { useState } from 'react'
import * as I from 'lucide-react'
import { useStore, setDb, get, SUBJECTS, subjColor, toast } from '../store.js'
import { Dialog, Tag } from '../ui.jsx'
import { LawText } from '../ui-law.jsx'
import { KAZUSY } from '../data/kazusy.js'
import { lawOfSubject } from '../lib/laws.js'
import { casesPrompt, readCases } from '../lib/ai.js'
import { AiBox } from './Improve.jsx'
import { toNB } from '../lib/nb.js'
import { uid } from '../lib/inline.js'

const STEPS = [['key', 'Stan faktyczny', 'Które fakty mają znaczenie? Pomiń ozdobniki.', 'Fakty, które się liczą'], ['rule', 'Przepis', 'Jaki przepis tu pasuje i jakie ma przesłanki?', 'Podstawa prawna'], ['apply', 'Zastosowanie', 'Przyłóż fakty do przesłanek, jedna po drugiej.', 'Zastosowanie przepisu'], ['end', 'Wniosek', 'Odpowiedz na pytanie jednym lub dwoma zdaniami.', 'Wniosek']]
const RATE = [[0, 'Brakło mi tego', 'bad'], [0.5, 'Częściowo', ''], [1, 'Mam to', 'good']]
function Solve({ k, onEnd }) {
  const steps = STEPS.filter(s => k[s[0]]), [i, setI] = useState(0), [txt, setTxt] = useState({}), [show, setShow] = useState(false), [pts, setPts] = useState([]), def = lawOfSubject(k.subject || ''), done = i >= steps.length
  const rate = v => { const p = [...pts, v]; setPts(p); setShow(false); setI(i + 1); if (i + 1 === steps.length) setDb(d => ({ cases: { ...d.cases, [k.id]: { at: Date.now(), p: Math.round((100 * p.reduce((a, b) => a + b, 0)) / p.length), n: (d.cases[k.id]?.n || 0) + 1 } } })) }
  const s = steps[i], sum = Math.round((100 * pts.reduce((a, b) => a + b, 0)) / Math.max(1, pts.length))
  return <div className="page kazus"><header className="head"><button className="ghost" title="Wszystkie kazusy" onClick={onEnd}><I.ArrowLeft size={20} /></button><h1>{k.title}</h1><Tag s={k.subject} /></header>
    <div className="kz"><aside className="panel facts"><h2>Stan faktyczny</h2><p>{k.facts}</p><p className="ask">{k.ask}</p></aside>
      <div className="ksteps"><ol className="kbar">{steps.map((x, n) => <li key={x[0]} className={n < i ? 'was' : n === i ? 'on' : ''} aria-current={n === i ? 'step' : undefined}><b>{n < i ? <I.Check size={17} /> : n + 1}</b>{x[1]}</li>)}</ol>
        {steps.slice(0, i).map((x, n) => <details key={x[0]} className="panel kdone"><summary><b>{x[1]}</b><span>{RATE.find(r => r[0] === pts[n])[1]}</span></summary>{txt[x[0]] && <><h3>Twoja odpowiedź</h3><p className="pre">{txt[x[0]]}</p></>}<h3>Rozwiązanie</h3><p className="pre"><LawText def={def}>{k[x[0]]}</LawText></p></details>)}
        {done ? <section className="panel kend"><h2>{sum >= 85 ? 'Mecenas jak się patrzy' : sum >= 50 ? 'Dobry kierunek' : 'Warto wrócić do przepisu'}</h2><p>Zebrane: <b>{sum}%</b>. {sum < 85 && `Najsłabszy krok: ${steps[pts.indexOf(Math.min(...pts))][1].toLowerCase()}.`}</p><div className="row"><button className="btn primary" onClick={onEnd}>Następny kazus</button><button className="btn" onClick={() => { setI(0); setPts([]); setTxt({}) }}><I.RotateCcw size={17} /> Jeszcze raz</button></div></section>
          : <section className="panel kstep"><h2>{s[1]}</h2><p>{s[2]}</p><textarea key={s[0]} autoFocus rows="5" value={txt[s[0]] || ''} aria-label={s[1]} placeholder="Napisz własnymi słowami" readOnly={show} onChange={e => setTxt({ ...txt, [s[0]]: e.target.value })} />
            {!show ? <button className="btn primary" onClick={() => setShow(true)}>{txt[s[0]]?.trim() ? 'Porównaj z rozwiązaniem' : 'Pokaż rozwiązanie'}</button> : <><div className="ans"><h3>{s[3]}</h3><p className="pre"><LawText def={def}>{k[s[0]]}</LawText></p></div><div className="row">{RATE.map(r => <button key={r[0]} className={`btn ${r[2]}`} onClick={() => rate(r[0])}>{r[1]}</button>)}</div></>}</section>}</div></div></div>
}
const BLANK = { title: '', subject: '', facts: '', ask: '', key: '', rule: '', apply: '', end: '' }
export default function Cases() {
  const { db, notes } = useStore(), [on, setOn] = useState(null), [form, setForm] = useState(null), [ai, setAi] = useState(false), [nid, setNid] = useState(notes[0]?.id || '')
  const all = [...db.kazusy, ...KAZUSY], k = all.find(x => x.id === on)
  if (k) return <Solve key={k.id} k={k} onEnd={() => setOn(null)} />
  const groups = [...new Set(all.map(x => x.subject || ''))], F = (l, f, rows, ph) => <label className="fld">{l}{rows ? <textarea rows={rows} value={form[f]} placeholder={ph} required={f === 'facts' || f === 'end'} onChange={e => setForm({ ...form, [f]: e.target.value })} /> : <input value={form[f]} placeholder={ph} required={f === 'title'} onChange={e => setForm({ ...form, [f]: e.target.value })} />}</label>
  const save = e => { e.preventDefault(); const x = { ...form, id: form.id || uid() }; setDb(d => ({ kazusy: form.id ? d.kazusy.map(y => (y.id === x.id ? x : y)) : [x, ...d.kazusy] })); setForm(null) }
  const drop = x => { setDb(d => ({ kazusy: d.kazusy.filter(y => y.id !== x.id) })); toast(`Usunięto kazus „${x.title}”`, { label: 'Cofnij', run: () => setDb(d => ({ kazusy: [x, ...d.kazusy] })) }) }
  return <div className="page"><header className="head"><h1>Kazusy</h1><button className="btn" disabled={!notes.length} onClick={() => setAi(true)}><I.Sparkles size={18} /> Kazusy z notatki (AI)</button><button className="btn primary" onClick={() => setForm(BLANK)}><I.Plus size={18} /> Dodaj własny</button></header>
    {groups.map(g => <section key={g} className="shelf" style={{ '--enamel': g ? subjColor(g) : '#5a6b85' }}><h2><span className="tag">{g || 'Bez przedmiotu'}</span></h2><div className="sheets">{all.filter(x => (x.subject || '') === g).map(x => { const r = db.cases[x.id], own = db.kazusy.includes(x); return <article key={x.id} className="sheet"><button className="open" onClick={() => setOn(x.id)}><b>{x.title}</b><span>{x.facts}</span></button><footer><small>{r ? `Ostatnio ${r.p}%` : 'Nowy'}</small><span className="sp" />{own && <><button className="ghost" title="Edytuj kazus" onClick={() => setForm({ ...BLANK, ...x })}><I.Pencil size={17} /></button><button className="ghost" title="Usuń kazus" onClick={() => drop(x)}><I.Trash2 size={17} /></button></>}<button className="btn small primary" onClick={() => setOn(x.id)}>Rozwiąż</button></footer></article> })}</div></section>)}
    <p className="hint">Gotowe kazusy są uproszczone i służą do ćwiczenia schematu. Przepisy pochodzą z tekstów Kancelarii Sejmu, które masz w Książkach.</p>
    {form && <Dialog wide title={form.id ? 'Edytuj kazus' : 'Nowy kazus'} onClose={() => setForm(null)}><form className="form" onSubmit={save}><div className="row">{F('Tytuł', 'title')}<label className="fld">Przedmiot<select value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}><option value="">Bez przedmiotu</option>{Object.keys(SUBJECTS).map(s => <option key={s}>{s}</option>)}</select></label></div>{F('Stan faktyczny', 'facts', 4)}{F('Pytanie', 'ask', 0, 'np. Czy umowa jest ważna?')}{F('Istotne fakty (rozwiązanie)', 'key', 2)}{F('Przepis (rozwiązanie)', 'rule', 2, 'np. art. 15 k.c., art. 17 k.c.')}{F('Zastosowanie (rozwiązanie)', 'apply', 3)}{F('Wniosek (rozwiązanie)', 'end', 2)}<div className="row end"><button className="btn primary">Zapisz kazus</button></div></form></Dialog>}
    {ai && <Dialog wide title="Kazusy z Twojej notatki" onClose={() => setAi(false)}><label className="fld">Notatka<select value={nid} onChange={e => setNid(e.target.value)}>{notes.map(n => <option key={n.id} value={n.id}>{n.title}</option>)}</select></label><AiBox key={nid} label="Ułóż kazusy" prompt={() => casesPrompt(toNB(get().notes.find(n => n.id === nid).doc).text)} onText={t => { const c = readCases(t), sub = get().notes.find(n => n.id === nid).subject; setDb(d => ({ kazusy: [...c.map(x => ({ ...x, id: uid(), subject: sub })), ...d.kazusy] })); setAi(false); toast(`Dodano kazusy: ${c.length}. AI może się mylić, sprawdzaj rozwiązania z podręcznikiem.`) }} /></Dialog>}</div>
}
