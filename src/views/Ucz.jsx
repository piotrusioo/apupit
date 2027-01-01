import React, { useRef, useState } from 'react'
import * as I from 'lucide-react'
import { useStore, ensureQuestions, get, go } from '../store.js'
import { BIG, daysTo, plural } from '../lib/learn.js'
import { shuffle } from '../lib/quiz.js'
import { plan } from '../lib/sesja.js'
import { Streak, Tag } from '../ui.jsx'
import { View } from './Improve.jsx'
import { LawText } from '../ui-law.jsx'
import { lawOfSubject } from '../lib/laws.js'
import { Run } from './Quiz.jsx'

export const bliskie = db => db.events.filter(e => BIG.includes(e.type) && daysTo(e.date) >= 0 && e.noteIds?.length).sort((a, b) => a.date.localeCompare(b.date)).flatMap(e => e.noteIds)
const ETAPY = { powtorki: 'Powtórki', czytanie: 'Nowy temat', pytania: 'Pytania', bledy: 'Błędy', koniec: 'Koniec' }
const uloz = l => l.map(x => ({ ...x, opts: x.q.type === 'abcd' ? shuffle([x.q.answer, ...x.q.wrong]) : ['Prawda', 'Fałsz'] }))
const nowa = min => { get().notes.forEach(n => ensureQuestions(n.id)); const { notes, db } = get(); return { ...plan(notes, { min, pierwsze: bliskie(db) }), at: Date.now() } }

export default function Ucz({ view }) {
  useStore()
  const [p, setP] = useState(() => nowa(view.min || 25)), kroki = s => [s.powtorki.length && 'powtorki', s.temat?.doc && 'czytanie', s.temat && 'pytania'].filter(Boolean)
  const [k, setK] = useState(0), [res, setRes] = useState([]), [bledy, setBledy] = useState(null), top = useRef()
  const plansza = kroki(p), etapy = [...plansza, ...(bledy?.length ? ['bledy'] : []), 'koniec'], etap = etapy[Math.min(k, etapy.length - 1)]
  const zle = r => r.filter(x => x.ok !== true)
  const dalej = (r = []) => {
    const all = etap === 'bledy' ? res : [...res, ...r]; setRes(all)
    if (k === plansza.length - 1) { const q = zle(all).map(b => ({ nid: b.nid, q: get().notes.find(n => n.id === b.nid)?.questions.find(q => q.id === b.q.id) })).filter(b => b.q); setBledy(q.length ? uloz(shuffle(q).slice(0, 12)) : []) }
    setK(k + 1); document.querySelector('main')?.scrollTo(0, 0)
  }
  const jeszcze = min => { setRes([]); setBledy(null); setK(0); setP(nowa(min)) }
  if (!plansza.length) return <div className="page"><header className="head"><h1>Ucz mnie</h1></header><div className="empty"><p>{get().notes.length ? 'Wszystko przerobione i powtórzone. Wróć jutro albo dodaj nową notatkę.' : 'Dodaj pierwszą notatkę, a ułożę z niej całą sesję.'}</p><button className="btn primary" onClick={() => go('notatki')}>Przejdź do notatek</button><button className="btn" onClick={() => go('testy')}>Pytania z prawdziwych egzaminów</button></div></div>
  const pasek = <ol className="kbar ucz-e" ref={top}>{etapy.map((e, i) => <li key={e} className={i < k ? 'was' : i === k ? 'on' : ''} aria-current={i === k ? 'step' : undefined}><b>{i < k ? <I.Check size={17} /> : i + 1}</b><span>{ETAPY[e]}</span></li>)}</ol>
  const run = (list, c) => <Run key={p.at + etap} run={{ c: { nids: [] }, at: p.at, list, before: {}, koniec: dalej, pasek }} onEnd={() => dalej([])} />
  if (etap === 'powtorki') return run(uloz(p.powtorki))
  if (etap === 'pytania') return run(uloz(p.temat.pytania))
  if (etap === 'bledy') return run(bledy)
  const t = p.temat
  if (etap === 'czytanie') return <div className="page ucz">{pasek}<header className="head"><h1>{t.sec || t.tytul}</h1><Tag s={get().notes.find(n => n.id === t.nid)?.subject} /></header><p className="hint">{t.sec ? `Z notatki „${t.tytul}”. ` : ''}Przeczytaj spokojnie. Potem {plural(t.pytania.length, 'czeka', 'czekają', 'czeka')} {t.pytania.length} {plural(t.pytania.length, 'pytanie', 'pytania', 'pytań')}.</p>
    <div className="ucz-t"><View doc={t.doc} /></div><div className="ucz-d"><button className="btn primary" onClick={() => dalej()}>Przeczytane, sprawdź mnie <I.ChevronRight size={18} /></button></div></div>
  const good = res.filter(r => r.ok === true).length, bad = zle(res), min = Math.max(1, Math.round((Date.now() - p.at) / 60000)), dzialy = [...new Set(bad.map(b => b.q.sec).filter(Boolean))], law = b => lawOfSubject(get().notes.find(n => n.id === b.nid)?.subject || '')
  return <div className="page result ucz">{pasek}<h1>{res.length ? `${good} z ${res.length} dobrze` : 'Sesja skończona'}</h1><p>{min} {plural(min, 'minuta', 'minuty', 'minut')} nauki.{t && ` Temat: ${t.sec || t.tytul}.`}{dzialy.length > 0 && ` Najwięcej do poprawy: ${dzialy.slice(0, 2).join(', ')}.`}</p>
    <div className="row"><button className="btn primary" onClick={() => go('start')}>Na dziś wystarczy</button><button className="btn" onClick={() => jeszcze(10)}><I.Play size={17} /> Jeszcze 10 minut</button></div><section className="panel"><Streak /></section>
    {bad.length > 0 && <section className="panel"><h2>Co poszło źle</h2><p className="hint">Te pytania wrócą same, zwykle już jutro.</p>{bad.map((b, i) => <div className="miss" key={i}><b>{b.q.q}</b><p className="pre"><LawText def={law(b)}>{b.q.answer}</LawText></p></div>)}</section>}</div>
}
