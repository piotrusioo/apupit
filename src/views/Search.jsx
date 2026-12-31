import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { get, go, useStore } from '../store.js'
import { Tag } from '../ui.jsx'
import { showLaw } from '../ui-law.jsx'
import { Hl, LAWB, open } from './Books.jsx'
import { indexBook, search } from '../lib/book.js'
import { LAWS, article, findRefs, lawPages } from '../lib/laws.js'
import { T } from '../lib/inline.js'
const idx = new Map(), once = (k, f) => { if (!idx.has(k)) { const p = f(); idx.set(k, p); p.catch(() => idx.delete(k)) } return idx.get(k) }
const lawIdx = k => once(k, async () => indexBook({ pages: await lawPages(k) }))
// wykresy i mapy trzymają tekst w atrybutach, więc dokładamy go do treści
const words = n => (/^(wykres|mapa)$/.test(n.type) ? T(`${n.attrs.title || ''} ${n.attrs.text || (n.attrs.rows || []).flat().join(' ')} `) : n)
const noteIdx = new WeakMap(), ofNote = n => { if (!noteIdx.has(n.doc)) noteIdx.set(n.doc, indexBook({ pages: (n.doc.content || []).map((x, i) => ({ n: i, nodes: [words(x)] })) })); return noteIdx.get(n.doc) }
const best = r => [...r.hits].sort((a, b) => b.k - a.k)
let memory = ''
function Group({ title, Icon, items, children, wait }) { const [max, setMax] = useState(6); return items.length || wait ? <section className="panel found"><h2><Icon size={20} /> {title}{items.length > 0 && <small>{items.length}</small>}</h2>{wait && !items.length ? <p className="row" role="status"><span className="spin" />Szukam…</p> : <div className="hits">{items.slice(0, max).map(children)}</div>}{items.length > max && <button className="link" onClick={() => setMax(max + 20)}>Pokaż więcej ({items.length - max})</button>}</section> : null }
export default function Search() {
  const { notes, db } = useStore(), [q, setQ] = useState(memory), [ask, setAsk] = useState(memory), [law, setLaw] = useState({ l: [], wait: false }), [book, setBook] = useState({ l: [], wait: false }), [art, setArt] = useState([]), run = useRef(0)
  useEffect(() => { memory = q; const t = setTimeout(() => setAsk(q.trim()), 220); return () => clearTimeout(t) }, [q])
  const mine = useMemo(() => (ask.length < 2 ? [] : notes.flatMap(n => { const num = /^(art\.?\s*)?\d/i.test(ask), t = search(indexBook({ pages: [{ n: -1, nodes: [T(n.title + ' ' + n.subject)] }] }), ask), r = search(ofNote(n), ask), h = num && r.loose ? null : best(r)[0]; if (num && !h) return []; return h || t.hits.length ? [{ n, h, words: r.words, w: (t.hits.length && !t.loose ? 100 : 0) + (h ? (r.loose ? 1 : 10) + Math.min(9, r.hits.length) : 0) }] : [] }).sort((a, b) => b.w - a.w)), [ask, notes])
  useEffect(() => {
    const me = ++run.current, ok = () => run.current === me; setArt([]); if (ask.length < 3) { setLaw({ l: [], wait: false }); setBook({ l: [], wait: false }); return }
    const line = ask.replace(/^(art\.?\s*)?(?=\d)/i, 'art. '), refs = findRefs(line), num = line.match(/^art\. (\d+[a-z]*[⁰¹²³⁴-⁹]*)$/i)
    Promise.all((num ? Object.keys(LAWS).map(k => ({ law: k, art: num[1] })) : refs.slice(0, 3)).map(async r => ({ ...r, a: await article(r.law, r.art) }))).then(l => ok() && setArt(l.filter(x => x.a)), () => {})
    if (num || refs.length) { setLaw({ l: [], wait: false }) } else {
      setLaw({ l: [], wait: true });
      (async () => { let l = []; for (const k of Object.keys(LAWS)) { await new Promise(r => setTimeout(r)); if (!ok()) return; try { const r = search(await lawIdx(k), ask); l = [...l, ...best(r).map(h => ({ k, h, words: r.words, loose: r.loose }))] } catch { /* ustawa się nie wczytała */ } if (ok()) setLaw({ l: [...l].sort((a, b) => a.loose - b.loose), wait: true }) } if (ok()) setLaw(x => ({ ...x, wait: false })) })()
    }
    const bs = get().db.books.filter(b => !LAWB.some(w => w.id === b.id)); setBook({ l: [], wait: bs.length > 0 });
    (async () => { let l = []; for (const b of bs) { if (!ok()) return; try { const r = search((await open(b.id)).idx, ask); l = [...l, ...best(r).map(h => ({ b, h, words: r.words, loose: r.loose }))] } catch { /* brak pliku */ } if (ok()) setBook({ l: [...l].sort((a, b) => a.loose - b.loose), wait: true }) } if (ok()) setBook(x => ({ ...x, wait: false })) })()
  }, [ask])
  const none = ask.length > 2 && !mine.length && !art.length && !law.l.length && !law.wait && !book.l.length && !book.wait
  return <div className="page szukaj"><header className="head"><h1>Szukaj</h1></header><label className="search big"><I.Search size={20} /><input autoFocus type="search" enterKeyHint="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Fraza albo przepis, np. art. 415 kc" aria-label="Szukaj w notatkach, ustawach i książkach" /></label>
    {ask.length < 2 && <p className="hint">Szuka naraz w notatkach, {Object.keys(LAWS).length} ustawach{db.books.length > 0 && ' i Twoich książkach'}. Znajdzie też odmienione słowa.</p>}{none && <p role="status">Nigdzie nie ma „{ask}”. Spróbuj krócej, jednym słowem.</p>}
    {art.length > 0 && <Group title={art.length > 1 ? 'Przepisy' : 'Przepis'} Icon={I.Scale} items={art}>{x => <button key={x.law + x.art} onClick={() => go('ksiazki', { id: LAWS[x.law].id, page: x.a.page })}><b>Art. {x.art}, {LAWS[x.law].short}</b><span>{x.a.text.join(' ').slice(0, 260)}</span></button>}</Group>}
    <Group key={'n' + ask} title="Notatki" Icon={I.NotebookText} items={mine}>{({ n, h, words }) => <button key={n.id} onClick={() => go('notatka', { id: n.id, blok: h?.n })}><b>{n.title} <Tag s={n.subject} /></b>{h && <span><Hl s={h.s} words={words} /></span>}</button>}</Group>
    <Group key={'u' + ask} title="Ustawy" Icon={I.Scale} items={law.l} wait={law.wait}>{({ k, h, words }) => <button key={k + h.n} className="ref-row" onClick={e => showLaw(e.currentTarget, k, h.n)}><b>Art. {h.n}, {LAWS[k].short}</b><span><Hl s={h.s} words={words} /></span></button>}</Group>
    <Group key={'k' + ask} title="Książki" Icon={I.LibraryBig} items={book.l} wait={book.wait}>{({ b, h, words }) => <button key={b.id + h.n} onClick={() => go('ksiazki', { id: b.id, page: h.n, q: ask })}><b>{b.title}, s. {h.n}</b><span><Hl s={h.s} words={words} /></span></button>}</Group></div>
}
