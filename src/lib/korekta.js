// Autokorekta bez internetu. Zmienia tylko to, co wynika z reguły; w razie wątpliwości zostawia tekst autora
import { OGONKI } from '../data/ogonki.js'
const bez = s => s.replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, ''), OGON = new Map(OGONKI.map(w => [bez(w), w]))
const L = '\\p{L}\\d', A = `(?<![${L}])`, Z = `(?![${L}])`
const list = s => s.trim().split(/\s+/), alt = a => [...a].sort((x, y) => y.length - x.length).join('|')
const PRZY = list('w we z ze na do od po za przed przez pod nad o u przy dla bez między wobec wśród spośród podczas według dzięki mimo spod sprzed ku poza obok oprócz wskutek przeciwko względem')
const FRAZY = ['na podstawie', 'na mocy', 'w wyniku', 'w ramach', 'za pomocą', 'w stosunku do', 'w przypadku', 'w trakcie', 'w celu', 'w skład', 'na czele', 'na terenie', 'na rzecz', 'w imieniu', 'z powodu', 'w myśl', 'zgodnie z', 'co do', 'w odniesieniu do', 'w oparciu o', 'za pośrednictwem', 'w obecności', 'w drodze', 'z tytułu', 'w zakresie', 'na skutek', 'w razie', 'w czasie', 'w związku z', 'do udziału w', 'w czasie trwania', 'wraz z']
// po tych słowach przecinka przed spójnikiem nie ma albo nie da się tego rozstrzygnąć
const BEZ = new Set(list('i oraz lub albo ani a czy bądź nie nawet tylko dopiero zwłaszcza szczególnie właśnie jedynie także również też już wtedy dlatego tak jako tym ledwie zaraz potem więc niż jak chyba mimo pomimo podczas ale lecz to zamiast jeszcze akurat głównie przede jednak jednakże szczególności razie przypadku przypadkach wypadku wypadkach mocą wyłącznie warunkiem czym że żeby aby ażeby iż bowiem natomiast zaś'))
const KTORY = 'któr(?:y|a|e|ą|ego|ej|emu|ym|ych|ymi)|którzy', DOP = /^któr(?:ego|ej|ych)$/i
const SPOJNIKI = 'że|żeby|ażeby|aby|iż|ponieważ|gdyż|bo|lecz|ale|czyli|więc|jeśli|jeżeli|gdy|gdyby|skoro|zanim|dopóki'
const ZLOZONE = 'mimo że|mimo iż|pomimo że|pomimo iż|chyba że|zwłaszcza że|tym bardziej że|podczas gdy|nawet jeśli|nawet jeżeli|nawet gdy|nawet gdyby'
const R_ZLOZ = new RegExp(`${A}(?:${ZLOZONE})${Z}`, 'giu'), R_SP = new RegExp(`${A}(?:${SPOJNIKI})${Z}`, 'giu')
const R_KT = new RegExp(`${A}(?:(${alt(FRAZY)}|${alt(PRZY)}) +)?(${KTORY})${Z}`, 'giu')
const R_CZY = new RegExp(`${A}(?:nie wiadomo|nie wiem|pytanie|sprawdzić|sprawdza|ustalić|ustala|zbadać|bada|rozstrzygnąć|rozstrzyga|ocenić|ocenia|zastanowić się|wątpliwe)( +)czy${Z}`, 'giu')
const SKR = new Set(list('prof późn nast orz wyr post rozp uchw konst zob tłum sygn wsp mies godz admin cyw karn wojew wyrok ustaw przyp literat podst')); SKR.delete('wyrok')
const pary = s => Object.fromEntries(s.trim().split(/\s*;\s*/).map(x => x.split('=')))
const SLOWA = pary(`wogóle=w ogóle;wogole=w ogóle;napewno=na pewno;narazie=na razie;odrazu=od razu;poprostu=po prostu;conajmniej=co najmniej;conajwyżej=co najwyżej;wkońcu=w końcu;naprzykład=na przykład;naprzyklad=na przykład;spowrotem=z powrotem;wziąść=wziąć;przedewszystkim=przede wszystkim;pozatym=poza tym;po za tym=poza tym;niewiem=nie wiem;niewiadomo=nie wiadomo;niemożna=nie można;niemoże=nie może;niejest=nie jest;niema być=nie ma być;niemusi=nie musi;nadzieji=nadziei;orginalny=oryginalny;orginał=oryginał;orginału=oryginału;żadko=rzadko;wskutego=wskutek tego;w skutek=wskutek;w raz z=wraz z;po mimo=pomimo;z przed=sprzed;z pod=spod;któży=którzy;ktory=który;ktora=która;ktore=które;ktorego=którego;ktorej=której;ktorym=którym;ktorych=których;ktorzy=którzy;ktoremu=któremu;ktorymi=którymi;rowniez=również;poniewaz=ponieważ;gdyz=gdyż;jezeli=jeżeli;jesli=jeśli;sie=się;moze=może;mozna=można;takze=także;nalezy=należy;byc=być;zostac=zostać;miec=mieć;ktos=ktoś;jakis=jakiś;wiecej=więcej;wylacznie=wyłącznie;panstwo=państwo;panstwa=państwa;panstwem=państwem;panstwie=państwie;panstwu=państwu;przestepstwo=przestępstwo;przestepstwa=przestępstwa;przestepstwem=przestępstwem;przestepstwie=przestępstwie;zobowiazanie=zobowiązanie;zobowiazania=zobowiązania;wlasnosc=własność;wlasnosci=własności;czynnosc=czynność;czynnosci=czynności;zdolnosc=zdolność;zdolnosci=zdolności;odpowiedzialnosc=odpowiedzialność;odpowiedzialnosci=odpowiedzialności;dzialanie=działanie;dzialania=działania;umowe=umowę;ustawe=ustawę;czesc=część;czesci=części;wiekszosc=większość;wiekszosci=większości;przyklad=przykład;zadośćuczynienie=zadośćuczynienie;precedensowy=precedensowy;precendens=precedens;precendensu=precedensu;kwestja=kwestia;conditio sine qua none=conditio sine qua non`)
for (const [k, v] of Object.entries(SLOWA)) if (k === v) delete SLOWA[k]
const R_SL = new RegExp(`${A}(?:${alt(Object.keys(SLOWA))})${Z}`, 'giu')
export const NAZWY = { przecinek: 'Przecinki', odstep: 'Odstępy', wielka: 'Wielkie litery', slowo: 'Literówki', znak: 'Cudzysłowy i myślniki' }
const big = s => s.charAt(0).toUpperCase() + s.slice(1)

// t: tekst akapitu; zdania: czy to zwykły akapit, w którym zdania zaczynają się wielką literą
export function poprawki(t, { zdania = true } = {}) {
  const out = [], put = (g, a, b, s) => out.push({ g, a, b, s }), chron = []
  // cytaty, adresy i maile zostają nietknięte
  for (const m of t.matchAll(/„[^”]*(?:”|$)|"[^"]*(?:"|$)|«[^»]*(?:»|$)|\S*(?:https?:|www\.|@)\S*|\S+\.(?:pl|com|eu|org|gov)(?:\/\S*)?(?![\p{L}\d])/giu)) chron.push([m.index, m.index + m[0].length])
  const przed = a => t.slice(0, a).replace(/ +$/, ''), slowoPrzed = s => (s.match(/[\p{L}\d]+$/u) || [''])[0]
  const przecinek = (a, min = 1) => { const s = przed(a); if (!s || !/[\p{L}\d)”%]$/u.test(s) || s.length === a || /(?:^|\s)[\p{L}\d]{1,3}\)$/u.test(s)) return; const w = slowoPrzed(s).toLowerCase(); if (BEZ.has(w)) return; const zd = s.split(/[.?!:;\n\uFFFC]\s*/).pop().trim(); if ((zd.match(/[\p{L}\d]+/gu) || []).length < min) return; put('przecinek', s.length, s.length, ',') }
  const zl = []; for (const m of t.matchAll(R_ZLOZ)) { zl.push([m.index, m.index + m[0].length]); przecinek(m.index) }
  for (const m of t.matchAll(R_SP)) { if (zl.some(([a, b]) => m.index >= a && m.index < b)) continue; const w = m[0].toLowerCase(); przecinek(m.index, w === 'więc' ? 3 : 1) }
  for (const m of t.matchAll(R_KT)) {
    // „organ, w skład którego”: przy nieznanym zwrocie nie wiadomo, gdzie stoi przecinek
    if (!m[1] && DOP.test(m[2])) { const w = przed(m.index).split(/\s+/); if (PRZY.includes((w.at(-2) || '').toLowerCase())) continue }
    przecinek(m.index)
  }
  for (const m of t.matchAll(R_CZY)) { const a = m.index + m[0].length - 3 - m[1].length; put('przecinek', a, a, ',') }
  for (const m of t.matchAll(/(?:^|[.?!]\s+)Po (?:pierwsze|drugie|trzecie|czwarte|piąte)(?= +(?!i |oraz )\p{L})/gu)) put('przecinek', m.index + m[0].length, m.index + m[0].length, ',')
  for (const m of t.matchAll(/,{2,}/g)) put('przecinek', m.index + 1, m.index + m[0].length, '')
  for (const m of t.matchAll(/(?<=\S) {2,}(?=\S)/g)) put('odstep', m.index + 1, m.index + m[0].length, '')
  for (const m of t.matchAll(/(?<=[\p{L}\d)”]) +(?=[,;:!?)](?:\s|$|\p{L})|\.(?:\s|$))/gu)) if (!/^:[)(DP]/.test(t.slice(m.index + m[0].length))) put('odstep', m.index, m.index + m[0].length, '')
  for (const m of t.matchAll(/\( +(?=\S)/g)) put('odstep', m.index + 1, m.index + m[0].length, '')
  for (const m of t.matchAll(/(?<=[\p{L}\d)”])[,;](?=\p{L})/gu)) put('odstep', m.index + 1, m.index + 1, ' ')
  for (const m of t.matchAll(/(?<=\p{Ll}{3})[.?!](?=\p{Lu}\p{Ll})/gu)) put('odstep', m.index + 1, m.index + 1, ' ')
  for (const m of t.matchAll(/(?<=[\p{L}\d)”.]) - (?=[\p{L}\d„(])/gu)) if (!/\d$/.test(t.slice(0, m.index)) || !/^\d/.test(t.slice(m.index + 3))) put('znak', m.index + 1, m.index + 2, '–')
  if (zdania) {
    for (const m of t.matchAll(/(\p{L}+)([.?!]) +(\p{Ll})(?=[\p{L} ])/gu)) if (m[2] !== '.' || (m[1].length > 3 && !SKR.has(m[1].toLowerCase()) && !/\.$/.test(t.slice(0, m.index)))) { const a = m.index + m[0].length - 1; put('wielka', a, a + 1, m[3].toUpperCase()) }
    if (/[.?!]\s*$/.test(t) && /^\p{Ll}[\p{L}]* /u.test(t) && /\p{L}{4,}[.?!]\s*$/u.test(t)) put('wielka', 0, 1, t[0].toUpperCase())
  }
  for (const m of t.matchAll(R_SL)) { const s = SLOWA[m[0].toLowerCase()]; if (m[0].length > 2 && m[0] === m[0].toUpperCase()) continue; put('slowo', m.index, m.index + m[0].length, /^\p{Lu}/u.test(m[0]) ? big(s) : s) }
  for (const m of t.matchAll(/(?<![\p{L}\d-])\p{L}?\p{Ll}{4,}(?![\p{L}\d-])/gu)) { const s = OGON.get(m[0].toLowerCase()); if (s && !SLOWA[m[0].toLowerCase()]) put('slowo', m.index, m.index + m[0].length, /^\p{Lu}/u.test(m[0]) ? big(s) : s) }
  const wolne = out.filter(e => !chron.some(([a, b]) => e.a < b && e.b > a || (e.a === e.b && e.a > a && e.a < b)))
  for (const m of t.matchAll(/"/g)) { const p = t[m.index - 1], ot = !p || /[\s(\[–—\uFFFC]/.test(p); if (!/\d/.test(p || '')) wolne.push({ g: 'znak', a: m.index, b: m.index + 1, s: ot ? '„' : '”' }) }
  // na jednym miejscu tylko jedna zmiana; literówka i wielka litera łączą się w jedną
  wolne.sort((x, y) => x.a - y.a || x.b - y.b); const r = []
  for (const e of wolne) { const p = r.at(-1); if (p && p.a === e.a && p.b === e.b && p.s === e.s) continue; if (p && e.a < p.b) { if (e.g === 'wielka') p.s = big(p.s); else if (p.g === 'wielka' && e.a === p.a) r[r.length - 1] = { ...e, s: big(e.s) }; continue } if (p && p.g === 'wielka' && e.g === 'slowo' && e.a === p.a) { r[r.length - 1] = { ...e, s: big(e.s) }; continue } r.push(e) }
  return r
}
export const zastosuj = (t, l) => [...l].reverse().reduce((s, e) => s.slice(0, e.a) + e.s + s.slice(e.b), t)
export const popraw = (t, o) => { for (let i = 0; i < 3; i++) { const l = poprawki(t, o); if (!l.length) break; t = zastosuj(t, l) } return t }
