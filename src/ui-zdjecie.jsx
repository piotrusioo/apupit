import React, { useState } from 'react'
import * as I from 'lucide-react'
import { addNote, go, guessSubject, toast } from './store.js'
import { Dialog } from './ui.jsx'
import { AiBox, View } from './views/Improve.jsx'
import { readImproved } from './lib/ai.js'
import { plain } from './lib/inline.js'
import { plural } from './lib/learn.js'
import { MAX, niepewne, zdjeciePrompt, zmniejsz } from './lib/zdjecie.js'

export function ZeZdjecia({ onClose }) {
  const [zd, setZd] = useState([]), [doc, setDoc] = useState(null), [busy, setBusy] = useState(false)
  const wybierz = async aparat => {
    const f = await window.api.pick({ name: 'Zdjęcia notatek', ext: ['jpg', 'jpeg', 'png', 'webp'], multi: true, obraz: true, aparat }); if (!f.length) return
    setBusy(true); const nowe = []; for (const x of f.slice(0, MAX - zd.length)) try { nowe.push(await zmniejsz(x)) } catch (e) { toast(e.message) }
    setBusy(false); setZd(z => [...z, ...nowe]); if (f.length > MAX - zd.length) toast(`Naraz można wczytać ${MAX} zdjęć. Resztę zrób w następnej notatce.`)
  }
  const ile = doc ? niepewne(plain(doc) + JSON.stringify(doc.content.filter(n => n.type === 'mapa').map(n => n.attrs.text))) : 0
  const zapisz = () => { const h = doc.content.find(n => n.type === 'heading'), t = (h ? plain(h) : '').trim() || 'Notatka ze zdjęcia', n = addNote({ title: t, src: t, doc, subject: guessSubject(t) || guessSubject(doc.content.slice(0, 5).map(plain).join(' ')) }); onClose(); go('notatka', { id: n.id }); toast(ile ? `Notatka zapisana. Miejsca do sprawdzenia mają znak [?]: ${ile}.` : 'Notatka zapisana.') }
  return <Dialog wide firm title="Notatka ze zdjęcia" onClose={onClose}>{doc ? <><p>{ile ? `W ${ile} ${plural(ile, 'miejscu', 'miejscach', 'miejscach')} pismo było niewyraźne, szukaj znaku [?].` : 'Porównaj z zeszytem, zwłaszcza numery artykułów i daty.'} Poprawisz je po zapisaniu.</p><div className="zdj-p"><div>{zd.map((s, i) => <img key={i} src={s} alt={`Strona ${i + 1}`} />)}</div><div><View doc={doc} /></div></div><div className="row end"><button className="btn" onClick={() => setDoc(null)}>Jeszcze raz</button><button className="btn primary" onClick={zapisz}><I.Check size={18} /> Zapisz notatkę</button></div></>
    : <><p>Zrób zdjęcie strony zeszytu z góry, przy dobrym świetle. Wyraźne pismo wychodzi dobrze, bardzo niewyraźnego nikt nie odczyta.</p>
      {zd.length > 0 && <div className="zdj">{zd.map((s, i) => <figure key={i}><img src={s} alt={`Strona ${i + 1}`} /><button className="ghost" title="Usuń zdjęcie" onClick={() => setZd(zd.filter((_, k) => k !== i))}><I.X size={16} /></button></figure>)}</div>}
      <div className="row">{window.api.phone && <button className={`btn ${zd.length ? '' : 'primary'}`} disabled={busy || zd.length >= MAX} onClick={() => wybierz(true)}><I.Camera size={18} /> {zd.length ? 'Następna strona' : 'Zrób zdjęcie'}</button>}<button className={`btn ${zd.length || window.api.phone ? '' : 'primary'}`} disabled={busy || zd.length >= MAX} onClick={() => wybierz(false)}><I.Images size={18} /> {busy ? 'Wczytuję…' : window.api.phone ? 'Wybierz z galerii' : zd.length ? 'Dodaj następne' : 'Wybierz zdjęcia'}</button></div>
      {zd.length > 0 && <div style={{ marginTop: 18 }}><AiBox label="Przepisz na notatkę" images={zd} prompt={() => zdjeciePrompt(zd.length)} onText={t => setDoc(readImproved(t, []))} /></div>}</>}</Dialog>
}
