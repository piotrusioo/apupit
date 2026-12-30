// Skok po togę: sama fizyka, bez rysowania. y rośnie w górę, jednostką są piksele
export const G = 1700, V = 900, MOC = 1500, RATUNEK = 1300, CEL = 8, CO_ILE = 7, SZER = 480
export function start(W, H, rnd = Math.random) { const s = { W, H, rnd, x: W / 2, y: 4, v: V, max: 0, cam: 0, top: 0, n: 1, t: 0, od: 0, lives: 3, good: 0, asked: 0, gate: null, over: '', list: [{ id: 0, x: W / 2, y: 0, w: W, k: 'dol' }], lx: W / 2, lk: '' }; grow(s); return s }
const put = (s, p) => { const o = { id: s.n++, dead: false, x0: p.x, ...p }; s.list.push(o); return o }
function grow(s) {
  while (s.top < s.cam + s.H * 1.7) {
    const lvl = Math.min(1, s.top / 9000)
    if (s.od >= CO_ILE) {
      if (s.gate) return
      // przed bramką szeroka bezpieczna półka, a nad nią przerwa, której zwykły skok nie przeskoczy
      s.top += 130; put(s, { x: s.W / 2, y: s.top, w: s.W * 0.72, k: 'zwykla' }); s.top += 165; const left = s.rnd() < 0.5
      s.gate = { nr: s.asked, first: true, y: s.top }; [0.25, 0.75].forEach((f, i) => put(s, { x: s.W * f, y: s.top, w: s.W * 0.46, k: 'bramka', ok: (i === 0) === left, nr: s.asked })); s.asked++; s.top += 400; s.od = 0; s.lx = s.W / 2; s.lk = ''
      put(s, { x: s.W / 2, y: s.top, w: 130, k: 'zwykla' }); continue
    }
    s.top += 95 + s.rnd() * (35 + 45 * lvl); const w = 112 - 34 * lvl, r = s.rnd(), k = s.lk && s.lk !== 'zwykla' ? 'zwykla' : r < 0.1 ? 'mlot' : r < 0.1 + 0.18 * lvl + 0.06 ? 'krucha' : r < 0.3 + 0.25 * lvl ? 'ruch' : 'zwykla', amp = k === 'ruch' ? 45 : 0, m = w / 2 + amp + 4
    s.lx = Math.max(m, Math.min(s.W - m, s.lx + (s.rnd() - 0.5) * 400)); put(s, { x: s.lx, y: s.top, w, k, amp, f: s.rnd() * 6 }); s.lk = k; s.od++
  }
}
// cel: gdzie jest palec albo mysz, dir: strzałki. Zwraca listę zdarzeń: skok, mlot, pyk, dobrze, zle, spadek, koniec
export function tick(s, dt, cel, dir = 0) {
  const ev = []; if (s.over) return ev; s.t += dt
  if (dir) s.x += dir * 470 * dt; else if (cel != null) { const d = cel - s.x; s.x += Math.sign(d) * Math.min(Math.abs(d), 950 * dt) }
  s.x = Math.max(24, Math.min(s.W - 24, s.x)); for (const p of s.list) if (p.amp) p.x = p.x0 + Math.sin(s.t * 1.5 + p.f) * p.amp
  const y0 = s.y; s.v -= G * dt; s.y += s.v * dt
  if (s.v < 0) {
    const p = s.list.filter(p => !p.dead && y0 >= p.y && s.y <= p.y && Math.abs(p.x - s.x) < p.w / 2 + 14).sort((a, b) => b.y - a.y || Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0]
    if (p?.k === 'bramka' && !p.ok) { p.dead = true; s.lives--; ev.push({ e: 'zle', nr: p.nr, first: s.gate?.first }); if (s.gate) s.gate.first = false; s.v = -80; if (s.lives <= 0) s.over = 'koniec' }
    else if (p) { s.y = p.y; s.v = V; if (p.k === 'mlot') { s.v = V * 1.36; ev.push({ e: 'mlot' }) } else if (p.k === 'krucha') { p.dead = true; ev.push({ e: 'pyk' }) } else if (p.k === 'bramka') { s.v = MOC; if (s.gate?.nr === p.nr) { s.good++; ev.push({ e: 'dobrze', nr: p.nr, first: s.gate.first }); s.gate = null; if (s.good >= CEL) s.over = 'toga' } } else ev.push({ e: 'skok' }) }
  }
  s.max = Math.max(s.max, s.y); s.cam = Math.max(s.cam, s.y - s.H * 0.45)
  if (!s.over && s.y < s.cam - 50) { s.lives--; ev.push({ e: 'spadek' }); if (s.lives <= 0) s.over = 'koniec'; else { s.y = s.cam; s.v = RATUNEK } }
  if (s.over) ev.push({ e: 'koniec' })
  const n = s.list.length, a = s.n; s.list = s.list.filter(p => p.y > s.cam - 60 && !(p.dead && p.k === 'krucha')); grow(s); if (n !== s.list.length || a !== s.n || ev.some(x => x.e !== 'skok')) ev.push({ e: 'lista' })
  return ev
}
export const metry = s => Math.floor(s.max / 50)
