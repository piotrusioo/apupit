// Dźwięki rysowane w locie, bez plików. Każdy zwierzak ma swój głos, a za każdym razem trochę inną wysokość
const env = (c, t, d, v, a = 0.03) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + d); return g }
const slide = (p, t, d, list) => { p.setValueAtTime(list[0], t); list.slice(1).forEach((v, i) => p.linearRampToValueAtTime(v, t + (d * (i + 1)) / (list.length - 1))) }
// Miau: piłokształtna struna głosowa i dwa rezonanse, które „otwierają pyszczek” w środku
function meow(c, out, t, d, pitch, open, v = 0.5) {
  const o = c.createOscillator(), g = env(c, t, d, v, d * 0.18), lfo = c.createOscillator(), deep = c.createGain(); o.type = 'sawtooth'; slide(o.frequency, t, d, pitch); lfo.frequency.value = 7; deep.gain.value = pitch[0] * 0.018; lfo.connect(deep).connect(o.frequency)
  for (const [f, q, k] of [[open, 5, 1], [open.map(x => x * 2.3), 7, 0.45]]) { const b = c.createBiquadFilter(), m = c.createGain(); b.type = 'bandpass'; b.Q.value = q; slide(b.frequency, t, d, f); m.gain.value = k; o.connect(b).connect(m).connect(g) }
  g.connect(out); for (const x of [o, lfo]) { x.start(t); x.stop(t + d + 0.02) }
}
function chirp(c, out, t, d, pitch, v = 0.16, type = 'sine') { const o = c.createOscillator(), g = env(c, t, d, v, 0.008); o.type = type; slide(o.frequency, t, d, pitch); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02) }
function purr(c, out, t, d) { const o = c.createOscillator(), a = c.createGain(), l = c.createOscillator(), k = c.createGain(), f = c.createBiquadFilter(), g = env(c, t, d, 0.4, 0.15); o.type = 'sawtooth'; o.frequency.value = 52; a.gain.value = 0.5; l.frequency.value = 23; k.gain.value = 0.5; l.connect(k).connect(a.gain); f.type = 'lowpass'; f.frequency.value = 420; o.connect(a).connect(f).connect(g).connect(out); for (const x of [o, l]) { x.start(t); x.stop(t + d + 0.02) } }
export const VOICE = {
  kotek: (c, o, t, k) => meow(c, o, t, 0.62, [560 * k, 760 * k, 690 * k, 470 * k], [800, 1500, 1200, 700]),
  gapcio: (c, o, t, k) => { meow(c, o, t, 0.16, [430 * k, 640 * k], [700, 1300]); meow(c, o, t + 0.2, 0.42, [520 * k, 980 * k, 900 * k], [900, 1900, 1500]) },
  amant: (c, o, t, k) => { meow(c, o, t, 0.75, [390 * k, 520 * k, 500 * k, 330 * k], [650, 1200, 1050, 600]); purr(c, o, t + 0.6, 1) },
  chomik: (c, o, t, k) => [0, 0.11, 0.2, 0.36].forEach((x, i) => chirp(c, o, t + x, i === 3 ? 0.13 : 0.07, [2100 * k, (i === 3 ? 3300 : 2900) * k, 2300 * k])),
}
export const GAME = {
  zbij: (c, o, t, n = 1) => chirp(c, o, t, 0.13, [440 * 2 ** (Math.min(n, 8) / 6), 660 * 2 ** (Math.min(n, 8) / 6)], 0.12, 'triangle'),
  dobrze: (c, o, t) => [523, 659, 784].forEach((f, i) => chirp(c, o, t + i * 0.08, 0.2, [f, f], 0.12, 'triangle')),
  zle: (c, o, t) => chirp(c, o, t, 0.28, [240, 150], 0.16, 'triangle'),
  wygrana: (c, o, t) => [523, 659, 784, 1047].forEach((f, i) => chirp(c, o, t + i * 0.11, i === 3 ? 0.5 : 0.18, [f, f], 0.14, 'triangle')),
}
let ctx
export function play(f, ...a) {
  try { ctx ||= new AudioContext(); const go = () => f(ctx, ctx.destination, ctx.currentTime + 0.01, ...a); ctx.state === 'running' ? go() : ctx.resume().then(go, () => {}) } catch { /* brak dźwięku nie może zatrzymać gry */ }
}
export const voice = kind => play(VOICE[kind] || VOICE.kotek, 0.94 + Math.random() * 0.12)
