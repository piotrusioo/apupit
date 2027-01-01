// Buduje src/data/*.json z tekstów ujednoliconych Kancelarii Sejmu (api.sejm.gov.pl, tekst „U”)
// node tools/akty.mjs kpc.pdf kro.pdf   Adresy: kc DU/1964/93, kk DU/1997/553, kpc DU/1964/296, kpk DU/1997/555, kro DU/1964/59, kpa DU/1960/168
import fs from 'node:fs'
import * as pdf from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readPdf } from '../src/lib/book.js'
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
// indeks górny zapisany jest jako [1] albo jako mała, podniesiona cyfra zaraz po numerze (k.r.o.); przypisy i dopiski na marginesie mają mniejszą czcionkę
const items = l => {
  let y = 0, base = 0, prev = ''
  const small = x => { const s = x.str.trim(), h = Math.abs(x.transform[3]), up = x.transform[5] - base, po = /(\d[a-z]?|dm)$/.test(prev); if (s) prev = s; if (h >= 11 && s) base = x.transform[5]; return /^\[\d+[a-z]*\]$/.test(s) || (h > 7 && h < 11 && /^\d+$/.test(s) && up > 3 && up < 7 && po) }
  return l.filter(x => { const up = small(x); return !x.str.trim() || Math.abs(x.transform[3]) >= 11 || up }).map(x => {
    if (!x.str.trim()) return x
    if (Math.abs(x.transform[3]) >= 11) { y = x.transform[5]; return { ...x, str: x.str.replace(/</g, '[Zmiana ogłoszona, sprawdź datę wejścia w życie] ').replace(/>/g, '') } }
    const t = [...x.transform]; t[5] = y; return { ...x, transform: t, height: 12, str: x.str.trim().replace(/[[\]]/g, '').replace(/\d/g, d => UP[d]) }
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
