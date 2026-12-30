import { importDocx } from './docx-import.js'
import { fromNB } from './nb.js'
import { plain } from './inline.js'
import { addNote, go, guessSubject, toast } from '../store.js'
import { unpack } from './share.js'
export const EXT = ['docx', 'md', 'txt', 'apupit']
export async function importFiles(files) {
  const made = []; let packs = 0
  for (const f of files) {
    try {
      const ext = f.name.split('.').pop().toLowerCase(), title = f.name.replace(/\.[^.]+$/, '')
      if (ext === 'doc') throw new Error('stary format .doc. Otwórz go w Wordzie i zapisz jako .docx')
      if (!EXT.includes(ext)) throw new Error('obsługiwane są pliki .docx, .md, .txt i paczki .apupit')
      if (ext === 'apupit') { const p = unpack(new TextDecoder().decode(f.data)), n = addNote({ ...p, src: p.title, nameBy: 'ja' }); packs++; made.push(n); continue }
      const doc = ext === 'docx' ? await importDocx(f.data) : fromNB(new TextDecoder().decode(f.data))
      made.push(addNote({ title, src: title, doc, subject: guessSubject(title) || guessSubject(doc.content.slice(0, 4).map(plain).join(' ')) }))
    } catch (e) { toast(`Nie wczytano „${f.name}”: ${e.message}`) }
  }
  if (packs && made.length === 1) { go('notatka', { id: made[0].id }); toast(`Paczka wczytana. Pytania w środku: ${made[0].questions.length}`, { label: 'Zrób quiz', run: () => go('quiz', { id: made[0].id }) }) }
  else if (made.length === 1) { go('notatka', { id: made[0].id }); toast('Notatka wczytana', { label: 'Zobacz propozycję ulepszenia', run: () => go('popraw', { id: made[0].id }) }) }
  else if (made.length) toast(`Wczytano notatki: ${made.length}`)
}
export const pickFiles = async () => importFiles(await window.api.pick({ name: 'Notatki', ext: EXT, multi: true }))
