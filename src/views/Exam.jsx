import React, { useEffect, useState } from 'react'
import * as I from 'lucide-react'
import { go, get, editNote, logAnswer, setDb, useStore, zaplac, zaPytanie } from '../store.js'
import { answer, plural } from '../lib/learn.js'
import { grade } from '../lib/plan.js'
import { closeEnough } from '../lib/quiz.js'
import { Dialog, Plate } from '../ui.jsx'
import { LawText } from '../ui-law.jsx'
import { lawOfSubject } from '../lib/laws.js'
import { Kotek } from '../cat.jsx'

// Trwający egzamin przeżywa przejście do innej zakładki; czas płynie dalej
let live = null
export const liveExam = () => live
// o: name – nazwa na liście wyników, prog – ułamek punktów, który zalicza (egzamin państwowy zamiast oceny)
export const startExam = (list, min, nids, o = {}) => (live = { ...o, list, nids, min, from: Date.now(), end: Date.now() + min * 60000, ans: {}, i: 0 })
const good = (x, a) => a != null && a !== '' && (x.q.type === 'wpisz' ? closeEnough(a, x.q.answer) : a === x.q.answer)
const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
export default function Exam({ onEnd }) {
  useStore()
  const [, up] = useState(0), [res, setRes] = useState(null), [ask, setAsk] = useState(false), E = live, bump = () => up(x => x + 1)
  const finish = () => {
    if (!live) return
    const e = live; live = null
    const rows = e.list.map((x, k) => ({ ...x, given: e.ans[k], ok: good(x, e.ans[k]) })), n = rows.filter(r => r.ok).length, p = Math.round((100 * n) / rows.length)
    zaplac(rows.filter(r => r.ok).map(r => zaPytanie(r, true)))
    for (const id of e.nids) editNote(id, z => ({ questions: z.questions.map(q => { const r = rows.find(y => y.nid === id && y.q.id === q.id); return r ? answer(q, r.ok) : q }) }))
    rows.forEach(r => r.given && r.zapis?.(r.ok))
    logAnswer(rows.filter(r => r.given).length)
    setDb(d => ({ exams: [{ at: Date.now(), nids: e.nids, ...(e.name ? { name: e.name } : {}), good: n, total: rows.length, p, grade: e.prog ? (n >= rows.length * e.prog ? 'zal' : 'nzal') : grade(p)[0], sec: Math.round((Math.min(Date.now(), e.end) - e.from) / 1000) }, ...d.exams].slice(0, 100) }))
    setAsk(false); setRes({ rows, n, p, late: Date.now() >= e.end, name: e.name, prog: e.prog })
  }
  useEffect(() => { if (res) return; const t = setInterval(() => (live && Date.now() >= live.end ? finish() : bump()), 500); return () => clearInterval(t) }, [res])
  useEffect(() => { if (res) return; const f = e => { if (/INPUT/.test(e.target.tagName) || !live || ask) return; const x = live.list[live.i], k = +e.key; if (x.q.type !== 'wpisz' && k >= 1 && k <= x.opts.length) { live.ans[live.i] = x.opts[k - 1]; bump() } if (e.key === 'ArrowRight') { live.i = Math.min(live.list.length - 1, live.i + 1); bump() } if (e.key === 'ArrowLeft') { live.i = Math.max(0, live.i - 1); bump() } }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) })
  if (res) {
    const zal = res.prog ? res.n >= res.rows.length * res.prog : res.p >= 50, g = res.prog ? [`${res.p}%`, zal ? 'zaliczony' : 'niezaliczony'] : grade(res.p), by = new Map(); res.rows.forEach(r => { const k = (r.q.sec || 'Bez działu') + '|' + r.nid, s = by.get(k) || { sec: r.q.sec, nid: r.nid, ok: 0, all: 0 }; s.all++; s.ok += r.ok; by.set(k, s) })
    const secs = [...by.values()].map(s => ({ ...s, p: Math.round((100 * s.ok) / s.all) })).sort((a, b) => a.p - b.p), weak = secs.filter(s => s.p < 70), bad = res.rows.filter(r => !r.ok), law = r => r.law ?? lawOfSubject(get().notes.find(n => n.id === r.nid)?.subject || '')
    return <div className="page result exam-r"><div className="indeks"><Plate className="ocena" color={!zal ? '#a51623' : '#00705c'}><strong>{g[0]}</strong><span>{g[1]}</span></Plate><div><h1>{!zal ? 'Jeszcze nie tym razem' : res.p >= 90 ? 'Mistrzostwo' : 'Zdane'}</h1><p>{res.n} z {res.rows.length} punktów, czyli {res.p}%.{res.late && ' Czas się skończył.'}</p><p className="hint">{res.prog ? `${res.name}. Na prawdziwym egzaminie zalicza 100 ze 150, czyli tutaj ${Math.ceil(res.rows.length * res.prog)} z ${res.rows.length}.` : 'Skala: od 50% trójka, 60% 3+, 70% czwórka, 80% 4+, 90% piątka. Na Twoim wydziale progi mogą być inne.'}</p></div><Kotek m={res.p < 50 ? 0 : res.p < 70 ? 2 : res.p < 90 ? 3 : 5} w={120} /></div>
      <section className="panel"><h2>{weak.length ? 'Działy do poprawy' : 'Wszystkie działy zaliczone'}</h2>{(weak.length ? weak : secs).slice(0, 8).map((s, k) => <div className="srow" key={k}><i className={`w-${s.p < 35 ? 'czerwony' : s.p < 70 ? 'zolty' : 'zielony'}`} /><b>{s.sec || 'Bez działu'}</b><span>{s.ok} z {s.all}</span>{s.sec && <button className="btn small" onClick={() => (s.nid ? go('quiz', { id: s.nid, sec: s.sec }) : (onEnd(), go('testy', { akt: s.sec })))}>Poćwicz</button>}</div>)}{(weak.length || secs.length) > 8 && <p className="hint">i {(weak.length || secs.length) - 8} więcej{res.prog ? '' : ', zobaczysz je na mapie w planie'}</p>}</section>
      <div className="row"><button className="btn primary" onClick={onEnd}>{res.prog ? 'Wróć do testów' : 'Wróć do quizów'}</button><button className="btn" onClick={() => go('odznaki')}>Odznaki</button></div>
      {bad.length > 0 && <section className="panel"><h2>Błędy</h2>{bad.map((b, k) => <div className="miss" key={k}><b>{b.q.q}</b><span className="given">{b.given ? `Twoja odpowiedź: ${b.given}` : 'Bez odpowiedzi'}</span><p className="pre"><LawText def={law(b)}>{b.q.answer}</LawText></p>{b.zapis && <p className="hint"><LawText>{b.q.explain}</LawText></p>}</div>)}</section>}</div>
  }
  if (!E) return null
  const x = E.list[E.i], left = E.end - Date.now(), done = Object.values(E.ans).filter(Boolean).length, set = v => { E.ans[E.i] = v; bump() }, to = k => { E.i = k; bump() }
  return <div className="page run exam"><div className="prog"><I.GraduationCap size={24} /><b>{E.name || 'Egzamin próbny'}</b><span className="sp" /><span className={`clock ${left < 60000 ? 'late' : ''}`} role="timer"><I.Timer size={20} /> {clock(left)}</span><button className="btn" onClick={() => setAsk(true)}>Oddaj pracę</button></div>
    <article className="qcard"><p className="hint">Pytanie {E.i + 1} z {E.list.length}</p><h1 className={x.q.q.length > 140 ? 'long' : ''}>{x.q.q}</h1>
      {x.q.type === 'wpisz' ? <input key={E.i} autoFocus className="wide" value={E.ans[E.i] || ''} aria-label="Twoja odpowiedź" onChange={e => set(e.target.value)} onKeyDown={e => e.key === 'Enter' && E.i < E.list.length - 1 && to(E.i + 1)} /> : <div className="opts">{x.opts.map((o, k) => <button key={k} aria-pressed={E.ans[E.i] === o} className={E.ans[E.i] === o ? 'picked' : ''} onClick={() => set(o)}><kbd>{k + 1}</kbd><span>{o}</span></button>)}</div>}
      <div className="row"><button className="btn" disabled={!E.i} onClick={() => to(E.i - 1)}><I.ChevronLeft size={18} /> Wstecz</button>{E.i < E.list.length - 1 ? <button className="btn primary" onClick={() => to(E.i + 1)}>Dalej <I.ChevronRight size={18} /></button> : <button className="btn primary" onClick={() => setAsk(true)}>Oddaj pracę</button>}</div></article>
    <nav className="qnav" aria-label="Pytania">{E.list.map((_, k) => <button key={k} className={`${E.ans[k] ? 'has' : ''} ${k === E.i ? 'on' : ''}`} aria-label={`Pytanie ${k + 1}${E.ans[k] ? ', jest odpowiedź' : ''}`} onClick={() => to(k)}>{k + 1}</button>)}</nav>
    {ask && <Dialog title="Oddać pracę?" onClose={() => setAsk(false)}><p>{done < E.list.length ? `Bez odpowiedzi: ${E.list.length - done} ${plural(E.list.length - done, 'pytanie', 'pytania', 'pytań')}. Liczą się jako błędne.` : 'Masz odpowiedzi na wszystkie pytania.'} Zostało {clock(left)}.</p><div className="row end"><button className="btn" onClick={() => setAsk(false)}>Wracam do pytań</button><button className="btn primary" onClick={finish}>Oddaję</button></div></Dialog>}</div>
}
