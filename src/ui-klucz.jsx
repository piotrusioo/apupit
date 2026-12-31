import React, { useEffect, useState } from 'react'
import { ExternalLink, KeyRound } from 'lucide-react'
import { AI, aiKto } from './lib/ai.js'
import { setSettings, toast, useStore } from './store.js'
const Link = ({ u, children }) => <button type="button" className="btn small" onClick={() => window.api.external(u)}><ExternalLink size={15} /> {children}</button>
const JAK = {
  gemini: { u: 'https://aistudio.google.com/apikey', b: 'Otwórz Google AI Studio', kroki: ['Kliknij przycisk niżej i zaloguj się swoim kontem Google. Potrzebne jest 18 lat.', 'Zaakceptuj regulamin, jeśli Google o niego poprosi. Pierwszy klucz może się utworzyć sam.', 'Jeśli klucza nie ma, na stronie „API Keys” kliknij „Create API key”.', 'Skopiuj klucz, wklej go tutaj i kliknij „Zapisz klucz”.', 'Kliknij „Sprawdź”. Nowy klucz działa czasem dopiero po minucie.'], uwaga: 'Model Flash ma darmowy limit, Carbon wymaga włączonych płatności w Google. Google podaje, że w Unii nie używa treści z API do ulepszania swoich produktów. W notatkach dla AI i tak nie zostawiaj danych prawdziwych osób.' },
  anthropic: { u: 'https://platform.claude.com/settings/keys', b: 'Otwórz konsolę Claude', kroki: ['Kliknij przycisk niżej i zaloguj się albo załóż konto w konsoli Claude. To osobne konto niż zwykły czat.', 'Doładuj konto w zakładce „Billing”.', 'Utwórz klucz na stronie „API keys” i od razu go skopiuj.', 'Wklej go tutaj i kliknij „Zapisz klucz”.', 'Kliknij „Sprawdź”.'], uwaga: 'Koszt każdego użycia idzie na Twoje konto Anthropic.' },
}
export default function KluczAI() {
  const s = useStore().db.settings, { kto, model } = aiKto(s), J = JAK[kto], [has, setHas] = useState({}), [k, setK] = useState(''), [stan, setStan] = useState(null)
  useEffect(() => { for (const x in AI) window.api.hasKey(x).then(v => setHas(h => ({ ...h, [x]: v }))) }, [])
  const zmien = x => { setSettings({ aiKto: x }); setK(''); setStan(null) }
  const zapisz = async v => { try { const r = await window.api.setKey({ kto, k: v }); setHas(h => ({ ...h, [kto]: r })); setK(''); setStan(null); if (v) setSettings({ aiKto: kto }); toast(v ? 'Klucz zapisany i zaszyfrowany na tym komputerze' : 'Klucz usunięty') } catch (e) { toast(e.message) } }
  const sprawdz = async () => { setStan({ t: 'Sprawdzam…' }); const r = await window.api.ai({ kto, model, prompt: 'Odpowiedz jednym słowem: działa' }); setStan(r.error ? { e: 1, t: r.error } : { t: `${AI[kto].nazwa} działa. Możesz korzystać z przycisków „z AI”.` }) }
  return <section className="panel pc"><h2>Gemini albo Claude na własnym kluczu</h2><p>Opcjonalne. Bez klucza wszystko działa jak dotąd, a do AI możesz użyć zwykłego czatu. Z kluczem program poprawia notatki, pisze eseje i układa quizy jednym kliknięciem.</p>
    <div className="seg" role="radiogroup" aria-label="Które AI">{Object.entries(AI).map(([x, a]) => <button key={x} role="radio" aria-checked={kto === x} onClick={() => zmien(x)}>{a.nazwa}{has[x] && <KeyRound size={15} />}</button>)}</div>
    {has[kto] ? <><div className="row"><span className="ok"><KeyRound size={17} /> Klucz {AI[kto].nazwa} jest zapisany</span><button className="btn small" disabled={stan?.t === 'Sprawdzam…'} onClick={sprawdz}>Sprawdź</button><button className="btn small" onClick={() => zapisz('')}>Usuń klucz</button></div>{stan && <p className={stan.e ? 'err' : 'hint'} role="status">{stan.t}</p>}</>
      : <><ol className="kroki">{J.kroki.map(x => <li key={x}>{x}</li>)}</ol><Link u={J.u}>{J.b}</Link><form className="row" onSubmit={e => { e.preventDefault(); k.trim() && zapisz(k) }}><input type="password" value={k} autoComplete="off" placeholder="Wklej klucz" aria-label={`Klucz API ${AI[kto].nazwa}`} onChange={e => setK(e.target.value)} /><button className="btn primary" disabled={!k.trim()}>Zapisz klucz</button></form></>}
    <label className="fld">Model<select value={model} onChange={e => setSettings(kto === 'gemini' ? { modelGemini: e.target.value } : { model: e.target.value })}>{AI[kto].modele.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
    <p className="hint">{J.uwaga} Klucz jest jak hasło: nikomu go nie wysyłaj. Zostaje zaszyfrowany na tym komputerze i nie trafia do kopii ani na telefon.</p></section>
}
