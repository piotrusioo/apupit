// Wykresy, mapy, schematy i osie jako czyste SVG: te same w edytorze, wydruku i eksporcie do Worda
import React from 'react'
import { czytaj, parseTree } from './drzewko.js'
// Kolory z motywu programu, a w eksporcie do Worda zapasowe z druku
const v = (n, h) => `var(--${n},${h})`
const INK = v('fi', '#17233f'), MUTE = v('fm', '#52607a'), GRID = v('fg', '#dbe2ec'), BOX = v('fb', '#fff'), STEP = v('fs', '#eaf1fc'), ROOT = v('fr', '#15408f'), ACC = v('fa', '#1b4fae'), FONT = "'Sofia Sans', 'Segoe UI', sans-serif"
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647']
const W = 720
export function wrap(s, w, size = 14) {
  const max = Math.max(6, Math.floor(w / (size * 0.51))), out = []; let l = ''
  for (let word of String(s).split(/\s+/)) { while (word.length > max) { if (l) { out.push(l); l = '' } out.push(word.slice(0, max - 1) + '-'); word = word.slice(max - 1) } if ((l + ' ' + word).trim().length > max) { out.push(l); l = word } else l = (l + ' ' + word).trim() }
  if (l) out.push(l); return out.length ? out : ['']
}
const Txt = ({ x, y, lines, size = 14, lh = 18, ...p }) => <text x={x} y={y} fontSize={size} fontFamily={FONT} fill={INK} {...p}>{lines.map((l, i) => <tspan key={i} x={x} dy={i ? lh : 0}>{l}</tspan>)}</text>
const Svg = ({ h, label, children }) => <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${h}`} width={W} height={h} role="img" aria-label={label} style={{ maxWidth: '100%', height: 'auto', display: 'block' }}>{children}</svg>
const num = n => n.toLocaleString('pl-PL')
const bar = (x, y, w, h) => { const r = Math.min(4, w); return `M${x},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z` }

export function Chart({ kind, title, unit = '', rows }) {
  const u = unit ? (unit === '%' ? '%' : ' ' + unit) : ''
  rows = (rows || []).filter(r => r[0] !== '' && isFinite(r[1])).map(r => [r[0], +r[1]])
  const desc = `${title || 'Wykres'}: ${rows.map(r => `${r[0]} ${num(r[1])}${u}`).join(', ')}`
  if (!rows.length) return <Svg h={60} label="Pusty wykres"><Txt x={W / 2} y={34} lines={['Dodaj dane, żeby zobaczyć wykres']} textAnchor="middle" fill={MUTE} /></Svg>
  const top = title ? 40 : 12
  const head = title && <Txt x={12} y={22} lines={[title]} size={16} fontWeight="700" />
  if (kind === 'kolo' && rows.every(r => r[1] >= 0) && rows.length <= 6) {
    const sum = rows.reduce((s, r) => s + r[1], 0) || 1, R = 92, r0 = 54, cx = 130, cy = top + 104
    let a = -Math.PI / 2
    const pt = (r, t) => `${(cx + r * Math.cos(t)).toFixed(2)},${(cy + r * Math.sin(t)).toFixed(2)}`
    const h = Math.max(top + 212, top + 30 + rows.length * 30), y0 = cy - (rows.length * 30) / 2 + 20
    return <Svg h={h} label={desc}>{head}{rows.map((r, i) => {
      const f = Math.min(r[1] / sum, 0.9999), b = a + f * 2 * Math.PI, big = f > 0.5 ? 1 : 0
      const d = `M${pt(R, a)}A${R},${R} 0 ${big} 1 ${pt(R, b)}L${pt(r0, b)}A${r0},${r0} 0 ${big} 0 ${pt(r0, a)}Z`; a = b
      return <g key={i}><path d={d} fill={SERIES[i]} stroke={BOX} strokeWidth="2"><title>{`${r[0]}: ${num(r[1])}${u}`}</title></path><rect x={270} y={y0 + i * 30 - 12} width="14" height="14" rx="3" fill={SERIES[i]} /><Txt x={294} y={y0 + i * 30} lines={[wrap(r[0], 290)[0]]} /><Txt x={W - 12} y={y0 + i * 30} lines={[`${num(r[1])}${u}`]} textAnchor="end" fontWeight="700" /></g>
    })}</Svg>
  }
  const lo = Math.min(0, ...rows.map(r => r[1])), hi = Math.max(...rows.map(r => r[1]), lo + 1)
  if (kind === 'linia' && rows.length > 1) {
    const h = top + 230, x = i => 46 + (i * (W - 110)) / (rows.length - 1), y = v => top + 14 + (1 - (v - lo) / (hi - lo)) * 160
    return <Svg h={h} label={desc}>{head}{[0, 0.5, 1].map(f => <g key={f}><line x1="46" x2={W - 40} y1={y(lo + f * (hi - lo))} y2={y(lo + f * (hi - lo))} stroke={GRID} /><Txt x={40} y={y(lo + f * (hi - lo)) + 4} lines={[num(+(lo + f * (hi - lo)).toFixed(1))]} size={12} textAnchor="end" fill={MUTE} /></g>)}
      <path d={rows.map((r, i) => `${i ? 'L' : 'M'}${x(i)},${y(r[1])}`).join('')} fill="none" stroke={SERIES[0]} strokeWidth="2" strokeLinejoin="round" />
      {rows.map((r, i) => <g key={i}><circle cx={x(i)} cy={y(r[1])} r="5" fill={SERIES[0]} stroke={BOX} strokeWidth="2"><title>{`${r[0]}: ${num(r[1])}${u}`}</title></circle>{(i === 0 || i === rows.length - 1 || r[1] === hi) && <Txt x={x(i)} y={y(r[1]) - 11} lines={[num(r[1]) + u]} size={13} textAnchor="middle" fontWeight="700" />}<Txt x={x(i)} y={top + 196} lh={14} lines={wrap(r[0], Math.max(50, (W - 110) / rows.length - 6), 12).slice(0, 2)} size={12} textAnchor="middle" fill={MUTE} /></g>)}</Svg>
  }
  const lw = 210, lab = rows.map(r => wrap(r[0], lw - 14)), hs = lab.map(l => Math.max(32, l.length * 17 + 12)); let y = top
  const sc = v => (Math.max(v, 0) / hi) * (W - lw - 100)
  return <Svg h={top + hs.reduce((a, b) => a + b, 0) + 8} label={desc}>{head}<line x1={lw} x2={lw} y1={top - 2} y2={top + hs.reduce((a, b) => a + b, 0)} stroke={GRID} />{rows.map((r, i) => {
    const yy = y, c = yy + hs[i] / 2; y += hs[i]; const w = Math.max(sc(r[1]), 2)
    return <g key={i}><rect x="0" y={yy} width={W} height={hs[i]} fill="transparent"><title>{`${r[0]}: ${num(r[1])}${u}`}</title></rect><Txt x={lw - 10} y={c + 5 - ((lab[i].length - 1) * 17) / 2} lh={17} lines={lab[i]} textAnchor="end" /><path d={bar(lw, c - 9, w, 18)} fill={SERIES[0]} pointerEvents="none" /><Txt x={lw + w + 8} y={c + 5} lines={[num(r[1]) + u]} fontWeight="700" /></g>
  })}</Svg>
}

const BR = ['#1b4fae', '#c8202f', '#007f68', '#a87400', '#6a4ce2', '#c2497f', '#0a7d1f', '#c25a10', '#40608f'].map((c, i) => v('g' + i, c))
export function Diagram({ kind, title, text }) {
  const top = title ? 38 : 8
  const head = title && <Txt x={12} y={22} lines={[title]} size={16} fontWeight="700" />
  if (kind === 'os') {
    const rows = String(text || '').split('\n').filter(l => l.trim()).map(l => { const [a, ...b] = l.split('|'); return b.length ? [a.trim(), b.join('|').trim()] : ['', a.trim()] })
    let y = top + 6
    const it = rows.map(r => { const w = wrap(r[0], 104, 15), l = wrap(r[1], W - 190), h = Math.max(l.length * 18, w.length * 18) + 20, o = { w, l, y }; y += h; return o })
    return <Svg h={y + 4} label={`Oś czasu: ${rows.map(r => r.join(' ')).join('; ')}`}>{head}<line x1="140" x2="140" y1={top + 10} y2={Math.max(top + 12, (it.at(-1)?.y || top) + 12)} stroke={ACC} strokeWidth="3" />{it.map((o, i) => <g key={i}><circle cx="140" cy={o.y + 12} r="7" fill={BOX} stroke={ACC} strokeWidth="3" /><Txt x={120} y={o.y + 17} lines={o.w} size={15} textAnchor="end" fontWeight="800" fill={ACC} /><Txt x={164} y={o.y + 17} lines={o.l} /></g>)}</Svg>
  }
  if (kind === 'schemat') {
    const rows = String(text || '').split('\n').filter(l => l.trim()); let y = top
    const it = rows.map(r => { const l = wrap(r.trim(), 440, 15), h = l.length * 19 + 20, o = { l, y, h }; y += h + 26; return o })
    return <Svg h={Math.max(40, y - 18)} label={`Schemat: ${rows.join(', potem ')}`}>{head}{it.map((o, i) => <g key={i}>{i > 0 && <path d={`M${W / 2},${o.y - 25}v17m-6,-6l6,7l6,-7`} fill="none" stroke={MUTE} strokeWidth="2" />}<rect x={W / 2 - 250} y={o.y} width="500" height={o.h} rx="9" fill={STEP} stroke={ACC} strokeWidth="1.5" /><circle cx={W / 2 - 250} cy={o.y + o.h / 2} r="14" fill={ACC} /><Txt x={W / 2 - 250} y={o.y + o.h / 2 + 5} lines={[String(i + 1)]} textAnchor="middle" fontWeight="800" fill="#fff" /><Txt x={W / 2} y={o.y + 25} lh={19} size={15} lines={o.l} textAnchor="middle" /></g>)}</Svg>
  }
  if (kind === 'drzewko') {
    const it = []; let y = top + 2
    const put = (n, d, od, l) => { const x = 6 + d * 30, w = Math.min(470, W - x - 90), t = wrap(n.t, w - 24, 15), o = { x, w, t, h: t.length * 19 + 16, y, l, od, kon: !n.odp.length }; it.push(o); y += o.h + 12; [...n.odp].sort((a, b) => !!a.n.odp.length - !!b.n.odp.length).forEach(k => put(k.n, d + 1, o, k.l)) }
    const r = czytaj(text); if (r) put(r, 0)
    return <Svg h={Math.max(40, y)} label={`Drzewko decyzji: ${it.map(o => (o.l ? o.l + ': ' : '') + o.t.join(' ')).join('; ')}`}>{head}{it.map((o, i) => { const tak = /^tak$/i.test(o.l), nie = /^nie$/i.test(o.l), lw = o.l ? Math.min(150, o.l.length * 7.6 + 16) : 0, kol = tak ? v('ok', '#00705c') : nie ? v('red', '#b81d2b') : ACC, bx = o.x + (o.l ? lw + 8 : 0); return <g key={i}>{o.od && <path d={`M${o.od.x + 14},${o.od.y + o.od.h}V${o.y + o.h / 2}H${o.x}`} fill="none" stroke={MUTE} strokeWidth="1.5" />}{o.l && <><rect x={o.x} y={o.y + o.h / 2 - 12} width={lw} height="24" rx="12" fill={BOX} stroke={kol} strokeWidth="2" /><Txt x={o.x + lw / 2} y={o.y + o.h / 2 + 5} lines={[wrap(o.l, 150)[0]]} textAnchor="middle" fontWeight="700" fill={kol} /></>}<rect x={bx} y={o.y} width={o.w} height={o.h} rx="8" fill={o.kon ? BOX : STEP} stroke={o.kon ? GRID : ACC} strokeWidth="1.5" /><Txt x={bx + 12} y={o.y + 23} lh={19} size={15} lines={o.t} fontWeight={o.kon ? 400 : 600} /></g> })}</Svg>
  }
  let roots = parseTree(text)
  if (roots.length !== 1) roots = [{ t: title || 'Temat', kids: roots }]
  const root = roots[0], deep = root.kids.some(k => k.kids.length)
  const c1 = 170, x2 = 214, c2 = deep ? 232 : 470, x3 = x2 + c2 + 34, c3 = W - x3 - 8
  let y = top
  const br = root.kids.map((k, i) => {
    const l = wrap(k.t, c2 - 24), kids = k.kids.map(s => ({ l: wrap(s.t + (s.kids.length ? ': ' + s.kids.map(z => z.t).join(', ') : ''), c3 - 8, 13) }))
    const kh = kids.reduce((s, x) => s + x.l.length * 16 + 8, 0), bh = l.length * 18 + 14, h = Math.max(bh, kh) + 10
    let ky = y + (h - 10 - kh) / 2
    for (const x of kids) { x.y = ky; ky += x.l.length * 16 + 8 }
    const o = { l, kids, bh, cy: y + (h - 10) / 2, col: BR[i % BR.length] }; y += h; return o
  })
  const rl = wrap(root.t, c1 - 26, 16), rh = rl.length * 21 + 22, H = Math.max(y, top + rh + 8), rc = top + (H - top - 6) / 2, dy = br.length ? rc - (top + (y - top - 10) / 2) : 0
  return <Svg h={H + 4} label={`Mapa: ${root.t}: ${root.kids.map(k => k.t).join(', ')}`}>{head && root.t !== title ? head : null}{br.map((b, i) => { const cy = b.cy + dy; return <g key={i}><path d={`M${8 + c1},${rc}C${8 + c1 + 24},${rc} ${x2 - 24},${cy} ${x2},${cy}`} fill="none" stroke={b.col} strokeWidth="2.5" /><rect x={x2} y={cy - b.bh / 2} width={c2} height={b.bh} rx="8" fill={BOX} stroke={b.col} strokeWidth="2" /><Txt x={x2 + 12} y={cy - b.bh / 2 + 21} lines={b.l} fontWeight="600" />{b.kids.map((k, j) => { const ky = k.y + dy + (k.l.length * 16) / 2; return <g key={j}><path d={`M${x2 + c2},${cy}C${x2 + c2 + 16},${cy} ${x3 - 20},${ky} ${x3 - 6},${ky}`} fill="none" stroke={b.col} strokeWidth="1.5" /><Txt x={x3} y={k.y + dy + 12} lh={16} size={13} lines={k.l} /></g> })}</g> })}<rect x="8" y={rc - rh / 2} width={c1} height={rh} rx="10" fill={ROOT} /><Txt x={8 + c1 / 2} y={rc - rh / 2 + 28} lh={21} size={16} lines={rl} textAnchor="middle" fill="#fff" fontWeight="700" /></Svg>
}
