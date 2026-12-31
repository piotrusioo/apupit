import React, { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { restoreTrash, useStore } from './store.js'
import { Dialog } from './ui.jsx'
export function Kosz() {
  const { notes, db } = useStore(), [on, setOn] = useState(false), [l, setL] = useState(null), load = () => window.api.trashList().then(setL, () => setL([]))
  useEffect(() => { on && load() }, [on])
  // cofnięte od razu po usunięciu albo przywrócone z drugiego urządzenia nie są już w koszu
  const live = new Set([...notes, ...db.books].map(x => x.id)), list = (l || []).filter(x => !live.has(x.id.replace(/^(ksiazka-|notatki:|ksiazki:)/, '')))
  return <><button className="link kosz" onClick={() => setOn(true)}><Trash2 size={16} /> Kosz</button>{on && <Dialog title="Kosz" onClose={() => setOn(false)}>{!l ? <span className="spin" /> : list.length ? <><p>Usunięte notatki i książki zostają tutaj, na tym urządzeniu.</p><ul className="plain">{list.map(x => <li key={x.id}><span><b>{x.title || 'Bez tytułu'}</b><br /><small>{[x.kind === 'ksiazka' ? 'Książka' : x.subject || 'Notatka', x.at && `usunięto ${new Date(x.at).toLocaleDateString('pl-PL')}`].filter(Boolean).join(', ')}</small></span><button className="btn small" onClick={async () => { await restoreTrash(x); load() }}>Przywróć</button></li>)}</ul></> : <p>Kosz jest pusty. Trafi tu każda usunięta notatka i książka.</p>}</Dialog>}</>
}
