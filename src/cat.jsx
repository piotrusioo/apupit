import React from 'react'
// Kotek z kocykiem: im dłuższa seria, tym lepszy humor
const EYES = ['M0-9c7 0 11 5 11 10s-5 9-11 9-11-4-11-9 4-10 11-10z', 'M0-9c7 0 10 5 10 10s-4 9-10 9-10-4-10-9 3-10 10-10z']
export const MOODS = ['Smutny kotek. Jedno pytanie i będzie mu lepiej.', 'Kotek wyszedł z depresji sesyjnej.', 'Kotek zaczyna w Ciebie wierzyć.', 'Zadowolony kotek. Tydzień roboty!', 'Kotek jest z Ciebie dumny.', 'Kotek legenda. Nawet dziekan się kłania.']
export function Kotek({ m = 0, w = 160 }) {
  const happy = m >= 3
  return <svg className="kotek" width={w} viewBox="0 0 200 200" role="img" aria-label={MOODS[m]}>
    <path d="M20 197C8 152 30 122 42 100 40 70 40 44 46 26c1-5 6-6 10-3l22 16c16-5 38-5 54 0l22-16c4-3 9-2 10 3 6 18 6 44 4 74 14 22 32 54 20 97z" fill="#9fb9c6" /><path d="M36 197c-4-26 12-38 32-34 20 4 22 22 16 34zM156 128c14 8 24 24 24 42-16 4-30-6-32-20-1-12 2-18 8-22z" fill="#e9eee6" />
    <path d="M57 44l3-9 13 10zM153 44l-3-9-13 10z" fill="#e8a9a4" />
    <ellipse cx="105" cy="94" rx="51" ry="46" fill="#fff8f0" /><path d="M56 84c4-22 24-36 47-36 0 16-8 32-26 36-8 2-15 2-21 0z" fill="#e59a55" /><path d="M107 48c24 0 44 14 48 38-8 4-20 2-28-6-10-8-18-18-20-32z" fill="#e59a55" /><path d="M96 49l4 12M105 48v13M114 49l-4 12" stroke="#c97f3f" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="105" cy="94" rx="54" ry="49" fill="none" stroke="#e8a9a4" strokeWidth="8" /><path d="M105 143c8 24 52 18 54 53" fill="none" stroke="#e8a9a4" strokeWidth="8" strokeLinecap="round" />
    {happy ? <g fill="none" stroke="#2b2022" strokeWidth="5" strokeLinecap="round"><path d="M70 95q10-13 20 0M120 95q10-13 20 0" /></g> : [80, 130].map(x => <g key={x} transform={`translate(${x} 92)`}><path d={EYES[m ? 1 : 0]} fill="#2b2022" /><circle cx="-3" cy="-3" r="3.6" fill="#fff" /><circle cx="4" cy="4" r="2" fill="#fff" /></g>)}
    {m === 0 && <g><path d="M68 80q8-9 20-9M142 80q-8-9-20-9" fill="none" stroke="#9c6230" strokeWidth="3.4" strokeLinecap="round" /><path className="lza" d="M140 104c5 8 6 12 2 15-5 2-8-2-6-7z" fill="#7cc6f2" /></g>}
    <path d="M100 104h10l-5 6z" fill="#e07a7a" stroke="#e07a7a" strokeWidth="3.4" strokeLinejoin="round" />
    <g stroke="#cbb8a8" strokeWidth="2" strokeLinecap="round"><path d="M74 110l-14-3M74 116l-13 3M136 110l14-3M136 116l13 3" /></g>
    {m === 0 ? <path d="M95 124q10-9 20 0" fill="none" stroke="#2b2022" strokeWidth="3.4" strokeLinecap="round" /> : <>{m >= 4 && <path d={m === 4 ? 'M98 119q7 14 14 0z' : 'M96 119q9 19 18 0z'} fill="#c8404e" stroke="#2b2022" strokeWidth="3" strokeLinejoin="round" />}<path d={m === 1 ? 'M96 118q4.5 4 9 0 4.5 4 9 0' : 'M91 116q7 9 14 0 7 9 14 0'} fill="none" stroke="#2b2022" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></>}
    {m >= 2 && <g fill="#f3a6a6" opacity=".75"><ellipse cx="68" cy="108" rx="7" ry="4.5" /><ellipse cx="142" cy="108" rx="7" ry="4.5" /></g>}
    {m === 4 && <g><path d="M88 150l10 24 7-6 7 6 10-24" fill="#c8202f" /><circle cx="105" cy="178" r="14" fill="#ffd23c" stroke="#b48a00" strokeWidth="2.5" /><text x="105" y="184" textAnchor="middle" fontSize="17" fontWeight="800" fill="#6b5000">§</text></g>}
    {m === 5 && <g><path d="M105 6l50 18-50 18-50-18z" fill="#17233f" /><path d="M78 33v12c16 8 38 8 54 0V33l-27 9z" fill="#22345c" /><path d="M148 27v26" stroke="#ffd23c" strokeWidth="3" /><circle cx="148" cy="56" r="5" fill="#ffd23c" /><path d="M91 150h28l-4 14H95zM95 166h20l-4 13H99z" fill="#fff" stroke="#c6d1df" strokeWidth="2" /></g>}
  </svg>
}
