import React, { useEffect, useRef, useState } from 'react'
import { levelName, nextGoal, noteLevel, plural, seenPct, streak, iso } from './lib/learn.js'
import { subjColor, suggestName, useStore } from './store.js'
import { X, Flame, Moon, Target, WandSparkles } from 'lucide-react'
export const Plate = ({ as: As = 'div', className = '', color, children, ...p }) => <As className={`plate ${className}`} style={color ? { '--enamel': color } : undefined} {...p}><i className="screw a" /><i className="screw b" /><i className="screw c" /><i className="screw d" />{children}</As>
export const Tag = ({ s }) => (s ? <span className="tag" style={{ '--enamel': subjColor(s) }}>{s}</span> : null)
export const Level = ({ p, big }) => <span className={`level ${big ? 'big' : ''} ${p >= 90 ? 'max' : ''}`} title={`Poziom nauki: ${p}%`}><span className="level-bar" role="progressbar" aria-valuenow={p} aria-valuemin="0" aria-valuemax="100" aria-label="Poziom nauki"><i style={{ width: `${p}%` }} /></span><b>{p}%</b><span>{levelName(p)}</span></span>
export function Dialog({ title, onClose, children, wide, firm }) {
  const r = useRef()
  useEffect(() => { const d = r.current; d.showModal(); return () => d.close() }, [])
  return <dialog ref={r} className={wide ? 'wide' : ''} onCancel={e => { e.preventDefault(); onClose() }} onMouseDown={e => !firm && e.target === r.current && onClose()}><div className="dlg"><header><h2>{title}</h2><button className="ghost" onClick={onClose} title="Zamknij"><X size={18} /></button></header>{children}</div></dialog>
}
// Biurko studenta: tabliczka, notatka z zakreślaczem i lista kontrolna
export const Desk = ({ w = 260 }) => <svg width={w} viewBox="0 0 260 170" aria-hidden="true" className="desk"><rect x="6" y="146" width="248" height="10" rx="3" fill="#a9b7c9" /><g transform="rotate(-7 90 90)"><rect x="38" y="26" width="96" height="122" rx="5" fill="#fff" stroke="#c3cfde" /><rect x="50" y="40" width="58" height="8" rx="2" fill="#15408f" /><rect x="50" y="58" width="72" height="9" rx="2" fill="#ffe45c" /><path d="M50 78h70M50 90h62M50 102h72" stroke="#b7c4d6" strokeWidth="4" strokeLinecap="round" /><rect x="50" y="114" width="40" height="9" rx="2" fill="#ffc2d0" /></g><g transform="rotate(5 180 95)"><rect x="140" y="44" width="84" height="104" rx="5" fill="#fff" stroke="#c3cfde" />{[0, 1, 2, 3].map(i => <g key={i} transform={`translate(152 ${60 + i * 21})`}><rect width="13" height="13" rx="3" fill={i < 3 ? '#007f68' : '#fff'} stroke="#007f68" strokeWidth="1.5" />{i < 3 && <path d="M3 7l3 3 5-6" stroke="#fff" strokeWidth="2" fill="none" />}<path d={`M22 7h${[36, 28, 38, 24][i]}`} stroke="#b7c4d6" strokeWidth="4" strokeLinecap="round" /></g>)}</g><g transform="translate(108 92)"><rect width="52" height="58" rx="9" fill="#15408f" /><rect x="4" y="4" width="44" height="50" rx="6" fill="none" stroke="#fff" strokeWidth="2" /><text x="26" y="41" textAnchor="middle" fontSize="34" fontWeight="800" fill="#fff" fontFamily="Sofia Sans Condensed">§</text></g></svg>

export function Rename({ what, value, suggest, onSave, onClose }) {
  const [t, setT] = useState(value), r = useRef()
  useEffect(() => { r.current.focus(); r.current.select() }, [])
  return <Dialog title={`Zmień nazwę ${what}`} onClose={onClose}><form className="form" onSubmit={e => { e.preventDefault(); onSave(t); onClose() }}><label className="fld">Nazwa<input ref={r} value={t} maxLength={90} onChange={e => setT(e.target.value)} /></label>{suggest && suggest !== t && <button type="button" className="btn small sug" onClick={() => setT(suggest)}><WandSparkles size={16} /> Propozycja: {suggest}</button>}<div className="row end"><button type="button" className="btn" onClick={onClose}>Anuluj</button><button className="btn primary">Zapisz nazwę</button></div></form></Dialog>
}
export const RenameNote = ({ note, onSave, onClose }) => <Rename what="notatki" value={note.title} suggest={suggestName(note)} onSave={onSave} onClose={onClose} />
const Meter = ({ l, p, k }) => <span className={`meter ${k}`}><span>{l}</span><span className="level-bar" role="progressbar" aria-label={l} aria-valuenow={p} aria-valuemin="0" aria-valuemax="100"><i style={{ width: `${p}%` }} /></span><b>{p}%</b></span>
// Umiesz: ile siedzi w głowie dzisiaj. Przerobione: ile pytań już padło
export function Know({ n, goal = true }) {
  const g = goal && nextGoal(n), p = noteLevel(n)
  return <span className="know"><Meter k="um" l="Umiesz" p={p} /><Meter k="pr" l="Przerobione" p={seenPct(n)} />{goal && <small><Target size={14} /> {!n.questions?.length ? 'Zrób pierwszy quiz, żeby ruszyć licznik' : g ? `Jeszcze ok. ${g.left} ${plural(g.left, 'dobra odpowiedź', 'dobre odpowiedzi', 'dobrych odpowiedzi')} do „${g.name}”` : 'Najwyższy poziom: na blachę'}</small>}</span>
}
export function Streak() {
  const { db } = useStore(), s = streak(db.days), n = db.days[iso(new Date())] || 0, goal = db.settings.goal || 20, left = goal - n
  return <div className="streak"><div className="row"><Flame size={30} className={n ? 'lit' : ''} aria-hidden="true" /><b className="n">{s.now}</b><span>{plural(s.now, 'dzień', 'dni', 'dni')} nauki z rzędu{s.best > s.now && <small>Twój rekord: {s.best}</small>}</span><span className="week">{s.week.map(x => <i key={x.d} className={x.n ? 'on' : x.sen ? 'sen' : ''} title={x.sen ? `${x.d}: zwierzak spał, seria trwa` : `${x.d}: ${x.n}`}>{x.sen ? <Moon size={14} aria-label="sen" /> : ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'][new Date(x.d + 'T12:00').getDay()]}</i>)}</span></div>
    <span className="level big goal"><span className="level-bar"><i style={{ width: `${Math.min(100, (100 * n) / goal)}%` }} /></span></span><small>{left > 0 ? `Dzisiaj ${n} z ${goal} odpowiedzi. ${n ? (left <= 5 ? 'Ostatnia prosta!' : `Jeszcze ${left} i cel zaliczony.`) : s.now ? (s.sen ? `Zwierzak przespał wczoraj i seria trwa. ${s.zostalo ? `Może przespać jeszcze ${s.zostalo} ${plural(s.zostalo, 'dzień', 'dni', 'dni')} w tym tygodniu.` : 'Dzisiaj już jej nie obroni, więc odpowiedz choć na jedno pytanie.'}` : s.zostalo ? 'Odpowiedz choć na jedno pytanie. Gdy zabraknie czasu, zwierzak prześpi ten dzień i seria zostanie.' : 'Odpowiedz choć na jedno pytanie, żeby nie stracić serii.') : 'Jedno pytanie wystarczy, żeby zacząć serię.'}` : `Cel na dziś zrobiony: ${n} z ${goal}. Reszta to bonus.`}</small></div>
}
