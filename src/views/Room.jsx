import React, { useEffect, useState } from 'react'
import * as I from 'lucide-react'
import { go, setDb, setSettings, toast, useStore } from '../store.js'
import { Kotek, Zywy, moodText, react } from '../cat.jsx'
import { Hearts, usePet } from '../ui-pet.jsx'
import { Jedzenie, Mini, Scena } from '../ui-pokoj.jsx'
import { DrogaPasek } from '../ui-droga.jsx'
import { FOOD, GIFT, SHOP, belly, level, owned, rounds, wallet, wear as put } from '../lib/pokoj.js'
import { plural } from '../lib/learn.js'
import { CLOTHES } from '../lib/plan.js'
import { uid } from '../lib/inline.js'
export const Monety = ({ n }) => <span className="monety" title="Monety za dobre odpowiedzi"><I.Coins size={18} /> <b>{n}</b><span className="vh"> monet</span></span>
const TABS = [['jedzenie', 'Jedzenie', I.Apple], ['meble', 'Pokój', I.Sofa], ['ubranie', 'Ubrania', I.Shirt]]
export default function Room() {
  const { db } = useStore(), pet = usePet(), have = wallet(db), lv = level(db), mine = owned(db), full = belly(db), r = rounds(db), [sen, setSen] = useState(pet.sen), [tab, setTab] = useState('jedzenie'), h = new Date().getHours(), noc = h >= 19 || h < 6
  const [, tick] = useState(0); useEffect(() => { const t = setInterval(() => tick(x => x + 1), 60000); return () => clearInterval(t) }, [])
  const buy = (co, cena) => { if (have < cena) { toast(`Brakuje ${cena - have} ${plural(cena - have, 'monety', 'monet', 'monet')}. Dobra odpowiedź w quizie to 2.`, { label: 'Zrób quiz', run: () => go('quiz') }); return false } setDb(d => ({ zakupy: [...(d.zakupy || []), { id: uid(), co, cena, at: Date.now() }] })); return true }
  const feed = ([id, n, cena]) => { if (pet.down) return toast(`${pet.name} musi najpierw odzyskać siły. Zrób kilka pytań.`); if (full >= 95) return toast(`${pet.name} jest najedzony.`); if (buy(id, cena)) { setSen(false); setTimeout(() => react('je', <Jedzenie id={id} />), 60) } }
  const worn = db.settings.ubrania || [], wear = id => setSettings({ ubrania: put(worn, id) })
  const place = (id, slot) => setDb(d => ({ pokoj: { ...d.pokoj, [slot]: d.pokoj?.[slot] === id ? null : id } }))
  const pick = ([id, , slot, cena, od]) => { if (mine.has(id) || db.szafa?.includes(id)) return slot === 'ubranie' ? wear(id) : place(id, slot); if (lv.l < od || !cena) return; if (buy(id, cena)) { slot === 'ubranie' ? wear(id) : place(id, slot); react('tak') } }
  const says = pet.down ? moodText(-1, pet.name) : sen ? (pet.sen ? 'Cii, śpi. Seria jest bezpieczna.' : 'Cii, śpi.') : full < 25 ? 'Zjadłby coś.' : pet.m === 0 ? moodText(0, pet.name) : r.left ? 'Chce się pobawić.' : moodText(pet.m, pet.name)
  return <div className="page room"><header className="head"><h1>{pet.name}</h1><Monety n={have} /></header>
    <div className="uklad"><div>
    <section className={`pokoj ${sen ? 'sen' : ''}`}><Scena name={pet.name} p={db.pokoj || {}} sen={sen} noc={noc} /><p className="dymek" role="status">{says}</p><div className="srodek"><Zywy m={pet.m} w="100%" sleep={sen} onPet={() => setSen(false)} /></div></section>
    <div className="pasek"><div><span>Życie</span><Hearts /></div><div><span>Brzuszek</span><progress max="100" value={full} aria-label="Najedzenie" /></div><div><span>Poziom {lv.l}</span><progress max={lv.to - lv.from} value={lv.xp - lv.from} aria-label="Do następnego poziomu" /></div>
      <button className="btn primary" disabled={pet.down} onClick={() => go('gra')}><I.Gamepad2 size={18} /> Zagraj</button><button className="btn" disabled={pet.down} onClick={() => setSen(!sen)}>{sen ? <I.Sun size={18} /> : <I.Moon size={18} />} {sen ? 'Obudź' : 'Zgaś światło'}</button></div>
    <DrogaPasek name={pet.name} />
    <p className="hint">{r.left ? `Gry na dzisiaj: ${r.left}.` : 'Gry na dzisiaj zrobione.'} Każde 20 odpowiedzi dodaje jedną. Dzień bez nauki przesypia, najwyżej 2 razy w tygodniu, i wtedy seria trwa. Życie rośnie tylko od nauki, jedzenie poprawia humor.</p>
    </div><div>
    <div className="seg" role="tablist" aria-label="Sklep">{TABS.map(([k, l, Ic]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><Ic size={18} /> {l}</button>)}</div>
    <div className="sklep">{tab === 'jedzenie' ? FOOD.map(f => <button key={f[0]} disabled={pet.down} onClick={() => feed(f)}><svg className="mini" viewBox="-4 -3 48 42"><Jedzenie id={f[0]} /></svg><b>{f[1]}</b><span className="cena"><I.Coins size={15} /> {f[2]}</span></button>)
      : [...(tab === 'ubranie' ? CLOTHES.filter(c => db.szafa?.includes(c[0])).map(c => [c[0], c[1], 'ubranie', 0, 1]) : []), ...SHOP.filter(s => (s[2] === 'ubranie') === (tab === 'ubranie'))].map(s => { const [id, n, slot, cena, od] = s, got = mine.has(id) || !!db.szafa?.includes(id), on = slot === 'ubranie' ? worn.includes(id) : db.pokoj?.[slot] === id, lock = !got && (!cena || lv.l < od); return <button key={id} disabled={lock} aria-pressed={on} onClick={() => pick(s)}>{slot === 'ubranie' ? <Kotek m={2} w={96} on={[id]} still /> : <Mini id={id} slot={slot} />}<b>{n}</b>{got ? <span>{on ? (slot === 'ubranie' ? 'Zdejmij' : 'Schowaj') : slot === 'ubranie' ? 'Załóż' : 'Postaw'}</span> : lock ? <span className="cena"><I.Lock size={14} /> {cena ? `Poziom ${od}` : GIFT[id][1]}</span> : <span className="cena"><I.Coins size={15} /> {cena}</span>}</button> })}</div>
    {tab === 'ubranie' && <p className="hint">Kokardkę, okulary, togę i stroje za stopnie zdobywasz za naukę. <button className="inline" onClick={() => go('odznaki')}>Zobacz szafę</button></p>}</div></div></div>
}
