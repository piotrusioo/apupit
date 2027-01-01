// „Ucz mnie”: gotowa sesja bez wybierania. Najpierw to, co ucieka z pamięci, potem kawałek nowego tematu i pytania z niego
import { hold, isDue, qLevel } from './learn.js'
import { sections } from './plan.js'
import { cleanHead, toBlocks } from './structure.js'
import { plain, txt } from './inline.js'

const ILE = { 10: { pow: 10, pyt: 6 }, 25: { pow: 18, pyt: 12 }, 45: { pow: 32, pyt: 20 } }
const naglowek = n => { const b = toBlocks({ content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }, n] })[1]; return b?.t === 'h' && b.lvl <= 2 ? cleanHead(txt(b.inl)) : null }
// Treść jednego działu notatki. null, gdy działu nie ma już w tekście
export function dzial(doc, sec) {
  const l = doc?.content || [], h = l.map(naglowek), a = sec ? h.indexOf(sec) : 0; if (a < 0) return null
  let b = a + (sec ? 1 : 0); while (b < l.length && h[b] === null) b++
  const c = l.slice(a, b); return c.some(n => plain(n).trim() || /mapa|wykres|image/.test(n.type)) ? { type: 'doc', content: c } : null
}
const slowa = doc => (plain(doc).match(/[\p{L}\d]+/gu) || []).length
// pierwsze: notatki, z których najbliżej egzamin
export function plan(notes, { min = 25, now = Date.now(), pierwsze = [] } = {}) {
  const { pow, pyt } = ILE[min] || ILE[25], all = notes.flatMap(n => (n.questions || []).map(q => ({ nid: n.id, q })))
  const late = q => (now - q.last) / 864e5 / hold(q), due = all.filter(x => x.q.seen && isDue(x.q, now)).sort((a, b) => late(b.q) - late(a.q)), powtorki = due.slice(0, pow)
  const at = n => { const i = pierwsze.indexOf(n.id); return i < 0 ? 1e4 : i }, kol = [...notes].sort((a, b) => at(a) - at(b) || (b.updatedAt || 0) - (a.updatedAt || 0))
  const sec = kol.flatMap(n => sections(n, now).map(s => ({ n, s }))).filter(x => x.s.all >= 2)
  // zaczęty temat kończymy, zanim ruszy następny
  const zaczety = sec.find(x => x.s.seen && x.s.seen < x.s.all), nowy = sec.find(x => !x.s.seen), slaby = [...sec].sort((a, b) => a.s.p - b.s.p).find(x => x.s.p < 60)
  const w = zaczety || nowy || slaby; if (!w) return { powtorki, czeka: due.length, temat: null, min: Math.max(1, Math.round(powtorki.length * 0.4)) }
  const nazwa = w.s.sec === 'Bez działu' ? '' : w.s.sec, zajete = new Set(powtorki.map(x => x.nid + x.q.id)), doc = dzial(w.n.doc, nazwa)
  const pytania = (w.n.questions || []).filter(q => (q.sec || '') === nazwa && !zajete.has(w.n.id + q.id)).sort((a, b) => !!a.seen - !!b.seen || qLevel(a, now) - qLevel(b, now)).slice(0, pyt + Math.floor((pow - powtorki.length) / 3)).map(q => ({ nid: w.n.id, q }))
  const temat = pytania.length ? { nid: w.n.id, tytul: w.n.title, sec: nazwa, doc, pytania, nowy: !w.s.seen } : null
  return { powtorki, czeka: due.length, temat, min: Math.max(1, Math.round(powtorki.length * 0.4 + (temat ? (doc ? slowa(doc) / 130 : 0) + pytania.length * 0.55 : 0))) }
}
