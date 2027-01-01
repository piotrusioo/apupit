// Wspólna nauka bez serwera: zestaw pytań i wyniki podróżują w jednym pliku .apupit
import { uid } from './inline.js'
import { fromAI } from './quiz.js'
const tekst = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
export const nowe = (title, pytania, at = Date.now()) => ({ id: uid() + uid(), title: tekst(title, 90) || 'Zestaw pytań', at, pytania: pytania.map(({ type, q, answer, wrong, explain, sec }) => ({ type, q, answer, wrong: wrong || [], explain: explain || '', sec: sec || '' })), wyniki: [] })
export const wynik = (kto, ok, sec, at = Date.now()) => ({ rid: uid() + uid(), kto: tekst(kto, 30) || 'Bez imienia', ok: ok.map(x => (x ? 1 : 0)), sec, at })
// ten sam zestaw z dwóch plików albo urządzeń: wyniki się dokładają, żaden nie dubluje
export const razem = (a, b) => (b ? { ...a, moj: a.moj || b.moj, wyniki: [...a.wyniki, ...b.wyniki.filter(x => !a.wyniki.some(y => y.rid === x.rid))].sort((x, y) => x.at - y.at) } : a)
export const pakuj = ({ id, title, at, pytania, wyniki }) => JSON.stringify({ apupit: 'wyzwanie', v: 1, id, title, at, pytania, wyniki })
export const czyWyzwanie = t => /^\s*\{\s*"apupit"\s*:\s*"wyzwanie"/.test(t)
// z cudzego pliku bierzemy tylko znane pola i tylko pytania, które da się sprawdzić automatycznie
export function rozpakuj(t) {
  let j; try { j = JSON.parse(t) } catch { throw new Error('plik jest uszkodzony') }
  if (j?.apupit !== 'wyzwanie' || !/^[a-z0-9]{8,60}$/.test(j.id) || !Array.isArray(j.pytania)) throw new Error('to nie jest zestaw do wspólnej nauki')
  const p = fromAI(j.pytania.slice(0, 60)); if (!p.length || p.length !== j.pytania.length || p.some(q => !/abcd|tf|wpisz/.test(q.type))) throw new Error('zestaw pytań jest niekompletny')
  const wyniki = (Array.isArray(j.wyniki) ? j.wyniki : []).filter(w => /^[a-z0-9]{8,60}$/.test(w?.rid) && Array.isArray(w.ok) && w.ok.length === p.length).slice(0, 40).map(w => ({ rid: w.rid, kto: tekst(w.kto, 30) || 'Bez imienia', ok: w.ok.map(x => (x ? 1 : 0)), sec: Math.max(0, +w.sec || 0), at: +w.at || 0 }))
  return { id: j.id, title: tekst(j.title, 90) || 'Zestaw pytań', at: +j.at || Date.now(), pytania: p.map(({ type, q, answer, wrong, explain, sec }) => ({ type, q, answer, wrong, explain, sec })), wyniki }
}
export const punkty = w => w.ok.reduce((a, b) => a + b, 0)
// co łączy i co dzieli: pytania, na których pomylili się wszyscy, i te, w których ktoś może pomóc
export function porownaj(z) {
  const w = z.wyniki, zle = i => w.filter(x => !x.ok[i])
  return { wszyscy: w.length > 1 ? z.pytania.map((_, i) => i).filter(i => zle(i).length === w.length) : [], pomoc: w.length > 1 ? z.pytania.map((_, i) => i).filter(i => zle(i).length && zle(i).length < w.length).map(i => ({ i, umie: w.filter(x => x.ok[i]).map(x => x.kto), nie: zle(i).map(x => x.kto) })) : [] }
}
