// Zasłonięte fragmenty obrazka: każda zasłona to jedno pytanie. Położenie w procentach obrazka, żeby pasowało przy każdej wielkości
const num = (x, a, b) => Math.min(b, Math.max(a, +x || 0))
export const pola = n => (Array.isArray(n?.attrs?.zaslony) ? n.attrs.zaslony : []).filter(z => z && /^[a-z0-9]{1,40}$/i.test(z.id)).map(z => ({ id: z.id, x: num(z.x, 0, 100), y: num(z.y, 0, 100), w: num(z.w, 1, 100), h: num(z.h, 1, 100), t: String(z.t || '').slice(0, 200) }))
const walk = (n, f) => { f(n); (n.content || []).forEach(c => walk(c, f)) }, text = n => n.text || (n.content || []).map(text).join('')
export function obrazy(doc) {
  const out = [], had = new Set(); let sec = ''
  for (const b of doc?.content || []) {
    if (b.type === 'heading' && b.attrs?.level <= 2) sec = text(b).trim()
    walk(b, n => { if (n.type === 'image') for (const z of pola(n)) if (!had.has(z.id)) { had.add(z.id); out.push({ id: 'obr' + z.id, src: 'auto', type: 'obraz', q: 'Co jest pod znakiem zapytania?', answer: z.t || 'Zobacz na obrazku', pole: z.id, sec }) } })
  }
  return out
}
export function obrazDla(doc, id) { let r = null; if (doc) walk(doc, n => { if (!r && n.type === 'image' && pola(n).some(z => z.id === id)) r = { src: n.attrs.src, pola: pola(n) } }); return r }
