import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { X, BookOpen } from 'lucide-react'
import { LAWS, article, findRefs } from './lib/laws.js'
import { go } from './store.js'
// Okienko z treścią przepisu: jedno na cały program, wołane z notatki, quizu i kazusów
export const showLaw = (el, law, art, text = '') => { const r = el.getBoundingClientRect(); window.dispatchEvent(new CustomEvent('przepis', { detail: { law, art, text, at: { x: r.left, y: r.top, b: r.bottom } } })) }
export function LawText({ children: s, def = '' }) {
  if (!s) return null
  const out = []; let i = 0
  findRefs(s, def).forEach((r, k) => { out.push(s.slice(i, r.a), <button key={k} type="button" className="ref" onClick={e => showLaw(e.currentTarget, r.law, r.art, s.slice(r.a, r.b))}>{s.slice(r.a, r.b)}</button>); i = r.b })
  return <>{out}{s.slice(i)}</>
}
export function LawPop() {
  const [p, setP] = useState(null), [a, setA] = useState(null), [pos, setPos] = useState(null), box = useRef()
  useEffect(() => { const f = e => { setA(null); setPos(null); setP(e.detail); article(e.detail.law, e.detail.art).then(x => setA(x || false), () => setA(false)) }; window.addEventListener('przepis', f); return () => window.removeEventListener('przepis', f) }, [])
  useEffect(() => { if (!p) return; const out = e => { if (!box.current?.contains(e.target) && !e.target.closest?.('.ref')) setP(null) }, key = e => e.key === 'Escape' && setP(null); document.addEventListener('mousedown', out); document.addEventListener('keydown', key); return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', key) } }, [p])
  useLayoutEffect(() => {
    if (!p || !box.current) return
    const h = box.current.offsetHeight, w = box.current.offsetWidth, under = innerHeight - p.at.b - 14 >= h || p.at.y < h + 14
    setPos({ left: Math.max(10, Math.min(p.at.x, innerWidth - w - 10)), top: under ? Math.max(10, Math.min(p.at.b + 8, innerHeight - h - 10)) : p.at.y - h - 8 })
    box.current.querySelector('.hit')?.scrollIntoView({ block: 'nearest' })
  }, [p, a])
  if (!p) return null
  const L = LAWS[p.law], u = p.text.match(/(?:§|ust\.?|\bu\.)\s*(\d+[a-z]?)/)?.[1], named = findRefs(p.text).length > 0 || !p.text
  const on = t => u && (t.startsWith(`§ ${u}.`) || t.startsWith(`${u}. `))
  return <div ref={box} className="lawpop" role="dialog" aria-label={`Art. ${p.art}`} style={pos || { visibility: 'hidden' }}><header><b>Art. {p.art}</b><span>{L.short}{a?.sec && <small>{a.sec}</small>}</span><button className="ghost" title="Zamknij" onClick={() => setP(null)}><X size={18} /></button></header>
    <div className="lawtext">{a === null ? <span className="spin" /> : a ? a.text.map((t, i) => <p key={i} className={`${on(t) ? 'hit' : ''} ${/^(\d+[a-z]?|[a-z])\)/.test(t) ? 'pkt' : ''}`}>{t}</p>) : <p>Nie ma takiego artykułu w tej ustawie.</p>}</div>
    <footer>{a && <button className="link" onClick={() => { setP(null); go('ksiazki', { id: L.id, page: a.page }) }}><BookOpen size={16} /> Otwórz w Książkach</button>}<small>{named ? '' : 'W notatce nie ma nazwy ustawy, więc biorę ją z przedmiotu. '}Tekst Kancelarii Sejmu z {L.as}</small></footer></div>
}
