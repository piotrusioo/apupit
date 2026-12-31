import React, { useState } from 'react'
import { Heart } from 'lucide-react'
import { setDb, useStore } from './store.js'
import { Dialog } from './ui.jsx'
import { Kotek, PETS } from './cat.jsx'
import { meow } from './ui-gra.jsx'
import { petLife, petMood } from './lib/plan.js'
import { iso, plural, streak } from './lib/learn.js'

export function usePet() { const { db } = useStore(), p = petLife(db.pet, db.days, db.focus), s = streak(db.days); return { ...p, sen: p.sen || (!p.down && s.sen && !db.focus?.[iso(new Date())]), name: db.pet?.name || 'Zwierzak', m: petMood(p, s.now) } }
export function Hearts() {
  const p = usePet()
  return <span className="hearts" role="img" aria-label={`Życie: ${p.hearts} z 5`} title={p.down ? `Jeszcze ${p.need} ${plural(p.need, 'odpowiedź', 'odpowiedzi', 'odpowiedzi')} i wstaje` : `Życie: ${p.hearts} z 5. 2 dni bez nauki w tygodniu zwierzak przesypia, kolejny zabiera serce.`}>{[1, 2, 3, 4, 5].map(i => <Heart key={i} size={17} className={i <= p.hearts ? 'on' : ''} />)}</span>
}
export function PetPicker({ onClose }) {
  const { db } = useStore(), [k, setK] = useState(db.pet?.kind || ''), [name, setName] = useState(db.pet?.name || '')
  const pick = x => { if (!name.trim() || Object.values(PETS).some(p => p[1] === name)) setName(PETS[x][1]); setK(x); meow(x) }
  const save = e => { e.preventDefault(); if (!k) return; setDb(d => ({ pet: { since: iso(new Date()), ...d.pet, kind: k, name: name.trim() || PETS[k][1] } })); onClose() }
  return <Dialog wide firm={!db.pet} title={db.pet ? 'Zmień zwierzaka' : 'Wybierz swojego zwierzaka'} onClose={onClose}><form className="form" onSubmit={save}><p>Żyje z Twojej nauki. Dwa dni przerwy w tygodniu przesypia, a każdy kolejny zabiera mu serce. 10 odpowiedzi jedno oddaje.</p>
    <div className="pets" role="radiogroup" aria-label="Zwierzak">{Object.entries(PETS).map(([id, [n, , d]]) => <button type="button" role="radio" key={id} aria-checked={k === id} onClick={() => pick(id)}><Kotek kind={id} m={1} w={132} on={[]} /><b>{n}</b><span>{d}</span></button>)}</div>
    <div className="row"><label className="fld">Imię<input value={name} maxLength={18} onChange={e => setName(e.target.value)} placeholder="Najpierw wybierz zwierzaka" /></label><button className="btn primary" disabled={!k}>{db.pet ? 'Zapisz' : 'Biorę!'}</button></div></form></Dialog>
}
