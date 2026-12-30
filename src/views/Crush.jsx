import React, { useEffect, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { Bar, mark, sound } from '../ui-gra.jsx'
import { Zywy, react } from '../cat.jsx'
import { shuffle } from '../lib/quiz.js'
import { plural } from '../lib/learn.js'
import { H, W, board, fall, gift, hints, levelOf, mix, near, starsFor, step, swapped, trade, unseal } from '../lib/crush.js'
const ICON = [I.Gavel, null, I.BookOpen, I.Scale, I.Stamp], NAME = ['młotki', 'paragrafy', 'księgi', 'wagi', 'pieczątki'], wait = ms => new Promise(r => setTimeout(r, ms))
const Sign = ({ c }) => { const Ic = ICON[c]; return Ic ? <Ic /> : <b>§</b> }
const EVERY = 4
export function Crush({ all, words = [], level = 1, title, pet, onDone }) {
  const cfg = useRef(levelOf(level)).current, [, tick] = useState(0), draw = () => tick(x => x + 1), box = useRef(), down = useRef(null), idle = useRef()
  const R = useRef(null); R.current ||= { b: board(cfg.seals), left: cfg.moves, got: [0, 0, 0, 0, 0], odp: 0, since: 0, qi: 0, wi: Math.floor(Math.random() * 50), bad: [], clr: new Set(), sel: -1, cur: -1, hint: [], busy: false, over: false, last: false, q: null, combo: 0 }
  const g = R.current, colors = () => cfg.goal.every(([c, n]) => g.got[c] >= n), seals = () => g.b.filter(t => t.z).length, won = () => colors() && g.odp >= cfg.odp && !seals()
  const rest = () => { clearTimeout(idle.current); g.hint = []; if (!g.over) idle.current = setTimeout(() => { if (g.busy || g.over || g.q) return; const h = hints(g.b); g.hint = h[Math.floor(Math.random() * h.length)] || []; draw() }, 7000) }
  useEffect(() => { g.over = false; rest(); return () => { g.over = true; clearTimeout(idle.current) } }, [])
  const finish = (ok, now) => { if (g.over) return; const n = ok ? starsFor(g.left) : 0, out = () => onDone({ ok, stars: n, good: ok ? level : 0, bad: g.bad, coins: ok ? 4 + n * 3 : Math.min(3, g.odp), title: ok ? `${title || `Poziom ${level}`}: zaliczone` : 'Tym razem się nie udało' }); g.over = true; if (now) return out(); if (ok) { sound('wygrana'); react('tak') } g.fin = ok ? 'Zaliczone!' : 'Koniec ruchów'; draw(); setTimeout(out, 1300) }
  const settle = async (first, hot) => {
    let s = first || step(g.b, hot), n = 0
    while (s && !g.over) { n++; g.clr = s.cells; g.combo = n; s.got.forEach((x, i) => (g.got[i] += x)); sound('zbij', n); if (n === 3) react('tak'); draw(); await wait(230); g.b = fall(g.b, s, Math.random, words.length > 2 && Math.random() < 0.14); g.clr = new Set(); draw(); await wait(270); s = step(g.b) }
    g.combo = 0; if (!hints(g.b).length) { g.b = mix(g.b); g.info = 'Brak ruchów, tasuję'; draw(); await wait(600); g.info = '' }
  }
  // Pytanie zatrzymuje planszę, aż padnie odpowiedź i ktoś kliknie „Dalej”
  const ask = async (kind, x) => { const q = { kind, ...x }, ok = await new Promise(done => { g.q = { ...q, done }; draw() }); g.q = null; draw(); await wait(120); return ok }
  const next = () => { const { nid, q } = all[g.qi++ % all.length]; return { nid, id: q.id, t: q.q, a: q.answer, why: q.explain, opts: q.type === 'tf' ? ['Prawda', 'Fałsz'] : shuffle([...new Set([q.answer, ...q.wrong])]).slice(0, 5) } }
  const after = async () => {
    while (!g.over) {
      if (won()) return finish(true)
      if (g.since >= EVERY || (colors() && g.left > 0)) {
        g.since = 0; const ok = await ask('pytanie', next()); if (g.over) return
        if (ok) { g.odp++; g.left++; g.b = gift(unseal(g.b, 3)); draw(); await wait(200); await settle() } else g.left = Math.max(0, g.left - 1)
        continue
      }
      if (g.left > 0) return
      if (g.last) return finish(false)
      g.last = true; if (!await ask('szansa', next())) return finish(false); g.odp++; g.left = 3; g.b = unseal(g.b, 3); await settle()
    }
  }
  const busy = async f => { if (g.busy || g.over || g.q) return; g.busy = true; g.hint = []; clearTimeout(idle.current); await f(); g.busy = false; if (!g.over) { draw(); rest() } }
  const move = (a, z) => busy(async () => {
    g.sel = -1; const t = trade(g.b, a, z), was = g.b
    if (!t) { if (g.b[a].z || g.b[z].z) return void (g.info = 'Pieczęć otworzy tylko dobra odpowiedź', draw(), await wait(900), g.info = ''); g.b = swapped(g.b, a, z); draw(); await wait(190); g.b = was; draw(); return wait(190) }
    g.b = t.b; g.left--; g.since++; draw(); await wait(190); await settle(t.first, [a, z]); await after()
  })
  const card = i => busy(async () => {
    const x = words[g.wi++ % words.length], ok = await ask('karta', { nid: x.nid, id: x.id, t: x.t, a: x.b, opts: shuffle([x.b, ...shuffle(words.filter(w => w !== x)).slice(0, 2).map(w => w.b)]) }); if (g.over) return
    if (!ok) { g.b = g.b.map((t, j) => (j === i ? { ...t, s: '' } : t)); return settle().then(after) }
    const y = Math.floor(i / W) * W, x0 = i % W, cells = new Set([...Array(W).keys()].map(k => y + k).concat([...Array(H).keys()].map(k => k * W + x0)).filter(j => !g.b[j].z)), got = [0, 0, 0, 0, 0]; cells.forEach(j => plain(g.b[j]) && got[g.b[j].c]++); await settle({ cells, made: [], got }); await after()
  })
  const plain = t => t.s !== 'p' && t.s !== 'k'
  const tap = i => { if (g.busy || g.q || g.over) return; if (g.b[i].s === 'k') return card(i); if (g.sel >= 0 && near(g.sel, i)) return move(g.sel, i); g.sel = g.sel === i ? -1 : i; rest(); draw() }
  const at = e => { const r = box.current.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * W), y = Math.floor((e.clientY - r.top) / r.height * H); return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x }
  const pull = e => { const d = down.current; if (!d) return; const r = box.current.getBoundingClientRect(), dx = e.clientX - d.x, dy = e.clientY - d.y, s = r.width / W * 0.4; if (Math.max(Math.abs(dx), Math.abs(dy)) < s) return; down.current = null; const X = d.i % W, z = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? (X < W - 1 ? d.i + 1 : -1) : X ? d.i - 1 : -1) : d.i + (dy > 0 ? W : -W); if (z >= 0 && z < W * H) move(d.i, z) }
  const keys = e => {
    if (g.q) return; const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], c = g.cur < 0 ? 24 : g.cur
    if (m) { e.preventDefault(); const x = c % W + m[0], y = Math.floor(c / W) + m[1]; if (x >= 0 && y >= 0 && x < W && y < H) { const z = y * W + x; g.cur = z; if (g.sel === c) move(c, z); else draw() } }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (g.cur < 0) g.cur = 24; tap(g.cur) }
  }
  useEffect(() => { const f = e => e.key === 'Escape' && finish(false, true); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const w = seals()
  return <div className="gra crush"><Bar onQuit={() => finish(false, true)}><b>{title || `Poziom ${level}`}</b></Bar>
    <div className="cel-r"><span className="ruchy"><b>{g.left}</b> {plural(g.left, 'ruch', 'ruchy', 'ruchów')}</span>{cfg.goal.map(([c, n]) => { const l = Math.max(0, n - g.got[c]); return <span key={c} className={l ? '' : 'jest'} title={NAME[c]}><i className={`zn k${c}`}><Sign c={c} /></i>{l ? <b>{l}</b> : <I.Check size={20} />}</span> })}{cfg.seals > 0 && <span className={w ? '' : 'jest'} title="pieczęcie"><I.Lock size={20} />{w ? <b>{w}</b> : <I.Check size={20} />}</span>}<span className={g.odp >= cfg.odp ? 'jest' : ''} title="dobre odpowiedzi"><I.MessageCircleQuestion size={20} />{g.odp >= cfg.odp ? <I.Check size={20} /> : <b>{g.odp}/{cfg.odp}</b>}</span><span className="za" title="do pytania">{[...Array(EVERY)].map((_, i) => <i key={i} className={i < g.since ? 'on' : ''} />)}</span></div>
    <div className="cr-box"><div className="cr" ref={box} tabIndex={0} role="application" aria-label="Plansza. Strzałki wybierają pole, Enter zaznacza, a kolejna strzałka zamienia." onKeyDown={keys}
      onPointerDown={e => { const i = at(e); if (i < 0) return; down.current = { i, x: e.clientX, y: e.clientY }; g.cur = -1; try { e.currentTarget.setPointerCapture(e.pointerId) } catch {} }} onPointerMove={pull} onPointerUp={() => { const d = down.current; down.current = null; if (d) tap(d.i) }} onPointerCancel={() => { down.current = null }}>
      {g.b.map((t, i) => ({ t, i })).sort((a, z) => a.t.id - z.t.id).map(({ t, i }) => <span key={t.id} className={`pole ${g.sel === i ? 'sel' : ''} ${g.cur === i ? 'cur' : ''} ${g.hint.includes(i) ? 'pod' : ''} ${g.clr.has(i) ? 'zbite' : ''}`} style={{ transform: `translate(${i % W * 100}%,${Math.floor(i / W) * 100}%)`, '--up': -(t.up || 0) }}><i className={`zn k${t.c} ${t.s && 's-' + t.s} ${t.z ? 'zam' : ''}`}>{t.z ? <I.Lock /> : t.s === 'k' ? <b>?</b> : t.s === 'p' ? <I.Sparkles /> : <Sign c={t.c} />}</i></span>)}
      {(g.fin || g.info || g.combo > 1) && <strong className="okrzyk" key={g.fin || g.info || g.combo} role="status">{g.fin || g.info || `Seria ×${g.combo}`}</strong>}</div></div>
    {g.q && <Ask q={g.q} pet={pet} onAnswer={ok => { mark(g.q, ok); sound(ok ? 'dobrze' : 'zle'); react(ok ? 'tak' : 'nie'); if (!ok) g.bad.push({ t: g.q.t, d: g.q.a }) }} />}</div>
}
export function Ask({ q, pet, onAnswer }) {
  const [got, setGot] = useState(null), ok = got === q.a, pick = o => { if (got != null) return; setGot(o); onAnswer(o === q.a) }, go = useRef()
  useEffect(() => { if (got != null) go.current?.focus() }, [got])
  useEffect(() => { const f = e => { const n = +e.key; if (n && q.opts[n - 1]) pick(q.opts[n - 1]) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  const head = { pytanie: 'Pytanie. Dobra odpowiedź: bomba, ruch i otwarte pieczęcie', szansa: 'Ostatnia szansa. Dobra odpowiedź daje 3 ruchy', karta: 'Dobierz opis, a zniknie cały rząd i kolumna' }[q.kind]
  return <div className="pyt-w" role="dialog" aria-modal="true" aria-label={head}><div className="pyt-k"><div className="pyt-g"><Zywy m={Math.max(1, pet.m)} w={64} /><p className="hint">{head}</p></div><h2 className={q.t.length > 90 ? 'long' : ''}>{q.t}</h2><div className="pyt-o">{q.opts.map(o => <button key={o} disabled={got != null && o !== q.a && o !== got} className={got == null ? '' : o === q.a ? 'good' : o === got ? 'bad' : ''} onClick={() => pick(o)}>{o}</button>)}</div>
    {got != null && <div className="pyt-d"><p role="status"><b className={ok ? 'ok' : 'err'}>{ok ? 'Dobrze!' : 'To nie to.'}</b>{!ok && q.why && q.why !== q.a ? ` ${q.why.length > 220 ? q.why.slice(0, 220) + '…' : q.why}` : ''}</p><button ref={go} className="btn primary" onClick={() => q.done(ok)}>Dalej</button></div>}</div></div>
}
