// Paczka dla znajomych: notatka z pytaniami, bez postępu i wcześniejszych wersji
import { fromAI } from './quiz.js'
import { plain } from './inline.js'
export const pack = n => JSON.stringify({ apupit: 'paczka', v: 1, title: n.title, subject: n.subject, doc: n.doc, questions: (n.questions || []).filter(q => q.type !== 'obraz').map(({ id, src, type, q, answer, wrong, explain, sec }) => ({ id, src, type, q, answer, wrong, explain, sec })) })
// z cudzego pliku bierzemy tylko znane pola; obrazki wyłącznie zapisane w środku
const tidy = n => { if (!n || typeof n.type !== 'string') return null; if (n.type === 'image' && !/^data:image\//.test(n.attrs?.src || '')) return null; const marks = (n.marks || []).filter(m => m.type !== 'link' || /^https?:/i.test(m.attrs?.href || '')); return { type: n.type, ...(n.attrs ? { attrs: n.attrs } : {}), ...(typeof n.text === 'string' ? { text: n.text } : {}), ...(marks.length ? { marks } : {}), ...(Array.isArray(n.content) ? { content: n.content.map(tidy).filter(Boolean) } : {}) } }
export function unpack(text) {
  let j; try { j = JSON.parse(text) } catch { throw new Error('plik jest uszkodzony') }
  if (j?.apupit !== 'paczka' || j.doc?.type !== 'doc') throw new Error('to nie jest paczka apupit')
  const doc = tidy(j.doc); if (!doc.content?.length) throw new Error('paczka jest pusta'); plain(doc)
  const raw = Array.isArray(j.questions) ? j.questions : [], ids = new Map(raw.map(q => [q?.type + '|' + q?.q, q]))
  const questions = fromAI(raw).map(q => { const o = ids.get(q.type + '|' + q.q); return o?.src === 'auto' && /^[a-z0-9]{1,12}$/.test(o.id) ? { ...q, id: o.id, src: 'auto' } : q })
  return { title: String(j.title || 'Notatka od znajomego').slice(0, 90), subject: String(j.subject || '').slice(0, 60), doc, questions }
}
