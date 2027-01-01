import React, { useEffect, useId, useRef, useState } from 'react'
import { useStore } from './store.js'
import { meow } from './ui-gra.jsx'
import { Wzor, baza, farby, maluj, wersje } from './ui-moda.jsx'
// Zwierzaki z osobnych części, które ruszają się niezależnie. Twarz i szyja są w tym samym miejscu, więc każde ubranie pasuje każdemu
// m: -1 zemdlał, 0 słabnie, 1-5 coraz lepszy humor; act: glask, tak, nie, je, spi
export const PETS = {
  kotek: ['Kotek w kocyku', 'Kocyk', 'Smutny, ale walczy.'],
  chomik: ['Chomik w panice', 'Panikarz', 'Właśnie zobaczył sylabus.'],
  gapcio: ['Kot w szoku', 'Gapcio', 'Egzamin jest KIEDY?'],
  amant: ['Kot zakochany', 'Amant', 'Kocha Cię nawet za tróję.'],
}
export const moodText = (m, n = 'Zwierzak') => ({ '-1': `${n} leży bez sił. 10 odpowiedzi dzisiaj i wstaje.`, 0: `${n} słabnie. Zrób kilka pytań, zanim zemdleje.`, 1: `${n} czeka na wspólną naukę.`, 2: `${n} zaczyna w Ciebie wierzyć.`, 3: `${n} jest w siódmym niebie. Tydzień roboty!`, 4: `${n} pęka z dumy.`, 5: `${n} to legenda. Nawet dziekan się kłania.` })[m]
const DARK = '#2b2022', L = { fill: 'none', stroke: DARK, strokeWidth: 3.4, strokeLinecap: 'round', strokeLinejoin: 'round' }
const HEART = 'M0 9C-10 1-13-3-13-8c0-8 10-9 13-3 3-6 13-5 13 3 0 5-3 9-13 17z'
const Pair = ({ x = 25, y = 92, children }) => [105 - x, 105 + x].map((c, i) => <g key={c} transform={`translate(${c} ${y})`}><g className={`oko o${i}`}>{children}</g></g>)
const Look = ({ children }) => <g className="patrzy">{children}</g>
const Nose = ({ c = '#e07a7a' }) => <path d="M99 104q6-3 12 0-1 5-6 7-5-2-6-7z" fill={c} />
const Whisk = ({ c = '#cbb8a8' }) => <g className="wasy" stroke={c} strokeWidth="2" strokeLinecap="round" fill="none"><path d="M70 108q-9-4-18-3M70 115q-9 0-17 4M140 108q9-4 18-3M140 115q9 0 17 4" /></g>
const Smile = ({ m }) => m === 0 ? <path d="M95 124q10-9 20 0" {...L} /> : <>{m >= 3 && <><path d="M96 118q9 20 18 0z" fill="#b5364a" stroke={DARK} strokeWidth="3" strokeLinejoin="round" /><path d="M101 126q4-4 8 0-4 5-8 0z" fill="#f28ca0" /></>}<path d={m === 1 ? 'M96 118q4.5 4 9 0 4.5 4 9 0' : 'M91 116q7 9 14 0 7 9 14 0'} {...L} /></>
const Paws = ({ f, s }) => <g fill={f} stroke={s} strokeWidth="2">{[83, 127].map(x => <g key={x}><ellipse cx={x} cy="190" rx="16" ry="9.5" /><path d={`M${x - 5} 185v7M${x + 5} 185v7`} strokeLinecap="round" /></g>)}</g>
const Tail = ({ c, t }) => <g className="ogon" fill="none" strokeLinecap="round"><path d="M154 184c34 8 42-20 28-42" stroke={c} strokeWidth="16" /><path d="M185 152q1-5-3-10" stroke={t} strokeWidth="16" /></g>
const Ear = ({ r, out, inn }) => <g className={`ucho u${r ? 1 : 0}`}><g transform={r ? 'matrix(-1 0 0 1 210 0)' : undefined}><path d="M50 84C44 62 40 42 41 25q1-7 7-4 20 9 38 26z" fill={out} /><path d="M56 68q-6-17-6-31 13 6 23 16z" fill={inn} /></g></g>
const BODY = 'M40 199C30 158 56 122 105 122s75 36 65 77z', BELLY = 'M70 199c-4-34 12-54 35-54s39 20 35 54z', HEAD = 'M105 40c37 0 61 23 61 55 0 33-28 51-61 51S44 128 44 95c0-32 24-55 61-55z'

const DRAW = {
  kotek: {
    fur: ['#b7ccd6', '#8aa7b6'],
    tail: () => <Tail c="#e59a55" t="#fff3e4" />,
    body: ({ g }) => <><path d={'M28 199C14 158 44 116 105 116s91 42 77 83z'} fill={g} /><path d="M46 199c-6-22 4-38 24-36 18 3 20 20 15 36zM150 132c15 8 24 22 25 40-15 3-29-6-31-19-1-11 1-17 6-21z" fill="#eef2ec" /><path d="M105 130c-4 24-2 46-14 69" fill="none" stroke="#7b98a8" strokeWidth="3" strokeLinecap="round" /></>,
    ear: r => <Ear key={r} r={r} out="#93afbd" inn="#e8a9a4" />,
    head: ({ g, bare }) => <><path d="M105 34c42 0 70 26 70 62 0 37-31 58-70 58S35 133 35 96c0-36 28-62 70-62z" fill={g} /><ellipse cx="105" cy="96" rx="53" ry="47" fill="#fff8f0" /><path d="M54 88c3-24 24-39 49-39 0 17-8 34-26 39-8 2-16 2-23 0z" fill="#e59a55" /><path d="M107 49c25 0 46 15 49 39-8 4-20 2-28-6-11-8-19-19-21-33z" fill="#e59a55" /><path d="M96 51l4 12M105 50v13M114 51l-4 12" stroke="#c97f3f" strokeWidth="3" strokeLinecap="round" /><ellipse cx="105" cy="96" rx="55" ry="49" fill="none" stroke="#e8a9a4" strokeWidth="7" />{bare && <path d="M92 146q13 12 26 0l7 13q-20 12-40 0z" fill="#e8a9a4" stroke="#d58f8a" strokeWidth="2" strokeLinejoin="round" />}</>,
    eyes: ({ m, e }) => <Pair><ellipse rx="12.5" ry={m ? 13.5 : 12} fill={e} /><Look><circle cx="-4" cy="-5" r="4.6" fill="#fff" /><circle cx="4" cy="4.5" r="2.4" fill="#fff" />{m === 0 && <circle cx="-3" cy="7" r="2" fill="#bfe3f7" />}</Look></Pair>,
    iris: ['#6b4630', '#1d1312'], arms: () => null,
    mouth: ({ m }) => <><Nose /><Whisk /><Smile m={m} /></>,
  },
  chomik: {
    fur: ['#f2ad68', '#d9853c'],
    tail: () => <ellipse className="ogon" cx="172" cy="186" rx="10" ry="7" fill="#f4c9a0" />,
    body: ({ g }) => <><path d="M26 199C12 158 44 116 105 116s93 42 79 83z" fill={g} /><path d="M58 199c-8-36 14-64 47-64s55 28 47 64z" fill="#fff6ea" /><g fill="#f4a3b4" stroke="#d97f94" strokeWidth="2"><ellipse cx="80" cy="193" rx="15" ry="7" /><ellipse cx="130" cy="193" rx="15" ry="7" /></g></>,
    ear: r => <g key={r} className={`ucho u${r ? 1 : 0}`}><circle cx={r ? 152 : 58} cy="55" r="16" fill="#c97a36" /><circle cx={r ? 150 : 60} cy="57" r="9" fill="#f0b3a8" /></g>,
    head: ({ g }) => <><path d="M105 41c37 0 62 21 63 54 8 34-26 53-63 53S34 129 42 95c1-33 26-54 63-54z" fill={g} /><path d="M105 76c10 0 14 11 26 16 17 4 33 4 35 12-2 27-29 43-61 43s-59-16-61-43c2-8 18-8 35-12 12-5 16-16 26-16z" fill="#fff6ea" /><path d="M99 47q6 10 6 22 0-12 6-22" fill="#c97a36" /></>,
    eyes: ({ m, e }) => <Pair y={88} x={27}><circle r={m === 1 ? 10 : 9.5} fill={e} /><Look><circle cx="-3" cy="-3.5" r="3.6" fill="#fff" /><circle cx="3.4" cy="3" r="1.7" fill="#fff" /></Look></Pair>,
    iris: ['#3d2a26', '#120b0b'],
    arms: () => <g className="lapki" fill="#f4a3b4" stroke="#d97f94" strokeWidth="2"><path d="M70 172q2-16 17-18 9 0 8 8-4 12-16 16-8 1-9-6zM140 172q-2-16-17-18-9 0-8 8 4 12 16 16 8 1 9-6z" /></g>,
    mouth: ({ m }) => <><ellipse cx="105" cy="104" rx="7.5" ry="5.5" fill="#ee7f98" /><Whisk c="#d9b48e" />{m >= 3 ? <><path d="M92 114q13 5 26 0-2 19-13 19t-13-19z" fill="#8c2433" stroke={DARK} strokeWidth="3" strokeLinejoin="round" /><path d="M100 116h10v6h-10z" fill="#fff" /></> : <><path d={m === 0 ? 'M88 133q0-19 17-19t17 19q-17 7-34 0z' : m === 1 ? 'M91 130q1-15 14-15t14 15q-14 6-28 0z' : 'M95 126q1-10 10-10t10 10q-10 4-20 0z'} fill="#6d1c28" stroke={DARK} strokeWidth="3" strokeLinejoin="round" />{m < 2 && <path d="M98 131q7-6 14 0" fill="none" stroke="#ee7f98" strokeWidth="4" strokeLinecap="round" />}</>}</>,
  },
  gapcio: {
    fur: ['#c3a689', '#96785b'],
    tail: () => <Tail c="#a78a6c" t="#6f553f" />,
    body: ({ g }) => <><path d={BODY} fill={g} /><path d={BELLY} fill="#e4ceb1" /><path d="M46 162l17 5M42 178l18 3M164 162l-17 5M168 178l-18 3" stroke="#6f553f" strokeWidth="5" strokeLinecap="round" /><Paws f="#d3b797" s="#a78a6c" /></>,
    ear: r => <Ear key={r} r={r} out="#a78a6c" inn="#d9a596" />,
    head: ({ g }) => <><path d={HEAD} fill={g} /><path d="M105 78c12 0 14 18 32 26 8 25-11 41-32 41s-40-16-32-41c18-8 20-26 32-26z" fill="#ecd8bd" /><path d="M89 45l5 15M105 42v19M121 45l-5 15M48 106l13 2M162 106l-13 2M51 119l12-1M159 119l-12-1" stroke="#6f553f" strokeWidth="5" strokeLinecap="round" /></>,
    eyes: ({ m, e }) => <Pair y={87}><circle r="20" fill="#f9efe0" /><circle r="17" fill={e} /><Look><circle className="zrenica" r={m >= 3 ? 13 : m ? 10 : 7} fill="#15130f" /><circle cx="-5" cy="-6" r="4.6" fill="#fff" /><circle cx="5" cy="5" r="2.2" fill="#fff" /></Look></Pair>,
    iris: ['#a9bb8f', '#667457'], arms: () => null,
    mouth: ({ m }) => <><path d="M96 105q9-4 18 0-2 7-9 9-7-2-9-9z" fill="#4d2c2e" /><Whisk c="#f3e3cd" />{m >= 2 ? <Smile m={m} /> : <path d="M105 114v5M94 130q0-10 11-10t11 10q-11 4-22 0z" fill="#3a1b1e" stroke={DARK} strokeWidth="3" strokeLinejoin="round" />}</>,
  },
  amant: {
    fur: ['#ecd2ae', '#cda878'],
    tail: () => <Tail c="#d3b48c" t="#fdf3e2" />,
    body: ({ g }) => <><path d={BODY} fill={g} /><path d={BELLY} fill="#fbf0de" /><Paws f="#fbf0de" s="#cda878" /></>,
    ear: r => <Ear key={r} r={r} out="#d3b48c" inn="#efb3ae" />,
    head: ({ g }) => <><path d={HEAD} fill={g} /><path d="M105 90c12 0 22 9 36 15 4 25-14 40-36 40s-40-15-36-40c14-6 24-15 36-15z" fill="#fdf5e8" /><path d="M92 46l4 14M105 43v17M118 46l-4 14" stroke="#b8925f" strokeWidth="4" strokeLinecap="round" /><g className="rumien" fill="#ef5f7f"><ellipse cx="63" cy="113" rx="14" ry="9.5" /><ellipse cx="147" cy="113" rx="14" ry="9.5" /></g><path d="M57 110l-3 6M65 110l-3 6M145 110l-3 6M153 110l-3 6" stroke="#d63f63" strokeWidth="2" strokeLinecap="round" /></>,
    eyes: ({ m, e }) => <Pair y={91}>{m >= 4 ? <path d={HEART} transform="scale(1.15)" fill="#d92f57" /> : <><ellipse rx="13" ry="12" fill={e} /><Look><circle cx="-4" cy="-4" r="4.4" fill="#fff" /><circle cx="4" cy="4" r="2.3" fill="#ffd3de" /></Look><path d="M-15-5q15-14 30 0" fill="none" stroke={DARK} strokeWidth="4" strokeLinecap="round" /></>}</Pair>,
    iris: ['#6d4a55', '#23161b'], arms: () => null,
    mouth: ({ m }) => <><Nose c="#d9808a" /><Whisk c="#cfb48f" />{m === 0 ? <path d="M93 126q12-8 24 0" {...L} /> : <path d="M84 116q7 12 21 5 14 7 21-5" {...L} />}</>,
  },
}
const Arcs = ({ down }) => <g {...L} strokeWidth="5"><path d={down ? 'M69 92q11 10 22 0M119 92q11 10 22 0' : 'M69 95q11-14 22 0M119 95q11-14 22 0'} /></g>
const Fly = ({ n = 3, c = '#e2557c' }) => <g className="serca" fill={c}>{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${[30, 178, 24, 184, 105][i]} ${[70, 62, 118, 112, 24][i]})`}><path d={HEART} style={{ '--i': i }} transform="scale(1)" /></g>)}</g>

export function Kotek({ m = 0, w = 160, on, kind, act, still, food }) {
  const { pet, settings } = useStore().db, cale = on || settings.ubrania || [], u = cale.map(baza), wer = wersje(cale), has = k => u.includes(k), k = DRAW[kind || pet?.kind] ? kind || pet?.kind : 'kotek', D = DRAW[k], id = 'z' + useId().replace(/\W/g, '')
  const p = { m, bare: !has('toga') && !['szalik', 'muszka', 'krawat', 'dzwonek', 'sweter', 'bluza', 'lancuch'].some(has), g: `url(#${id}f)`, e: `url(#${id}o)` }, a = m < 0 ? '' : act, down = m < 0, mood = a === 'glask' || a === 'tak' ? Math.max(m, 3) : a === 'nie' ? 0 : m
  const svg = <svg className={`kotek k-${k} ${down ? 'mdleje' : ''} ${a ? 'a-' + a : ''} ${still ? 'stoi' : ''} ${m === 0 ? 'slaby' : ''}`} width={w} viewBox="0 0 200 200" role="img" aria-label={moodText(m, pet?.name)}>
    <defs><radialGradient id={id + 'f'} cx=".4" cy=".2" r=".9"><stop offset="0" stopColor={D.fur[0]} /><stop offset="1" stopColor={D.fur[1]} /></radialGradient><radialGradient id={id + 'o'} cx=".5" cy=".85" r=".9"><stop offset="0" stopColor={D.iris[0]} /><stop offset=".75" stopColor={D.iris[1]} /></radialGradient>{wer.map(v => <Wzor key={v.b} id={id + v.b} v={v} />)}</defs>
    <ellipse className="cien" cx="105" cy="197" rx="74" ry="6" fill="#0b1020" opacity=".16" />
    <g className="cale">
      {D.tail()}
      {has('skrzydla') && <g data-r="skrzydla" className="skrzydla" fill="#fdfdff" stroke="#b9c8e4" strokeWidth="2.5" strokeLinejoin="round"><path d="M52 162C22 160-2 140-2 104c14 8 22 8 30 6 2 10 10 14 20 14 2 10 8 18 14 22z" /><path d="M158 162c30-2 54-22 54-58-14 8-22 8-30 6-2 10-10 14-20 14-2 10-8 18-14 22z" /></g>}
      {has('pelerynka') && <path data-r="pelerynka" className="cialo" d="M62 134h86c34 14 46 40 48 65H14c2-25 14-51 48-65z" fill="#7a2440" stroke="#5a1830" strokeWidth="2.5" />}
      {has('plecak') && <g data-r="plecak" className="cialo"><path d="M22 196v-44q0-26 26-28h114q26 2 26 28v44z" fill="#c2553a" stroke="#8a3520" strokeWidth="3" /><path d="M22 168h22M166 168h22" stroke="#f3d9b0" strokeWidth="5" /></g>}
      <g className="cialo">{D.body(p)}{has('bluza') && <g data-r="bluza"><path d="M30 199C22 168 28 146 40 134q32 20 65 20t65-20c12 12 18 34 10 65z" fill="#28467f" /><path d="M50 137q55 36 110 0l4 11q-59 38-118 0z" fill="#1b3161" /><path d="M92 160v13M118 160v13" stroke="#fff" strokeWidth="3" strokeLinecap="round" /><text x="105" y="194" textAnchor="middle" fontSize="17" fontWeight="800" fontFamily="var(--sign)" fill="#ffd23c">PRAWO</text></g>}{has('sweter') && <g data-r="sweter"><path d="M30 199C22 168 28 146 40 134q32 20 65 20t65-20c12 12 18 34 10 65z" fill="#3f7d8c" /><path d="M29 170q76 24 152 0M29 186q76 20 152 0" fill="none" stroke="#f4e3c0" strokeWidth="7" /><path d="M54 134q51 32 102 0l3 10q-54 32-108 0z" fill="#2f6370" /></g>}{has('toga') && <g data-r="toga"><path d="M24 199C16 168 24 146 36 134q34 20 69 20t69-20c12 12 20 34 12 65z" fill="#23262e" /><path d="M84 150l12 49M126 150l-12 49" stroke="#2f8a62" strokeWidth="7" /><path d="M46 199q-3-22 6-36M164 199q3-22-6-36" fill="none" stroke="#3b404c" strokeWidth="3" strokeLinecap="round" /></g>}</g>
      <g className="glowa">
        {D.ear(false)}{D.ear(true)}{D.head(p)}
        {down ? <><g {...L} strokeWidth="5"><path d="M72 84l16 16M88 84l-16 16M122 84l16 16M138 84l-16 16" /></g><path d="M94 124q5.5-5 11 0t11 0" {...L} /></>
          : <>{a === 'spi' ? <Arcs down /> : a === 'glask' || a === 'tak' ? <Arcs /> : D.eyes({ ...p, m: a === 'nie' ? 0 : m })}<g className="buzia">{a === 'spi' ? <><Nose c="#c9786c" /><ellipse cx="105" cy="121" rx="5" ry="4" fill="#6d1c28" /></> : D.mouth({ ...p, m: mood })}</g></>}
        {!down && (m === 0 || a === 'nie') && <path d="M68 74q8-9 20-9M142 74q-8-9-20-9" {...L} stroke="#7a4b28" />}
        {m === 0 && a !== 'glask' && <path className="lza" d="M144 106c5 8 6 12 2 15-5 2-8-2-6-7z" fill="#7cc6f2" />}
        {(m >= 2 || a === 'glask') && k !== 'amant' && <g fill="#f3a6a6" opacity=".8"><ellipse cx="62" cy="113" rx="9" ry="5.5" /><ellipse cx="148" cy="113" rx="9" ry="5.5" /></g>}
        {k === 'chomik' && m <= 1 && !down && !a && <path className="pot" d="M160 52c5 8 7 12 3 15-5 3-9-1-7-7z" fill="#8fd0f2" />}
        {has('okulary') && <g fill="#ffffff2e" stroke="#2b3a5c" strokeWidth="4"><circle cx="80" cy="92" r="21" /><circle cx="130" cy="92" r="21" /><path d="M101 89q4-4 8 0M59 88l-10-4M151 88l10-4" fill="none" strokeLinecap="round" /></g>}
        {has('slonce') && <g><path d="M58 82h44q-1 26-22 26T58 82zM108 82h44q-1 26-22 26t-22-26z" fill="#1c2333" stroke="#e2557c" strokeWidth="4" strokeLinejoin="round" /><path d="M100 86h10M66 88l8 10M116 88l8 10" stroke="#8fa6cf" strokeWidth="3" strokeLinecap="round" /></g>}
        {has('sluchawki') && <g data-r="sluchawki"><path d="M42 98C36 20 174 20 168 98" fill="none" stroke="#31405f" strokeWidth="8" /><rect x="32" y="82" width="20" height="36" rx="10" fill="#e2557c" stroke="#a93d68" strokeWidth="2.5" /><rect x="158" y="82" width="20" height="36" rx="10" fill="#e2557c" stroke="#a93d68" strokeWidth="2.5" /></g>}
        {has('czapka') && m !== 5 && <g data-r="czapka"><path d="M52 62C50 18 160 18 158 62z" fill="#3a7ca5" /><path d="M78 32l8 26M105 27v30M132 32l-8 26" stroke="#2c6286" strokeWidth="4" strokeLinecap="round" /><rect x="46" y="52" width="118" height="17" rx="8" fill="#f1ead9" /><circle cx="105" cy="19" r="13" fill="#f1ead9" /></g>}
        {has('wianek') && m !== 5 && <g><path d="M52 58q53-34 106 0" fill="none" stroke="#4f8f5b" strokeWidth="7" strokeLinecap="round" />{[[54, 56, '#e2557c'], [74, 45, '#ffd86b'], [95, 40, '#fff'], [116, 40, '#b98be0'], [137, 45, '#e2557c'], [156, 56, '#ffd86b']].map(([x, y, c]) => <g key={x} transform={`translate(${x} ${y})`} fill={c}>{[0, 72, 144, 216, 288].map(r => <circle key={r} r="5" cy="-6" transform={`rotate(${r})`} />)}<circle r="3.6" fill="#c98a1f" /></g>)}</g>}
        {has('peruka') && m !== 5 && <g fill="#f2f0ea" stroke="#c5c0b4" strokeWidth="2.5"><path d="M46 92C36 30 70 24 105 24s69 6 59 68c-8-2-12-10-14-24q-45-20-90 0c-2 14-6 22-14 24z" />{[[45, 100], [44, 118], [47, 135], [165, 100], [166, 118], [163, 135]].map(([x, y]) => <ellipse key={x + '-' + y} cx={x} cy={y} rx="12" ry="9" />)}<path d="M66 50q12-10 24-4M94 42q12-8 24 0M122 46q12-4 22 6" fill="none" strokeLinecap="round" /></g>}
        {has('korona') && m !== 5 && <g><path d="M66 50l-6-34 22 16 23-24 23 24 22-16-6 34z" fill="#ffd23c" stroke="#b48a00" strokeWidth="2.5" strokeLinejoin="round" /><path d="M66 50q39-10 78 0v8q-39-10-78 0z" fill="#e0ac14" /><g fill="#c8202f"><circle cx="105" cy="35" r="5" /><circle cx="82" cy="40" r="3.6" fill="#2f5590" /><circle cx="128" cy="40" r="3.6" fill="#2f5590" /></g></g>}
        {has('beret') && m !== 5 && <g data-r="beret" transform="rotate(-8 105 40)"><path d="M54 48c-4-24 26-36 54-35 32 1 52 16 46 35-30-11-70-11-100 0z" fill="#8d2f45" /><path d="M56 50q49-15 97 0l-2 7q-46-13-93 0z" fill="#6d2235" /><path d="M106 14l3-9" stroke="#6d2235" strokeWidth="5" strokeLinecap="round" /></g>}
        {has('kokardka') && <g data-r="kokardka" transform="translate(54 46) rotate(-24)" fill="#d95f8d" stroke="#a93d68" strokeWidth="2.5" strokeLinejoin="round"><path d="M0 0C-9-15-27-16-28-9v18c1 7 19 6 28-9zM0 0c9-15 27-16 28-9V9c-1 7-19 6-28-9z" /><rect x="-6" y="-7" width="12" height="14" rx="4" /></g>}
        {m === 5 && <g><path d="M78 33v12c16 8 38 8 54 0V33l-27 9z" fill="#2f4a86" stroke="#c9d8f5" strokeWidth="1.5" /><path d="M105 6l50 18-50 18-50-18z" fill="#22386b" stroke="#c9d8f5" strokeWidth="2" strokeLinejoin="round" /><g className="fredzel"><path d="M148 27v26" stroke="#ffd23c" strokeWidth="3" /><circle cx="148" cy="56" r="5" fill="#ffd23c" /></g></g>}
      </g>
      <g className="cialo">
        {has('toga') && !['szalik', 'muszka', 'krawat', 'dzwonek'].some(has) && m !== 4 && <path d="M96 148h18l5 28q-14 8-28 0z" fill="#fff" stroke="#c6d1df" strokeWidth="2" strokeLinejoin="round" />}
        {has('szalik') && <g data-r="szalik"><path d="M124 152l22 4-4 40-20-3z" fill="#b8323f" /><path d="M123 174l21 3M122 185l21 3" stroke="#f3d9b0" strokeWidth="4" /><path d="M54 134q51 32 102 0l4 14q-55 34-110 0z" fill="#cf4450" stroke="#b8323f" strokeWidth="2" strokeLinejoin="round" /><path d="M76 145l-4 14M104 151v14M132 146l5 13" stroke="#f3d9b0" strokeWidth="5" /></g>}
        {has('muszka') && !has('szalik') && <g data-r="muszka" fill="#2f5590" stroke="#1d3763" strokeWidth="2.5" strokeLinejoin="round"><path d="M105 154l-26-12v24zM105 154l26-12v24z" /><circle cx="105" cy="154" r="6" /></g>}
        {has('krawat') && <g data-r="krawat" fill="#a8323f" stroke="#741f2a" strokeWidth="2.5" strokeLinejoin="round"><path d="M97 148h16l-4 10h-8z" /><path d="M101 158h8l7 28-11 11-11-11z" /><path d="M99 172l12 6M97 182l12 6" stroke="#f3d9b0" strokeWidth="3" /></g>}
        {has('dzwonek') && <g data-r="dzwonek"><path d="M58 139q47 28 94 0l3 9q-50 30-100 0z" fill="#d6486a" stroke="#9c2b48" strokeWidth="2" /><circle cx="105" cy="164" r="10" fill="#ffd23c" stroke="#b48a00" strokeWidth="2.5" /><path d="M97 164h16M105 168v6" stroke="#8a6900" strokeWidth="2.5" /></g>}
        {has('plecak') && <path data-r="plecak" d="M60 138q-9 26-4 58M150 138q9 26 4 58" fill="none" stroke="#8a3520" strokeWidth="10" strokeLinecap="round" />}
        {has('lancuch') && m !== 4 && <g><path d="M58 140q8 40 47 40t47-40" fill="none" stroke="#b48a00" strokeWidth="8" strokeLinecap="round" /><path d="M58 140q8 40 47 40t47-40" fill="none" stroke="#ffd23c" strokeWidth="5" strokeDasharray="7 4" /><circle cx="105" cy="182" r="13" fill="#ffd23c" stroke="#b48a00" strokeWidth="2.5" /><path d="M105 174v15M97 177h16M97 177l-3 6h6zM113 177l-3 6h6z" fill="none" stroke="#6b5000" strokeWidth="2" strokeLinejoin="round" /></g>}
        {has('pelerynka') && <path data-r="pelerynka" d="M60 136q45 22 90 0" fill="none" stroke="#ffd23c" strokeWidth="6" strokeLinecap="round" />}
        {D.arms(p)}
        {has('teczka') && <g><path d="M22 168v-6q0-5 5-5h16q5 0 5 5v6" fill="none" stroke="#4f3218" strokeWidth="4" /><rect x="6" y="166" width="58" height="32" rx="5" fill="#8a5a32" stroke="#4f3218" strokeWidth="2.5" /><path d="M6 180h58" stroke="#4f3218" strokeWidth="2.5" /><rect x="30" y="176" width="10" height="8" rx="2" fill="#ffd23c" /><path d="M14 166v-7h30l4 7" fill="#fff" stroke="#c6d1df" strokeWidth="1.5" /></g>}
        {has('kubek') && <g><path d="M176 176h7q7 0 7 7t-7 7h-7" fill="none" stroke="#b8323f" strokeWidth="4" /><path d="M148 170h30v22q0 6-6 6h-18q-6 0-6-6z" fill="#cf4450" stroke="#8f2230" strokeWidth="2" /><ellipse cx="163" cy="170" rx="15" ry="4" fill="#4a2c17" /><text x="163" y="191" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">§</text><path className="para" d="M157 162q-4-5 0-9t0-9M168 162q-4-5 0-9t0-9" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" /></g>}
        {m === 4 && <g><path d="M88 152l10 22 7-6 7 6 10-22" fill="#c8202f" /><circle cx="105" cy="178" r="14" fill="#ffd23c" stroke="#b48a00" strokeWidth="2.5" /><text x="105" y="184" textAnchor="middle" fontSize="17" fontWeight="800" fill="#6b5000">§</text></g>}
      </g>
      {a === 'je' && food && <g className="kes"><g transform="translate(74 108) scale(1.7)">{food}</g></g>}
    </g>
    {!down && ((k === 'amant' && m >= 1 && !a) || a === 'glask') && <Fly n={a === 'glask' ? 5 : 2} />}
    {a === 'tak' && <g className="iskry" fill="#f2b90f">{[[28, 60], [182, 56], [18, 118], [190, 116]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y})`} d="M0-11l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />)}</g>}
    {a === 'spi' && <g className="zzz" fill="var(--mute,#58625b)" fontWeight="800" fontFamily="var(--sign)"><text x="152" y="54" fontSize="20">z</text><text x="166" y="38" fontSize="26">z</text><text x="182" y="20" fontSize="32">z</text></g>}
    {down && <g className="gwiazdki" fill="#f2b90f">{[0, 1, 2].map(i => <circle key={i} cx={75 + i * 30} cy={i === 1 ? 24 : 32} r="5" />)}</g>}
  </svg>
  return wer.length ? maluj(svg, Object.fromEntries(wer.map(v => [v.b, farby(v, id + v.b)]))) : svg
}

// Reakcje z całego programu: react('tak') po dobrej odpowiedzi, react('nie') po złej
const ears = new Set()
export const react = (act, food) => ears.forEach(f => f(act, food))
const TIME = { glask: 1500, tak: 1100, nie: 1100, je: 1900 }
export function Zywy({ m, w = 160, sleep, onPet, ...rest }) {
  const box = useRef(), t = useRef(), [act, setAct] = useState(''), [food, setFood] = useState(null), [n, setN] = useState(0)
  const go = (a, f) => { clearTimeout(t.current); setFood(f || null); setAct(a); setN(x => x + 1); t.current = setTimeout(() => setAct(''), TIME[a] || 1200) }
  useEffect(() => { ears.add(go); return () => { ears.delete(go); clearTimeout(t.current) } }, [])
  // oczy podążają za kursorem albo palcem
  useEffect(() => { let raf; const f = e => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const b = box.current?.getBoundingClientRect(); if (!b) return; const x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height * 0.45, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 120) * 3.4; box.current.style.setProperty('--ox', (x / d) * k + 'px'); box.current.style.setProperty('--oy', (y / d) * k + 'px') }) }; addEventListener('pointermove', f, { passive: true }); addEventListener('pointerdown', f, { passive: true }); return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', f); removeEventListener('pointerdown', f) } }, [])
  const el = <Kotek key={act + n} m={m} w={w} act={act || (sleep ? 'spi' : '')} food={food} {...rest} />
  return onPet === undefined ? <span className="zywy" ref={box}>{el}</span> : <button type="button" className="zywy" ref={box} title="Pogłaszcz" aria-label="Pogłaszcz zwierzaka" onClick={() => { if (m >= 0) { go('glask'); meow(rest.kind) } onPet?.() }}>{el}</button>
}
