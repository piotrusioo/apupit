// Treningi z notatek: liczby i terminy, kolejność, podobne pojęcia, egzamin ustny, fiszki. Treść zawsze wprost z notatki
import { facts, fold, mask, near, shuffle } from './quiz.js'
import { plain, sentences, short, txt } from './inline.js'
import { cleanHead, toBlocks } from './structure.js'

const one = s => s.replace(/\s+/g, ' ').trim()
const uniq = (a, k) => { const s = new Set(); return a.filter(x => { const v = k(x); return !s.has(v) && s.add(v) }) }

// ---------- liczby i terminy ----------
const UNIT = '%|proc|lat(?![\\p{L}])|lata|rok|miesi|tygod|dni|dzień|godzin|minut|posł|senator|sędzi|członk|głos|kandydat|osób|osob|obywatel|podpis|staw|zł|tys|mln|kadencj|r\\.'
const NUM = new RegExp(`(?<![\\d.,/§])(\\d{1,2}/\\d{1,2}(?![\\d/])|\\d{1,3}(?:[ \\u00a0]\\d{3})+|\\d+)(?=[ \\u00a0-]*(?:${UNIT}))|(?<![\\d.,/])\\d/\\d(?![\\d/])`, 'gu')
const REF = /(?:art|ust|pkt|§|nr|poz|lit|s|str)\.?\s*$|(?:§|art\.?)[^.;]{0,12}\s(?:i|oraz|lub|-|–)\s*$/i
function wrongNums(n, year) {
  if (n.includes('/')) return shuffle(['1/2', '1/3', '2/3', '1/4', '3/4', '2/5', '3/5', '4/5'].filter(x => x !== n)).slice(0, 3)
  const v = +n.replace(/\D/g, ''); if (year || v < 1000) return near(String(v), year)
  return shuffle([0.5, 1.5, 2, 3, 0.1, 5].map(k => v * k).filter(x => Number.isInteger(x))).slice(0, 3).map(x => (/\s/.test(n) ? x.toLocaleString('pl-PL', { useGrouping: 'always' }) : String(x)))
}
export function numbers(doc) {
  const out = []; let sec = ''
  const take = t => {
    for (const [a, b] of sentences(t)) {
      const s = one(t.slice(a, b)); if (s.length < 14 || s.length > 280) continue
      const m = [...s.matchAll(NUM)].filter(x => !REF.test(s.slice(0, x.index)))
      for (const x of m.slice(0, 2)) { const n = x[0], after = s.slice(x.index + n.length), year = /^\d{4}$/.test(n) && /^\s*r(\.|ok)/.test(after); if (n.length > 9) continue; out.push({ before: s.slice(0, x.index), after, answer: n, year, full: s, sec }) }
    }
  }
  const walk = n => {
    if (n.type === 'heading') { sec = cleanHead(plain(n)); return }
    if (n.type === 'ramka' && n.attrs.kind === 'pig') return
    if (/^(taskList|mapa|wykres|image)$/.test(n.type)) return
    if (n.type === 'table') { const r = (n.content || []).map(x => (x.content || []).map(c => one(plain(c)))); r.slice(1).forEach(c => c.slice(1).forEach((t, k) => t && take(c.length > 2 ? `${c[0]}, ${r[0][k + 1]}: ${t}` : `${c[0]}: ${t}`))); return }
    if ((n.content || []).some(c => c.type === 'text')) return take(n.content.map(plain).join(''))
    ;(n.content || []).forEach(walk)
  }
  ;(doc.content || []).forEach(walk)
  return uniq(out, x => fold(x.before) + '|' + x.answer + '|' + fold(x.after)).map(x => ({ ...x, wrong: wrongNums(x.answer, x.year) })).filter(x => x.wrong.length === 3)
}

// ---------- kolejność ----------
const SEQ = /etap|krok po|kroki|kolejnoś|procedur|przebieg|stadi|fazy|hierarch|cykl|ścieżk|^(powoł|uchwal|tworzen)\p{L}*ie\b/iu, NOTSEQ = /zasad|cech|rodzaj|funkcj|przesłan|element|źródł|podział|organ|kompetenc/i
const STEP = /^(najpierw|następnie|potem|po czym|na końcu|w końcu|wreszcie)\b/i
export function sequences(doc) {
  const out = []
  const put = (head, items, sure) => { items = items.map(x => short(one(x), 150)).filter(Boolean); if (items.length < 3 || uniq(items, fold).length !== items.length) return; const n = items.length; out.push({ head: head || 'Bez tytułu', items: items.slice(0, 8), more: Math.max(0, n - 8), sure }) }
  const seq = (h, it) => (h.length <= 80 && SEQ.test(h) && !NOTSEQ.test(h)) || it.filter(x => STEP.test(x)).length > 1
  const walk = (blocks, head) => {
    for (const b of blocks) {
      if (b.t === 'h') head = cleanHead(txt(b.inl))
      else if (b.t === 'list' && b.kind !== 'taskList') {
        const it = b.items.map(x => txt(x.inl)), s = seq(head, it); if (s || b.kind === 'orderedList') put(head, it, s)
        b.items.forEach(x => walk(x.kids, cleanHead(txt(x.inl)).slice(0, 80)))
      } else if (b.t === 'raw' && b.node.type === 'mapa' && /os|schemat/.test(b.node.attrs.kind)) {
        const { kind, title, text, auto } = b.node.attrs, l = text.split('\n').filter(x => x.trim()), it = l.map(x => (kind === 'os' ? x.split('|').slice(1).join('|') || x : x))
        put(title || head, it, kind === 'os' || !auto || seq(title || head, it))
      } else if (b.t === 'raw' && b.node.type === 'ramka' && b.node.attrs.kind !== 'pig') walk(toBlocks({ content: b.node.content }), b.node.attrs.title || head)
    }
  }
  walk(toBlocks(doc), '')
  return uniq(out, x => x.items.map(fold).join('|')).sort((a, b) => b.sure - a.sure)
}
export const mix = a => { if (a.length < 2) return a; let s; do s = shuffle(a); while (s.every((x, i) => x === a[i])); return s }

// ---------- podobne pojęcia ----------
const stems = t => [...new Set(fold(t).split(' ').filter(w => w.length > 4).map(w => w.slice(0, 5)))]
export const terms = doc => facts(doc).defs.map(d => ({ term: d.term, body: d.body }))
export const pairId = (a, b) => [fold(a), fold(b)].sort().join('|')
export function similar(defs, max = 12) {
  const d = uniq(defs, x => fold(x.term)).filter(x => x.term.length <= 60).map(x => ({ ...x, s: stems(x.term), k: fold(x.term) })), out = [], freq = {}
  // słowo wspólne dla wielu pojęć („funkcja…”) niczego nie mówi o podobieństwie; „X” i „coś tam X” to zwykle to samo pojęcie
  d.forEach(x => x.s.forEach(w => (freq[w] = (freq[w] || 0) + 1)))
  const inside = (a, b) => { const w = a.k.split(' '), v = b.k.split(' '); return w.every(x => v.includes(x)) || v.every(x => w.includes(x)) }
  const same = (a, b, x) => { const w = a.k.split(' '), v = b.k.split(' '); return w.length === v.length && w.findIndex(z => z.startsWith(x)) === v.findIndex(z => z.startsWith(x)) }
  const tail = (a, b) => { const x = a.k.split(' ').at(-1), y = b.k.split(' ').at(-1); let n = 0; while (n < x.length && n < y.length && x.at(-1 - n) === y.at(-1 - n)) n++; return x !== y && n >= 7 && n / Math.max(x.length, y.length) > 0.5 }
  for (let i = 0; i < d.length; i++) for (let j = i + 1; j < d.length; j++) {
    const a = d[i], b = d[j], n = a.s.filter(x => b.s.includes(x) && freq[x] <= 3 && same(a, b, x)).length, within = tail(a, b)
    if (inside(a, b)) continue
    const p = n ? n / Math.max(a.s.length, b.s.length) : 0; if (p < 0.5 && !within) continue
    out.push({ a: a.term, ta: a.body, b: b.term, tb: b.body, p: within ? Math.max(p, 0.6) : p })
  }
  return out.sort((x, y) => y.p - x.p).slice(0, max)
}
export const pairQuiz = pairs => shuffle(pairs.flatMap(p => [[p.a, p.ta], [p.b, p.tb]].filter(x => x[1]).map(([answer, t]) => ({ answer, text: mask(mask(t, p.a), p.b), pair: p, opts: shuffle([p.a, p.b]) }))))
export const pairsPrompt = nb => `Jesteś korepetytorem prawa. W poniższej notatce znajdź do 8 par pojęć, które studenci najczęściej mylą.

Zasady:
- Bierz tylko pojęcia i treść z notatki. Nie dopisuj przepisów ani faktów, których w niej nie ma.
- "ta" i "tb" to krótkie opisy (1–2 zdania) bez użycia nazwy pojęcia, "roznica" to jedno zdanie: po czym je odróżnić.
- Odpowiedz wyłącznie poprawnym JSON: {"pary":[{"a":"...","ta":"...","b":"...","tb":"...","roznica":"..."}]}

<notatka>
${nb}
</notatka>`
export function readPairs(answer) {
  let j; try { j = JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1)) } catch { throw new Error('Nie udało się odczytać par. Skopiuj całą odpowiedź czatu, od pierwszego do ostatniego nawiasu.') }
  const s = v => (typeof v === 'string' ? v.trim() : ''), p = (Array.isArray(j.pary) ? j.pary : []).map(x => ({ a: s(x?.a), ta: s(x?.ta), b: s(x?.b), tb: s(x?.tb), roz: s(x?.roznica) })).filter(x => x.a && x.b && x.ta && x.tb && fold(x.a) !== fold(x.b))
  if (!p.length) throw new Error('W odpowiedzi nie ma par.'); return p
}

// ---------- egzamin ustny ----------
const points = t => sentences(t).map(([a, b]) => one(t.slice(a, b))).filter(x => x.length > 2)
export function oral(doc) {
  const F = facts(doc), by = new Map()
  ;[...F.defs.map(d => [d.sec, d.term]), ...F.lists.map(l => [l.sec, l.head])].forEach(([s, t]) => { if (s && fold(s) !== fold(t)) by.set(s, [...(by.get(s) || []), t]) })
  return [
    ...[...by].map(([sec, t]) => ({ kind: 'dzial', q: `Omów: ${sec}`, pts: uniq(t, fold).slice(0, 8) })).filter(x => x.pts.length >= 3),
    ...F.lists.map(l => ({ kind: 'lista', q: `Wymień i krótko omów: ${l.head}`, pts: l.items.slice(0, 10) })),
    ...F.defs.map(d => ({ kind: 'def', q: /^\d/.test(d.term) ? `Co się wydarzyło: ${d.term}` : `Wyjaśnij pojęcie: ${d.term}`, pts: points(d.body) })),
    ...F.arts.map(a => ({ kind: 'art', q: `Co mówi ${a.title}?`, pts: points(a.body) })),
  ].filter(x => x.pts.length)
}
// Zestaw jak z koszyka na egzaminie: trzy pytania, w miarę możliwości różnego rodzaju
export function draw(list, n = 3) {
  const left = shuffle(list), out = []
  for (const k of ['dzial', 'lista', 'def', 'art']) { const i = left.findIndex(x => x.kind === k); if (i >= 0 && out.length < n) out.push(left.splice(i, 1)[0]) }
  return [...out, ...left].slice(0, n)
}

// ---------- fiszki do druku ----------
export function cards(doc) {
  const F = facts(doc)
  return uniq([...F.defs.map(d => ({ f: d.term, b: short(d.body, 420) })), ...F.lists.map(l => ({ f: `Wymień: ${l.head} (${l.items.length})`, b: l.items.map(x => '• ' + x).join('\n') })), ...F.arts.map(a => ({ f: `Co mówi ${a.title}?`, b: short(one(a.body), 420) }))], x => fold(x.f)).map((x, i) => ({ ...x, id: i }))
}
// Strony do druku: przody po 8 na kartce, tyły w odbiciu lustrzanym, żeby po obróceniu kartki trafiły na swoje miejsce
export function sheets(list, two) {
  const n = two ? 8 : 4, out = []
  for (let i = 0; i < list.length; i += n) {
    const p = list.slice(i, i + n); while (two && p.length % 2) p.push(null)
    if (!two) { out.push(p.flatMap(c => [{ c, side: 'f' }, { c, side: 'b' }])); continue }
    out.push(p.map(c => ({ c, side: 'f' }))); out.push(p.map((_, k) => ({ c: p[k % 2 ? k - 1 : k + 1], side: 'b' })))
  }
  return out
}
