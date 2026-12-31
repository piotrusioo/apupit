import React, { useState } from 'react'
import { Send, Copy } from 'lucide-react'
import { toast, useStore } from './store.js'
const CO = { blad: ['Błąd', 'Co nie działa? Napisz, co było kliknięte i co się stało.'], pomysl: ['Pomysł', 'Czego brakuje w apupicie?'], zmiana: ['Zmiana', 'Co ma działać albo wyglądać inaczej?'] }
// Uwaga idzie przez zwykły czat. Dołączamy tylko wersję i rodzaj urządzenia, nigdy treść notatek
export function Uwaga() {
  const { version } = useStore(), [k, setK] = useState('blad'), [t, setT] = useState(''), tel = window.api.phone, gdzie = window.api.web ? 'iPhone lub przeglądarka' : tel ? 'Android' : 'Windows'
  const send = async e => {
    e.preventDefault(); const text = `Uwaga do apupitu, ${CO[k][0].toLowerCase()}:\n${t.trim()}\n\n(wersja ${version}, ${gdzie})`, ok = tel ? await window.api.shareText(text) : null
    if (ok === false) return
    if (ok === null) try { await navigator.clipboard.writeText(text) } catch { return toast('Nie udało się skopiować. Zaznacz tekst i skopiuj go ręcznie.') }
    setT(''); toast(ok ? 'Gotowe. Dzięki za uwagę!' : 'Skopiowano. Wklej to w Messengerze albo WhatsAppie.')
  }
  return <form className="form" onSubmit={send}><p>{tel ? 'Napisz, a potem wybierz, przez co wysłać: Messenger, WhatsApp, SMS.' : 'Napisz, skopiuj i wklej na czacie.'} Dołączy się tylko numer wersji i rodzaj urządzenia, bez notatek.</p><div className="seg" role="radiogroup" aria-label="Czego dotyczy uwaga">{Object.entries(CO).map(([v, [l]]) => <button key={v} type="button" role="radio" aria-checked={k === v} onClick={() => setK(v)}>{l}</button>)}</div>
    <textarea rows={4} value={t} onChange={e => setT(e.target.value)} placeholder={CO[k][1]} aria-label="Treść uwagi" /><button className="btn primary" disabled={!t.trim()}>{tel ? <><Send size={17} /> Wyślij uwagę</> : <><Copy size={17} /> Skopiuj uwagę</>}</button></form>
}
