import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { Bar, mark, sound } from '../ui-gra.jsx'
import { Zywy, react } from '../cat.jsx'
import { shuffle } from '../lib/quiz.js'
const HP = 9
// Profesor: sowa w todze. st: '' czeka, oj = oberwał, ha = atakuje, pad = przegrał
export const Profesor = ({ st = '', w = 150 }) => <svg className={`profesor ${st}`} width={w} viewBox="0 0 200 200" role="img" aria-label="Pan Profesor">
  <path d="M38 196c-6-60 14-108 62-108s68 48 62 108z" fill="#20283a" /><path d="M84 96l16 34 16-34 8 100H76z" fill="#8c1c2b" /><path d="M88 96h24l-6 40h-12z" fill="#f6f3ea" />
  <path d="M42 62L38 20l34 22h56l34-22-4 42c4 38-20 62-58 62S38 100 42 62z" fill="#8a6748" /><path d="M54 66c0-20 16-26 46-14 30-12 46-6 46 14 0 30-18 48-46 48S54 96 54 66z" fill="#e8d3b0" />
  <g className="oczy-p"><circle cx="76" cy="68" r="19" fill="#fff" /><circle cx="124" cy="68" r="19" fill="#fff" />{st === 'pad' ? <path d="M68 60l16 16m0-16L68 76m48-16l16 16m0-16l-16 16" stroke="#20283a" strokeWidth="6" strokeLinecap="round" /> : <><circle cx="78" cy="70" r="8" fill="#20283a" /><circle cx="122" cy="70" r="8" fill="#20283a" /><circle cx="81" cy="67" r="2.6" fill="#fff" /><circle cx="125" cy="67" r="2.6" fill="#fff" /></>}</g>
  <g fill="none" stroke="#d9a520" strokeWidth="5"><circle cx="76" cy="68" r="21" /><circle cx="124" cy="68" r="21" /><path d="M97 66q3-4 6 0" /></g><path d={st === 'oj' || st === 'pad' ? 'M54 44l30-6M146 44l-30-6' : 'M54 36l34 12M146 36l-34 12'} stroke="#4f3823" strokeWidth="8" strokeLinecap="round" /><path d="M91 84h18l-9 17z" fill="#e39a1c" />
  <g className="mlotek-p"><path d="M164 170l-14-46" stroke="#7a4d27" strokeWidth="8" strokeLinecap="round" /><rect x="124" y="100" width="50" height="25" rx="6" fill="#9c6433" transform="rotate(-17 149 112)" /></g></svg>
const SAY = { start: ['Proszę usiąść. Zaczynamy.'], oj: ['Hm. Zgadza się.', 'Ktoś tu czytał!', 'No dobrze, dalej.', 'To było w przypisie!'], moc: ['Sprzeciw! Za mocny argument!'], ha: ['To było na wykładzie!', 'Proszę wrócić do notatek.', 'A podstawa prawna?'], pad: ['Zaliczone. Indeks proszę.'], win: ['Widzimy się w drugim terminie.'] }
export function Trial({ all, subject, pet, onDone }) {
  const qs = useMemo(() => { const n = all.slice(0, Math.max(HP + 6, 12)); return shuffle(n).map(({ nid, q }) => ({ nid, id: q.id, t: q.q, a: q.answer, why: q.explain, opts: q.type === 'tf' ? ['Prawda', 'Fałsz'] : shuffle([...new Set([q.answer, ...q.wrong])]).slice(0, 5) })) }, [])
  const [s, setS] = useState({ i: 0, hp: HP, zyc: 3, seria: 0, got: null, st: '', say: SAY.start[0], cios: 0 }), G = useRef({ over: false, good: 0, bad: [] }), t = useRef(), go = useRef(), x = qs[s.i % qs.length], any = a => a[Math.floor(Math.random() * a.length)]
  useEffect(() => { G.current.over = false; return () => { G.current.over = true; clearTimeout(t.current) } }, [])
  const end = (ok, z = 0) => { const g = G.current; if (g.over) return; g.over = true; onDone({ ok, stars: ok ? z : 0, good: g.good, bad: g.bad, coins: ok ? 6 + z * 3 : Math.min(4, g.good), title: ok ? 'Rozprawa wygrana!' : 'Profesor tym razem górą' }) }
  const pick = o => {
    if (s.got != null) return; const ok = o === x.a, seria = ok ? s.seria + 1 : 0, cios = ok ? (seria % 3 === 0 ? 2 : 1) : 0, hp = Math.max(0, s.hp - cios), zyc = s.zyc - (ok ? 0 : 1); mark(x, ok); sound(ok ? 'dobrze' : 'zle'); react(ok ? 'tak' : 'nie')
    if (ok) G.current.good++; else G.current.bad.push({ t: x.t, d: x.a })
    setS({ ...s, got: o, hp, zyc, seria, cios, st: !hp ? 'pad' : ok ? 'oj' : 'ha', say: any(!hp ? SAY.pad : !zyc ? SAY.win : ok ? (cios > 1 ? SAY.moc : SAY.oj) : SAY.ha) })
    if (!hp) { sound('wygrana'); t.current = setTimeout(() => end(true, zyc), 1900) }
  }
  const next = () => (s.hp <= 0 ? end(true, s.zyc) : s.zyc <= 0 ? end(false) : setS({ ...s, i: s.i + 1, got: null, st: '', cios: 0 }))
  useEffect(() => { if (s.got != null) go.current?.focus() }, [s.got])
  useEffect(() => { const f = e => { if (e.key === 'Escape') end(false); const n = +e.key; if (n && x.opts[n - 1]) pick(x.opts[n - 1]) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  return <div className="gra rozprawa"><Bar onQuit={() => end(false)} lives={s.zyc}><b>Rozprawa: {subject}</b></Bar>
    <div className="sala"><div className="lawa"><Profesor key={s.i + s.st} st={s.st} w={140} />{s.cios > 0 && <strong className="cios">−{s.cios}</strong>}<div><p className="dymek-p" role="status">{s.say}</p><progress max={HP} value={s.hp} aria-label="Pewność siebie profesora" /><span className="hint">Pewność siebie profesora: {s.hp} z {HP}</span></div></div>
      <article className="qcard"><h2 className={x.t.length > 90 ? 'long' : ''}>{x.t}</h2><div className="pyt-o">{x.opts.map(o => <button key={o} disabled={s.got != null && o !== x.a && o !== s.got} className={s.got == null ? '' : o === x.a ? 'good' : o === s.got ? 'bad' : ''} onClick={() => pick(o)}>{o}</button>)}</div>{s.got != null && <div className="pyt-d">{s.got !== x.a && x.why && x.why !== x.a && <p>{x.why.length > 220 ? x.why.slice(0, 220) + '…' : x.why}</p>}<button ref={go} className="btn primary" onClick={next}>Dalej</button></div>}</article>
      <div className="obrona"><Zywy m={Math.max(1, pet.m)} w={96} /><span className="za" aria-label={`Seria: ${s.seria % 3} z 3`}>{[0, 1, 2].map(i => <i key={i} className={i < s.seria % 3 || (s.seria && s.seria % 3 === 0) ? 'on' : ''} />)}</span><span className="hint">Trzy dobre z rzędu to mocny argument, zabiera 2.</span></div></div></div>
}
