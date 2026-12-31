import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { useStore, setDb, go, addNote, editNote, get, toast, guessSubject, snapshot, subjColor } from '../store.js'
import { LAWS } from '../lib/laws.js'
import { Desk, Plate } from '../ui.jsx'
import { Kosz } from '../ui-kosz.jsx'
import { indexBook, pagesToDoc, ranges, readPdf, search, splitPages } from '../lib/book.js'
import { importDocx } from '../lib/docx-import.js'
import { fromNB } from '../lib/nb.js'
import { plain, uid, T } from '../lib/inline.js'
import { plural } from '../lib/learn.js'

const cache = new Map()
export const LAWB = [['kon', 'Konstytucja RP', 56, 'Prawo konstytucyjne'], ['kc', 'Kodeks cywilny', 243, 'Prawo cywilne'], ['kk', 'Kodeks karny', 148, 'Prawo karne'], ['kpc', 'Kodeks postępowania cywilnego', 572, 'Postępowanie cywilne'], ['kpk', 'Kodeks postępowania karnego', 368, 'Postępowanie karne'], ['kro', 'Kodeks rodzinny i opiekuńczy', 58, 'Prawo rodzinne'], ['kpa', 'Kodeks postępowania administracyjnego', 90, 'Prawo administracyjne']].map(([k, title, pages, subject]) => ({ id: LAWS[k].id, law: k, title, author: '', pages, builtin: true, subject, real: true }))
export async function open(id) {
  if (!cache.has(id)) { const w = LAWB.find(x => x.id === id), b = w ? (await LAWS[w.law].load()).default : await window.api.loadBook(id); if (!b) throw new Error('Nie ma pliku tej książki na dysku.'); cache.set(id, { ...b, idx: indexBook(b) }) }
  return cache.get(id)
}
async function read(f, progress) {
  const ext = f.name.split('.').pop().toLowerCase(), name = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
  if (ext === 'pdf') {
    const [lib, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.min.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs')]); globalThis.pdfjsWorker = worker
    let r; try { r = await readPdf(lib, new Uint8Array(f.data), progress) } catch (e) { throw new Error(/password/i.test(e.message) ? 'ten PDF jest chroniony hasłem' : 'nie udało się odczytać tego PDF-a') }
    const chars = r.pages.reduce((s, p) => s + p.nodes.map(plain).join('').length, 0)
    if (chars < r.pages.length * 40) throw new Error('to skan bez warstwy tekstowej. Przepuść go najpierw przez OCR, np. otwierając w Dokumentach Google')
    return { title: name, pages: r.pages, real: true }
  }
  const doc = ext === 'docx' ? await importDocx(f.data, { pages: true }) : fromNB(new TextDecoder().decode(f.data))
  const { pages, real } = splitPages(doc.content); return { title: name, pages, real }
}

export const Hl = ({ s, words }) => { const r = words.length ? ranges(s, words) : []; if (!r.length) return s; const out = []; let i = 0; r.forEach(([a, b], k) => { out.push(s.slice(i, a), <mark key={k} className="hit">{s.slice(a, b)}</mark>); i = b }); return [...out, s.slice(i)] }
function Node({ n, words }) {
  if (n.type === 'text') { let e = <Hl s={n.text} words={words} />; for (const m of n.marks || []) { if (m.type === 'bold') e = <strong>{e}</strong>; if (m.type === 'italic') e = <em>{e}</em> } return e }
  if (n.type === 'hardBreak') return <br />
  if (n.type === 'image') return <img src={n.attrs.src} alt="" />
  const kids = (n.content || []).map((c, i) => <Node key={i} n={c} words={words} />)
  const Tg = { paragraph: 'p', bulletList: 'ul', orderedList: 'ol', listItem: 'li', tableRow: 'tr', tableCell: 'td', tableHeader: 'th', blockquote: 'blockquote' }[n.type]
  if (n.type === 'heading') return n.attrs.level === 1 ? <h2>{kids}</h2> : <h3>{kids}</h3>
  if (n.type === 'table') return <table><tbody>{kids}</tbody></table>
  return Tg ? <Tg>{kids}</Tg> : null
}

function Reader({ meta, start, query }) {
  const { notes } = useStore(), [b, setB] = useState(null), [err, setErr] = useState(''), [n, setN] = useState(start || meta.last || 1), [q, setQ] = useState(query || ''), [from, setFrom] = useState(null), [to, setTo] = useState(null), [mode, setMode] = useState('skrot'), [dest, setDest] = useState(''), [sel, setSel] = useState(''), page = useRef()
  useEffect(() => { open(meta.id).then(x => { setB(x); if (query && !start) { const h = search(x.idx, query).hits[0]; h && setN(h.n) } }).catch(e => setErr(e.message)) }, [meta.id])
  const res = useMemo(() => (b ? search(b.idx, q) : { hits: [], words: [] }), [b, q])
  useEffect(() => { page.current?.querySelector('.hit')?.scrollIntoView({ block: 'center' }) || page.current?.scrollTo(0, 0); setSel('') }, [n, b])
  useEffect(() => { const f = () => { const s = getSelection(); setSel(page.current?.contains(s.anchorNode) && !s.isCollapsed ? s.toString().trim() : '') }; document.addEventListener('selectionchange', f); return () => document.removeEventListener('selectionchange', f) }, [])
  if (err) return <div className="page"><p className="err">{err}</p><button className="btn" onClick={() => go('ksiazki')}>Wróć do książek</button></div>
  if (!b) return <div className="empty"><span className="spin" />Otwieram książkę…</div>
  const last = b.pages.at(-1).n, p = b.pages.find(x => x.n === n) || b.pages[0], a = Math.min(from || n, to || from || n), z = Math.max(from || n, to || from || n)
  const turn = x => { const v = Math.max(1, Math.min(last, x)); setN(v); setDb(d => ({ books: d.books.some(y => y.id === meta.id) ? d.books.map(y => (y.id === meta.id ? { ...y, last: v } : y)) : [...d.books, { ...meta, last: v }] })) }
  const put = (doc, title) => {
    const old = dest && get().notes.find(x => x.id === dest)
    if (old) { const c = doc.content; editNote(old.id, { ...snapshot(old, 'Przed dodaniem stron z książki'), doc: { type: 'doc', content: [...old.doc.content, ...c.map(x => (x.type === 'heading' ? { ...x, attrs: { ...x.attrs, level: Math.min(3, x.attrs.level + 1) } } : x))] } }); go('notatka', { id: old.id }); toast(`Dodano na końcu notatki „${old.title}”`) }
    else { const x = addNote({ title, subject: meta.subject || '', doc }); go('popraw', { id: x.id }); toast('Notatka gotowa. Sprawdź propozycję i kliknij „Zastąp notatkę”.') }
  }
  const make = () => { const pages = b.pages.filter(x => x.n >= a && x.n <= z), t = `${meta.title}, s. ${a === z ? a : `${a}–${z}`}`; put(pagesToDoc({ ...b, title: meta.title, author: meta.author }, pages, { mode, title: t }), t) }
  const makeSel = () => put(pagesToDoc({ ...b, title: meta.title, author: meta.author }, [{ n, nodes: sel.split(/\n+/).filter(s => s.trim()).map(s => ({ type: 'paragraph', content: [T(s.trim())] })) }], { title: `${meta.title}, s. ${n}` }), `${meta.title}, s. ${n}`)
  return <div className="reader"><header className="ed-head"><button className="ghost" title="Wszystkie książki" onClick={() => go('ksiazki')}><I.ArrowLeft size={20} /></button><h1>{meta.title}</h1><button className="ghost" title="Poprzednia strona" disabled={n <= 1} onClick={() => turn(n - 1)}><I.ChevronLeft /></button><label className="pg">Strona <input type="number" min="1" max={last} value={n} onChange={e => e.target.value && turn(+e.target.value)} /> z {last}</label><button className="ghost" title="Następna strona" disabled={n >= last} onClick={() => turn(n + 1)}><I.ChevronRight /></button></header>
    <div className="rd-body"><aside className="rd-find"><label className="search"><I.Search size={17} /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Szukaj frazy w książce" aria-label="Szukaj frazy" /></label>
      {q.trim().length > 1 && <p className="hint" role="status">{!res.hits.length ? 'Nie ma takiej frazy ani stron z tymi słowami.' : res.loose ? `Dokładnej frazy nie ma. Te słowa są razem na ${res.hits.length} ${plural(res.hits.length, 'stronie', 'stronach', 'stronach')}:` : `Znaleziono na ${res.hits.length} ${plural(res.hits.length, 'stronie', 'stronach', 'stronach')}:`}</p>}
      <div className="hits">{res.hits.slice(0, 200).map(h => <button key={h.n} className={h.n === n ? 'on' : ''} onClick={() => turn(h.n)}><b>s. {h.n}{h.k > 1 && ` (${h.k}×)`}</b><span><Hl s={h.s} words={res.words} /></span></button>)}</div></aside>
      <div className="rd-page" ref={page}><article className="paper">{p.nodes.length ? p.nodes.map((x, i) => <Node key={i} n={x} words={res.words} />) : <p>Na tej stronie nie ma tekstu.</p>}</article></div>
      <aside className="rd-make"><h2>Notatka ze stron</h2><div className="row"><label className="fld">Od<input type="number" min="1" max={last} value={from ?? n} onChange={e => setFrom(+e.target.value || null)} /></label><label className="fld">Do<input type="number" min="1" max={last} value={to ?? from ?? n} onChange={e => setTo(+e.target.value || null)} /></label></div>
        <div className="radios"><label><input type="radio" name="ile" checked={mode === 'skrot'} onChange={() => setMode('skrot')} /><span><b>Najważniejsze</b><small>Definicje, zasady, liczby i wyjątki. Dosłowne zdania z książki.</small></span></label><label><input type="radio" name="ile" checked={mode === 'calosc'} onChange={() => setMode('calosc')} /><span><b>Cały tekst</b><small>Nic nie wypada, wszystko dostaje układ i kolory.</small></span></label></div>
        <label className="fld">Gdzie zapisać?<select value={dest} onChange={e => setDest(e.target.value)}><option value="">Nowa notatka</option>{notes.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
        <button className="btn primary wide" onClick={make}><I.Highlighter size={18} /> Zrób notatkę ze {a === z ? `strony ${a}` : `stron ${a}–${z}`}</button><button className="btn wide" disabled={!sel} onClick={makeSel} onMouseDown={e => e.preventDefault()}><I.TextSelect size={18} /> Zrób z zaznaczenia</button><p className="hint">{sel ? `Zaznaczono ${sel.length} znaków.` : 'Zaznacz fragment na stronie, żeby zrobić notatkę tylko z niego.'}</p>{!b.real && <p className="hint">Ten plik nie ma podziału na strony, więc numery są umowne.</p>}</aside></div></div>
}

export default function Books({ view }) {
  const { db } = useStore(), [busy, setBusy] = useState(''), [q, setQ] = useState(''), [all, setAll] = useState(null)
  const mine = db.books.filter(b => !LAWB.some(w => w.id === b.id)), list = [...LAWB.map(w => ({ ...w, last: db.books.find(b => b.id === w.id)?.last })), ...mine]
  if (view.id) { const m = list.find(b => b.id === view.id); if (m) return <Reader key={m.id} meta={m} start={view.page} query={view.q} /> }
  const add = async files => {
    for (const f of files) try {
      if (!/\.(pdf|docx|txt|md)$/i.test(f.name)) throw new Error('obsługiwane są PDF, .docx i .txt')
      setBusy(`Czytam „${f.name}”…`); const r = await read(f, (i, n) => i % 5 === 0 && setBusy(`Czytam „${f.name}”: strona ${i} z ${n}`))
      if (!r.pages.length) throw new Error('plik jest pusty')
      const id = uid(); await window.api.saveBook({ id, ...r }); setDb(d => ({ books: [...d.books, { id, title: r.title, author: '', pages: r.pages.length, real: r.real, subject: guessSubject(r.title), last: 1 }] })); toast(`Dodano „${r.title}”`)
    } catch (e) { toast(`Nie dodano „${f.name}”: ${e.message}`) }
    setBusy('')
  }
  const find = async e => { e.preventDefault(); if (q.trim().length < 2) return setAll(null); const out = []; for (const b of list) { try { const r = search((await open(b.id)).idx, q); if (r.hits.length) out.push({ b, r }) } catch { /* brak pliku */ } } setAll({ q, out: out.sort((x, y) => x.r.loose - y.r.loose) }) }
  const edit = (b, p) => setDb(d => ({ books: d.books.map(x => (x.id === b.id ? { ...x, ...p } : x)) }))
  const drop = async e => { e.preventDefault(); add(await Promise.all([...e.dataTransfer.files].map(async f => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })))) }
  return <div className="page" onDragOver={e => e.preventDefault()} onDrop={drop}><header className="head"><h1>Książki</h1><form className="search" onSubmit={find}><I.Search size={17} /><input value={q} onChange={e => { setQ(e.target.value); if (!e.target.value) setAll(null) }} placeholder="Fraza we wszystkich książkach" aria-label="Szukaj we wszystkich książkach" /><button className="btn">Szukaj</button></form><button className="btn primary" disabled={!!busy} onClick={async () => add(await window.api.pick({ name: 'Książki', ext: ['pdf', 'docx', 'txt', 'md'], multi: true }))}><I.BookPlus size={18} /> Dodaj książkę</button></header>
    {busy && <p className="row" role="status"><span className="spin" />{busy}</p>}
    {all && <section className="panel found"><h2>„{all.q}”</h2>{all.out.length ? all.out.map(({ b, r }) => <div key={b.id}><h3>{b.title}</h3>{r.loose && <p className="hint">Bez dokładnej frazy, ale z tymi słowami na jednej stronie.</p>}<div className="hits">{r.hits.slice(0, 6).map(h => <button key={h.n} onClick={() => go('ksiazki', { id: b.id, page: h.n, q: all.q })}><b>s. {h.n}</b><span><Hl s={h.s} words={r.words} /></span></button>)}</div>{r.hits.length > 6 && <button className="link" onClick={() => go('ksiazki', { id: b.id, q: all.q })}>Zobacz wszystkie {r.hits.length}</button>}</div>) : <p>Nie ma tej frazy w żadnej książce.</p>}</section>}
    <div className="books">{list.map(b => <article key={b.id} className="book"><Plate as="button" className="cover" color={b.law ? subjColor(b.subject) : undefined} onClick={() => go('ksiazki', { id: b.id })}><span>{b.title}</span><small>{b.pages} {plural(b.pages, 'strona', 'strony', 'stron')}</small></Plate>{b.builtin ? <p className="hint">Tekst ujednolicony Kancelarii Sejmu z {LAWS[b.law].as} Przed egzaminem sprawdź aktualność w ISAP.</p> : <div className="row"><input value={b.title} aria-label="Tytuł książki" onChange={e => edit(b, { title: e.target.value })} /><button className="ghost" title="Usuń książkę" onClick={async () => { await window.api.trashBook(b.id); cache.delete(b.id); setDb(d => ({ books: d.books.filter(x => x.id !== b.id) })); toast(`Usunięto „${b.title}”`) }}><I.Trash2 size={17} /></button></div>}</article>)}</div>
    <p className="hint">Dodaj swój podręcznik jako PDF albo Word. Z Dokumentów Google: Plik, Pobierz, Microsoft Word. Książki zostają na tym komputerze.</p><Kosz /></div>
}
