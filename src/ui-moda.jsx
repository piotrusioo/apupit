import React, { useId } from 'react'
import { BAZY, KOLORY, RZADKIE, baza, rozbij } from './lib/moda.js'
// Przemalowanie gotowych rysunków na kolor i wzór ze sklepu dnia
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => '#' + a.map(x => Math.round(x).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)) }
const jasny = h => { const [r, g, b] = rgb(h); return 0.3 * r + 0.59 * g + 0.11 * b > 165 }
const ZNAK = {
  kratka: c => <path d="M0 5h16M5 0v16" stroke={c} strokeWidth="4" opacity=".55" />, paski: c => <path d="M4 0v16M12 0v16" stroke={c} strokeWidth="3.4" opacity=".8" />, kropki: c => <g fill={c}><circle cx="4" cy="4" r="2.3" /><circle cx="12" cy="12" r="2.3" /></g>,
  gwiazdki: c => <path d="M8 1.5l1.8 4.3 4.7.3-3.6 3 1.2 4.6L8 11.2l-4.1 2.5 1.2-4.6-3.6-3 4.7-.3z" fill={c} />, serduszka: c => <path d="M8 13.5C3.5 10 2 8 2 5.6 2 2.4 6.4 2 8 5c1.6-3 6-2.6 6 .6 0 2.4-1.5 4.4-6 7.9z" fill={c} />,
  paragrafy: c => <text x="8" y="13" textAnchor="middle" fontSize="14" fontWeight="800" fontFamily="var(--sign)" fill={c}>§</text>, kwiatki: c => <g fill={c}>{[0, 72, 144, 216, 288].map(r => <circle key={r} cx="8" cy="4.6" r="2.5" transform={`rotate(${r} 8 8)`} />)}<circle cx="8" cy="8" r="1.7" fill="#e8b020" /></g>,
  lapki: c => <g fill={c}><ellipse cx="8" cy="10.5" rx="3.6" ry="3" /><circle cx="3.6" cy="6.5" r="1.5" /><circle cx="6.6" cy="4.2" r="1.5" /><circle cx="9.8" cy="4.2" r="1.5" /><circle cx="12.6" cy="6.5" r="1.5" /></g>, zygzak: c => <path d="M0 10l4-5 4 5 4-5 4 5" fill="none" stroke={c} strokeWidth="2.6" />,
}
// jasno: ściany i podłogi mają być spokojne, żeby zwierzak się od nich odcinał
export function Wzor({ id, v, skala = 1, jasno = 0 }) {
  if (v.rz) { const l = RZADKIE[v.k].map(c => mix(c, '#ffffff', jasno)); return <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={46 * skala} y2={30 * skala} spreadMethod="reflect">{l.map((c, i) => <stop key={i} offset={i / (l.length - 1)} stopColor={c} />)}</linearGradient> }
  const k = mix(KOLORY[v.k], '#ffffff', jasno), c = jasny(k) ? mix(k, '#1d2433', jasno ? 0.16 : 0.45) : mix(k, '#ffffff', jasno ? 0.35 : 0.82)
  return <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform={skala === 1 ? undefined : `scale(${skala})`}><rect width="17" height="17" fill={k} />{ZNAK[v.w]?.(c)}</pattern>
}
export const farby = (v, id) => { const [, , , , gl, ci] = BAZY[v.b], c = v.rz ? RZADKIE[v.k][0] : mix(KOLORY[v.k], '#10131c', 0.34); return { ...Object.fromEntries(gl.map(x => [x, `url(#${id})`])), ...Object.fromEntries(ci.map(x => [x, c])) } }
// mapy: { rzecz: farby }. Element z data-r zaczyna przemalowywanie swojej zawartości
export function maluj(el, mapy, f) {
  if (Array.isArray(el)) return el.map(x => maluj(x, mapy, f)); if (!React.isValidElement(el)) return el
  const p = el.props, g = mapy?.[p['data-r']] || f, n = {}; for (const k of ['fill', 'stroke']) if (g?.[p[k]]) n[k] = g[p[k]]
  const ch = p.children; return ch === undefined || typeof ch === 'string' ? (Object.keys(n).length ? React.cloneElement(el, n) : el) : React.cloneElement(el, n, ...[].concat(maluj(ch, mapy, g)))
}
export const wersje = ids => (ids || []).map(rozbij).filter(Boolean)
export { baza }

// Pamiątki, pole 40 x 40. Kolory: cień, blask, środek
const M = [['#b9c0ba', '#e3e7e1', '#cfd5ce'], ['#8a4b22', '#e0a070', '#bf7440'], ['#76808f', '#f2f5f9', '#b4bdca'], ['#a87f00', '#fff0a8', '#eebf26']]
const FIG = {
  puchar: <><path d="M11 5h18v9q0 10-9 11-9-1-9-11z" /><path d="M11 8H5q0 9 8 10M29 8h6q0 9-8 10" fill="none" /><path d="M18 25h4v6h-4zM12 31h16v5H12z" /></>,
  sowa: <><path d="M8 7l6 3q6-3 12 0l6-3v17q0 11-12 11T8 24z" /><circle cx="15" cy="17" r="4.5" fill="#fff" /><circle cx="25" cy="17" r="4.5" fill="#fff" /><circle cx="15" cy="17" r="1.5" /><circle cx="25" cy="17" r="1.5" /><path d="M18 22l2 4 2-4z" /></>,
  klepsydra: <><path d="M10 7h20q0 9-8 13 8 4 8 13H10q0-9 8-13-8-4-8-13z" /><path d="M7 3h26v4H7zM7 33h26v4H7z" /><path d="M14 31q6-7 12 0z" fill="#fff" /></>,
  ksiega: <><path d="M7 5h22q4 0 4 4v27H11q-4 0-4-4z" /><path d="M7 32q0-4 4-4h22" fill="none" /><path d="M14 11h12M14 16h8" fill="none" /></>,
  kalamarz: <><path d="M9 20h18l4 16H5z" /><path d="M12 15h12v5H12z" /><path d="M19 16Q20 5 35 2q-2 12-14 15z" /><path d="M19 17Q25 9 32 5" fill="none" /></>,
  globus: <><circle cx="20" cy="16" r="12" /><path d="M8 16h24M20 4q-8 12 0 24M20 4q8 12 0 24" fill="none" /><path d="M18 28h4v4h-4zM11 32h18v4H11z" /></>,
  pieczec: <><path d="M15 3h10v9q0 4 5 9H10q5-5 5-9z" /><path d="M7 21h26v8H7z" /><path d="M10 33h20" fill="none" strokeWidth="3.5" /></>,
  kolumna: <><path d="M8 4h24v5H8zM8 31h24v5H8z" /><path d="M12 9h16v22H12z" /><path d="M17 10v20M23 10v20" fill="none" /></>,
  lampka: <><path d="M9 17Q20-2 31 17z" /><path d="M18 17h4v13h-4zM11 30h18v6H11z" /><path d="M27 18v6" fill="none" /></>,
  dzwon: <><path d="M20 5q11 0 11 14l3 9H6l3-9Q9 5 20 5z" /><path d="M16 28q0 7 4 7t4-7z" /><path d="M14 13q1-4 4-5" fill="none" stroke="#fff" /></>,
}
export const Figura = ({ fig, m = 0 }) => { const id = 'f' + useId().replace(/\W/g, ''), c = M[m]; return <g><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c[1]} /><stop offset=".55" stopColor={c[2]} /><stop offset="1" stopColor={c[0]} /></linearGradient></defs><g fill={`url(#${id})`} stroke={c[0]} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">{FIG[fig]}</g></g> }
