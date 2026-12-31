// Buduje src/data/*.json z tekstów ujednoliconych Kancelarii Sejmu (api.sejm.gov.pl, tekst „U”)
// node tools/akty.mjs kpc.pdf kro.pdf   Adresy: kc DU/1964/93, kk DU/1997/553, kpc DU/1964/296, kpk DU/1997/555, kro DU/1964/59, kpa DU/1960/168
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
const META = {
  kc: ['kodekscywilny', 'Kodeks cywilny', 'Prawo cywilne', 'Dz.U. 1964 nr 16 poz. 93'], kk: ['kodekskarny', 'Kodeks karny', 'Prawo karne', 'Dz.U. 1997 nr 88 poz. 553'],
  kpc: ['kodekspostcywilnego', 'Kodeks postępowania cywilnego', 'Postępowanie cywilne', 'Dz.U. 1964 nr 43 poz. 296'], kpk: ['kodekspostkarnego', 'Kodeks postępowania karnego', 'Postępowanie karne', 'Dz.U. 1997 nr 89 poz. 555'],
  kro: ['kodeksrodzinny', 'Kodeks rodzinny i opiekuńczy', 'Prawo rodzinne', 'Dz.U. 1964 nr 9 poz. 59'], kpa: ['kodekspostadministracyjnego', 'Kodeks postępowania administracyjnego', 'Prawo administracyjne', 'Dz.U. 1960 nr 30 poz. 168'],
}
for (const f of process.argv.slice(2)) {
  const k = f.match(/([a-z]+)\.pdf$/)[1], [id, title, subject, src] = META[k], d = await pdf.getDocument({ data: new Uint8Array(fs.readFileSync(f)) }).promise, head = (await (await d.getPage(1)).getTextContent()).items.map(x => x.str).join(' ')
  const b = await readPdf(lib, new Uint8Array(fs.readFileSync(f)))
  fs.writeFileSync(`src/data/${k}.json`, JSON.stringify({ id, title, author: '', builtin: true, real: true, subject, source: `Tekst ujednolicony Kancelarii Sejmu (${src} ze zm.)`, pages: b.pages }))
  console.log(k, title, b.pages.length, head.match(/\d{4}-\d\d-\d\d/)?.[0], head.slice(0, 260))
}
