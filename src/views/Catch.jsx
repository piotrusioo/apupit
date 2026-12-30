import React, { useEffect, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { Zywy, react } from '../cat.jsx'
import { shuffle } from '../lib/quiz.js'
const TIME = 60
// Spadają pojęcia, łapiesz tylko te z podanego działu
export function Catch({ all, pet, onDone }) {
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
        const h = e?.offsetHeight || 44; if (!i.off && i.y + h > top && i.y < H - 40 && Math.abs(i.x - g.x) < i.w / 2 + 26) { i.off = ch = true; if (i.ok) { g.good++; g.hit++; react('tak') } else { g.lives--; g.bad.push({ t: i.t, d: 'nie należy do: ' + all[g.gi % all.length].head }); react('nie') } } else if (i.y > H) i.off = ch = true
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
