// Terminy powtórek algorytmem FSRS 4.5 (open-spaced-repetition, domyślne parametry). Dla każdego pytania osobno:
// s to liczba dni, po których pamiętasz je z szansą 90%, d to trudność od 1 do 10
const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755]
const DAY = 864e5, OLD = [0.4, 1, 3, 7, 16, 35], lim = (x, a, b) => Math.min(b, Math.max(a, x)), D0 = g => W[4] - (g - 3) * W[5]
// pytania sprzed zmiany zaczynają od odstępu, który miały
export const hold = q => q.s || OLD[q.box || 0]
export const recall = (s, days) => (1 + ((19 / 81) * days) / s) ** -0.5
export function step(q, ok, now = Date.now()) {
  const g = ok === true ? 3 : ok ? 2 : 1, r2 = x => Math.round(x * 100) / 100
  if (!q.seen) return { s: r2(W[g - 1]), d: r2(lim(D0(g), 1, 10)) }
  const s = hold(q), d = q.d || 5, t = Math.max(0, (now - (q.last || now)) / DAY), r = recall(s, t), nd = r2(lim(W[7] * D0(3) + (1 - W[7]) * (d - W[6] * (g - 3)), 1, 10))
  // kolejna odpowiedź w tej samej sesji nie wydłuża odstępu, a pomyłka zawsze go skraca
  if (g > 1 && t < 0.25) return { s: r2(g === 3 ? Math.max(s, Math.min(1, s * 2)) : s), d: q.d || 5 }
  const ns = g === 1 ? Math.min(s, W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * Math.exp(W[14] * (1 - r))) : s * (1 + Math.exp(W[8]) * (11 - d) * s ** -W[9] * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1))
  return { s: r2(lim(ns, 0.3, 365)), d: nd }
}
