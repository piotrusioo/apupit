// Zdjęcie zeszytu → notatka. Odczytuje AI (na kluczu użytkownika albo przez skopiowane polecenie), program tylko zmniejsza zdjęcia
import { improvePrompt } from './ai.js'
export const MAX = 6
export const zdjeciePrompt = (n = 1) => {
  const FORMAT = improvePrompt('').match(/Zapis notatki:[\s\S]*?(?=\n\n<notatka>)/)[0]
  return `Na ${n === 1 ? 'zdjęciu jest strona' : `zdjęciach są kolejne strony (${n})`} odręcznych notatek studenta prawa. Przepisz ${n === 1 ? 'ją' : 'je'} na komputer.

Zasady:
- Przepisz całą treść wiernie. Niczego nie dopisuj i nie poprawiaj merytorycznie, nawet jeśli wygląda na błąd.
- Nie zgaduj. Słowo, którego nie da się odczytać, zapisz jako [?]. Słowo, którego nie jesteś pewien, zapisz ze znakiem zapytania w nawiasie: zasiedzenie[?].
- Szczególnie uważaj na numery artykułów, daty i liczby. Gdy cyfra jest niewyraźna, dodaj [?].
- Skróty prawnicze (k.c., art., ust.) zostaw. Zwykłe skróty rozwiń tylko wtedy, gdy znaczenie jest oczywiste.
- Zachowaj układ: nagłówki jako ## i ###, wypunktowania jako listy, strzałki i schematy jako :::schemat albo :::mapa, tabele jako tabele. Podkreślenia i ramki z zeszytu oddaj pogrubieniem.
- Zacznij od # tytułu.
- Odpowiedz wyłącznie notatką w podanym zapisie, bez komentarzy.

${FORMAT}`
}
export const niepewne = s => (s.match(/\[\?\]/g) || []).length
export async function zmniejsz({ name = '', data }, max = 2200) {
  const url = URL.createObjectURL(new Blob([data])), im = new Image()
  try {
    await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error(/heic|heif/i.test(name) ? 'To zdjęcie jest w formacie HEIC. Zapisz je jako JPG albo zrób zrzut ekranu.' : 'Nie udało się otworzyć tego zdjęcia.')); im.src = url })
    const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s)
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.86)
  } finally { URL.revokeObjectURL(url) }
}
