// Dane dla widgetów na 14 dni do przodu, bo Android pokazuje je także wtedy, gdy nikt nie otwiera programu
import { BIG, TYPES, iso, isDue, parse, plural, streak } from './learn.js'
import { petLife, petMood } from './plan.js'
import { droga } from './droga.js'
export function widgetData({ db, notes }, now = new Date()) {
  const qs = notes.flatMap(n => (n.questions || []).filter(q => q.seen)), dni = {}, ile = db.settings.goal || 20
  for (let i = 0; i < 14; i++) {
    const d = new Date(now); d.setDate(d.getDate() + i); if (i) d.setHours(8, 0, 0, 0)
    const k = iso(d), l = petLife(db.pet, db.days, db.focus, d), s = streak(db.days, d).now, due = qs.filter(q => isDue(q, d.getTime())).length, z = db.days[k] || 0
    const e = (db.events || []).filter(e => BIG.includes(e.type) && e.date >= k).sort((a, b) => a.date.localeCompare(b.date))[0], left = e && Math.round((parse(e.date) - parse(k)) / 864e5)
    dni[k] = {
      m: petMood(l, s), serca: l.down ? 'zemdlał' : '♥'.repeat(l.hearts) + '♡'.repeat(5 - l.hearts), zrobione: Math.min(z, ile),
      czeka: due ? `${due} ${plural(due, 'pytanie czeka', 'pytania czekają', 'pytań czeka')}` : z >= ile ? 'Cel zrobiony!' : 'Zrób krótki quiz', cel: `Dzisiaj ${z} z ${ile}`, seria: s ? `${s} ${plural(s, 'dzień', 'dni', 'dni')} z rzędu` : 'Zacznij nową serię',
      ...(e ? { liczba: left ? String(left) : 'dziś', opis: left ? `${plural(left, 'dzień', 'dni', 'dni')}: ${e.title || TYPES[e.type][0]}` : e.title || TYPES[e.type][0] } : {}),
    }
  }
  const g = droga({ db, notes }, now)
  return { imie: db.pet?.name || 'apupit', droga: !g.next ? g.me.n : g.ready ? 'Egzamin czeka!' : `${g.me.n} ${g.pct}%`, styl: db.settings.widget || 'ciemny', ile, dni }
}
