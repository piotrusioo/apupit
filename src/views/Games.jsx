import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { earn, ensureQuestions, get, go, setDb, useStore } from '../store.js'
import { Zywy, react } from '../cat.jsx'
import { usePet } from '../ui-pet.jsx'
import { abc, gates, memo, pile, ranked, rounds, truths } from '../lib/pokoj.js'
import { shuffle } from '../lib/quiz.js'
import { plural } from '../lib/learn.js'
import { Catch } from './Catch.jsx'
import { Crush } from './Crush.jsx'
import { Jump } from './Jump.jsx'
import { Bar, Stars, mark, startPlay } from '../ui-gra.jsx'
const MAX = 15, tap = window.api.phone
// [ikona, nazwa, zachęta, jak grać, co potrzebne, ile minimum, dane z notatek, plansza, co liczymy]
const GAMES = {
  crush: [I.Gem, 'Paragraf Crush', 'Zbijaj trójki, a pytania dają bomby', `Zamieniaj sąsiednie pola, żeby ułożyć trzy takie same. Co cztery ruchy wpada pytanie z Twoich notatek: dobra odpowiedź daje bombę i ruch oraz otwiera pieczęcie, a zła zabiera ruch. Pole ze znakiem zapytania możesz ${tap ? 'dotknąć' : 'kliknąć'} od razu.`, 'cztery pytania z odpowiedziami do wyboru', 4, p => Object.assign(abc(p), { words: memo(p).filter(x => x.b.length > 11 && !x.t.startsWith('Uzupełnij')) }), Crush, ['poziom', 'poziomy', 'poziomów']],
  skok: [I.ChevronsUp, 'Skok po togę', 'Skacz po książkach coraz wyżej', `Zwierzak odbija się sam, Ty prowadzisz go ${tap ? 'palcem' : 'myszą albo strzałkami'}. Co kilka półek czekają dwie odpowiedzi: dobra wystrzeli go w górę, zła się rozsypie i zabierze życie. Po ośmiu dobrych toga jest Wasza.`, 'cztery krótkie pytania z odpowiedziami do wyboru', 4, p => gates(p), Jump, ['metr', 'metry', 'metrów']],
  lap: [I.Magnet, 'Łap pojęcia', 'Łap tylko to, co należy do działu', `Z góry spadają pojęcia z Twoich notatek. Przesuwaj zwierzaka ${tap ? 'palcem' : 'myszą albo strzałkami'}. Masz minutę i trzy życia, a dział zmienia się w trakcie.`, 'dwa działy, a w każdym trzy pojęcia albo punkty', 1, (p, n) => ranked(n, p), Catch, ['złapane pojęcie', 'złapane pojęcia', 'złapanych pojęć']],
  bieg: [I.Rabbit, 'Bieg przez bramki', 'Wbiegnij w dobrą odpowiedź', `Przed Tobą dwie bramki, a w każdej odpowiedź. Zmieniaj tor ${tap ? 'dotknięciem górnej albo dolnej połowy' : 'strzałkami w górę i w dół albo kliknięciem'}. Dziesięć bramek, trzy życia, coraz szybciej.`, 'cztery pytania z odpowiedziami do wyboru', 4, gates, Run, ['dobra bramka', 'dobre bramki', 'dobrych bramek']],
  pamiec: [I.LayoutGrid, 'Pamięć', 'Znajdź pary: pojęcie i opis', 'Odkrywaj po dwie karty. Im mniej pomyłek, tym więcej monet. Tu nikt Cię nie goni.', 'sześć definicji', 6, memo, Memory, ['para', 'pary', 'par']],
  prawda: [I.Scale, 'Prawda czy fałsz', 'Czy ta odpowiedź jest dobra?', `Masz 60 sekund. Pomyłka zabiera trzy. ${tap ? 'Dotknij odpowiedzi.' : 'Strzałka w lewo to fałsz, w prawo prawda.'}`, 'cztery pytania z odpowiedziami do wyboru', 4, truths, Truth, ['dobra odpowiedź', 'dobre odpowiedzi', 'dobrych odpowiedzi']],
}
const load = from => { const l = get().notes.filter(n => !from || n.id === from || 'p:' + n.subject === from).map(n => ensureQuestions(n.id) || n), p = pile(l, get().db.events); return { due: p.filter(x => x.due).length, fresh: p.filter(x => !x.q.seen).length, ...Object.fromEntries(Object.entries(GAMES).map(([id, g]) => [id, g[6](p, l)])) } }
export default function Games({ view }) {
  const { db, notes } = useStore(), pet = usePet(), [k, setK] = useState(view.kind && GAMES[view.kind] ? view.kind : ''), [on, setOn] = useState(false), [end, setEnd] = useState(null), left = rounds(db).left
  const [from, setFrom] = useState(''), [sets, setSets] = useState(null); useEffect(() => { setSets(load(from)) }, [from])
  const subj = [...new Set(notes.map(n => n.subject).filter(Boolean))], rec = id => (id === 'lap' ? db.rekordGry : db.rekordy?.[id]) || 0
  const paid = useRef(true)
  const start = () => { setEnd(null); paid.current = startPlay(); setOn(true) }
  const done = r => { const coins = paid.current ? Math.min(MAX, r.coins ?? r.good) : 0, best = rec(k); earn(coins); if (k !== 'pamiec' && r.good > best) setDb(d => (k === 'lap' ? { rekordGry: r.good } : { rekordy: { ...d.rekordy, [k]: r.good } })); setOn(false); setEnd({ ...r, coins, rec: !r.title && k !== 'pamiec' && r.good > best && best > 0 }); setSets(load(from)) }
  if (pet.down) return <div className="page"><div className="empty"><Zywy m={-1} w={150} /><p>{pet.name} leży bez sił. Zrób dzisiaj {pet.need} odpowiedzi, a wstanie do zabawy.</p><button className="btn primary" onClick={() => go('quiz')}>Zrób quiz</button></div></div>
  if (!sets) return null
  if (!k) return <div className="page gry"><header className="head"><button className="ghost" title="Wróć do pokoju" onClick={() => go('pokoj')}><I.ArrowLeft size={20} /></button><h1>Gry</h1><span className="hint">Gry za monety na dziś: {left}</span></header>
    <button className="kar-b" onClick={() => go('kariera')}><I.Landmark size={40} /><span><b>Kariera prawnika</b>Przechodź działy notatek poziom po poziomie, a na końcu pokonaj profesora.</span><I.ChevronRight size={26} /></button>
    <div className="row zczego"><label className="fld">Z czego grasz?<select value={from} onChange={e => setFrom(e.target.value)}><option value="">Wszystko, najpierw do powtórki</option>{subj.map(s => <option key={s} value={'p:' + s}>Przedmiot: {s}</option>)}{notes.map(n => <option key={n.id} value={n.id}>Notatka: {n.title}</option>)}</select></label><p>Do powtórki: <b>{sets.due}</b>, jeszcze nieruszone: <b>{sets.fresh}</b></p></div>
    <div className="gryg">{Object.entries(GAMES).map(([id, [Ic, n, d, , need, min]]) => { const ok = sets[id].length >= min; return <button key={id} disabled={!ok} onClick={() => setK(id)}><Ic size={30} /><b>{n}</b><span>{ok ? d : `Potrzebne w notatkach: ${need}`}</span>{rec(id) > 0 && <small>{id === 'crush' ? `Poziom ${rec(id) + 1}` : `Rekord: ${rec(id)}`}</small>}</button> })}</div><p className="hint">Gry biorą pytania z Twoich quizów i notatek: najpierw te do powtórki, na których się mylisz i te przed bliskim egzaminem. Odpowiedzi z Paragraf Crush, biegu oraz „Prawda czy fałsz” zapisują się w postępach. Grasz, ile chcesz. Monety są za trzy gry dziennie i za jedną więcej po każdych 20 odpowiedziach.</p></div>
  const [, name, head, how, need, min, , Board, w] = GAMES[k], quit = () => { setEnd(null); setK('') }
  if (on) return <Board all={sets[k]} words={sets[k].words} level={rec(k) + 1} pet={pet} onDone={done} />
  return <div className="page gra-start"><header className="head"><button className="ghost" title="Wróć do gier" onClick={quit}><I.ArrowLeft size={20} /></button><h1>{name}</h1></header>
    <section className="panel">{end ? <><h2>{end.title || <>{end.good} {plural(end.good, ...w)}{end.miss != null && `, pomyłki: ${end.miss}`}{end.rec && ', nowy rekord!'}</>}</h2>{end.stars > 0 && <Stars n={end.stars} size={34} />}<p>{paid.current ? `${pet.name} dostaje ${end.coins} ${plural(end.coins, 'monetę', 'monety', 'monet')}.` : 'Monety na dziś już zebrane, ta gra była dla przyjemności.'}</p>{end.bad?.length > 0 && <><h3>{k === 'lap' ? 'Do zapamiętania' : 'Wróci do powtórki'}</h3><ul className="plain">{end.bad.slice(0, 8).map((b, i) => <li key={i}><span><b>{b.t}</b> {b.d}</span></li>)}</ul></>}</> : <><h2>{head}</h2><p>{how}</p></>}
      <Zywy m={pet.m} w={130} />{rec(k) > 0 && <p className="hint">{k === 'crush' ? `Przed Tobą poziom ${rec(k) + 1}` : `Rekord: ${rec(k)}`}</p>}{sets[k].length < min ? <p>Do tej gry potrzebne są w notatkach: {need}.</p> : null}<div className="row">{sets[k].length < min ? null : <button className="btn primary" autoFocus onClick={start}><I.Play size={17} /> {end ? (end.ok ? 'Następny poziom' : 'Jeszcze raz') : 'Start'}</button>}<button className="btn" onClick={quit}>Inna gra</button></div></section></div>
}

function Run({ all, pet, onDone }) {
  const N = Math.min(10, all.length), qs = useMemo(() => shuffle(all.slice(0, N)).map(x => ({ ...x, opts: shuffle([x.answer, x.wrong]) })), []), [i, setI] = useState(0), [lane, setLane] = useState(0), [st, setSt] = useState(''), gate = useRef(), field = useRef()
  const G = useRef({ lane: 0, good: 0, lives: 3, bad: [], over: false }), x = qs[i], pick = l => { G.current.lane = l; setLane(l) }
  const end = () => { const g = G.current; if (g.over) return; g.over = true; onDone({ good: g.good, bad: g.bad }) }
  useEffect(() => { const f = e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); pick(e.key === 'ArrowUp' ? 0 : 1) } if (e.key === 'Escape') end() }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  useEffect(() => {
    // czas na przeczytanie zależy od długości pytania, potem tempo rośnie
    const long = (3.4 + (x.q.length + x.opts.join('').length) / 26) * (1 - i * 0.025); let raf, last = performance.now(), T = 0, wait, dead = false
    const step = now => {
      if (dead || G.current.over || !field.current) return; T += Math.min(0.05, (now - last) / 1000); last = now
      const p = Math.min(1, T / long), W = field.current.clientWidth, w = gate.current.offsetWidth, from = W - w - 8, to = 104; gate.current.style.transform = `translateX(${from + (to - from) * p}px)`; field.current.style.setProperty('--biegx', `${-T * 160}px`)
      if (p < 1) return (raf = requestAnimationFrame(step))
      const g = G.current, ok = x.opts[g.lane] === x.answer; mark(x, ok); react(ok ? 'tak' : 'nie'); setSt(ok ? 'good' : 'bad'); if (ok) g.good++; else { g.lives--; g.bad.push({ t: x.answer + ':', d: x.q }) }
      wait = setTimeout(() => { if (dead) return; setSt(''); if (g.lives <= 0 || i + 1 >= qs.length) end(); else setI(i + 1) }, ok ? 550 : 1500)
    }
    raf = requestAnimationFrame(step); return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(wait) }
  }, [i])
  useEffect(() => () => { G.current.over = true }, [])
  useEffect(() => { G.current.over = false }, [])
  return <div className="gra"><Bar onQuit={end} lives={G.current.lives} score={G.current.good} right={`${i + 1}/${qs.length}`}><span className="hint">Bramka</span></Bar><p className="pyt" key={i}>{x.q}</p>
    <div className={`tor ${st}`} ref={field} onPointerDown={e => { const b = field.current.getBoundingClientRect(); pick(e.clientY - b.top < b.height / 2 ? 0 : 1) }}><div className="bramki" key={i} ref={gate}>{x.opts.map((o, n) => <span key={o} className={st ? (o === x.answer ? 'good' : n === lane ? 'bad' : '') : lane === n ? 'cel' : ''}>{o}</span>)}</div><div className="biegacz" style={{ top: lane ? '75%' : '25%' }}><Zywy m={Math.max(1, pet.m)} w={92} /></div></div></div>
}

function Memory({ all, onDone }) {
  const cards = useMemo(() => shuffle(all.slice(0, 6).flatMap((x, i) => [{ k: i, t: x.t }, { k: i, t: x.b, long: true }])), []), [open, setOpen] = useState([]), [ok, setOk] = useState([]), [miss, setMiss] = useState(0), seen = useRef(new Set()), t = useRef()
  useEffect(() => () => clearTimeout(t.current), [])
  const end = (n = ok.length, m = miss) => onDone({ good: n, miss: m, coins: n === 6 ? Math.max(5, 15 - m) : n })
  const flip = i => {
    if (ok.includes(cards[i].k) || (open.length < 2 && open.includes(i))) return
    const base = open.length === 2 ? [] : open, now = [...base, i]; clearTimeout(t.current); setOpen(now)
    if (now.length === 2) {
      const [a, b] = now
      if (cards[a].k === cards[b].k) { const n = [...ok, cards[a].k]; setOk(n); setOpen([]); react('tak'); if (n.length === 6) t.current = setTimeout(() => end(6, miss), 900) }
      else { if (seen.current.has(a) || seen.current.has(b)) setMiss(miss + 1); t.current = setTimeout(() => setOpen([]), 2600) }
      seen.current.add(a); seen.current.add(b)
    }
  }
  return <div className="gra"><Bar onQuit={() => end()} score={`${ok.length}/6`}><b>Znajdź pary</b> <span className="hint">Pomyłki: {miss}</span></Bar><div className="karty">{cards.map((c, i) => { const up = open.includes(i) || ok.includes(c.k); return <button key={i} className={`${up ? 'up' : ''} ${ok.includes(c.k) ? 'ma' : ''} ${c.long ? 'opis' : ''}`} aria-label={up ? c.t : `Karta ${i + 1}, zakryta`} onClick={() => flip(i)}><span className="tyl" aria-hidden="true">§</span><span className="przod" aria-hidden="true">{c.t}</span></button> })}</div></div>
}

function Truth({ all, pet, onDone }) {
  const [i, setI] = useState(0), [left, setLeft] = useState(60), [st, setSt] = useState(''), G = useRef({ good: 0, bad: [], left: 60, over: false, busy: false }), x = all[i % all.length], t = useRef()
  const end = () => { const g = G.current; if (g.over) return; g.over = true; onDone({ good: g.good, bad: g.bad }) }
  useEffect(() => { G.current.over = false; const v = setInterval(() => { const g = G.current; g.left--; setLeft(Math.max(0, g.left)); if (g.left <= 0) end() }, 1000); return () => { G.current.over = true; clearInterval(v); clearTimeout(t.current) } }, [])
  const say = v => { const g = G.current; if (g.busy || g.over) return; g.busy = true; const ok = v === x.ok; mark(x, ok); react(ok ? 'tak' : 'nie'); setSt(ok ? 'good' : 'bad'); if (ok) g.good++; else { g.left -= 3; g.bad.push({ t: x.t + ':', d: x.why }) } t.current = setTimeout(() => { g.busy = false; setSt(''); if (i + 1 >= all.length) return end(); setI(i + 1) }, ok ? 350 : 900) }
  useEffect(() => { const f = e => { if (e.key === 'ArrowLeft') say(false); if (e.key === 'ArrowRight') say(true); if (e.key === 'Escape') end() }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  return <div className="gra"><Bar onQuit={end} score={G.current.good} right={`${left} s`}><progress max="60" value={left} aria-label="Czas" /></Bar><div className="pf"><Zywy m={Math.max(1, pet.m)} w={120} /><article className={st} key={i}><h2 className={x.t.length > 70 ? 'long' : ''}>{x.t}</h2><p>{x.b}</p></article><div className="row"><button className="btn bad" onClick={() => say(false)}><I.X size={18} /> Fałsz</button><button className="btn good" onClick={() => say(true)}><I.Check size={18} /> Prawda</button></div></div></div>
}
