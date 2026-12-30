import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { earn, get, go, setDb, useStore } from '../store.js'
import { Zywy, react } from '../cat.jsx'
import { usePet } from '../ui-pet.jsx'
import { groups, rounds } from '../lib/pokoj.js'
import { shuffle } from '../lib/quiz.js'
import { iso, plural } from '../lib/learn.js'
const TIME = 60, MAX = 15, dev = () => (window.api.phone ? 'tel' : 'pc')
// Spadają pojęcia, łapiesz tylko te z podanego działu
export default function Catch() {
  const { db, notes } = useStore(), pet = usePet(), all = useMemo(() => shuffle(groups(notes.map(n => n.doc))), []), left = rounds(db).left, [on, setOn] = useState(false), [end, setEnd] = useState(null)
  const start = () => { setEnd(null); setDb(d => { const k = iso(new Date()), g = d.gra || {}; return { gra: { ...g, [k]: { ...g[k], [dev()]: (g[k]?.[dev()] || 0) + 1 } } } }); setOn(true) }
  const done = r => { const coins = Math.min(MAX, r.good), best = get().db.rekordGry || 0; earn(coins); if (r.good > best) setDb(() => ({ rekordGry: r.good })); setOn(false); setEnd({ ...r, coins, rec: r.good > best && best > 0 }) }
  const back = <button className="btn" onClick={() => go('pokoj')}>Wróć do pokoju</button>
  if (!all.length) return <div className="page"><div className="empty"><Zywy m={pet.m} w={150} /><p>Do tej gry potrzebne są notatki z co najmniej dwoma działami, a w każdym trzy pojęcia albo punkty.</p>{back}</div></div>
  if (on) return <Board all={all} pet={pet} onDone={done} />
  return <div className="page gra-start"><header className="head"><button className="ghost" title="Wróć do pokoju" onClick={() => go('pokoj')}><I.ArrowLeft size={20} /></button><h1>Łap pojęcia</h1></header>
    <section className="panel">{end ? <><h2>{end.good} {plural(end.good, 'złapane pojęcie', 'złapane pojęcia', 'złapanych pojęć')}{end.rec && ', nowy rekord!'}</h2><p>{pet.name} dostaje {end.coins} {plural(end.coins, 'monetę', 'monety', 'monet')}.</p>{end.bad.length > 0 && <><h3>Do zapamiętania</h3><ul className="plain">{end.bad.map((b, i) => <li key={i}><span><b>{b.t}</b> nie należy do: {b.head}</span></li>)}</ul></>}</> : <><h2>Łap tylko to, co należy do działu</h2><p>Z góry spadają pojęcia z Twoich notatek. Przesuwaj zwierzaka {window.api.phone ? 'palcem' : 'myszą albo strzałkami'}. Masz minutę i trzy życia, a dział zmienia się w trakcie.</p></>}
      <Zywy m={pet.m} w={130} />{db.rekordGry > 0 && <p className="hint">Rekord: {db.rekordGry}</p>}<div className="row">{left > 0 ? <button className="btn primary" autoFocus onClick={start}><I.Play size={17} /> {end ? 'Jeszcze raz' : 'Start'} ({left})</button> : <button className="btn primary" onClick={() => go('quiz')}>Zrób 20 pytań po kolejną grę</button>}{back}</div></section></div>
}
function Board({ all, pet, onDone }) {
  const box = useRef(), me = useRef(), els = useRef(new Map()), G = useRef(null), [list, setList] = useState([]), [hud, setHud] = useState({ good: 0, lives: 3, t: TIME, head: all[0].head, k: 0 })
  useEffect(() => {
    const g = (G.current = { x: box.current.clientWidth / 2, items: [], n: 0, gi: 0, hit: 0, good: 0, lives: 3, bad: [], t0: performance.now(), last: performance.now(), next: 900, keys: {}, sec: TIME, lane: -1, bag: [] }); let raf, over = false
    const show = () => { setList(g.items.map(({ id, t }) => ({ id, t }))); setHud({ good: g.good, lives: g.lives, t: g.sec, head: all[g.gi % all.length].head, k: g.gi }) }
    const finish = () => { if (over) return; over = true; onDone({ good: g.good, bad: g.bad }) }
    const spawn = W => { const q = all[g.gi % all.length], w = Math.min(170, W / 3 - 8), lanes = Math.floor(W / (w + 8)); if (!g.bag.length) g.bag = shuffle([...shuffle(q.good).slice(0, 5).map(t => ({ t, ok: true })), ...shuffle(q.bad).slice(0, 5).map(t => ({ t, ok: false }))]); let l; do l = Math.floor(Math.random() * lanes); while (l === g.lane && lanes > 1); g.lane = l; g.items.push({ ...g.bag.pop(), id: ++g.n, w, x: (W / lanes) * (l + 0.5), y: -60 }) }
    const step = now => {
      if (over) return; const dt = Math.min(0.05, (now - g.last) / 1000), el = box.current; g.last = now; if (!el) return; const W = el.clientWidth, H = el.clientHeight, T = g.t ? g.t + dt : dt; g.t = T; let ch = false
      const mv = (g.keys.ArrowRight ? 1 : 0) - (g.keys.ArrowLeft ? 1 : 0); g.x = Math.max(44, Math.min(W - 44, g.x + mv * 520 * dt)); me.current.style.transform = `translateX(${g.x - 48}px)`
      if (T * 1000 > g.next) { spawn(W); g.next = T * 1000 + Math.max(850, 1500 - T * 11); ch = true }
      const v = (H / 640) * (105 + T * 1.6), top = H - 108
      for (const i of g.items) {
        i.y += v * dt; const e = els.current.get(i.id); if (e) e.style.transform = `translate(${i.x - i.w / 2}px,${i.y}px)`
        const h = e?.offsetHeight || 44; if (!i.off && i.y + h > top && i.y < H - 40 && Math.abs(i.x - g.x) < i.w / 2 + 26) { i.off = ch = true; if (i.ok) { g.good++; g.hit++; react('tak') } else { g.lives--; g.bad.push({ t: i.t, head: all[g.gi % all.length].head }); react('nie') } } else if (i.y > H) i.off = ch = true
      }
      if (ch) g.items = g.items.filter(i => !i.off)
      if (g.hit >= 5) { g.hit = 0; g.gi++; g.items = []; g.bag = []; g.next = T * 1000 + 1100; ch = true }
      const s = Math.max(0, Math.ceil(TIME - T)); if (s !== g.sec) { g.sec = s; ch = true }
      if (ch) show(); if (g.lives <= 0 || T >= TIME) return finish(); raf = requestAnimationFrame(step)
    }
    const key = d => e => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); g.keys[e.key] = d } if (d && e.key === 'Escape') finish() }, dn = key(true), up = key(false)
    addEventListener('keydown', dn); addEventListener('keyup', up); raf = requestAnimationFrame(step)
    return () => { over = true; cancelAnimationFrame(raf); removeEventListener('keydown', dn); removeEventListener('keyup', up) }
  }, [])
  const move = e => { G.current.x = e.clientX - box.current.getBoundingClientRect().left }
  return <div className="gra"><header><button className="ghost" title="Zakończ grę" onClick={() => onDone({ good: G.current.good, bad: G.current.bad })}><I.X size={20} /></button><span className="lap" key={hud.k} role="status">Łap: <b>{hud.head}</b></span><span className="hearts" role="img" aria-label={`Życia: ${hud.lives}`}>{[1, 2, 3].map(i => <I.Heart key={i} size={18} className={i <= hud.lives ? 'on' : ''} />)}</span><b className="wynik">{hud.good}</b><span className="zegar">{hud.t} s</span></header>
    <div className="plansza" ref={box} onPointerMove={move} onPointerDown={move}>{list.map(i => <span key={i.id} className="spada" ref={e => { e ? els.current.set(i.id, e) : els.current.delete(i.id) }} style={{ transform: 'translateY(-90px)' }}>{i.t}</span>)}<div className="gracz" ref={me}><Zywy m={Math.max(1, pet.m)} w={96} /></div></div></div>
}
