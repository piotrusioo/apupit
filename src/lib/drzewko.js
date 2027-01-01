// Drzewko decyzji: pytanie, odpowiedzi „tak: …”, „nie: …” i tak aż do rozwiązania. Zapis ma wcięcia po dwie spacje, jak mapa
import { facts } from './quiz.js'
export function parseTree(text) {
  const root = { t: '', kids: [] }, st = [{ d: -1, n: root }]
  for (const l of String(text || '').split('\n')) { if (!l.trim()) continue; const d = l.replace(/\t/g, '  ').match(/^ */)[0].length; const n = { t: l.trim().replace(/^[-•*]\s+/, ''), kids: [] }; while (st.at(-1).d >= d) st.pop(); st.at(-1).n.kids.push(n); st.push({ d, n }) }
  return root.kids
}
const ODP = /^([^:]{1,28}):\s*(.*)$/
function wezel(n) {
  return { t: n.t, odp: n.kids.map(k => {
    const m = k.t.match(ODP)
    if (!m) return { l: k.t, n: k.kids.length === 1 && k.kids[0].kids.length ? wezel(k.kids[0]) : { t: k.t, odp: wezel(k).odp } }
    return { l: m[1].trim(), n: m[2] ? wezel({ t: m[2], kids: k.kids }) : k.kids.length ? wezel(k.kids[0]) : { t: m[1].trim(), odp: [] } }
  }) }
}
export const czytaj = text => { const r = parseTree(text); return r.length ? wezel(r.length === 1 ? r[0] : { t: 'Od czego zacząć?', kids: r }) : null }
export const idz = (d, droga) => droga.reduce((n, i) => n?.odp[i]?.n, d)
export const glebokosc = d => (d.odp.length ? 1 + Math.max(...d.odp.map(o => glebokosc(o.n))) : 0)
// Lista przesłanek z notatki sama zamienia się w drzewko: wszystkie muszą być spełnione
export const zPrzeslanek = (head, items) => { const l = []; items.forEach((x, i) => { const p = '  '.repeat(i); l.push(`${p}${i ? 'tak: ' : ''}Czy jest spełnione: ${x.replace(/[.;,]+$/, '')}?`, `${p}  nie: Brakuje przesłanki: ${x.replace(/[.;,]+$/, '')}`) }); l.push(`${'  '.repeat(items.length)}tak: Wszystko spełnione: ${head}`); return l.join('\n') }
export function zNotatki(doc) {
  const out = [], walk = n => { if (n.type === 'mapa' && n.attrs.kind === 'drzewko' && czytaj(n.attrs.text)?.odp.length) out.push({ title: n.attrs.title || czytaj(n.attrs.text).t, text: n.attrs.text }); (n.content || []).forEach(walk) }; walk(doc)
  for (const l of facts(doc).lists) if (/przesłan|warunk|znamion/i.test(l.head) && !/negatywn|wyłącz/i.test(l.head) && l.items.length <= 7) out.push({ title: l.head, text: zPrzeslanek(l.head, l.items), auto: true })
  return out
}
export const drzewkoPrompt = (nb, temat = '') => `Jesteś korepetytorem prawa. Z poniższej notatki zrób drzewko decyzji, po którym student rozwiąże kazus${temat ? ` na temat: ${temat}` : ''}.

Zasady:
- Zaczynasz od pytania, na które da się odpowiedzieć „tak” albo „nie”. Każda odpowiedź prowadzi do następnego pytania albo do rozwiązania.
- Kolejność pytań jak przy rozwiązywaniu kazusu: najpierw to, co najszybciej zamyka sprawę.
- Bierz tylko treść z notatki. Nie dopisuj przepisów ani faktów, których w niej nie ma. Jeśli notatka podaje przepis, dopisz go w nawiasie przy rozwiązaniu.
- Najwyżej 7 pytań w głąb. Pytania i rozwiązania krótkie, do 15 słów.
- Odpowiedz wyłącznie drzewkiem w tym zapisie (każdy poziom to dwie spacje więcej), bez komentarzy:

Czy powstała szkoda?
  nie: Nie ma odpowiedzialności
  tak: Czy można przypisać winę?
    nie: Nie ma odpowiedzialności na zasadzie winy
    tak: Trzeba naprawić szkodę

<notatka>
${nb}
</notatka>`
export function czytajAI(t) {
  const s = t.replace(/\r/g, '').split('\n').filter(l => !/^\s*(```|:::)/.test(l) && l.trim()), a = s.findIndex(l => /\?\s*$/.test(l)), text = s.slice(Math.max(0, a)).join('\n'), d = czytaj(text)
  if (a < 0 || !d?.odp.length) throw new Error('W odpowiedzi nie ma drzewka. Skopiuj całą odpowiedź czatu.')
  return text
}
