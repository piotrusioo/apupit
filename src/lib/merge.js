import { join, joinHidden } from './pytania.js'
import { lacz } from './testy.js'
import { razem } from './wyzwanie.js'
// Łączenie danych z telefonu i komputera. Można wczytać ten sam plik wiele razy: nic się nie podwoi
const byId = (a = [], b = []) => [...a, ...b.filter(x => !a.some(y => y.id === x.id))]
export const maxes = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k] || 0); return o }
export const deep = (a = {}, b = {}) => { const o = { ...b }; for (const k in a) o[k] = maxes(a[k], b[k]); return o }
export function questions(mine, other, ukryte = {}) {
  const o = new Map(other.map(q => [q.id, q])), ids = new Set(mine.map(q => q.id))
  return [...mine.map(q => { const x = o.get(q.id); return x ? join(q, x) : q }), ...other.filter(q => !ids.has(q.id) && (q.src !== 'auto' || q.own || ukryte[q.id]))].filter(q => !ukryte[q.id]?.off)
}
export const best = (a, b) => (!a || (b && (b.good > a.good || (b.good === a.good && b.s < a.s))) ? b || a || null : a)
export function mergeNote(l, r) {
  const same = JSON.stringify(l.doc) === JSON.stringify(r.doc), newer = !same && (r.updatedAt || 0) > (l.updatedAt || 0), [win, lose] = newer ? [r, l] : [l, r]
  const uk = joinHidden(l.ukryte, r.ukryte), n = { ...win, questions: questions(win.questions || [], lose.questions || [], uk), ...(Object.keys(uk).length ? { ukryte: uk } : {}) }
  // starsza treść nie ginie: zostaje we „Wcześniejszych wersjach”
  const old = [...(l.versions || []), ...(r.versions || []).filter(v => !(l.versions || []).some(x => x.at === v.at))]
  if (!same && !old.some(v => JSON.stringify(v.doc) === JSON.stringify(lose.doc))) old.unshift({ at: lose.updatedAt || 0, label: newer ? 'Przed połączeniem' : 'Z drugiego urządzenia', doc: lose.doc })
  n.versions = old.sort((a, b) => b.at - a.at).slice(0, 8); if (newer) n.rev = Math.max(l.rev || 1, r.rev || 1) + 1
  return n
}
export function merge(local, inc) {
  const notes = [], d = local.db, e = inc.db || {}; let added = 0, changed = 0
  for (const r of inc.notes || []) {
    if (!r?.id || !r.doc) continue
    const l = local.notes.find(n => n.id === r.id); if (!l) { notes.push(r); added++; continue }
    const n = mergeNote(l, r); if (JSON.stringify(n) !== JSON.stringify(l)) { notes.push(n); changed++ }
  }
  const badges = { ...e.badges }; for (const k in d.badges) badges[k] = Math.min(d.badges[k], badges[k] || Infinity)
  const quizzes = byId(d.quizzes, e.quizzes).map(q => { const x = e.quizzes?.find(y => y.id === q.id); return x && x !== q ? { ...q, runs: [...q.runs, ...x.runs.filter(r => !q.runs.some(y => y.at === r.at))].sort((a, b) => b.at - a.at).slice(0, 30) } : q })
  return { notes, added, changed, db: {
    ...d, events: byId(d.events, e.events), tasks: byId(d.tasks, e.tasks), kazusy: byId(d.kazusy, e.kazusy), pary: byId(d.pary, e.pary), quizzes, focus: deep(d.focus, e.focus), monety: deep(d.monety, e.monety), gra: deep(d.gra, e.gra), zakupy: byId(d.zakupy, e.zakupy), testy: lacz(d.testy, e.testy), wyzwania: byId(d.wyzwania, e.wyzwania).map(w => razem(w, (e.wyzwania || []).find(x => x.id === w.id))), pokoj: { ...e.pokoj, ...d.pokoj }, pokoje: { ...e.pokoje, ...d.pokoje }, rekordy: maxes(d.rekordy, e.rekordy), rekordGry: Math.max(d.rekordGry || 0, e.rekordGry || 0), badges, days: maxes(d.days, e.days), cases: { ...e.cases, ...d.cases },
    exams: [...d.exams, ...(e.exams || []).filter(x => !d.exams.some(y => y.at === x.at))].sort((x, y) => y.at - x.at), szafa: [...new Set([...(d.szafa || []), ...(e.szafa || [])])], pet: d.pet || e.pet || null,
    rekord: best(d.rekord, e.rekord), settings: { ...d.settings, ubrania: d.settings.ubrania || e.settings?.ubrania || [] } } }
}
