// Przypomnienia na telefon: na 14 dni do przodu, bo Android pokazuje je także przy zamkniętej aplikacji
import { BIG, TYPES, iso, isDue, parse, plural } from './learn.js'
export function reminders({ db, notes }, now = new Date()) {
  const qs = notes.flatMap(n => (n.questions || []).filter(q => q.seen)), [h, m] = (db.settings.remindAt || '18:00').split(':').map(Number), out = []
  for (let i = 0; i < 14; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m), k = iso(d); if (d <= now) continue
    const n = qs.filter(q => isDue(q, +d)).length, left = n && (db.days[k] || 0) < (db.settings.goal || 20) ? `${n} ${plural(n, 'pytanie czeka', 'pytania czekają', 'pytań czeka')}` : ''
    const e = (db.events || []).filter(e => BIG.includes(e.type)).map(e => ({ e, d: Math.round((parse(e.date) - parse(k)) / 864e5) })).filter(x => [0, 1, 3, 7].includes(x.d)).sort((a, b) => a.d - b.d)[0]
    if (!e && !left) continue
    out.push({ at: +d, go: left ? 'quiz' : 'plan', title: e ? `${TYPES[e.e.type][0]} ${e.d === 0 ? 'dzisiaj' : e.d === 1 ? 'jutro' : `za ${e.d} dni`}` : left, body: e ? [e.e.title, left && `${left} na powtórkę.`].filter(Boolean).join('. ') : `${db.pet?.name || 'apupit'} czeka na krótki quiz.` })
  }
  return out
}
