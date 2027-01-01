import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { logAnswer, zaplac } from '../store.js'
import { OSIE } from '../data/osie.js'
import { gotowa, pasuje, wstaw, zNotatki } from '../lib/os.js'
import { shuffle } from '../lib/quiz.js'
import { skrot } from '../lib/pokoj.js'
import { LawText } from '../ui-law.jsx'
import { react } from '../cat.jsx'
import { Head } from './Drill.jsx'

const art = (x, law) => x.art && <small><LawText def={law}>{`art. ${x.art}`}</LawText></small>
function Graj({ o, onEnd }) {
  const [tura, setTura] = useState(0), start = useMemo(() => shuffle(o.it), [o, tura]), [os, setOs] = useState([start[0]]), [i, setI] = useState(1), [zle, setZle] = useState([]), [ost, setOst] = useState(null), box = useRef()
  const x = start[i], kon = i >= start.length, czas = o.it.some(y => y.kiedy), terminy = o.it.every(y => y.kiedy)
  const od = () => { setTura(tura + 1); setI(1); setZle([]); setOst(null) }
  useEffect(() => { setOs([start[0]]) }, [start])
  useEffect(() => { box.current?.querySelector('.nowa')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [os])
  const poloz = p => { const ok = pasuje(os, x, p); setOs(ok ? [...os.slice(0, p), x, ...os.slice(p)] : wstaw(os, x)); setOst({ x, ok }); if (!ok) setZle([...zle, x]); logAnswer(); zaplac([[`os${o.id}${skrot(x.co)}`, ok ? 1 : 0]]); react(ok ? 'tak' : 'nie'); setI(i + 1) }
  const luka = p => !kon && <li className="luka" key={'l' + p}><button onClick={() => poloz(p)}><I.Plus size={17} /> {os.length === 1 ? (p ? (terminy ? 'dłużej lub później' : 'później') : terminy ? 'krócej lub wcześniej' : 'wcześniej') : 'tutaj'}</button></li>
  return <div className="page drill os-g"><header className="head"><button className="ghost" title="Wszystkie osie" onClick={onEnd}><I.ArrowLeft size={20} /></button><h1>{o.title}</h1><span className="hint">{Math.min(i, start.length)} z {start.length}</span></header>
    <div className="os-k">{kon ? <><h2>{zle.length ? `${start.length - 1 - zle.length} z ${start.length - 1} na swoim miejscu` : 'Wszystko na swoim miejscu'}</h2><div className="row"><button className="btn primary" onClick={od}><I.RotateCcw size={17} /> Jeszcze raz</button><button className="btn" onClick={onEnd}>Inna oś</button></div></> : <><p className="hint">Gdzie to wstawić?</p><h2>{x.co}</h2></>}{ost && <p className={ost.ok ? 'ok' : 'err'} role="status">{ost.ok ? 'Dobrze' : 'Nie tu. Karta wskoczyła na swoje miejsce'}{ost.x.kiedy && `: ${ost.x.kiedy}`}.</p>}</div>
    <ol className={`os-l ${czas ? '' : 'bez'}`} ref={box}>{luka(0)}{os.map((y, p) => <React.Fragment key={y.co}><li className={`${zle.includes(y) ? 'zle' : ''} ${ost?.x === y ? 'nowa' : ''}`}>{czas && <b>{y.kiedy}</b>}<i /><span>{y.co}{art(y, o.law)}</span></li>{luka(p + 1)}</React.Fragment>)}</ol></div>
}
export default function Os({ notes }) {
  const [o, setO] = useState(null), moje = useMemo(() => notes.flatMap(n => zNotatki(n.doc).map((x, i) => ({ ...x, id: n.id + i, opis: n.title, law: '' }))), [])
  if (o) return <Graj key={o.id} o={o} onEnd={() => setO(null)} />
  const karta = x => <button className="srow" key={x.id} onClick={() => setO(x)}><b>{x.title}</b><small>{x.opis}</small><I.ChevronRight size={18} /></button>
  return <div className="page drill"><Head k="os" /><p className="hint trh">Dostajesz po jednej karcie i wstawiasz ją między te, które już leżą.</p>
    {moje.length > 0 && <section className="panel"><h2>Z Twoich notatek</h2>{moje.slice(0, 20).map(karta)}</section>}
    <section className="panel"><h2>Gotowe</h2>{OSIE.map(gotowa).map(karta)}<p className="hint">Terminy pochodzą z ustaw, które masz w Książkach.</p></section></div>
}
