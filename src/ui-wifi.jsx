import React, { useEffect, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { encode } from 'uqr'
import { Dialog } from './ui.jsx'
import { toast } from './store.js'
import { cleanCode, qrText, readQr } from './lib/sync.js'
import { pairWith, syncNow, unpair, useWifi, wifiNew, wifiOn } from './lib/wifi.js'
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'przed chwilą' : m < 60 ? `${m} min temu` : new Date(t).toLocaleString('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) }
const pretty = c => c.replace(/(.{4})(?=.)/g, '$1-')
function Tick() { const [, f] = useState(0); useEffect(() => { const t = setInterval(() => f(x => x + 1), 20000); return () => clearInterval(t) }, []); return null }

function Qr({ text }) {
  const { data, size } = encode(text, { ecc: 'M', border: 3 })
  return <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Kod do zeskanowania telefonem" shapeRendering="crispEdges"><rect width={size} height={size} fill="#fff" /><path fill="#0b1020" d={data.flatMap((r, y) => r.map((v, x) => (v ? `M${x} ${y}h1v1h-1z` : ''))).join('')} /></svg>
}
function Pc() {
  const w = useWifi(), run = f => f.catch(e => toast(e.message))
  if (!w.on) return <><p>Włącz i zeskanuj kod telefonem. Potem notatki, quizy, zwierzak i postępy będą się wyrównywać same, gdy apupit jest otwarty na obu urządzeniach w tej samej sieci.</p><div className="row"><button className="btn primary" onClick={() => run(wifiOn(true))}><I.Wifi size={17} /> Połącz z telefonem</button></div><p className="hint">Windows zapyta o dostęp do sieci. Zaznacz sieć prywatną i zezwól. Dane nie wychodzą do internetu i są zaszyfrowane.</p></>
  return <><Tick />{w.error ? <p className="upd-s blad" role="alert"><I.TriangleAlert size={18} /> {w.error}</p> : <div className="para-qr"><Qr text={qrText(w)} /><div><ol><li>Podłącz telefon do tego samego Wi-Fi.</li><li>W apupicie na telefonie otwórz Więcej, Ustawienia, „Telefon i komputer”.</li><li>Kliknij „Zeskanuj kod z komputera”.</li></ol>{w.seen ? <p className="ok" role="status"><I.CircleCheck size={18} /> Telefon połączony, {ago(w.seen)}</p> : <p className="hint" role="status">Czekam na telefon.</p>}<details><summary>Aparat nie działa?</summary><p>Wpisz w telefonie:</p><p>Adres: <b className="kod">{w.hosts[0]}</b>{w.port !== 47615 && <> Port: <b className="kod">{w.port}</b></>}<br />Kod: <b className="kod">{pretty(w.code)}</b></p></details></div></div>}
    <div className="row"><button className="btn" onClick={() => run(wifiOn(false))}>Wyłącz</button><button className="btn" onClick={() => run(wifiNew().then(() => toast('Jest nowy kod. Telefon trzeba połączyć jeszcze raz.')))}>Zmień kod</button></div><p className="hint">Kto zna kod i jest w Twojej sieci, może odczytać notatki. Nie pokazuj go obcym.</p></>
}
// Aparat czyta kod w samej aplikacji, zdjęcia nigdzie nie idą
function Scan({ onCode, onManual, onClose }) {
  const v = useRef(), cb = useRef(onCode); cb.current = onCode; const [err, setErr] = useState('')
  useEffect(() => {
    let stop = false, stream, t
    ;(async () => {
      try {
        const { default: jsQR } = await import('jsqr'); stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
        if (stop) return stream.getTracks().forEach(x => x.stop())
        v.current.srcObject = stream; await v.current.play(); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })
        const look = () => { if (stop) return; const e = v.current, k = Math.min(1, 800 / e.videoWidth); if (e.videoWidth) { c.width = e.videoWidth * k; c.height = e.videoHeight * k; g.drawImage(e, 0, 0, c.width, c.height); const r = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height), q = r && readQr(r.data); if (q) return cb.current(q); if (r) setErr('To inny kod. Pokaż ten z apupitu na komputerze.') } t = setTimeout(look, 160) }
        look()
      } catch (e) { if (!stop) setErr(e.name === 'NotAllowedError' ? 'Bez zgody na aparat nie zeskanuję kodu. Możesz wpisać go ręcznie.' : 'Aparat nie działa. Wpisz kod ręcznie.') }
    })()
    return () => { stop = true; clearTimeout(t); stream?.getTracks().forEach(x => x.stop()) }
  }, [])
  return <Dialog title="Zeskanuj kod z komputera" onClose={onClose}><video ref={v} className="skan" muted playsInline />{err ? <p role="alert">{err}</p> : <p className="hint">Kod jest na komputerze: Więcej, Ustawienia, „Telefon i komputer”.</p>}<div className="row end"><button className="btn" onClick={onManual}>Wpisz ręcznie</button></div></Dialog>
}
function Phone() {
  const w = useWifi(), [mode, setMode] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [f, setF] = useState({ ip: '', port: '', code: '' })
  const join = async q => { setMode(''); setBusy(true); setErr(''); try { await pairWith(q); toast('Połączono z komputerem') } catch (e) { setErr(e.message === 'brak' ? 'Nie widzę komputera. Sprawdź, czy oba urządzenia są w tym samym Wi-Fi, a Windows zezwolił apupitowi na dostęp do sieci. Na uczelni takie połączenia bywają zablokowane.' : e.message) } finally { setBusy(false) } }
  if (w.pair) return <><Tick /><p role="status" className={w.state === 'ok' ? 'ok' : ''}>{w.state === 'ok' ? <><I.CircleCheck size={18} /> Zgodne z komputerem, {ago(w.at)}</> : w.state === 'lacze' ? 'Łączę z komputerem…' : w.state === 'brak' ? 'Komputera nie ma w tej sieci albo apupit jest na nim zamknięty. Możesz się uczyć, wyrównam wszystko przy następnym połączeniu.' : w.error}</p><div className="row"><button className="btn primary" onClick={() => syncNow(true)}><I.RefreshCw size={17} /> Połącz teraz</button><button className="btn" onClick={unpair}>Rozłącz</button></div></>
  return <><p>Zeskanuj kod z apupitu na komputerze. Potem notatki, quizy, zwierzak i postępy będą się wyrównywać same, gdy oba urządzenia są w tym samym Wi-Fi.</p>{err && <p role="alert" className="upd-s blad"><I.TriangleAlert size={18} /> {err}</p>}<div className="row"><button className="btn primary" disabled={busy} onClick={() => setMode('skan')}><I.ScanLine size={17} /> {busy ? 'Łączę…' : 'Zeskanuj kod z komputera'}</button><button className="btn" disabled={busy} onClick={() => setMode('kod')}>Wpisz ręcznie</button></div>
    {mode === 'skan' && <Scan onCode={join} onManual={() => setMode('kod')} onClose={() => setMode('')} />}
    {mode === 'kod' && <Dialog title="Wpisz dane z komputera" onClose={() => setMode('')}><form className="form" onSubmit={e => { e.preventDefault(); const code = cleanCode(f.code); if (code.length !== 16) return toast('Kod ma 16 znaków.'); join({ code, hosts: [f.ip.trim()], port: +f.port || 47615 }) }}><label className="fld">Adres<input required value={f.ip} placeholder="np. 192.168.1.5" autoCapitalize="off" autoCorrect="off" onChange={e => setF({ ...f, ip: e.target.value })} /></label><label className="fld">Kod<input required value={f.code} autoCapitalize="characters" autoCorrect="off" onChange={e => setF({ ...f, code: e.target.value })} /></label><label className="fld">Port, jeśli komputer go pokazuje<input value={f.port} inputMode="numeric" onChange={e => setF({ ...f, port: e.target.value })} /></label><div className="row end"><button className="btn primary">Połącz</button></div></form></Dialog>}</>
}
const Web = () => <p>W wersji z przeglądarki dane przenosisz plikiem: „Wyślij dane” i „Wczytaj i połącz” są tuż niżej. Połączone notatki i postępy nie giną po żadnej stronie.</p>
export const Wifi = () => (window.api.web ? <Web /> : window.api.phone ? <Phone /> : <Pc />)
