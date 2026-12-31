// Pytania z notatki bez internetu. Każde pytanie bierze treść wprost z notatki.
import { txt, plain, short, sentences } from './inline.js'
import { keep } from './pytania.js'
import { obrazy } from './zaslony.js'
import { toBlocks, defOf, itemLabel, cleanHead, ART } from './structure.js'

const hash = s => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36) }
// losowość z ziarnem: te same pojęcia dają te same pytania, więc postęp nauki nie ginie po edycji notatki
let rnd = Math.random
const seed = str => { let h = parseInt(hash(str), 36) >>> 0; rnd = () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
export const fold = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
export function closeEnough(a, b) {
  a = fold(a); b = fold(b.replace(/\([^)]*\)/g, '')); if (!a) return false; if (a === b) return true
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]))
  return d[a.length][b.length] <= Math.max(1, Math.floor(b.length / 7))
}

export function facts(doc) {
  const F = { defs: [], lists: [], arts: [], nums: [] }
  let sec = '', head = ''
  const seen = new Set()
  const addDef = (term, body) => {
    term = cleanHead(term).replace(/^[^\p{L}\p{N}„"]+/u, ''); body = body.replace(/\s+/g, ' ').trim()
    if (term.length < 3 || term.length > 90 || body.length < 20 || seen.has(fold(term))) return
    seen.add(fold(term)); F.defs.push({ term, body, sec })
  }
  const text = s => {
    for (const [a, b] of sentences(s)) {
      const q = s.slice(a, b).trim()
      if (q.length < 35 || q.length > 260) continue
      const m = [...q.matchAll(/\b(\d{1,4})(?=\s*(?:%|lat\b|lata\b|dni\b|rok\w* życia|miesi|r\.|tys|posł|senator|sędzi|członk|kandydat))/g)].filter(x => !/art\.?\s*$|§\s*$|ust\.?\s*$|[.,]$/i.test(q.slice(0, x.index)))
      if (m.length) F.nums.push({ q, at: m[0].index, n: m[0][1], sec })
    }
  }
  const list = l => {
    const items = l.items.map(itemLabel).filter(x => x.length > 2 && x.length <= 110)
    if (head && items.length >= 3 && items.length === l.items.length && l.kind !== 'taskList') F.lists.push({ head, items, sec })
    for (const it of l.items) {
      const d = defOf(it.inl); if (d) addDef(txt(d.term), txt(d.body))
      text(txt(it.inl))
      const keep = head
      for (const k of it.kids) { if (k.t === 'list') { head = d ? cleanHead(txt(d.term)) : ''; list(k); head = keep } else if (k.t === 'p') text(txt(k.inl)) }
    }
  }
  const walk = blocks => {
    for (const b of blocks) {
      if (b.t === 'h') { head = cleanHead(txt(b.inl)); if (b.lvl <= 2) sec = head }
      else if (b.t === 'list') { if (head !== 'Sprawdź się') list(b) }
      else if (b.t === 'p') {
        const s = txt(b.inl), m = s.match(ART)
        if (m && s.length - m[0].length > 25) F.arts.push({ title: cleanHead(m[1]), body: s.slice(m[0].length).trim(), sec })
        else { const d = defOf(b.inl); if (d) addDef(txt(d.term), txt(d.body)) }
        text(s)
      } else {
        const n = b.node
        if (n.type === 'ramka' && n.attrs.kind !== 'pig') {
          const body = (n.content || []).map(plain).join('').replace(/\n\s*/g, '\n').trim()
          if (n.attrs.kind === 'def') addDef(n.attrs.title || '', body)
          else if (n.attrs.kind === 'art') F.arts.push({ title: n.attrs.title, body, sec })
          else walk(toBlocks({ content: n.content }).map(x => (x.t === 'h' ? { t: 'p', inl: x.inl } : x)))
          if (/def|art/.test(n.attrs.kind)) text(body)
        }
        if (n.type === 'table') {
          const rows = (n.content || []).map(r => (r.content || []).map(c => plain(c).trim()))
          if (rows[0]?.length === 2 && /poj[ęe]cie|termin|nazwa/i.test(rows[0][0])) rows.slice(1).forEach(r => { addDef(r[0], r[1]); text(r[1]) })
          if (rows[0]?.length === 2 && head && rows.length >= 4) F.lists.push({ head, items: rows.slice(1).map(r => cleanHead(r[0])), sec })
        }
      }
    }
  }
  walk(toBlocks(doc))
  return F
}

export const near = (n, y) => {
  const v = +n, s = new Set()
  const steps = y ? [1, 2, 3, 4, 5, 7, 10] : v <= 10 ? [1, 2, 3, 4] : v <= 40 ? [2, 3, 5, 7] : v % 10 === 0 ? [10, 20, 30, 15] : [5, 10, 15, 20]
  for (const d of shuffle(steps.flatMap(x => [x, -x]))) if (v + d > 0) s.add(String(v + d))
  return [...s].slice(0, 3)
}
export const mask = (body, term) => {
  let s = body
  for (const w of term.split(/[\s()/]+/).filter(w => w.length > 4)) s = s.replace(new RegExp(w.slice(0, Math.max(5, w.length - 3)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\p{L}]*', 'giu'), '…')
  return s
}

// Zasłonięte fragmenty obrazków dochodzą zawsze, poza limitem
export function makeQuestions(doc, max = 120) { return [...textQuestions(doc, max), ...obrazy(doc)] }
function textQuestions(doc, max) {
  const F = facts(doc), qs = []
  const add = q => { const id = hash(q.type + '|' + q.q); if (!qs.some(x => x.id === id)) qs.push({ id, src: 'auto', ...q }) }
  const pick = (arr, ok, n) => shuffle(arr.filter(ok)).slice(0, n)
  F.defs.forEach((d, i) => {
    seed(d.term)
    const others = [...F.defs.filter(x => x !== d && x.sec === d.sec), ...F.defs.filter(x => x !== d && x.sec !== d.sec)]
    const pool = others.slice(0, Math.max(6, F.defs.filter(x => x.sec === d.sec).length))
    if (others.length >= 3) {
      if (i % 2 === 0) add({ type: 'abcd', q: `Co oznacza: ${d.term}?`, answer: short(d.body, 170), wrong: pick(pool, () => 1, 3).map(x => short(mask(x.body, x.term), 170)), explain: d.body, sec: d.sec })
      else add({ type: 'abcd', q: `Którego pojęcia dotyczy opis: „${short(mask(d.body, d.term), 220)}”`, answer: d.term, wrong: pick(pool, x => fold(x.term) !== fold(d.term), 3).map(x => x.term), explain: d.body, sec: d.sec })
      if (i % 3 === 0) { const yes = rnd() < 0.5, o = pool[Math.floor(rnd() * pool.length)]; add({ type: 'tf', q: `${d.term}: ${short(mask(yes ? d.body : o.body, yes ? d.term : o.term), 200)}`, answer: yes ? 'Prawda' : 'Fałsz', explain: `${d.term} – ${d.body}`, sec: d.sec }) }
    }
    if (d.term.length <= 40 && i % 3 === 1) add({ type: 'wpisz', q: `Wpisz pojęcie: ${short(mask(d.body, d.term), 240)}`, answer: d.term, explain: d.body, sec: d.sec })
    if (others.length < 3) add({ type: 'fiszka', q: `Wyjaśnij: ${d.term}`, answer: d.body, sec: d.sec })
  })
  F.lists.forEach(l => {
    seed(l.head)
    const mine = new Set(l.items.map(fold))
    const foreign = [...new Set(F.lists.filter(x => x.head !== l.head).flatMap(x => x.items))].filter(x => !mine.has(fold(x)))
    if (foreign.length >= 3) {
      const good = l.items[Math.floor(rnd() * l.items.length)]
      add({ type: 'abcd', q: `Co należy do grupy „${l.head}”?`, answer: good, wrong: pick(foreign, () => 1, 3), explain: `${l.head}: ${l.items.join(', ')}.`, sec: l.sec })
      add({ type: 'abcd', q: `Co NIE należy do grupy „${l.head}”?`, answer: pick(foreign, () => 1, 1)[0], wrong: pick(l.items, () => 1, 3), explain: `${l.head}: ${l.items.join(', ')}.`, sec: l.sec })
    }
    add({ type: 'fiszka', q: `Wymień: ${l.head} (${l.items.length})`, answer: l.items.map(x => '• ' + x).join('\n'), sec: l.sec })
  })
  F.arts.forEach(a => add({ type: 'fiszka', q: `Co mówi ${a.title}?`, answer: a.body, sec: a.sec }))
  F.nums.forEach(n => {
    seed(n.q)
    const y = /^\s*r\./.test(n.q.slice(n.at + n.n.length))
    add({ type: 'abcd', q: `Uzupełnij: ${n.q.slice(0, n.at)}____${n.q.slice(n.at + n.n.length)}`, answer: n.n, wrong: near(n.n, y), explain: n.q, sec: n.sec })
  })
  if (qs.length <= max) { rnd = Math.random; return qs }
  // za dużo pytań: bierz po równo z każdego działu
  seed('kolejność'); const by = new Map(); shuffle(qs).forEach(q => by.set(q.sec, [...(by.get(q.sec) || []), q]))
  const res = []
  while (res.length < max) for (const g of by.values()) { if (g.length && res.length < max) res.push(g.pop()) }
  rnd = Math.random
  return res
}
// Nowe pytania zachowują postęp nauki pytań, które się powtórzyły
export function mergeQuestions(old = [], fresh, ukryte = {}) {
  const m = new Map(old.map(q => [q.id, q]))
  return [...fresh.map(q => { const p = m.get(q.id); return p ? keep(q, p) : q }), ...old.filter(q => (q.src !== 'auto' || q.own) && !fresh.some(f => f.id === q.id))].filter(q => !ukryte[q.id]?.off)
}
export function fromAI(list) {
  return (Array.isArray(list) ? list : []).filter(q => q && q.q && q.answer).map(q => ({
    id: hash(q.type + q.q), src: 'ai', type: ['abcd', 'tf', 'wpisz', 'fiszka', 'kazus'].includes(q.type) ? q.type : 'fiszka', q: String(q.q), answer: String(q.answer),
    wrong: Array.isArray(q.wrong) ? q.wrong.map(String).slice(0, 3) : [], explain: q.explain ? String(q.explain) : '', sec: q.sec || '',
  })).map(q => (q.type === 'abcd' && q.wrong.length < 2 ? { ...q, type: 'fiszka' } : q.type === 'tf' && !/^(Prawda|Fałsz)$/.test(q.answer) ? { ...q, type: 'fiszka' } : q))
}
