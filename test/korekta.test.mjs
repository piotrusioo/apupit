import test from 'node:test'
import assert from 'node:assert/strict'
import { popraw, poprawki } from '../src/lib/korekta.js'
import fs from 'node:fs'
test('korekta: przecinki', () => {
  for (const [a, b] of [
    ['Sąd uznał że umowa jest nieważna ponieważ brakowało formy.', 'Sąd uznał, że umowa jest nieważna, ponieważ brakowało formy.'],
    ['Organ który wydał decyzję może ją zmienić.', 'Organ, który wydał decyzję może ją zmienić.'],
    ['To ustawa w której są kary.', 'To ustawa, w której są kary.'], ['Przepis na podstawie którego wydano wyrok.', 'Przepis, na podstawie którego wydano wyrok.'],
    ['Umowa wiąże chyba że strony ją zmienią.', 'Umowa wiąże, chyba że strony ją zmienią.'], ['Zapłacił mimo że nie musiał.', 'Zapłacił, mimo że nie musiał.'],
    ['Trzeba sprawdzić czy sprawca wiedział.', 'Trzeba sprawdzić, czy sprawca wiedział.'], ['Po pierwsze sąd bada formę.', 'Po pierwsze, sąd bada formę.'],
    ['Organ w skład którego wchodzą posłowie.', 'Organ, w skład którego wchodzą posłowie.'], ['To jest ważne,, bo tak.', 'To jest ważne, bo tak.'], ['Kara jest surowa ale słuszna.', 'Kara jest surowa, ale słuszna.'],
  ]) assert.equal(popraw(a), b)
})
test('korekta: odstępy, wielkie litery, literówki i cudzysłowy', () => {
  for (const [a, b] of [
    ['Kodeks ,który  obowiązuje .', 'Kodeks, który obowiązuje.'], ['Pierwsze zdanie.Drugie zdanie. trzecie zdanie.', 'Pierwsze zdanie. Drugie zdanie. Trzecie zdanie.'],
    ['umowa jest ważna.', 'Umowa jest ważna.'], ['Umowa jest niewazna, a Wlasnosc trwa w sadzie.', 'Umowa jest nieważna, a Własność trwa w sadzie.'], ['Wogóle nie wiem ktory przepis.', 'W ogóle nie wiem, który przepis.'], ['Tak zwana "dobra wiara" - ważna.', 'Tak zwana „dobra wiara” – ważna.'],
    ['To koniec. wogóle nic.', 'To koniec. W ogóle nic.'], ['Zasada jest prosta ( tak mówi sąd ) .', 'Zasada jest prosta (tak mówi sąd).'],
  ]) assert.equal(popraw(a), b)
})
test('korekta: poprawnego tekstu nie rusza', () => {
  for (const t of ['Zgodnie z art. 415 k.c. sprawca odpowiada.', 'Np. umowa, tzw. przedwstępna, z 1964 r. zmieniona.', 'Kwota 3,5 zł i 1 000,50 zł.', 'Uznał, że tak, i że trzeba płacić.', 'Że tak jest, wiadomo.', 'W którym roku?', 'Osoba, przeciwko której toczy się sprawa', 'W razie gdy strona nie przyjdzie', 'Pisz na adres a.b@sad.pl albo wejdź na https://isap.sejm.gov.pl/a,b', 'Autor pisze: „uważam że tak ,bo tak”.', 'Podczas gdy sąd obraduje, strony czekają.', 'Sąd, a więc organ państwa.', 'Tylko gdy sprawca wiedział.', 'por. wyrok SN, sygn. akt III CZP 5/20', 'Lata 1997 - 2015', 'Zob. też prof. nowak', 'Ważne ze względu na termin.', 'pojęcie: osoba fizyczna'])
    assert.equal(popraw(t), t)
  assert.equal(popraw('pojęcie. definicja', { zdania: false }), 'pojęcie. definicja')
})
test('korekta: w poprawnym tekście kodeksu prawie nie wstawia przecinków', () => {
  const txt = n => n.text || (n.content || []).map(txt).join(''), j = JSON.parse(fs.readFileSync(new URL('../src/data/kc.json', import.meta.url))), p = j.pages.flatMap(x => x.nodes.filter(n => n.type === 'paragraph').map(txt))
  const n = p.flatMap(t => poprawki(t)).filter(e => e.g === 'przecinek').length; assert.ok(p.length > 1000 && n < 20, `${n} na ${p.length}`)
})
test('korekta: drugi raz nic nie zmienia', () => {
  const t = popraw('Sąd uznał że umowa ktora była ,nieważna  - "tak" .wogóle'); assert.deepEqual(poprawki(t), [])
})
