// Przepisy: rozpoznawanie „art. 10 ust. 1 Konstytucji” w tekście i treść artykułu
import { plain } from './inline.js'
export const LAWS = {
  kon: { id: 'konstytucjarp', short: 'Konstytucja RP', load: () => import('../data/konstytucja.json'), as: '7.01.2015 r.' },
  kc: { id: 'kodekscywilny', short: 'Kodeks cywilny', load: () => import('../data/kc.json'), as: '3.11.2026 r.' },
  kk: { id: 'kodekskarny', short: 'Kodeks karny', load: () => import('../data/kk.json'), as: '23.11.2026 r.' },
  kpc: { id: 'kodekspostcywilnego', short: 'Kodeks postępowania cywilnego', load: () => import('../data/kpc.json'), as: '9.12.2026 r.' },
  kpk: { id: 'kodekspostkarnego', short: 'Kodeks postępowania karnego', load: () => import('../data/kpk.json'), as: '31.12.2026 r.' },
  kro: { id: 'kodeksrodzinny', short: 'Kodeks rodzinny i opiekuńczy', load: () => import('../data/kro.json'), as: '10.07.2026 r.' },
  kpa: { id: 'kodekspostadministracyjnego', short: 'Kodeks postępowania administracyjnego', load: () => import('../data/kpa.json'), as: '12.12.2025 r.' },
}
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹', NUM = '\\d+[a-z]{0,2}(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]+[a-z]?|\\[\\d+\\]|\\^\\d+)?'
export const normArt = s => s.replace(/(?:\[|\^)(\d+)\]?/, (_m, d) => [...d].map(x => UP[x]).join(''))
const SUB = '(?:[\\s,]*(?:ust\\.?|u\\.|§|pkt\\.?|lit\\.?|zd\\.?|i|oraz|[-–])\\s*(?:\\d+[a-z]?|[a-z]\\b)\\)?\\.?|\\s*,\\s*\\d+[a-z]?(?=\\s*(?:,|i\\s|[Kk]))){0,8}'
// skrót kodeksu stoi zaraz po numerze; „k.p.c.” czy „k.k.w.” to inne ustawy
const NAME = [['kon', /^\s*(?:Konstytucj[aię](?:\s+RP)?|Konst\.)/i], ['kpc', /^\s*(?:k\.?\s?p\.?\s?c\b|Kodeksu postępowania cywiln)/i], ['kpk', /^\s*(?:k\.?\s?p\.?\s?k\b|Kodeksu postępowania karn)/i], ['kpa', /^\s*(?:k\.?\s?p\.?\s?a\b|Kodeksu postępowania admin)/i], ['kro', /^\s*(?:k\.?\s?r\.?\s?(?:i\s?)?o\b|Kodeksu rodzinn)/i], ['', /^\s*(?:k\.?\s?p\.?\s?w|k\.?\s?s\.?\s?h|k\.?\s?k\.?\s?[ws]|k\.?\s?w|k\.?\s?p|k\.?\s?z|ustaw|rozporz|dyrekt|TFUE|TUE|Trakt|EKPC|Kodeksu (?!cywiln|karnego(?! skarb| wykon))|prawa? )/i], ['kc', /^\s*(?:k\.?\s?c\b|Kodeksu cywiln)/i], ['kk', /^\s*(?:k\.?\s?k\b|Kodeksu karnego)/i]]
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
export const lawOfSubject = s => (/konstytuc/i.test(s) ? 'kon' : /post[eę]p/i.test(s) ? (/cywil/i.test(s) ? 'kpc' : /karn/i.test(s) ? 'kpk' : /admin/i.test(s) ? 'kpa' : '') : /rodzin/i.test(s) ? 'kro' : /cywil|zobowi|rzeczow|spadk/i.test(s) ? 'kc' : /karn/i.test(s) ? 'kk' : '')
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
const whole = law => (cache[law] ||= LAWS[law].load().then(x => indexLaw(x.default)))
export const article = async (law, art) => (await whole(law)).get(art)
export const lawPages = async law => [...(await whole(law)).values()].map(a => ({ n: a.art, nodes: [{ type: 'text', text: a.text.join(' ') }] }))
