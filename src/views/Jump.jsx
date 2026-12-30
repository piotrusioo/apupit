import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Zywy, react } from '../cat.jsx'
import { Bar, mark, sound } from '../ui-gra.jsx'
import { shuffle } from '../lib/quiz.js'
import { CEL, SZER, metry, start, tick } from '../lib/skok.js'
// Zwierzak odbija się od książek. Dobra odpowiedź wystrzeliwuje go w górę, zła półka się sypie
export function Jump({ all, pet, onDone }) {
  const qs = useMemo(() => shuffle(all.slice(0, Math.max(CEL + 4, 12))), []), box = useRef(), me = useRef(), tlo = useRef(), els = useRef(new Map()), I = useRef({ cel: null, k: {} }), G = useRef(null), out = useRef(false), [hud, setHud] = useState({ list: [], lives: 3, m: 0, good: 0, gate: null })
  const end = win => { const g = G.current; if (out.current || !g) return; out.current = true; const m = metry(g.s); onDone({ good: m, bad: g.bad, coins: Math.min(15, g.s.good * 2 + Math.floor(m / 60)), ...(win ? { title: `Toga zdobyta! Wysokość: ${m} m`, stars: Math.max(1, g.s.lives) } : {}) }) }
  useEffect(() => {
    out.current = false; const s = start(Math.min(SZER, box.current.clientWidth), box.current.clientHeight), g = (G.current = { s, bad: [] }); let raf, last = performance.now(), wait, m0 = -1, dead = false
    const show = () => setHud({ list: s.list.map(p => ({ ...p })), lives: s.lives, m: metry(s), good: s.good, gate: s.gate && s.gate.nr }), draw = () => { for (const p of s.list) { const e = els.current.get(p.id); if (e) e.style.transform = `translate(${p.x - p.w / 2}px,${s.H - (p.y - s.cam)}px)` } me.current.style.transform = `translate(${s.x - 40}px,${s.H - (s.y - s.cam) - 78}px)`; tlo.current.style.transform = `translateY(${(s.cam * 0.35) % 180}px)` }
    const fin = win => { cancelAnimationFrame(raf); clearTimeout(wait); wait = setTimeout(() => end(win), win ? 1100 : 900) }
    const step = now => {
      if (dead || out.current) return; let dt = Math.min(0.05, (now - last) / 1000), ch = false; last = now
      while (dt > 0 && !s.over) {
        const d = Math.min(dt, 1 / 120), k = I.current.k; dt -= d
        for (const e of tick(s, d, I.current.cel, (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0))) {
          if (e.e !== 'skok') ch = true; const q = e.nr != null && qs[e.nr % qs.length]
          if (e.e === 'dobrze') { if (e.first) mark(q, true); react('tak'); sound('dobrze') } else if (e.e === 'zle') { if (e.first) { mark(q, false); g.bad.push({ t: q.answer + ':', d: q.q }) } react('nie'); sound('zle') } else if (e.e === 'spadek') { react('nie'); sound('zle') } else if (e.e === 'mlot') sound('zbij', 2)
        }
      }
      draw(); const m = metry(s); if (ch || m !== m0) { m0 = m; show() } if (s.over) { if (s.over === 'toga') { sound('wygrana'); setHud(h => ({ ...h, win: true })) } return fin(s.over === 'toga') } raf = requestAnimationFrame(step)
    }
    const key = v => e => { if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); I.current.cel = null; I.current.k[e.key] = v } if (v && e.key === 'Escape') end() }, dn = key(true), up = key(false)
    addEventListener('keydown', dn); addEventListener('keyup', up); show(); raf = requestAnimationFrame(step)
    return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(wait); removeEventListener('keydown', dn); removeEventListener('keyup', up) }
  }, [])
  const move = e => { I.current.cel = e.clientX - box.current.getBoundingClientRect().left }, q = hud.gate != null && qs[hud.gate % qs.length]
  return <div className="gra"><Bar onQuit={() => end()} lives={hud.lives} score={`${hud.m} m`}><span className="hint">Dobre odpowiedzi: {hud.good} z {CEL}</span></Bar><p className="pyt skok-p" key={hud.gate ?? 'x'}>{q ? q.q : hud.win ? 'Toga jest Twoja!' : 'Skacz wyżej!'}</p>
    <div className="skok" onPointerMove={move} onPointerDown={move}><div className="skok-w" ref={box}><div className="skok-t" ref={tlo} />{hud.list.map(p => { const x = p.k === 'bramka' && qs[p.nr % qs.length]; return <div key={p.id} ref={e => { e ? els.current.set(p.id, e) : els.current.delete(p.id) }} className={`pol p-${p.k} ${p.dead ? 'pad' : ''} ${p.k === 'zwykla' || p.k === 'ruch' ? 'c' + (p.id % 4) : ''}`} style={{ width: p.w, transform: 'translateY(-900px)' }}>{x && <span>{p.ok ? x.answer : x.wrong}</span>}</div> })}<div className={`skoczek ${hud.win ? 'wygral' : ''}`} ref={me}><Zywy m={Math.max(1, pet.m)} w={80} {...(hud.win ? { on: ['toga'] } : {})} /></div></div></div></div>
}
