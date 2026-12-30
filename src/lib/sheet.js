// Ściąga: definicje, liczby i wyjątki z notatki, dosłownie, w kolejności z notatki
import { facts, fold } from './quiz.js'
import { plain, sentences, short } from './inline.js'
const WYJ = /wyjąt|chyba że|nie dotyczy|z zastrzeżeniem|\bNIE\b|z pominięciem|nie stosuje się/
export function cheat(doc) {
  const F = facts(doc), seen = new Set(), out = { def: [], licz: [], wyj: [] }
  const put = (k, t, head = '') => { t = t.replace(/\s+/g, ' ').trim(); const f = fold(head + ' ' + t); if (t.length < 4 || /:$/.test(t) || seen.has(f)) return; seen.add(f); out[k].push({ id: k + out[k].length, head, t }) }
  F.defs.forEach(d => put('def', short(d.body, 170), d.term))
  // w całości mieszczą się zdania; ramka „Uwaga” liczy się jako wyjątek
  const walk = (n, box) => {
    if (n.type === 'ramka') { if (n.attrs.kind === 'pig') return; const b = n.attrs.kind === 'wyj'; if (b) { put('wyj', short((n.content || []).map(plain).join(' '), 200), /^uwaga$/i.test(n.attrs.title || '') ? '' : n.attrs.title || ''); return } if (n.attrs.kind === 'def') return }
    if (n.type === 'heading' || n.type === 'tableHeader') return
    if ((n.content || []).some(c => c.type === 'text')) {
      const t = n.content.map(plain).join(''), marks = []; let i = 0
      for (const c of n.content) { const l = plain(c).length, k = c.marks?.find(m => m.type === 'zak')?.attrs.kind; if (k) marks.push([i, i + l, k]); i += l }
      for (const [a, b] of sentences(t)) { const s = t.slice(a, b); if (s.length < 12) continue; const has = k => marks.some(m => m[2] === k && m[0] < b && m[1] > a); if (has('wyj') || WYJ.test(s)) put('wyj', short(s, 200)); else if (has('licz')) put('licz', short(s, 170)) }
    } else (n.content || []).forEach(c => walk(c, box))
  }
  doc.content.forEach(n => walk(n)); F.nums.forEach(n => WYJ.test(n.q) || put('licz', short(n.q, 170)))
  return out
}
