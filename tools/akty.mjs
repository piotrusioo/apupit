// Buduje src/data/kc.json i kk.json z tekstów ujednoliconych Kancelarii Sejmu
// node tools/akty.mjs kc.pdf kk.pdf   (api.sejm.gov.pl: DU/1964/93 i DU/1997/553, tekst „U”)
import fs from 'node:fs'
import * as pdf from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readPdf } from '../src/lib/book.js'
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
// indeks górny zapisany jest jako [1]; przypisy i dopiski na marginesie mają mniejszą czcionkę
const items = l => {
  let y = 0
  return l.filter(x => !x.str.trim() || Math.abs(x.transform[3]) >= 11 || /^\[\d+[a-z]*\]$/.test(x.str.trim())).map(x => {
    if (!x.str.trim()) return x
    if (Math.abs(x.transform[3]) >= 11) { y = x.transform[5]; return { ...x, str: x.str.replace(/</g, '[Zmiana ogłoszona, sprawdź datę wejścia w życie] ').replace(/>/g, '') } }
    const t = [...x.transform]; t[5] = y; return { ...x, transform: t, height: 12, str: x.str.trim().slice(1, -1).replace(/\d/g, d => UP[d]) }
  })
}
const lib = { getDocument: o => ({ promise: pdf.getDocument(o).promise.then(d => ({ numPages: d.numPages, getMetadata: () => d.getMetadata(), getPage: async n => { const p = await d.getPage(n); return { getTextContent: async () => { const c = await p.getTextContent(); return { ...c, items: items(c.items) } }, getOperatorList: () => p.getOperatorList(), commonObjs: p.commonObjs, cleanup: () => p.cleanup() } } })) }) }
const META = [['kc', 'Kodeks cywilny', 'Prawo cywilne', 'Dz.U. 1964 nr 16 poz. 93, t.j. Dz.U. 2026 poz. 795'], ['kk', 'Kodeks karny', 'Prawo karne', 'Dz.U. 1997 nr 88 poz. 553, t.j. Dz.U. 2026 poz. 1342 ze zm.']]
for (const [i, [id, title, subject, src]] of META.entries()) {
  const b = await readPdf(lib, new Uint8Array(fs.readFileSync(process.argv[2 + i])))
  fs.writeFileSync(`src/data/${id}.json`, JSON.stringify({ id: id === 'kc' ? 'kodekscywilny' : 'kodekskarny', title, author: '', builtin: true, real: true, subject, source: `Tekst ujednolicony Kancelarii Sejmu (${src})`, pages: b.pages }))
  console.log(title, b.pages.length)
}
