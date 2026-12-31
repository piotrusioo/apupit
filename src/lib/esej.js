// Styl eseju bez internetu: zamienia tylko zwroty, po których zdanie na pewno zostaje poprawne. Reszta trafia do wskazówek
const A = '(?<![\\p{L}\\d])', Z = '(?![\\p{L}\\d])', re = (s, f = 'giu') => new RegExp(A + '(?:' + s + ')' + Z, f), B = '\uE000', E = '\uE001'
const forms = (from, to, ends) => Object.fromEntries(ends.split(' ').map(e => { const [a, b = a] = e.split('/'); return [from + a.replace('-', ''), to + b.replace('-', '')] }))
const map = o => [Object.keys(o).sort((a, b) => b.length - a.length).join('|'), m => o[m.toLowerCase()]]
const PRAWO = '(?:przepis|artykuł|ustawa|konstytucja|kodeks|art\\. \\d+[a-z]*(?: (?:§|ust\\.) \\d+)?(?: (?:k\\.[a-z.]+|kc|kk|kpc|kpk|kpa|kro|konstytucji))?)', SAD = '(?:sąd|trybunał|sn|tk|nsa)'
// [grupa, wzór, zamiana]
const R = [
  ['potoczne', 'no więc|no to|a więc', () => 'zatem'], ['potoczne', 'no ale|tylko że', () => 'jednak'], ['potoczne', 'no bo', () => 'ponieważ'],
  ['wtrącenia', '(?:szczerze mówiąc|że tak powiem|tak jakby|po prostu|tak naprawdę|generalnie|fakt faktem|w sumie(?! \\d)|wiadomo(?!,? (?:że|co|jak|o))),?', () => ''],
  ['osoba', '(?:ja )?(?:uważam|myślę|sądzę), że', () => 'należy uznać, że'], ['osoba', 'wydaje mi się', () => 'wydaje się'], ['osoba', '(?:według|wg) mnie|jak dla mnie|moim zdaniem', () => 'w mojej ocenie'],
  ['prawnicze', `(${PRAWO}) mówi(?=,? że)`, (m, x) => x + ' stanowi'], ['prawnicze', `(${SAD}) powiedział(?=,? że)`, (m, x) => x + ' stwierdził'], ['prawnicze', '(?:pisze|jest napisane)(?=,? że)', () => 'wskazano'],
  ['prawnicze', '(kar[aęyąo]|karze) więzienia', (m, x) => x + ' pozbawienia wolności'], ['prawnicze', '(nie )?złam(ał|ała|ali|ały|ać|ie|ią)(?= (?:to |ten |te |tę |tego |tej )?(?:praw|przepis|konstytucj|umow|umów|ustaw|zakaz|zasad))', (m, n = '', x) => n + 'narusz' + { ał: 'ył', ała: 'yła', ali: 'yli', ały: 'yły', ać: 'yć', ie: 'y', ią: 'ą' }[x.toLowerCase()], 'pre'],
  ['potoczne', ...map({ ...forms('fajn', 'korzystn', 'y a e ego ej ą ym ych ymi emu ie'), ...forms('głupi', 'nietrafn', '-/y a e ego ej ą m/ym ch/ych mi/ymi emu'), ...forms('dosta', 'otrzyma', 'ł ła ło li ły ć') })],
  ['potoczne', ...map({ dostaje: 'otrzymuje', dostają: 'otrzymują', dostanie: 'otrzyma', dostaną: 'otrzymają' })],
  ['potoczne', ...map({ strasznie: 'bardzo', mega: 'bardzo', okropnie: 'bardzo', totalnie: 'całkowicie', kompletnie: 'całkowicie', 'na pewno': 'z pewnością', 'póki co': 'na razie', dużo: 'wiele', mnóstwo: 'wiele', też: 'również', żeby: 'aby', 'poza tym': 'ponadto', 'do tego jeszcze': 'ponadto', 'przez to, że': 'z uwagi na to, że', 'jakiś tam': 'pewien', 'jakaś tam': 'pewna', 'jakieś tam': 'pewne' })],
  ['potoczne', 'chyba(?!,? że)', () => 'prawdopodobnie'],
  ['poprawność', ...map({ 'na dzień dzisiejszy': 'obecnie', 'okres czasu': 'okres', 'okresu czasu': 'okresu', wziąść: 'wziąć', 'odnośnie tego': 'w odniesieniu do tego' })], ['poprawność', 'tą(?= \\p{L}+ę(?!\\p{L}))', () => 'tę'],
  ['skróty', 'np\\.', () => 'na przykład', 'dot'], ['skróty', 'm\\. ?in\\.', () => 'między innymi', 'dot'], ['skróty', 'tzn\\.', () => 'to znaczy', 'dot'], ['skróty', 'wg', () => 'według'], ['skróty', 'ok\\.(?= \\d)', () => 'około', 'dot'],
].map(([g, s, f, o]) => ({ g, f, re: o === 'dot' ? new RegExp(A + '(?:' + s + ')', 'giu') : re(s) }))
export const GRUPY = [['potoczne', 'Potoczne słowa', 'np. „bo” na „ponieważ”'], ['wtrącenia', 'Zbędne wtrącenia', 'np. „po prostu”, „w sumie”'], ['osoba', 'Bezosobowo', '„uważam, że” na „należy uznać, że”'], ['prawnicze', 'Język prawniczy', '„kara więzienia” na „kara pozbawienia wolności”'], ['poprawność', 'Poprawność', 'np. „okres czasu” na „okres”'], ['skróty', 'Skróty słownie', 'np. „np.” na „na przykład”']]
const up = s => s.charAt(0).toUpperCase() + s.slice(1), bare = s => s.replace(/[\uE000\uE001]/g, '')
function fixText(t, start, on, note) {
  const put = (g, from, to) => { const f = from.trim().toLowerCase(), k = f + '→' + to.toLowerCase(); note({ g, k, from: f, to: to.toLowerCase() }); return on(g, k) }
  // zdanie zaczyna się na początku akapitu albo po kropce, więc zamiana przejmuje wielką literę
  const first = (s, i) => (/^[\s\uE000\uE001]*$/.test(s.slice(0, i)) ? start : /[.!?]["”)]?\s+$/.test(bare(s.slice(0, i))))
  for (const r of R) t = t.replace(r.re, (...a) => {
    const m = a[0], i = a.find((x, k) => k && typeof x === 'number'), s = a[a.indexOf(i, 1) + 1], out = r.f(...a.slice(0, a.indexOf(i, 1))); if (/dosta/i.test(m) && /^ się/i.test(s.slice(i + m.length))) return m
    if (!put(r.g, m, out)) return m; const big = /^\p{Lu}/u.test(m) || first(s, i); return out ? B + (big ? up(out) : out) + E : big ? '\uE002' : ''
  })
  // „bo” i „ale” zależą od miejsca w zdaniu
  t = t.replace(/(\p{L}|\d|\uE001),? bo(?![\p{L}\d])/gu, (m, x) => (put('potoczne', 'bo', 'ponieważ') ? `${x}, ${B}ponieważ${E}` : m))
  t = t.replace(/(^|[.!?]\s+)Ale(?= )/gu, (m, x) => ((x || start) && put('potoczne', 'ale (na początku zdania)', 'jednak') ? `${x}${B}Jednak${E}` : m)).replace(/!+/g, m => (put('potoczne', '!', '.') ? '.' : m))
  return t.replace(/\uE002[\s,]*([\uE000]?)(\p{L})?/gu, (_, b, l = '') => b + l.toUpperCase()).replace(/ {2,}/g, ' ').replace(/ +([,.;:?])/g, '$1').replace(/,\s*,/g, ',')
}
const para = (n, on, note) => {
  let quote = false, before = '' // cytatów nie ruszamy
  const content = (n.content || []).flatMap(c => {
    if (c.type !== 'text') { before += ' '; return [c] }
    const out = c.text.split(/([„”"«»])/).map(p => { if (/^[„«]$/.test(p)) quote = true; else if (/^[”»]$/.test(p)) quote = false; else if (p === '"') quote = !quote; else if (!quote && p) { const r = fixText(p, !before.trim() || /[.!?]\s*$/.test(before), on, note); before += p; return r } before += p; return p }).join('')
    return [{ ...c, text: out }]
  })
  return { ...n, content }
}
const SKIP = n => n.type === 'heading' || n.type === 'blockquote' || n.type === 'table' || (n.type === 'ramka' && n.attrs?.kind === 'art')
const walk = (n, f) => (n.type === 'paragraph' ? f(n) : SKIP(n) || !n.content ? n : { ...n, content: n.content.map(c => walk(c, f)) })
const texts = (n, f) => ({ ...n, content: n.content?.flatMap(c => (c.type === 'text' ? f(c) : [texts(c, f)])) })
const clean = d => texts(d, c => { const text = bare(c.text); return text ? [{ ...c, text }] : [] })
const paint = d => texts(d, c => c.text.split(/(\uE000[^\uE001]*\uE001)/).filter(p => bare(p)).map(p => (p[0] === B ? { ...c, text: bare(p), marks: [...(c.marks || []).filter(m => m.type !== 'zak'), { type: 'zak', attrs: { kind: 'licz' } }] } : { ...c, text: bare(p) })))
export function esej(doc, grupy = {}, off = new Set()) {
  const m = new Map(), note = x => { const o = m.get(x.k); o ? o.n++ : m.set(x.k, { ...x, n: 1 }) }, d = walk(doc, n => para(n, (g, k) => grupy[g] !== false && !off.has(k), note))
  return { doc: clean(d), pokaz: paint(d), zmiany: [...m.values()].filter(x => grupy[x.g] !== false).sort((a, b) => b.n - a.n) }
}
// ---------- wskazówki: to musi zdecydować autor ----------
const plain = n => n.text || (n.content || []).map(plain).join(''), LUZ = { 'facet\\p{L}*|kole[sś]\\p{L}*|gości[ua]?': 'mężczyzna, sprawca albo strona', 'kas[ayęą]|fors[ayęą]': 'pieniądze albo środki', 'ściem\\p{L}*': 'wprowadzenie w błąd', 'masakr\\p{L}*': 'poważny problem', 'głupot\\p{L}*': 'błędny pogląd', 'wsadzi\\p{L}*|posadzi\\p{L}*': 'pozbawić wolności', 'super|spoko|ok': 'korzystny, właściwy', 'laska|laski|babka|babki': 'kobieta', 'wkurz\\p{L}*': 'budzić sprzeciw', 'ogarn\\p{L}*': 'zrozumieć albo uporządkować', 'ukra(?:dł|dła|ść)': 'dokonać kradzieży' }
export function wskazowki(doc) {
  const ps = (doc.content || []).filter(n => n.type === 'paragraph').map(plain).map(s => s.trim()).filter(Boolean), all = ps.join('\n'), heads = (doc.content || []).filter(n => n.type === 'heading').length, words = (all.match(/[\p{L}\d]+/gu) || []).length, out = []
  if (words < 25) return { words, out }
  const own = all.replace(/„[^”]*”|"[^"]*"/g, ' '), cut = s => (s.length > 70 ? s.slice(0, 67).trim() + '…' : s)
  for (const [k, v] of Object.entries(LUZ)) { const x = own.match(re(k)); if (x) out.push({ t: `„${x[0]}” brzmi potocznie.`, d: `Może: ${v}?` }) }
  const long = own.replace(/(art|ust|pkt|np|k|c|p|r|o|tzw|prof|dr|nr|poz)\./gi, '$1').split(/[.!?\n]+/).map(s => s.trim()).filter(s => (s.match(/[\p{L}\d]+/gu) || []).length > 35)
  long.slice(0, 3).forEach(s => out.push({ t: 'To zdanie ma ponad 35 słów.', d: `„${cut(s)}” Podziel je na dwa.` }))
  if (/(każdy|wszyscy) wie/i.test(own)) out.push({ t: '„Wszyscy wiedzą” to nie argument.', d: 'Podaj przepis, wyrok albo pogląd z podręcznika.' })
  if (words > 80) {
    if (ps.length < 3) out.push({ t: 'Tekst jest jednym blokiem.', d: 'Podziel go na wstęp, rozwinięcie i zakończenie.' })
    if (!/(celem|przedmiotem|tez[aąęy]|niniejsz|w pracy|esej)/i.test(ps[0] || '')) out.push({ t: 'We wstępie nie widać tezy.', d: 'Napisz w jednym zdaniu, co chcesz wykazać. Pomogą „Gotowe zwroty”.' })
    if (!/(podsumow|reasumuj|wnios|konklu|w świetle powyższ|ostatecznie)/i.test(ps.at(-1) || '')) out.push({ t: 'Brakuje wyraźnego zakończenia.', d: 'Wróć do tezy i napisz, co z argumentów wynika.' })
    if (!/art\.|§|ustaw|wyrok|kodeks|konstytucj/i.test(all)) out.push({ t: 'Nie ma żadnej podstawy prawnej.', d: 'Dodaj przepis albo orzeczenie, na którym opierasz argument.' })
    if (!/(z drugiej strony|przeciwn|jednak|można jednak|zarzut|odmienn)/i.test(all)) out.push({ t: 'Nie ma kontrargumentu.', d: 'Pokaż przeciwny pogląd i odpowiedz na niego. To mocno podnosi ocenę.' })
  }
  if (heads === 0 && words > 700) out.push({ t: 'Długi tekst bez śródtytułów.', d: 'Dwa albo trzy działy ułatwią czytanie.' })
  return { words, out }
}
export const ZWROTY = { Wstęp: ['Celem niniejszego eseju jest wykazanie, że ', 'Przedmiotem rozważań jest ', 'W niniejszej pracy bronię tezy, zgodnie z którą '], Argument: ['Po pierwsze, należy zauważyć, że ', 'Zgodnie z art. … ', 'Za takim stanowiskiem przemawia ', 'W doktrynie wskazuje się, że '], Kontrargument: ['Z drugiej strony można argumentować, że ', 'Odmienny pogląd zakłada, że ', 'Zarzut ten nie jest jednak przekonujący, ponieważ '], Zakończenie: ['Podsumowując, należy stwierdzić, że ', 'W świetle powyższych rozważań ', 'Z przedstawionych argumentów wynika, że '] }
export const essayPrompt = (nb, mocno) => `Jesteś redaktorem tekstów prawniczych na polskiej uczelni. Przerób poniższy tekst studenta prawa, napisany zwyczajnym językiem, na styl eseju prawniczego.

Zasady:
- Zachowaj tezę, argumenty, przykłady i poglądy autora. To ma być jego tekst, tylko lepiej napisany.
- Pisz rzeczowo i jasno. Zamień potoczne słowa na poprawną terminologię prawniczą, usuń wtrącenia i emocje. Nie nadymaj tekstu: krótkie zdanie jest lepsze od napuszonego.
- Nie dopisuj przepisów, wyroków, nazwisk, cytatów ani faktów, których nie ma w tekście. Gdzie przydałoby się źródło, wstaw [uzupełnij: jakie źródło].
- Jeśli coś w treści wygląda na błąd prawny, zostaw sens autora i wstaw [sprawdź: krótki powód].
- ${mocno ? 'Ułóż całość na nowo: wstęp z wyraźną tezą, rozwinięcie z jednym argumentem na akapit, kontrargument (tylko jeśli autor go podał, inaczej [uzupełnij: kontrargument]) i zakończenie, które wraca do tezy. Połącz akapity logicznymi przejściami.' : 'Zostaw układ akapitów i kolejność myśli. Popraw tylko język, interpunkcję i przejścia między zdaniami.'}
- Długość podobna do oryginału. Cytatów w cudzysłowie nie zmieniaj.
- Zostaw znaczniki [[obraz:N]].
- Odpowiedz wyłącznie gotowym tekstem: # tytuł, ewentualnie ## śródtytuły, zwykłe akapity rozdzielone pustą linią. Bez komentarzy.

<tekst>
${nb}
</tekst>`
