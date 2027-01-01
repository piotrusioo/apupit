// Dom zwierzaka: pokój główny (db.pokoj) i po jednym pokoju na każdy przedmiot z notatek (db.pokoje)
export const SALE = {
  'Prawo konstytucyjne': { n: 'Gabinet w Sejmie', sciana: '#e9dcc3', styl: 'kolumny', podloga: ['#b9473f', 'dywan'], znak: 'M288 120h64M294 120V104h52v16M300 104a20 18 0 0 1 40 0M320 86V74' },
  'Prawo karne': { n: 'Sala rozpraw', sciana: '#d8cdbd', styl: 'boazeria', podloga: ['#8f6a4a', 'deski'], znak: 'M314 100a14 14 0 1 0-28 0 14 14 0 1 0 28 0M354 100a14 14 0 1 0-28 0 14 14 0 1 0 28 0M314 96q6-5 12 0' },
  'Prawo cywilne': { n: 'Kancelaria', sciana: '#cfdcea', styl: 'boazeria', podloga: ['#b98a5c', 'deski'], znak: 'M298 72h32l12 12v38h-44zM308 92h24M308 102h24M308 112h12' },
  'Prawo rodzinne': { n: 'Salon', sciana: '#f3dfe0', styl: '', podloga: ['#cfa377', 'deski'], znak: 'M290 98l30-26 30 26M298 94v28h44V94M320 117c-10-7-10-15-4-15 3 0 4 3 4 3s1-3 4-3c6 0 6 8-4 15z' },
  'Prawo rzymskie': { n: 'Atrium', sciana: '#ecd9bb', styl: 'kolumny', podloga: ['#d8c6a4', 'kafle'], znak: 'M298 74h44M304 80h32M308 80v36M320 80v36M332 80v36M300 120h40' },
  'Prawo administracyjne': { n: 'Urząd', sciana: '#d5e4dc', styl: 'lamperia', podloga: ['#a9b5ad', 'kafle'], znak: 'M312 74h16v16l10 14h-36l10-14zM296 106h48v10h-48z' },
  'Postępowanie cywilne': { n: 'Archiwum sądu', sciana: '#dcdfe6', styl: 'ksiazki', podloga: ['#8d93a0', 'kafle'], znak: 'M292 80h20l6 8h32v32h-58zM304 102h34' },
  'Postępowanie karne': { n: 'Prokuratura', sciana: '#d9d3dc', styl: 'lamperia', podloga: ['#75697e', 'dywan'], znak: 'M334 92a18 18 0 1 0-36 0 18 18 0 1 0 36 0M330 106l18 18' },
  'Prawo pracy': { n: 'Biuro', sciana: '#f0dfca', styl: '', podloga: ['#7f8ea0', 'dywan'], znak: 'M292 86h56v34h-56zM308 86v-8h24v8M292 100h56' },
  'Prawo handlowe': { n: 'Sala zarządu', sciana: '#dcd8ec', styl: 'boazeria', podloga: ['#5d5480', 'dywan'], znak: 'M292 74v46h58M304 112V98M318 112V88M332 112V78' },
  'Prawo UE': { n: 'Biuro w Brukseli', sciana: '#cddaf0', styl: 'lamperia', podloga: ['#355291', 'dywan'], znak: 'M320 72a24 24 0 1 1-.1 0', kropki: true },
  'Prawo międzynarodowe': { n: 'Ambasada', sciana: '#d3e5e8', styl: 'kolumny', podloga: ['#a9784f', 'deski'], znak: 'M344 96a24 24 0 1 0-48 0 24 24 0 1 0 48 0M296 96h48M320 72q-18 24 0 48M320 72q18 24 0 48' },
  'Teoria i historia prawa': { n: 'Biblioteka', sciana: '#dfe3cf', styl: 'ksiazki', podloga: ['#96683f', 'deski'], znak: 'M320 82q-14-10-32-6v40q18-4 32 6 14-10 32-6V76q-18-4-32 6zM320 82v40' },
}
export const sala = s => (s ? SALE[s] || { n: 'Pracownia', sciana: '#e3dccf', styl: '', podloga: ['#b48d66', 'deski'], znak: SALE['Teoria i historia prawa'].znak } : null)
export const sale = (notes, pokoje = {}) => ['', ...new Set([...notes.map(n => n.subject).filter(Boolean), ...Object.keys(pokoje).filter(k => Object.values(pokoje[k] || {}).some(Boolean))])]
export const uklad = (db, s) => (s ? db.pokoje?.[s] : db.pokoj) || {}
// Jedna rzecz stoi w jednym pokoju: postawiona tu, znika stamtąd. Kliknięta drugi raz wraca do schowka
export function postaw(db, s, slot, id) {
  const bez = p => Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k, v === id ? null : v])), on = uklad(db, s)[slot] === id
  const pokoj = bez(db.pokoj), pokoje = Object.fromEntries(Object.entries(db.pokoje || {}).map(([k, p]) => [k, bez(p)])); if (!on) { if (s) pokoje[s] = { ...pokoje[s], [slot]: id }; else pokoj[slot] = id }
  return { pokoj, pokoje }
}
export const gdzie = (db, id) => { if (Object.values(db.pokoj || {}).includes(id)) return ''; return Object.keys(db.pokoje || {}).find(k => Object.values(db.pokoje[k] || {}).includes(id)) ?? null }
