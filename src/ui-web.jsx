import React, { useState } from 'react'
import * as I from 'lucide-react'
import { toast as say } from './store.js'
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const app = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches
export async function initWeb() {
  if (!window.api.web || !navigator.serviceWorker) return
  const had = !!navigator.serviceWorker.controller; let asked = false
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload() })
  try {
    const reg = await navigator.serviceWorker.register('./sw.js')
    const offer = () => reg.waiting && had && say('Jest nowa wersja apupitu.', { label: 'Włącz', run: () => { asked = true; document.dispatchEvent(new Event('apupit-zapisz')); setTimeout(() => reg.waiting?.postMessage('nowa'), 400) } })
    offer(); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => w.state === 'installed' && offer()) })
    let at = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - at > 36e5) { at = Date.now(); reg.update().catch(() => {}) } })
  } catch (e) { console.warn('offline', e) }
}
// Safari i ikona na ekranie mają osobną pamięć, więc zaczynać trzeba od ikony, inaczej notatki zostałyby w Safari
export const needInstall = () => !!window.api.web && ios && !app()
export function Install({ onTry }) {
  const [link, setLink] = useState('')
  const copy = async () => { try { await navigator.clipboard.writeText(location.href); setLink('Skopiowano') } catch { setLink(location.href) } }
  return <div className="inst"><img src="ikona-180.png" alt="" width="96" height="96" /><h1>Dodaj apupit do ekranu początkowego</h1>
    <ol><li><I.Share size={22} /><span>Stuknij „Udostępnij” w Safari. Jeśli go nie widać, jest pod trzema kropkami.</span></li><li><I.SquarePlus size={22} /><span>Wybierz „Do ekranu początkowego”, a potem „Dodaj”.</span></li><li><I.Smartphone size={22} /><span>Otwórz apupit nową ikoną. Od teraz działa też bez internetu.</span></li></ol>
    <p>Notatki rób dopiero w aplikacji z ikony. To, co powstanie w Safari, do niej nie przejdzie.</p>
    <button className="btn" onClick={copy}>{link || 'Kopiuj link'}</button><button className="link" onClick={onTry}>Tylko się rozejrzę</button></div>
}
