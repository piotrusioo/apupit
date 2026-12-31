// Co przypomnieć dzisiaj? Czysta funkcja: dane z dysku i godzina na wejściu, treść na wyjściu
// terminy jak w src/lib/powtorki.js
const DAY = 864e5, HOLD = [0.4, 1, 3, 7, 16, 35]
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const BIG = { egzamin: 'Egzamin', zerowka: 'Zerówka', kolokwium: 'Kolokwium', wejsciowka: 'Wejściówka' }
const due = (notes, now) => notes.reduce((s, n) => s + (n.questions || []).filter(q => q.seen && (now - q.last) / DAY >= (q.s || HOLD[q.box || 0])).length, 0)
const word = n => (n === 1 ? 'pytanie czeka' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'pytania czekają' : 'pytań czeka')
function reminder(db, notes, last, now = new Date()) {
  const s = { remind: true, remindAt: '18:00', goal: 20, ...db?.settings }, today = iso(now)
  if (!s.remind || last === today || now.toTimeString().slice(0, 5) < s.remindAt) return null
  const ev = (db?.events || []).filter(e => BIG[e.type]).map(e => ({ e, d: Math.round((day(e.date) - day(today)) / DAY) })).filter(x => [0, 1, 3, 7].includes(x.d)).sort((a, b) => a.d - b.d)[0]
  const n = due(notes, +now), done = db?.days?.[today] || 0
  if (!ev && !(n && done < s.goal)) return null
  return { title: ev ? `${BIG[ev.e.type]} ${ev.d === 0 ? 'dzisiaj' : ev.d === 1 ? 'jutro' : `za ${ev.d} dni`}` : `${n} ${word(n)}`, body: ev ? [ev.e.title, n && done < s.goal ? `${n} ${word(n)} na powtórkę.` : ''].filter(Boolean).join('. ') : done ? `Dzisiaj masz już ${done} odpowiedzi. Domkniesz powtórki?` : 'Kilka minut i seria leci dalej.', go: n ? 'quiz' : 'plan' }
}
module.exports = { reminder }
