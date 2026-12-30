import React from 'react'
import { useStore } from './store.js'
// Zwierzaki: wspólny szkielet (twarz, oczy i szyja w tym samym miejscu), więc każde ubranie pasuje każdemu
// m: -1 zemdlał, 0 słabnie, 1-5 coraz lepszy humor
export const PETS = {
  kotek: ['Kotek w kocyku', 'Kocyk', 'Smutny, ale walczy.'],
  chomik: ['Chomik w panice', 'Panikarz', 'Właśnie zobaczył sylabus.'],
  gapcio: ['Kot w szoku', 'Gapcio', 'Egzamin jest KIEDY?'],
  amant: ['Kot zakochany', 'Amant', 'Kocha Cię nawet za tróję.'],
}
export const moodText = (m, n = 'Zwierzak') => ({ '-1': `${n} leży bez sił. 10 odpowiedzi dzisiaj i wstaje.`, 0: `${n} słabnie. Zrób kilka pytań, zanim zemdleje.`, 1: `${n} czeka na wspólną naukę.`, 2: `${n} zaczyna w Ciebie wierzyć.`, 3: `${n} jest w siódmym niebie. Tydzień roboty!`, 4: `${n} pęka z dumy.`, 5: `${n} to legenda. Nawet dziekan się kłania.` })[m]
const DARK = '#2b2022', L = { fill: 'none', stroke: DARK, strokeWidth: 3.4, strokeLinecap: 'round', strokeLinejoin: 'round' }
const EYES = ['M0-9c7 0 11 5 11 10s-5 9-11 9-11-4-11-9 4-10 11-10z', 'M0-9c7 0 10 5 10 10s-4 9-10 9-10-4-10-9 3-10 10-10z']
const Two = ({ y = 92, children }) => [80, 130].map(x => <g key={x} transform={`translate(${x} ${y})`}>{children}</g>)
const Shine = ({ k = 1 }) => <g transform={`scale(${k})`} fill="#fff"><circle cx="-3" cy="-3" r="3.6" /><circle cx="4" cy="4" r="2" /></g>
const Arcs = () => <g {...L} strokeWidth="5"><path d="M70 95q10-13 20 0M120 95q10-13 20 0" /></g>
const Nose = ({ c = '#e07a7a' }) => <path d="M100 104h10l-5 6z" fill={c} stroke={c} strokeWidth="3.4" strokeLinejoin="round" />
const Whisk = ({ c = '#cbb8a8' }) => <g stroke={c} strokeWidth="2" strokeLinecap="round"><path d="M74 110l-14-3M74 116l-13 3M136 110l14-3M136 116l13 3" /></g>
const Smile = ({ m }) => m === 0 ? <path d="M95 124q10-9 20 0" {...L} /> : <>{m >= 4 && <path d={m === 4 ? 'M98 119q7 14 14 0z' : 'M96 119q9 19 18 0z'} fill="#c8404e" stroke={DARK} strokeWidth="3" strokeLinejoin="round" />}<path d={m === 1 ? 'M96 118q4.5 4 9 0 4.5 4 9 0' : 'M91 116q7 9 14 0 7 9 14 0'} {...L} /></>

const DRAW = {
  kotek: {
    body: () => <><path d="M20 197C8 152 30 122 42 100 40 70 40 44 46 26c1-5 6-6 10-3l22 16c16-5 38-5 54 0l22-16c4-3 9-2 10 3 6 18 6 44 4 74 14 22 32 54 20 97z" fill="#9fb9c6" /><path d="M36 197c-4-26 12-38 32-34 20 4 22 22 16 34zM156 128c14 8 24 24 24 42-16 4-30-6-32-20-1-12 2-18 8-22z" fill="#e9eee6" /><path d="M57 44l3-9 13 10zM153 44l-3-9-13 10z" fill="#e8a9a4" /></>,
    head: ({ bare }) => <><ellipse cx="105" cy="94" rx="51" ry="46" fill="#fff8f0" /><path d="M56 84c4-22 24-36 47-36 0 16-8 32-26 36-8 2-15 2-21 0z" fill="#e59a55" /><path d="M107 48c24 0 44 14 48 38-8 4-20 2-28-6-10-8-18-18-20-32z" fill="#e59a55" /><path d="M96 49l4 12M105 48v13M114 49l-4 12" stroke="#c97f3f" strokeWidth="3" strokeLinecap="round" /><ellipse cx="105" cy="94" rx="54" ry="49" fill="none" stroke="#e8a9a4" strokeWidth="8" />{bare && <path d="M105 143c8 24 52 18 54 53" fill="none" stroke="#e8a9a4" strokeWidth="8" strokeLinecap="round" />}</>,
    face: ({ m }) => <>{m >= 3 ? <Arcs /> : m >= 0 && <Two><path d={EYES[m ? 1 : 0]} fill={DARK} /><Shine /></Two>}<Nose /><Whisk />{m >= 0 && <Smile m={m} />}</>,
  },
  chomik: {
    body: ({ bare }) => <><path d="M24 197C14 160 36 126 60 116h90c26 10 46 44 36 81z" fill="#e9a35c" /><path d="M58 197c-8-34 14-62 47-62s55 28 47 62z" fill="#fff6ea" />{bare && <g fill="#f4a3b4" stroke="#d97f94" strokeWidth="2"><ellipse cx="84" cy="166" rx="12" ry="8" transform="rotate(28 84 166)" /><ellipse cx="126" cy="160" rx="12" ry="8" transform="rotate(-24 126 160)" /></g>}</>,
    head: () => <><g fill="#8d7f7c"><circle cx="58" cy="56" r="15" /><circle cx="152" cy="56" r="15" /></g><g fill="#d9a9a4"><circle cx="59" cy="58" r="8" /><circle cx="151" cy="58" r="8" /></g><path d="M105 42c36 0 60 22 60 54 0 30-26 48-60 48s-60-18-60-48c0-32 24-54 60-54z" fill="#e8964a" /><path d="M105 78c10 0 14 10 26 14 16 4 30 4 33 10-3 26-28 42-59 42s-56-16-59-42c3-6 17-6 33-10 12-4 16-14 26-14z" fill="#fff6ea" /></>,
    face: ({ m }) => <>{m >= 3 ? <Arcs /> : m >= 0 && <Two y={88}><circle r="7.5" fill={DARK} /><circle cx="-2" cy="-2.5" r="2.4" fill="#fff" /></Two>}<ellipse cx="105" cy="104" rx="8" ry="6" fill="#ee7f98" />{m >= 0 && (m >= 3 ? <path d="M93 115q12 5 24 0-2 17-12 17t-12-17z" fill="#8c2433" stroke={DARK} strokeWidth="3" strokeLinejoin="round" /> : <><path d={m === 0 ? 'M88 133q0-19 17-19t17 19q-17 7-34 0z' : m === 1 ? 'M91 129q1-14 14-14t14 14q-14 6-28 0z' : 'M95 126q1-10 10-10t10 10q-10 4-20 0z'} fill="#6d1c28" stroke={DARK} strokeWidth="3" strokeLinejoin="round" />{m < 2 && <path d="M98 130q7-6 14 0" fill="none" stroke="#ee7f98" strokeWidth="4" strokeLinecap="round" />}</>)}</>,
  },
  gapcio: {
    body: ({ bare }) => <><path d="M30 197c-4-36 14-62 34-72h82c20 10 38 36 34 72z" fill="#a78a6c" /><path d="M78 197c-4-30 8-52 27-52s31 22 27 52z" fill="#dcc3a3" />{bare && <path d="M38 166l20 5M35 181l20 3M172 166l-20 5M175 181l-20 3" stroke="#6f553f" strokeWidth="5" strokeLinecap="round" />}</>,
    head: () => <><path d="M50 82L38 18l44 28zM160 82l12-64-44 28z" fill="#a78a6c" stroke="#a78a6c" strokeWidth="6" strokeLinejoin="round" /><path d="M54 62l-8-32 24 17zM156 62l8-32-24 17z" fill="#d9a596" /><path d="M105 40c32 0 56 20 56 54 0 32-24 50-56 50S49 126 49 94c0-34 24-54 56-54z" fill="#b4967a" /><path d="M105 78c12 0 14 18 30 26 8 24-10 40-30 40s-38-16-30-40c16-8 18-26 30-26z" fill="#e2caab" /><path d="M90 44l4 16M105 41v19M120 44l-4 16M52 108l12 1M158 108l-12 1M55 120l11-2M155 120l-11-2" stroke="#6f553f" strokeWidth="5" strokeLinecap="round" /></>,
    face: ({ m }) => <>{m >= 0 && <Two y={86}><circle r="19" fill="#f6ead8" /><circle r="16" fill="#7d8a72" /><circle r={m >= 3 ? 14 : m ? 12 : 9} fill="#15130f" /><Shine k={m >= 3 ? 1.5 : 1.1} /></Two>}<path d="M93 102h24l-9 12h-6z" fill="#4d2c2e" stroke="#4d2c2e" strokeWidth="3" strokeLinejoin="round" /><Whisk c="#f3e3cd" />{m >= 0 && (m >= 3 ? <path d="M105 114v5M89 119q16 5 32 0-3 15-16 15t-16-15z" fill="#a13a45" stroke={DARK} strokeWidth="3" strokeLinejoin="round" /> : <path d={m === 2 ? 'M105 114v7M94 123q11 5 22 0' : 'M105 114v6M92 131l5-10h16l5 10q-13 3-26 0z'} fill={m === 2 ? 'none' : '#3a1b1e'} stroke={DARK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />)}</>,
  },
  amant: {
    body: ({ m }) => <>{m >= 1 && <g fill="#e2557c"><path d="M22 70c-9-8-14-13-14-19 0-9 11-10 14-3 3-7 14-6 14 3 0 6-5 11-14 19z" /><path d="M184 102c-9-8-13-12-13-18 0-8 10-9 13-3 3-6 13-5 13 3 0 6-4 10-13 18z" fill="#f08bab" />{m >= 3 && <path d="M18 132c-8-7-11-10-11-15 0-7 8-8 11-2 3-6 11-5 11 2 0 5-3 8-11 15zM186 48c-8-7-11-10-11-15 0-7 8-8 11-2 3-6 11-5 11 2 0 5-3 8-11 15z" fill="#f08bab" />}</g>}<path d="M30 197c-4-36 14-62 34-72h82c20 10 38 36 34 72z" fill="#d3b48c" /><path d="M76 197c-4-30 10-52 29-52s33 22 29 52z" fill="#f3e6d2" /></>,
    head: () => <><path d="M50 82L42 22l40 26zM160 82l8-60-40 26z" fill="#d3b48c" stroke="#d3b48c" strokeWidth="6" strokeLinejoin="round" /><path d="M56 62l-5-28 21 15zM154 62l5-28-21 15z" fill="#efc3b4" /><path d="M105 40c34 0 58 20 58 54 0 32-26 50-58 50S47 126 47 94c0-34 24-54 58-54z" fill="#dcbd95" /><path d="M105 92c12 0 20 8 34 14 4 24-14 38-34 38s-38-14-34-38c14-6 22-14 34-14z" fill="#f7ecdb" /><path d="M92 45l4 14M105 42v17M118 45l-4 14" stroke="#b8925f" strokeWidth="4" strokeLinecap="round" /></>,
    face: ({ m }) => <><g fill="#ef5f7f" opacity={m > 0 ? 0.8 : 0.35}><ellipse cx="65" cy="110" rx="15" ry="11" /><ellipse cx="145" cy="110" rx="15" ry="11" /></g>{m >= 4 ? <Two y={90}><path d="M0 13C-11 4-14-1-14-6c0-9 11-10 14-3 3-7 14-6 14 3 0 5-3 10-14 19z" fill="#d92f57" /></Two> : m >= 3 ? <Arcs /> : m >= 0 && <Two y={90}><path d="M-13-3q13-11 26 0-2 12-13 12T-13-3z" fill={DARK} /><circle cx="-4" cy="-2" r="3.4" fill="#d6f4f2" /><circle cx="2" cy="3" r="1.8" fill="#d6f4f2" /></Two>}<Nose c="#c9786c" />{m >= 0 && (m === 0 ? <path d="M93 126q12-8 24 0" {...L} /> : <path d="M82 116q6 13 23 6 17 7 23-6" {...L} />)}</>,
  },
}
export function Kotek({ m = 0, w = 160, on, kind }) {
  const { pet, settings } = useStore().db, u = on || settings.ubrania || [], has = k => u.includes(k), D = DRAW[kind || pet?.kind] || DRAW.kotek, p = { m, bare: !has('toga') && !has('szalik') }
  return <svg className={`kotek ${m < 0 ? 'mdleje' : ''}`} width={w} viewBox="0 0 200 200" role="img" aria-label={moodText(m, pet?.name)}>
    {D.body(p)}
    {has('toga') && <g><path d="M20 197C14 172 17 152 27 132q36 20 78 20t73-22c10 22 10 44 5 67z" fill="#23262e" /><path d="M84 149l12 48M126 149l-12 48" stroke="#2f8a62" strokeWidth="7" /><path d="M42 197q-2-22 6-36M168 197q2-22-6-36" fill="none" stroke="#3b404c" strokeWidth="3" strokeLinecap="round" /></g>}
    {D.head(p)}
    {has('toga') && !has('szalik') && m < 4 && <path d="M97 146h16l5 28q-13 8-26 0z" fill="#fff" stroke="#c6d1df" strokeWidth="2" strokeLinejoin="round" />}
    {has('szalik') && <g><path d="M124 150l22 4-4 40-20-3z" fill="#b8323f" /><path d="M123 172l21 3M122 183l21 3" stroke="#f3d9b0" strokeWidth="4" /><path d="M54 130q51 34 102 0l4 14q-55 36-110 0z" fill="#cf4450" stroke="#b8323f" strokeWidth="2" strokeLinejoin="round" /><path d="M76 142l-4 14M104 148v15M132 143l5 13" stroke="#f3d9b0" strokeWidth="5" /></g>}
    {D.face(p)}
    {m < 0 && <><g {...L} strokeWidth="5"><path d="M72 84l16 16M88 84l-16 16M122 84l16 16M138 84l-16 16" /></g><path d="M94 124q5.5-5 11 0t11 0" {...L} /></>}
    {m === 0 && <><path d="M68 76q8-9 20-9M142 76q-8-9-20-9" {...L} stroke="#7a4b28" /><path className="lza" d="M140 104c5 8 6 12 2 15-5 2-8-2-6-7z" fill="#7cc6f2" /></>}
    {m >= 2 && !/amant/.test(kind || pet?.kind) && <g fill="#f3a6a6" opacity=".75"><ellipse cx="66" cy="110" rx="7" ry="4.5" /><ellipse cx="144" cy="110" rx="7" ry="4.5" /></g>}
    {has('okulary') && <g fill="#ffffff2e" stroke="#2b3a5c" strokeWidth="4"><circle cx="80" cy="93" r="18" /><circle cx="130" cy="93" r="18" /><path d="M98 91q7-6 14 0M62 90l-9-4M148 90l9-4" fill="none" strokeLinecap="round" /></g>}
    {has('kokardka') && <g transform="translate(52 48) rotate(-24)" fill="#d95f8d" stroke="#a93d68" strokeWidth="2.5" strokeLinejoin="round"><path d="M0 0C-9-15-27-16-28-9v18c1 7 19 6 28-9zM0 0c9-15 27-16 28-9V9c-1 7-19 6-28-9z" /><rect x="-6" y="-7" width="12" height="14" rx="4" /></g>}
    {m === 4 && <g><path d="M88 150l10 24 7-6 7 6 10-24" fill="#c8202f" /><circle cx="105" cy="178" r="14" fill="#ffd23c" stroke="#b48a00" strokeWidth="2.5" /><text x="105" y="184" textAnchor="middle" fontSize="17" fontWeight="800" fill="#6b5000">§</text></g>}
    {m === 5 && <g><path d="M78 33v12c16 8 38 8 54 0V33l-27 9z" fill="#2f4a86" stroke="#c9d8f5" strokeWidth="1.5" /><path d="M105 6l50 18-50 18-50-18z" fill="#22386b" stroke="#c9d8f5" strokeWidth="2" strokeLinejoin="round" /><path d="M148 27v26" stroke="#ffd23c" strokeWidth="3" /><circle cx="148" cy="56" r="5" fill="#ffd23c" /><path d="M91 150h28l-4 14H95zM95 166h20l-4 13H99z" fill="#fff" stroke="#c6d1df" strokeWidth="2" /></g>}
  </svg>
}
