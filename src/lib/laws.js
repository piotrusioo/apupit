// Przepisy: rozpoznawanie „art. 10 ust. 1 Konstytucji” w tekście i treść artykułu
import { plain } from './inline.js'
export const LAWS = {
  kon: { id: 'konstytucjarp', short: 'Konstytucja RP', load: () => import('../data/konstytucja.json'), as: '7.01.2015 r.' },
  kc: { id: 'kodekscywilny', short: 'Kodeks cywilny', load: () => import('../data/kc.json'), as: '3.11.2026 r.' },
  kk: { id: 'kodekskarny', short: 'Kodeks karny', load: () => import('../data/kk.json'), as: '23.11.2026 r.' },
}
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹', NUM = '\\d+[a-z]{0,2}(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]+[a-z]?|\\[\\d+\\]|\\^\\d+)?'
export const normArt = s => s.replace(/(?:\[|\^)(\d+)\]?/, (_m, d) => [...d].map(x => UP[x]).join(''))
const SUB = '(?:[\\s,]*(?:ust\\.?|u\\.|§|pkt\\.?|lit\\.?|zd\\.?|i|oraz|[-–])\\s*(?:\\d+[a-z]?|[a-z]\\b)\\)?\\.?|\\s*,\\s*\\d+[a-z]?(?=\\s*(?:,|i\\s|[Kk]))){0,8}'
// skrót kodeksu stoi zaraz po numerze; „k.p.c.” czy „k.k.w.” to inne ustawy
const NAME = [['kon', /^\s*(?:Konstytucj[aię](?:\s+RP)?|Konst\.)/i], ['', /^\s*(?:k\.?\s?p\.?\s?[ackw]|k\.?\s?r\.?\s?o|k\.?\s?s\.?\s?h|k\.?\s?k\.?\s?[ws]|k\.?\s?w|k\.?\s?p|k\.?\s?z|ustaw|rozporz|dyrekt|TFUE|TUE|Trakt|EKPC|Kodeksu (?!cywiln|karnego(?! skarb| wykon))|prawa? )/i], ['kc', /^\s*(?:k\.?\s?c\b|Kodeksu cywiln)/i], ['kk', /^\s*(?:k\.?\s?k\b|Kodeksu karnego)/i]]
export function findRefs(s, def = '') {
  const out = [], re = new RegExp(`(?<![\\p{L}\\d])art\\.?\\s*(${NUM})(${SUB})`, 'giu')
  for (const m of s.matchAll(re)) {
    const end = m.index + m[0].length, rest = s.slice(end, end + 40), named = NAME.find(([, r]) => r.test(rest))
    const law = named ? named[0] : def; if (!law) continue
    const tail = named ? rest.match(named[1])[0].length : 0, dot = named && /^k/i.test(rest.trim()) && s[end + tail] === '.' ? 1 : 0
    out.push({ a: m.index, b: end + tail + dot, law, art: normArt(m[1]) })
  }
  return out
}
export const lawOfSubject = s => (/konstytuc/i.test(s) ? 'kon' : /post[eę]p/i.test(s) ? '' : /cywil|zobowi|rzeczow|spadk/i.test(s) ? 'kc' : /karn/i.test(s) ? 'kk' : '')
const HEAD = /^(KSIĘGA|TYTUŁ|DZIAŁ|Rozdział|Oddział|CZĘŚĆ)\b/
export function indexLaw(b) {
  const map = new Map(); let cur = null, sec = ''
  for (const p of b.pages) for (const n of p.nodes) {
    const t = plain(n).replace(/\s+/g, ' ').trim(), m = t.match(new RegExp(`^Art\\.\\s*(${NUM})\\s*\\.\\s*`))
    if (!t) continue
    if (m) { cur = { art: m[1], page: p.n, sec, text: [t.slice(m[0].length)] }; if (!map.has(m[1])) map.set(m[1], cur); continue }
    if (n.type === 'heading' || HEAD.test(t)) { sec = HEAD.test(t) ? '' : t; cur = null; continue }
    if (!cur) { if (!sec && t.length < 160) sec = t; continue }
    const last = cur.text.at(-1)
    if (last !== '' && !/[.;:!?)”]$/.test(last) && !/^(§|\d+[a-z]?[).])/.test(t)) cur.text[cur.text.length - 1] = last + ' ' + t; else if (last === '') cur.text[0] = t; else cur.text.push(t)
  }
  return map
}
const cache = {}
export async function article(law, art) { cache[law] ||= LAWS[law].load().then(x => indexLaw(x.default)); return (await cache[law]).get(art) }
