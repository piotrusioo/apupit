import React, { useState } from 'react'
import * as I from 'lucide-react'
import { useStore, setSettings } from '../store.js'
import { Plate, Streak } from '../ui.jsx'
import { Kotek, Zywy, moodText } from '../cat.jsx'
import { Hearts, PetPicker, usePet } from '../ui-pet.jsx'
import { wear } from '../lib/pokoj.js'
import { stopien } from '../lib/droga.js'
import { BADGES, CLOTHES } from '../lib/plan.js'
import { noteLevel, streak } from '../lib/learn.js'
import { hm, weekFocus } from '../lib/focus.js'
export const stats = ({ db, notes }) => ({ stopien: stopien(db), answers: Object.values(db.days).reduce((a, b) => a + b, 0), best: streak(db.days).best, top: Math.max(0, ...notes.map(n => noteLevel(n))), exam: Math.max(0, ...db.exams.map(e => e.p)), cases: Object.keys(db.cases).length, focus: Object.values(db.focus).flatMap(Object.values).reduce((a, b) => a + b, 0) })
const IC = { start: I.Sprout, sto: I.Medal, tysiac: I.Trophy, s3: I.Flame, s7: I.CalendarCheck, s14: I.Rocket, s30: I.Crown, blacha: I.ShieldCheck, zdane: I.Stamp, piatka: I.GraduationCap, kazus: I.Gavel, skup: I.Hourglass }
export default function Awards() {
  const s = useStore(), { db } = s, x = stats(s), worn = db.settings.ubrania || [], now = streak(db.days).now, pet = usePet(), m = pet.m, [pick, setPick] = useState(false), next = [1, 3, 7, 14, 30].find(k => k > now), w = weekFocus(db.focus), max = Math.max(1, ...w.map(x => x[1])), sum = w.reduce((a, x) => a + x[1], 0)
  return <div className="page"><header className="head"><h1>Odznaki</h1></header>{pick && <PetPicker onClose={() => setPick(false)} />}<div className="two aw"><section className="panel catp"><Zywy m={m} w={210} onPet={null} /><div><h2>{moodText(m, pet.name)}</h2><Hearts /><p>{pet.down ? `Dzisiaj brakuje jeszcze: ${pet.need}.` : next ? `Lepszy humor od ${next} ${next === 1 ? 'dnia' : 'dni'} nauki z rzędu.` : 'To najwyższy poziom szczęścia.'}</p><Streak /><button className="btn small" onClick={() => setPick(true)}><I.PawPrint size={16} /> Zmień zwierzaka</button></div></section>
    <section className="panel"><h2>Skupienie, ostatnie 7 dni</h2>{w.length ? <><p>Razem <b>{hm(sum)}</b></p>{w.map(([k, v]) => <div className="frow" key={k}><span>{k}</span><i><u style={{ width: `${(100 * v) / max}%` }} /></i><b>{hm(v)}</b></div>)}</> : <p className="hint">Włącz „Skupienie” w menu. Czas policzy się osobno dla każdego przedmiotu.</p>}</section></div>
    <h2 className="mh">Szafa</h2><div className="szafa">{CLOTHES.map(([id, n, d, ok]) => { const got = ok(x), on = worn.includes(id); return <button key={id} disabled={!got} aria-pressed={on} onClick={() => setSettings({ ubrania: wear(worn, id) })}><Kotek m={2} w={84} on={[id]} still /><b>{n}</b><span>{got ? (on ? 'Zdejmij' : 'Załóż') : d}</span></button> })}</div>
    <h2 className="mh">Zdobyte: {Object.keys(db.badges).length} z {BADGES.length}</h2><div className="badges">{BADGES.map(([id, n, d]) => { const got = db.badges[id], Ic = IC[id]; return got ? <Plate key={id} className="badge"><Ic size={34} /><b>{n}</b><span>{d}</span><small>{new Date(got).toLocaleDateString('pl-PL')}</small></Plate> : <div key={id} className="badge off"><Ic size={34} /><b>{n}</b><span>{d}</span></div> })}</div></div>
}
