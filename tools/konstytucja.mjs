// Buduje src/data/konstytucja.json z tekstu ujednoliconego Kancelarii Sejmu (api.sejm.gov.pl, DU/1997/483)
import fs from 'node:fs'
import * as lib from 'pdfjs-dist/legacy/build/pdf.mjs'
import { readPdf } from '../src/lib/book.js'
const b = await readPdf(lib, new Uint8Array(fs.readFileSync(process.argv[2])))
fs.mkdirSync('src/data', { recursive: true })
fs.writeFileSync('src/data/konstytucja.json', JSON.stringify({ id: 'konstytucjarp', title: 'Konstytucja RP', author: '', builtin: true, real: true, source: 'Tekst ujednolicony Kancelarii Sejmu (Dz.U. 1997 nr 78 poz. 483 ze zm.)', pages: b.pages }))
