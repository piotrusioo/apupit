import React from 'react'
import * as I from 'lucide-react'
import { editNote, get, logAnswer, setDb } from './store.js'
import { answer, iso } from './lib/learn.js'
import { rounds } from './lib/pokoj.js'
import { GAME, play, voice } from './lib/dzwiek.js'
// Odpowiedź w grze liczy się jak w quizie. Przy podanych opcjach łatwo trafić, więc sama gra nie podniesie pytania wyżej niż do „Kojarzę”
export const mark = (x, ok) => { if (!x.nid) return; editNote(x.nid, n => ({ questions: n.questions.map(q => (q.id === x.id ? answer(q, ok ? ((q.box || 0) < 2 ? true : 'prawie') : false) : q)) })); logAnswer() }
// Zapisuje rozpoczętą grę i mówi, czy jest jeszcze za monety
export function startPlay() { const paid = rounds(get().db).left > 0, w = window.api.phone ? 'tel' : 'pc'; setDb(d => { const t = iso(new Date()), g = d.gra || {}; return { gra: { ...g, [t]: { ...g[t], [w]: (g[t]?.[w] || 0) + 1 } } } }); return paid }
export const sound = (n, ...a) => get().db.settings.dzwiek !== false && play(GAME[n], ...a)
export const meow = kind => get().db.settings.dzwiek !== false && voice(kind || get().db.pet?.kind)
export const Bar = ({ onQuit, lives, score, right, children }) => <header><button className="ghost" title="Zakończ grę" onClick={onQuit}><I.X size={20} /></button><span className="lap">{children}</span>{lives != null && <span className="hearts" role="img" aria-label={`Życia: ${lives}`}>{[1, 2, 3].map(i => <I.Heart key={i} size={18} className={i <= lives ? 'on' : ''} />)}</span>}<b className="wynik">{score}</b>{right && <span className="zegar">{right}</span>}</header>
export const Stars = ({ n, size = 18 }) => <span className="gwiazdki" role="img" aria-label={`Gwiazdki: ${n} z 3`}>{[1, 2, 3].map(i => <I.Star key={i} size={size} className={i <= n ? 'on' : ''} />)}</span>
