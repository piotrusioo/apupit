import { toNB, fromNB } from './nb.js'
import { fromAI } from './quiz.js'

// Z którego AI korzysta program; każde ma własny klucz i model
export const AI = {
  gemini: { nazwa: 'Gemini', firma: 'Google', modele: [['gemini-3.8-flash', 'Gemini 3.8 Flash (ma darmowy limit)'], ['gemini-4-carbon', 'Gemini 4 Carbon (dokładniejszy, płatny)']] },
  anthropic: { nazwa: 'Claude', firma: 'Anthropic', modele: [['claude-opus-5-6', 'Claude Opus 5.6 (najdokładniejszy)'], ['claude-sonnet-5-6', 'Claude Sonnet 5.6 (tańszy)'], ['claude-haiku-5-5', 'Claude Haiku 5.5 (najtańszy)']] },
}
export const aiKto = s => { const kto = s.aiKto === 'gemini' ? 'gemini' : 'anthropic'; return { kto, firma: AI[kto].firma, model: kto === 'gemini' ? s.modelGemini || AI.gemini.modele[0][0] : s.model } }

const FORMAT = `Zapis notatki:
# Tytuł, ## Dział, ### Podpunkt
Zwykły akapit, **pogrubienie**, *kursywa*, listy "- " i "1. " (zagnieżdżenie: dwie spacje), listy zadań "- [ ] ", tabele z kreskami |.
Zakreślacze w tekście (stałe znaczenie kolorów): {def:pojęcie} {art:art. 4 ust. 1} {licz:21 lat} {wyj:z wyjątkiem ...}
Ramki, każda kończy się linią ":::":
:::def Nazwa pojęcia
:::art Art. 4 ust. 1 Konstytucji
:::wyj Uwaga
:::kazus Tytuł kazusu
:::pig W pigułce
Mapa myśli (wcięcia po dwie spacje), schemat krok po kroku (każdy krok w nowej linii), oś czasu ("data | wydarzenie"):
:::mapa
Temat
  Gałąź
    Szczegół
:::
:::schemat Tytuł
:::os Tytuł
Drzewko decyzji do kazusów (wcięcia po dwie spacje, odpowiedzi „tak:” i „nie:”):
:::drzewko Tytuł
Czy powstała szkoda?
  nie: Nie ma odpowiedzialności
  tak: Czy jest wina?
    nie: Nie ma odpowiedzialności na zasadzie winy
    tak: Trzeba naprawić szkodę
:::
Wykres (slupki, kolo albo linia; "etykieta; liczba"):
:::wykres slupki Tytuł
Sejm; 21
Senat; 30
:::`

export const improvePrompt = nb => `Jesteś doświadczonym korepetytorem prawa. Przerób notatkę studenta prawa na taką, z której wzrokowiec nauczy się najszybciej.

Zasady:
- Zachowaj całą treść merytoryczną. Porządkuj, skracaj zbędne słowa, dziel na działy, ale nie usuwaj informacji, przykładów, wyroków ani dat.
- Nie dopisuj przepisów, wyroków ani faktów, których nie ma w notatce. Jeśli coś wygląda na błąd albo jest nieaktualne, zostaw treść autora i dodaj ramkę :::wyj Do sprawdzenia z krótkim wyjaśnieniem.
- Popraw literówki i interpunkcję. Treść przepisów cytuj dokładnie tak, jak w notatce.
- Zacznij od # tytułu i ramki :::pig z 4–8 najważniejszymi rzeczami.
- Przepisy dawaj w ramki :::art, kluczowe definicje w :::def, pułapki egzaminacyjne i wyjątki w :::wyj.
- Porównania i serie pojęć dawaj w tabele. Wyliczenia (3–9 elementów) pokaż jako :::mapa, procedury jako :::schemat, daty jako :::os, przesłanki sprawdzane po kolei jako :::drzewko, porównywalne liczby jako :::wykres.
- Zakreślaczy używaj oszczędnie: najwyżej kilka na akapit.
- Na końcu dodaj ## Sprawdź się z listą zadań "- [ ] ".
- Zostaw znaczniki [[obraz:N]] w odpowiednich miejscach.
- Odpowiedz wyłącznie notatką w podanym zapisie, bez komentarzy.

${FORMAT}

<notatka>
${nb}
</notatka>`

export const quizPrompt = (nb, n = 25) => `Jesteś egzaminatorem na studiach prawniczych. Ułóż ${n} pytań wyłącznie na podstawie poniższej notatki.

Zasady:
- Około 60% pytań jednokrotnego wyboru (type "abcd", dokładnie 3 błędne odpowiedzi w "wrong", wiarygodne i podobnej długości), reszta: "tf" (answer to "Prawda" albo "Fałsz"), "wpisz" (krótka odpowiedź, 1–3 słowa), "fiszka" (pytanie otwarte) i 2–4 "kazus" (krótki stan faktyczny z pytaniem, w answer rozwiązanie z podstawą prawną z notatki).
- Sprawdzaj rozumienie, wyjątki i liczby, a nie numerację notatki.
- W "explain" jedno lub dwa zdania, dlaczego odpowiedź jest poprawna.
- Odpowiedz wyłącznie poprawnym JSON: {"pytania":[{"type":"abcd","q":"...","answer":"...","wrong":["...","...","..."],"explain":"...","sec":"dział notatki"}]}

<notatka>
${nb}
</notatka>`

export const casesPrompt = (nb, n = 3) => `Jesteś egzaminatorem na studiach prawniczych. Ułóż ${n} kazusy do ćwiczenia na podstawie poniższej notatki.

Zasady:
- Każdy kazus ma krótki, realistyczny stan faktyczny (3–6 zdań) i jedno pytanie, z jedną obronioną odpowiedzią.
- Podstawę prawną bierz z notatki. Nie dopisuj przepisów ani wyroków, których w niej nie ma.
- Rozwiązanie rozpisz na cztery kroki: "key" (istotne fakty), "rule" (przepis i przesłanki), "apply" (podstawienie faktów pod przesłanki), "end" (wniosek).
- Odpowiedz wyłącznie poprawnym JSON: {"kazusy":[{"title":"...","facts":"...","ask":"...","key":"...","rule":"...","apply":"...","end":"..."}]}

<notatka>
${nb}
</notatka>`
export function readCases(answer) {
  let j; try { j = JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1)) } catch { throw new Error('Nie udało się odczytać kazusów. Skopiuj całą odpowiedź czatu, od pierwszego do ostatniego nawiasu.') }
  const s = v => (typeof v === 'string' ? v.trim() : ''), k = (Array.isArray(j.kazusy) ? j.kazusy : []).map(x => ({ title: s(x?.title) || 'Kazus', facts: s(x?.facts), ask: s(x?.ask), key: s(x?.key), rule: s(x?.rule), apply: s(x?.apply), end: s(x?.end) })).filter(x => x.facts && x.end)
  if (!k.length) throw new Error('W odpowiedzi nie ma kazusów.'); return k
}

export const improveInput = doc => { const { text, images } = toNB(doc); return { prompt: improvePrompt(text), images } }
export function readImproved(answer, images) {
  const t = answer.trim().replace(/^```\w*\n/, '').replace(/\n```$/, '')
  if (t.length < 40) throw new Error('Odpowiedź jest pusta albo za krótka. Wklej całą odpowiedź czatu.')
  return fromNB(t, images)
}
export function readQuiz(answer) {
  const a = answer.indexOf('{'), b = answer.lastIndexOf('}')
  let j
  try { j = JSON.parse(answer.slice(a, b + 1)) } catch { throw new Error('Nie udało się odczytać pytań. Skopiuj całą odpowiedź czatu, od pierwszego do ostatniego nawiasu.') }
  const q = fromAI(j.pytania || j.questions)
  if (!q.length) throw new Error('W odpowiedzi nie ma pytań.')
  return q
}
