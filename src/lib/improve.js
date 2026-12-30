// „Popraw notatkę” bez internetu. Zasada nr 1: nie gubimy ani jednego słowa autora i niczego nie dopisujemy od siebie.
import { txt, slice, trim, T, zak, markRanges, dropMarks, sentences, short } from './inline.js'
import { toBlocks, fromBlocks, defOf, itemLabel, cleanHead, ART } from './structure.js'
import { plural } from './learn.js'

export const OPTIONS = [
  ['kolory', 'Zakreślacze', 'Pojęcia, przepisy, liczby i wyjątki dostają stałe kolory'],
  ['ramki', 'Ramki', 'Definicje, treść przepisów i uwagi wyjęte z tekstu'],
  ['tabele', 'Tabele', 'Serie pojęć oraz zalety i wady obok siebie'],
  ['mapy', 'Mapy i osie czasu', 'Wyliczenia jako mapa, daty jako oś'],
  ['wykresy', 'Wykresy', 'Liczby z tekstu, które da się porównać'],
  ['punkty', 'Krótsze akapity', 'Długie bloki tekstu rozbite na punkty'],
  ['pigulka', 'Pigułka i lista kontrolna', 'Skrót na górze, „Sprawdź się” na końcu'],
]
export const ALL = Object.fromEntries(OPTIONS.map(o => [o[0], true]))

const RE_ART = /\b[Aa]rt\.?\s*\d+[a-z]?(?:\s*\(\d+\))?(?:\s*(?:u\.|ust\.?|§|pkt)\s*\d+)*(?:\s*k\.\s?[a-z]\.(?:\s?[a-z]\.)?)?/g
const RE_NUM = /(?:\b\d{1,2}[. ](?:\d{1,2}|stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)[. ]\d{4}(?:\s*r\.)?)|\b(?:1\d{3}|20\d{2})\s*r\.|\b\d+(?:[.,]\d+)?(?:\s*(?:-|–|do)\s*\d+)?\s*(?:%|(?:lat|lata|roku życia|rok życia|dni|miesi[ęa]c\w*|tys\.?|mln|zł|godzin\w*|posł\w+|senator\w+|sędzi\w+|członk\w+|kandydat\w+|mandat\w*)(?![\p{L}]))/gu
const RE_EXC = /(?:chyba że|z wyjątkiem|za wyjątkiem|wyjąt(?:ek|kiem|kowo)|nie dotyczy|wyłącznie|pod warunkiem)[^.;!)]{0,90}/gi
const ALERT = /\bNIE\b|!(\s|$)|wyjąt|chyba że|nie myli|uwaga/

const finds = (re, s) => [...s.matchAll(re)].map(m => [m.index, m.index + m[0].trimEnd().length])
const node = (type, attrs, content) => ({ t: 'raw', node: { type, attrs, ...(content ? { content } : {}) } })
const P = inl => ({ type: 'paragraph', ...(inl.length ? { content: inl } : {}) })
const cap = inl => inl.length && inl[0].type === 'text' ? [{ ...inl[0], text: inl[0].text[0].toUpperCase() + inl[0].text.slice(1) }, ...inl.slice(1)] : inl

export function table(head, rows) {
  const cell = (type, inl) => ({ type, attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: [P(inl)] })
  return node('table', undefined, [{ type: 'tableRow', content: head.map(h => cell('tableHeader', [T(h)])) }, ...rows.map(r => ({ type: 'tableRow', content: r.map(c => cell('tableCell', c)) }))])
}
export const ramka = (kind, title, content, auto) => node('ramka', { kind, title, auto: !!auto }, content)

export function numberPairs(t) {
  const groups = []
  const re = /([\p{L}][\p{L}/ .]{1,38}?)\s*(?:–|-|:|=)\s*(\d+(?:[.,]\d+)?)\s*(%|lat|dni|tys\.?)?(?=\s*(?:[,;)]|$))/gu
  let m, prev = -9, cur = null
  while ((m = re.exec(t))) {
    const gap = cur ? t.slice(prev, m.index) : ''
    if (!cur || !/^\s*[,;(]?\s*(i\s)?$/.test(gap)) { cur = []; groups.push(cur) }
    cur.push([m[1].trim(), +m[2].replace(',', '.'), m[3] || '']); prev = m.index + m[0].length
  }
  return groups.filter(g => g.length >= 3 && new Set(g.map(x => x[2]).filter(Boolean)).size <= 1)
}
const YEAR = /(?:\b\d{1,2}[.](?:\d{1,2})[.])?\b(1[0-9]{3}|20\d{2})\b/

export function improve(doc, opts = ALL) {
  const o = { ...ALL, ...opts }
  const src = toBlocks(doc)
  // ponowne poprawianie: usuń to, co program sam dodał poprzednio
  const base = []
  for (let i = 0; i < src.length; i++) {
    const b = src[i]
    if (b.t === 'raw' && b.node.attrs?.auto) continue
    if (b.t === 'h' && txt(b.inl) === 'Sprawdź się' && src[i + 1]?.kind === 'taskList') { i++; continue }
    base.push(b)
  }
  const stats = { ramki: 0, tabele: 0, mapy: 0, osie: 0, wykresy: 0, zakreslenia: 0, punkty: 0 }

  const paint = (inl, defTerm) => {
    if (!o.kolory) return inl
    let x = dropMarks(inl, m => m.type === 'textStyle' && m.attrs?.color)
    const s = txt(x)
    const add = (r, k) => { if (r.length) { stats.zakreslenia += r.length; x = markRanges(x, r, zak(k)) } }
    if (defTerm) add([[0, s.length]], 'def')
    add(finds(RE_ART, s), 'art'); add(finds(RE_NUM, s), 'licz'); add(finds(RE_EXC, s), 'wyj')
    return x
  }
  const head = inl => {
    const s = txt(inl), c = s.replace(/[\s:]+$/, '')
    return dropMarks(slice(inl, 0, c.length), m => m.type === 'bold' || m.type === 'textStyle' || m.type === 'underline')
  }
  const charts = inl => !o.wykresy ? [] : numberPairs(txt(inl)).map(g => {
    stats.wykresy++
    const before = cleanHead(txt(inl).split(g[0][0])[0].replace(/[(\s]+$/, ''))
    return node('wykres', { kind: 'slupki', title: short(before.split(/[.;]/).pop().trim() || 'Porównanie', 60), unit: g.find(x => x[2])?.[2] || '', rows: g.map(x => [x[0], x[1]]), auto: true })
  })
  const points = inl => {
    const s = txt(inl), ss = sentences(s)
    if (!o.punkty || s.length < 340 || ss.length < 3) return [{ t: 'p', inl: paint(inl) }]
    stats.punkty++
    const [first, ...rest] = ss
    return [{ t: 'p', inl: paint(slice(inl, ...first)) }, { t: 'list', kind: 'bulletList', items: rest.map(r => ({ inl: paint(trim(slice(inl, ...r))), kids: [] })) }]
  }
  const artBox = (inl, extra) => {
    const s = txt(inl), m = s.match(ART)
    if (!m || !o.ramki) return null
    const body = trim(slice(inl, m[0].length))
    if (txt(body).length < 15) return null
    stats.ramki++
    return ramka('art', cleanHead(m[1]).replace(/^art/, 'Art').replace(/\.?\s*\b(?:u|ust)\.\s*/, ' ust. ').replace(/\.$/, m => (/[a-z]\.$/.test(m[1]) ? '.' : '')), [P(paint(body)), ...(extra || [])])
  }

  const out = [], outline = []
  let sec = null, maps = 0
  const note = (kind, label) => { if (!sec) { sec = { title: '', terms: [], lists: [] }; outline.push(sec) } sec[kind].push(label) }

  const doList = (l, title) => {
    const extra = []
    const labels = l.items.map(itemLabel)
    const defs = l.items.map(i => defOf(i.inl))
    const nDef = defs.filter(Boolean).length
    // oś czasu
    const years = l.items.map(i => txt(i.inl).match(YEAR))
    const timeline = o.mapy && l.kind !== 'taskList' && l.items.length >= 3 && years.filter(Boolean).length / l.items.length >= 0.75
    if (timeline) {
      stats.osie++
      const rows = l.items.map((it, i) => ({ y: years[i] ? +years[i][1] : 0, when: years[i]?.[0], what: short(txt(it.inl).replace(/\s*\([^)]*\)/g, '').replace(years[i]?.[0] || '~', '').replace(/\s*(?:z dnia|[–-]?\s*(?:dekret|ustawa) z|z)\s*(?=r\.|$|,)/i, ' ').replace(/\s*\br\.(?=\s|$|,)/, '').replace(/\s+([,.;])/g, '$1').replace(/\s+/g, ' ').replace(/[\s,;–-]+$/, ''), 90) })).filter(r => r.when).sort((a, b) => a.y - b.y)
      extra.push(node('mapa', { kind: 'os', title: title || 'Oś czasu', text: rows.map(r => `${r.when} | ${r.what}`).join('\n'), auto: true }))
    } else if (o.mapy && title && maps < 14 && l.kind !== 'taskList' && l.items.length >= 3 && l.items.length <= 9 && labels.every(x => x && x.length <= 64)) {
      maps++; stats.mapy++
      const kids = it => it.kids.filter(k => k.t === 'list').flatMap(k => k.items.map(itemLabel)).filter(x => x && x.length <= 60).slice(0, 5)
      extra.push(node('mapa', { kind: 'mapa', title: '', text: [title, ...l.items.flatMap((it, i) => ['  ' + labels[i], ...kids(it).map(k => '    ' + k)])].join('\n'), auto: true }))
    }
    if (l.items.length >= 2 && title) note('lists', [title, l.items.length])
    defs.forEach(d => d && note('terms', cleanHead(txt(d.term))))
    if (o.tabele && l.kind !== 'taskList' && !timeline && l.items.length >= 3 && nDef === l.items.length && l.items.every(i => !i.kids.length) && defs.every(d => txt(d.body).length <= 320)) {
      stats.tabele++
      return [...extra, ...l.items.flatMap(i => charts(i.inl)), table(['Pojęcie', 'Na czym polega'], defs.map(d => [paint(d.term, true), cap(paint(d.body))]))]
    }
    const after = []
    const items = l.items.map((it, i) => {
      after.push(...charts(it.inl))
      const d = defs[i]
      let inl, kids = it.kids.flatMap(k => (k.t === 'list' ? doList(k, '') : k.t === 'p' ? [{ t: 'p', inl: paint(k.inl) }] : [k]))
      if (d) {
        const ss = sentences(txt(d.body)), long = o.punkty && txt(d.body).length > 320 && ss.length >= 3
        const body = long ? slice(d.body, ...ss[0]) : d.body
        inl = [...paint(d.term, true), T(' – '), ...paint(body)]
        if (long) { stats.punkty++; kids = [{ t: 'list', kind: 'bulletList', items: ss.slice(1).map(r => ({ inl: paint(trim(slice(d.body, ...r))), kids: [] })) }, ...kids] }
      } else inl = paint(it.inl)
      return { ...it, inl, kids }
    })
    return [...extra, { ...l, items }, ...after]
  }

  let title = ''
  for (let i = 0; i < base.length; i++) {
    const b = base[i], next = base[i + 1]
    if (b.t === 'h') {
      title = cleanHead(txt(b.inl))
      if (b.lvl <= 2 && !(b.lvl === 1 && !out.length)) { sec = { title, terms: [], lists: [] }; outline.push(sec) }
      out.push({ ...b, inl: head(b.inl) }); continue
    }
    if (b.t === 'raw') {
      // własne ramki autora zostają, dostają tylko zakreślenia
      const tint = n => (n.type === 'paragraph' ? { ...n, content: paint(n.content || []) } : n.content && n.type !== 'table' ? { ...n, content: n.content.map(tint) } : n)
      if (b.node.type === 'ramka') { stats.ramki++; if (b.node.attrs.kind === 'def' && b.node.attrs.title) note('terms', b.node.attrs.title) }
      out.push(b.node.type === 'ramka' ? { ...b, node: tint(b.node) } : b); continue
    }
    if (b.t === 'list') {
      // lista po zdaniu z dwukropkiem należy do tego zdania, a nie do całego działu
      const pv = base[i - 1], lead = pv?.t === 'p' && /:\s*$/.test(txt(pv.inl)) ? pv.inl : null, ld = lead && defOf(lead)
      const lt = lead && cleanHead(txt(ld ? ld.term : lead).split(/[.;]\s/).pop())
      out.push(...doList(b, lead ? (lt.length <= 80 ? lt : '') : pv?.t === 'h' || !pv ? title : '')); continue
    }
    const s = txt(b.inl)
    if (o.tabele && /^\s*Zalety\s*:/i.test(s) && next?.t === 'p' && /^\s*Wady\s*:/i.test(txt(next.inl))) {
      const cut = (inl, re) => paint(cap(trim(slice(inl, txt(inl).match(re)[0].length))))
      const a = cut(b.inl, /^\s*Zalety\s*:\s*/i), w = cut(next.inl, /^\s*Wady\s*:\s*/i)
      if (a.length && w.length) { stats.tabele++; out.push(table(['Zalety', 'Wady'], [[a, w]])); i++; continue }
    }
    const art = artBox(b.inl)
    if (art) { out.push(art); continue }
    const d = defOf(b.inl), opens = k => /:\s*$/.test(txt(base[k].inl)) && base[k + 1]?.t === 'list'
    if (d && opens(i)) { note('terms', cleanHead(txt(d.term))); out.push({ t: 'p', inl: [...paint(d.term, true), T(' – '), ...paint(d.body)] }); continue }
    if (d) {
      const run = [d]
      while (base[i + run.length]?.t === 'p' && !opens(i + run.length)) { const e = defOf(base[i + run.length].inl); if (!e || txt(e.body).length > 320) break; run.push(e) }
      run.forEach(x => note('terms', cleanHead(txt(x.term))))
      if (o.tabele && run.length >= 2 && txt(d.body).length <= 320) {
        stats.tabele++; out.push(table(['Pojęcie', 'Na czym polega'], run.map(x => [paint(x.term, true), cap(paint(x.body))]))); i += run.length - 1; continue
      }
      if (o.ramki) {
        stats.ramki++
        const inner = points(cap(d.body))
        out.push(ramka('def', cleanHead(txt(d.term)), fromBlocks(inner).content), ...charts(b.inl)); continue
      }
      out.push({ t: 'p', inl: [...paint(d.term, true), T(' – '), ...paint(d.body)] }, ...charts(b.inl)); continue
    }
    if (o.ramki && s.length < 280 && s.length > 25 && ALERT.test(s)) { stats.ramki++; out.push(ramka('wyj', 'Uwaga', [P(paint(b.inl))])); continue }
    out.push(...points(b.inl), ...charts(b.inl))
  }

  if (o.pigulka) {
    const rows = outline.filter(x => x.title && (x.terms.length || x.lists.length)).slice(0, 10)
    if (rows.length) {
      const items = rows.map(r => {
        const bits = [...new Set(r.terms)].slice(0, 5)
        const tail = bits.length ? bits.join(', ') + (r.terms.length > 5 ? ` i ${r.terms.length - 5} więcej` : '') : r.lists.map(l => `${l[1]} ${plural(l[1], "element", "elementy", "elementów")} do zapamiętania`)[0]
        return { type: 'listItem', content: [P([T(r.title, 'bold'), T(': ' + tail)])] }
      })
      const pill = ramka('pig', 'W pigułce', [{ type: 'bulletList', content: items }], true)
      out.splice(out[0]?.t === 'h' && out[0].lvl === 1 ? 1 : 0, 0, pill)
      const seen = new Set(), checks = []
      for (const r of outline) {
        for (const [t, n] of r.lists) if (n >= 3 && checks.length < 14 && !seen.has(t)) { seen.add(t); checks.push(`Wymienię z pamięci: ${t} (${n})`) }
        const t = [...new Set(r.terms)].slice(0, 3); if (t.length && checks.length < 14 && !seen.has(t[0])) { seen.add(t[0]); checks.push(`Wyjaśnię własnymi słowami: ${t.join(', ')}`) }
      }
      if (checks.length) out.push({ t: 'h', lvl: 2, inl: [T('Sprawdź się')] }, { t: 'list', kind: 'taskList', items: checks.map(c => ({ inl: [T(c)], kids: [], checked: false })) })
    }
  }
  return { doc: fromBlocks(out), stats }
}
