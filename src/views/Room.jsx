import React, { useEffect, useMemo, useState } from 'react'
import * as I from 'lucide-react'
import { go, setDb, setSettings, toast, useStore } from '../store.js'
import { Kotek, Zywy, moodText, react } from '../cat.jsx'
import { Hearts, usePet } from '../ui-pet.jsx'
import { Jedzenie, Mini, Scena } from '../ui-pokoj.jsx'
import { Figura } from '../ui-moda.jsx'
import { DrogaPasek } from '../ui-droga.jsx'
import { FOOD, GIFT, SHOP, belly, level, owned, rounds, wallet, wear as put } from '../lib/pokoj.js'
import { WRACA, cena as cenaW, baza, miejsce, najpierw, nazwa, rozbij, sklepDnia } from '../lib/moda.js'
import { gdzie, postaw, sala, sale, uklad } from '../lib/dom.js'
import { METAL, blisko, zdobyte } from '../lib/pamiatki.js'
import { iso, plural } from '../lib/learn.js'
import { CLOTHES } from '../lib/plan.js'
import { uid } from '../lib/inline.js'
export const Monety = ({ n }) => <span className="monety" title="Monety za dobre odpowiedzi"><I.Coins size={18} /> <b>{n}</b><span className="vh"> monet</span></span>
const TABS = [['dzis', 'Sklep dnia', I.Store], ['jedzenie', 'Jedzenie', I.Apple], ['meble', 'Meble', I.Sofa], ['ubranie', 'Ubrania', I.Shirt], ['pamiatki', 'Pamiątki', I.Trophy]]
const PO = ['', 'umiane pytania', 'umiane także po tygodniu', 'umiane także po miesiącu']
const Fig = ({ fig, m }) => <svg className="mini" viewBox="-4 -2 48 42"><Figura fig={fig} m={m} /></svg>
function Pamiatki({ s }) {
  const { db, notes } = useStore(), mam = zdobyte(db.rekordy), [wsz, setWsz] = useState(false), dalej = useMemo(() => blisko(notes, db.rekordy).filter(x => !s || x.subject === s), [notes, db.rekordy, s]), l = s ? mam.filter(x => x.subject === s) : mam, ile = k => l.filter(x => x.m === k).length
  return <><p className="hint">Nie da się ich kupić. Brąz jest za umiany dział, srebro, gdy pamiętasz go po tygodniu, złoto po miesiącu. Zdobyta już nie znika, a najlepsze stoją na półce w pokoju.</p>
    {l.length > 0 && <p><b>{s || 'Wszystkie przedmioty'}:</b> {[3, 2, 1].filter(ile).map(k => `${METAL[k].toLowerCase()} ${ile(k)}`).join(', ')}</p>}
    <div className="sklep pam">{(wsz ? l : l.slice(0, 12)).map(x => <div key={x.key} title={x.sec}><Fig {...x} /><b>{x.sec}</b><span>{METAL[x.m]}{!s && `, ${x.subject}`}</span></div>)}</div>{l.length > 12 && !wsz && <button className="link" onClick={() => setWsz(true)}>Pokaż wszystkie ({l.length})</button>}
    {dalej.length > 0 ? <section className="panel"><h2>Najbliżej</h2>{dalej.slice(0, 5).map(x => <div className="srow" key={x.key}><b>{x.sec}</b><span>{METAL[x.k]}: {x.ma} z {x.z} {PO[x.k]}</span><button className="btn small" onClick={() => go('quiz', x.dz ? { id: x.nid, sec: x.dz } : { id: x.nid })}>Poćwicz</button></div>)}</section> : !l.length && <p>Dodaj notatkę i zrób z niej quiz. Każdy jej dział to jedna pamiątka.</p>}</>
}
export default function Room({ view = {} }) {
  const { db, notes } = useStore(), pet = usePet(), have = wallet(db), lv = level(db), mine = owned(db), full = belly(db), r = rounds(db), [sen, setSen] = useState(pet.sen), [tab, setTab] = useState(view.tab || 'dzis'), now = new Date(), h = now.getHours(), noc = h >= 19 || h < 6, dzis = iso(now)
  const pokoje = sale(notes, db.pokoje), s = pokoje.includes(db.settings.sala) ? db.settings.sala : '', p = uklad(db, s), pam = zdobyte(db.rekordy, s), oferta = useMemo(() => sklepDnia(dzis), [dzis])
  const [, tick] = useState(0); useEffect(() => { const t = setInterval(() => tick(x => x + 1), 60000); return () => clearInterval(t) }, [])
  const buy = (co, cena) => { if (have < cena) { toast(`Brakuje ${cena - have} ${plural(cena - have, 'monety', 'monet', 'monet')}. Nowe pytanie albo powtórka na czas to 2.`, { label: 'Zrób quiz', run: () => go('quiz') }); return false } setDb(d => ({ zakupy: [...(d.zakupy || []), { id: uid(), co, cena, at: Date.now() }] })); return true }
  const feed = ([id, n, cena]) => { if (pet.down) return toast(`${pet.name} musi najpierw odzyskać siły. Zrób kilka pytań.`); if (full >= 95) return toast(`${pet.name} jest najedzony.`); if (buy(id, cena)) { setSen(false); setTimeout(() => react('je', <Jedzenie id={id} />), 60) } }
  const worn = db.settings.ubrania || [], wear = id => setSettings({ ubrania: put(worn, id) })
  const place = (id, slot) => setDb(d => postaw(d, s, slot, id)), ma = id => mine.has(id) || !!db.szafa?.includes(id)
  const pick = ([id, , slot, cena, od]) => { const w = slot === 'ubranie'; if (ma(id)) return w ? wear(id) : place(id, slot); if (lv.l < od || !cena || (rozbij(id) && najpierw(id) && !ma(baza(id)))) return; if (buy(id, cena)) { w ? wear(id) : place(id, slot); react('tak') } }
  const says = pet.down ? moodText(-1, pet.name) : sen ? (pet.sen ? 'Cii, śpi. Seria jest bezpieczna.' : 'Cii, śpi.') : full < 25 ? 'Zjadłby coś.' : pet.m === 0 ? moodText(0, pet.name) : r.left ? 'Chce się pobawić.' : moodText(pet.m, pet.name)
  const wersja = id => [id, nazwa(id), miejsce(id), cenaW(id), 1], kupione = [...mine].filter(rozbij).reverse().map(wersja), ub = tab === 'ubranie'
  const karta = x => { const [id, n, slot, cena, od] = x, w = slot === 'ubranie', got = ma(id), on = w ? worn.includes(id) : p[slot] === id, v = rozbij(id), brak = !got && v && najpierw(id) && !ma(baza(id)), lock = !got && (brak || !cena || lv.l < od), tam = got && !w && !on ? gdzie(db, id) : null
    return <button key={id} disabled={lock} aria-pressed={on} className={v?.rz ? 'rz' : ''} onClick={() => pick(x)}>{w ? <Kotek m={2} w={96} on={[id]} still /> : <Mini id={id} slot={slot} />}<b>{n}</b>{v?.rz && <span className="rzt"><I.Sparkles size={14} /> Rzadkie</span>}{got ? <span>{on ? (w ? 'Zdejmij' : 'Schowaj') : w ? 'Załóż' : tam !== null ? `Przenieś z: ${tam ? sala(tam).n : 'Pokój główny'}` : 'Postaw'}</span> : lock ? <span className="cena"><I.Lock size={14} /> {brak ? 'Najpierw zwykła wersja' : cena ? `Poziom ${od}` : GIFT[id][1]}</span> : <span className="cena"><I.Coins size={15} /> {cena}</span>}</button> }
  return <div className="page room"><header className="head"><h1>{pet.name}</h1><Monety n={have} /></header>
    <div className="uklad"><div>
    {pokoje.length > 1 && <label className="fld saly">Pokój<select value={s} onChange={e => setSettings({ sala: e.target.value })}>{pokoje.map(k => <option key={k} value={k}>{k ? `${sala(k).n} (${k})` : 'Pokój główny'}</option>)}</select></label>}
    <section className={`pokoj ${sen ? 'sen' : ''}`}><Scena name={pet.name} p={p} s={s} pam={pam} sen={sen} noc={noc} /><p className="dymek" role="status">{says}</p><div className="srodek"><Zywy m={pet.m} w="100%" sleep={sen} onPet={() => setSen(false)} /></div></section>
    <div className="pasek"><div><span>Życie</span><Hearts /></div><div><span>Brzuszek</span><progress max="100" value={full} aria-label="Najedzenie" /></div><div><span>Poziom {lv.l}</span><progress max={lv.to - lv.from} value={lv.xp - lv.from} aria-label="Do następnego poziomu" /></div>
      <button className="btn primary" disabled={pet.down} onClick={() => go('gra')}><I.Gamepad2 size={18} /> Zagraj</button><button className="btn" disabled={pet.down} onClick={() => setSen(!sen)}>{sen ? <I.Sun size={18} /> : <I.Moon size={18} />} {sen ? 'Obudź' : 'Zgaś światło'}</button></div>
    <DrogaPasek name={pet.name} />
    <p className="hint">{r.left ? `Gry na dzisiaj: ${r.left}.` : 'Gry na dzisiaj zrobione.'} Każde 20 odpowiedzi dodaje jedną. Nowe pytanie i powtórka na czas dają 2 monety, powtórka przed czasem 1, a za to samo pytanie płacimy raz dziennie. Dzień bez nauki przesypia, najwyżej 2 razy w tygodniu, i wtedy seria trwa.</p>
    </div><div>
    <div className="seg zak" role="tablist" aria-label="Sklep">{TABS.map(([k, l, Ic]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><Ic size={18} /> {l}</button>)}</div>
    {tab === 'pamiatki' ? <Pamiatki s={s} /> : <div className="sklep">{tab === 'jedzenie' ? FOOD.map(f => <button key={f[0]} disabled={pet.down} onClick={() => feed(f)}><svg className="mini" viewBox="-4 -3 48 42"><Jedzenie id={f[0]} /></svg><b>{f[1]}</b><span className="cena"><I.Coins size={15} /> {f[2]}</span></button>)
      : tab === 'dzis' ? oferta.map(id => karta(wersja(id)))
      : [...kupione.filter(x => (x[2] === 'ubranie') === ub), ...(ub ? CLOTHES.filter(c => db.szafa?.includes(c[0])).map(c => [c[0], c[1], 'ubranie', 0, 1]) : []), ...SHOP.filter(x => (x[2] === 'ubranie') === ub)].map(karta)}</div>}
    {tab === 'dzis' && <p className="hint">Jutro będą inne rzeczy. Każda wraca po {WRACA} dniach, więc spokojnie możesz uzbierać. Co trzeci dzień trafia się coś rzadkiego.</p>}
    {tab === 'meble' && pokoje.length > 1 && <p className="hint">Każdy przedmiot z notatek ma własny pokój. Jedna rzecz stoi w jednym pokoju naraz.</p>}
    {ub && <p className="hint">Kokardkę, okulary, togę i stroje za stopnie zdobywasz za naukę. <button className="inline" onClick={() => go('odznaki')}>Zobacz szafę</button></p>}</div></div></div>
}
