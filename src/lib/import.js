import { importDocx } from './docx-import.js'
import { importPptx } from './pptx-import.js'
import { improve } from './improve.js'
import { fromNB } from './nb.js'
import { plain } from './inline.js'
import { addNote, ensureQuestions, get, go, guessSubject, setDb, toast } from '../store.js'
import { czyWyzwanie, razem, rozpakuj } from './wyzwanie.js'
import { unpack } from './share.js'
export const EXT = ['docx', 'pptx', 'md', 'txt', 'apupit']
export async function importFiles(files, { quiz } = {}) {
  const made = []; let packs = 0, show = 0, empty = 0
  for (const f of files) {
    try {
      const ext = f.name.split('.').pop().toLowerCase(), title = f.name.replace(/\.[^.]+$/, '')
      if (ext === 'doc') throw new Error('stary format .doc. Otwórz go w Wordzie i zapisz jako .docx')
      if (ext === 'ppt') throw new Error('stary format .ppt. Otwórz go w PowerPoincie i zapisz jako .pptx')
      if (!EXT.includes(ext)) throw new Error('obsługiwane są pliki .docx, .pptx, .md, .txt i paczki .apupit')
      if (ext === 'apupit' && czyWyzwanie(new TextDecoder().decode(f.data))) { // zestaw od drugiej osoby albo odesłany wynik
        const w = rozpakuj(new TextDecoder().decode(f.data)), old = get().db.wyzwania.find(x => x.id === w.id)
        setDb(d => ({ wyzwania: old ? d.wyzwania.map(x => (x.id === w.id ? razem(x, w) : x)) : [w, ...d.wyzwania] })); go('start'); go('wyzwanie', { id: w.id }); toast(old ? 'Wynik dołączony do porównania.' : 'Zestaw wczytany. Teraz Twoja kolej.'); continue
      }
      if (ext === 'apupit') { const p = unpack(new TextDecoder().decode(f.data)), n = addNote({ ...p, src: p.title, nameBy: 'ja' }); packs++; made.push(n); continue }
      if (ext === 'pptx') { // prezentacja od razu staje się ułożoną notatką z pytaniami
        const p = await importPptx(f.data), src = p.title || title, n = addNote({ title: src, src, doc: improve(p.doc).doc, subject: guessSubject(src) || guessSubject(title) || guessSubject(p.doc.content.slice(0, 6).map(plain).join(' ')) })
        made.push(ensureQuestions(n.id)); show++; empty += p.empty; continue
      }
      const doc = ext === 'docx' ? await importDocx(f.data) : fromNB(new TextDecoder().decode(f.data))
      made.push(addNote({ title, src: title, doc, subject: guessSubject(title) || guessSubject(doc.content.slice(0, 4).map(plain).join(' ')) }))
    } catch (e) { toast(`Nie wczytano „${f.name}”: ${e.message}`) }
  }
  if (show && made.length === 1) {
    const n = made[0], k = n.questions.length, img = empty ? ` Slajdy z samym obrazkiem: ${empty}, z nich nie ma pytań.` : ''
    go(quiz && k ? 'quiz' : 'notatka', { id: n.id }); toast(k ? `Notatka z prezentacji gotowa. Pytania: ${k}.${img}` : `Notatka gotowa, ale na slajdach jest za mało tekstu na pytania.${img}`, quiz && k ? { label: 'Zobacz notatkę', run: () => go('notatka', { id: n.id }) } : k ? { label: 'Zrób quiz', run: () => go('quiz', { id: n.id }) } : undefined)
  }
  else if (packs && made.length === 1) { go('notatka', { id: made[0].id }); toast(`Paczka wczytana. Pytania w środku: ${made[0].questions.length}`, { label: 'Zrób quiz', run: () => go('quiz', { id: made[0].id }) }) }
  else if (made.length === 1) { go('notatka', { id: made[0].id }); toast('Notatka wczytana', { label: 'Zobacz propozycję ulepszenia', run: () => go('popraw', { id: made[0].id }) }) }
  else if (made.length) toast(`Wczytano notatki: ${made.length}`)
}
export const pickFiles = async () => importFiles(await window.api.pick({ name: 'Notatki i prezentacje', ext: [...EXT, 'ppt'], multi: true }))
export const pickSlides = async () => importFiles(await window.api.pick({ name: 'Prezentacja PowerPoint', ext: ['pptx', 'ppt'] }), { quiz: true })
