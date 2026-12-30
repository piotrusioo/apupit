// Paragraf Crush: czysta logika planszy, bez rysowania. Pole: { id, c: kolor, s: moc, z: pieczęć }
// moce: h = rząd, v = kolumna, b = 3×3, p = cały kolor, k = karta z pojęciem (dotknięcie otwiera pytanie)
export const W = 7, H = 8, C = 5
let ids = 0
const N = W * H, X = i => i % W, Y = i => Math.floor(i / W), tile = (c, s = '') => ({ id: ++ids, c, s, z: false }), pickC = r => Math.floor(r() * C)
const plays = t => t && !t.z && t.s !== 'p' && t.s !== 'k'
export const near = (a, b) => Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b)) === 1
// Trójki i dłuższe ciągi tego samego koloru
export function runs(b) {
  const out = [], line = (at, len, dir) => { let s = 0; for (let k = 1; k <= len; k++) { const a = b[at(s)], c = k < len && b[at(k)]; if (c && plays(a) && plays(c) && a.c === c.c) continue; if (k - s >= 3 && plays(a)) out.push({ dir, cells: Array.from({ length: k - s }, (_, i) => at(s + i)) }); s = k } }
  for (let y = 0; y < H; y++) line(x => y * W + x, W, 'h'); for (let x = 0; x < W; x++) line(y => y * W + x, H, 'v'); return out
}
// Rozlewa wybuchy: moc trafiona innym wybuchem też odpala. Pieczęci i kart nic nie zbija, otwiera je tylko odpowiedź
export function blast(b, start, r = Math.random) {
  const hit = new Set(), todo = [...start]
  while (todo.length) {
    const i = todo.pop(), t = b[i]; if (hit.has(i) || !t || t.z || t.s === 'k') continue; hit.add(i)
    if (t.s === 'h') for (let x = 0; x < W; x++) todo.push(Y(i) * W + x)
    if (t.s === 'v') for (let y = 0; y < H; y++) todo.push(y * W + X(i))
    if (t.s === 'b') for (let y = Y(i) - 1; y <= Y(i) + 1; y++) for (let x = X(i) - 1; x <= X(i) + 1; x++) if (x >= 0 && x < W && y >= 0 && y < H) todo.push(y * W + x)
    if (t.s === 'p') { const c = pickC(r); b.forEach((q, j) => plays(q) && q.c === c && todo.push(j)) }
  }
  return hit
}
const tally = (b, cells) => { const got = Array(C).fill(0); cells.forEach(i => b[i].s !== 'p' && got[b[i].c]++); return got }
export const burst = (b, start, r) => { const cells = blast(b, start, r); return { cells, made: [], got: tally(b, cells) } }
// Jeden krok: co znika i jakie moce powstają (4 = rząd lub kolumna, krzyż = bomba, 5 = cały kolor)
export function step(b, hot = [], r) {
  const R = runs(b); if (!R.length) return null
  const made = [], used = new Set(), cross = new Map(); R.forEach(q => q.cells.forEach(i => cross.set(i, (cross.get(i) || 0) + 1)))
  for (const q of [...R].sort((a, z) => z.cells.length - a.cells.length)) {
    if (q.cells.some(i => used.has(i))) continue
    const x = q.cells.find(i => cross.get(i) > 1), s = q.cells.length >= 5 ? 'p' : x != null ? 'b' : q.cells.length === 4 ? (q.dir === 'h' ? 'v' : 'h') : ''; if (!s) continue
    const i = s === 'b' ? x : q.cells.find(j => hot.includes(j)) ?? q.cells[q.cells.length >> 1]; if (b[i].s) continue
    made.push({ i, s }); R.filter(z => z.cells.includes(i)).forEach(z => z.cells.forEach(j => used.add(j)))
  }
  const cells = blast(b, R.flatMap(q => q.cells), r); return { cells, made, got: tally(b, cells) }
}
// Usuwa trafione pola, reszta spada, z góry dochodzą nowe. Pieczęcie leżą na dnie, więc nic pod nimi nie zostaje puste
export function fall(b, st, r = Math.random, card = false) {
  const n = b.map((t, i) => (st.cells.has(i) ? null : t)); st.made.forEach(({ i, s }) => { n[i] = { ...b[i], s } })
  const fresh = []
  for (let x = 0; x < W; x++) {
    const col = []; let floor = H; while (floor > 0 && n[(floor - 1) * W + x]?.z) floor--
    for (let y = floor - 1; y >= 0; y--) if (n[y * W + x]) col.push(n[y * W + x])
    const add = floor - col.length; for (let k = 0; k < add; k++) { const t = tile(pickC(r)); t.up = add; col.push(t); fresh.push(t) }
    for (let y = floor - 1, k = 0; y >= 0; y--, k++) n[y * W + x] = col[k]
  }
  if (card && fresh.length && !n.some(t => t.s === 'k')) fresh[Math.floor(r() * fresh.length)].s = 'k'
  return n
}
export const swapped = (b, a, z) => { const n = [...b]; n[a] = b[z]; n[z] = b[a]; return n }
// Zamiana dwóch pól: null, gdy nic nie daje
export function trade(b, a, z, r) {
  const A = b[a], Z = b[z]; if (!near(a, z) || !A || !Z || A.z || Z.z || A.s === 'k' || Z.s === 'k') return null
  const n = swapped(b, a, z)
  if (A.s === 'p' || Z.s === 'p') { const all = A.s === 'p' && Z.s === 'p', c = A.s === 'p' ? Z.c : A.c, hit = n.flatMap((t, i) => (plays(t) && (all || t.c === c) ? [i] : [])), P = n.map((t, i) => (i === a || i === z ? { ...t, s: t.s === 'p' ? '' : t.s } : t)); return { b: n, first: { ...burst(P, [...hit, a, z], r) } } }
  if (A.s && Z.s) return { b: n, first: burst(n, [a, z], r) }
  return runs(n).length ? { b: n, first: null } : null
}
export function hints(b) { const out = []; for (let i = 0; i < N; i++) for (const j of [X(i) < W - 1 && i + 1, i + W < N && i + W]) if (j && trade(b, i, j, () => 0)) out.push([i, j]); return out }
export function mix(b, r = Math.random) {
  for (let k = 0; k < 300; k++) { const n = b.map(t => (plays(t) ? { ...t, c: pickC(r) } : t)); if (!runs(n).length && hints(n).length) return n }
  return b
}
export function board(seals = 0, r = Math.random) {
  const b = Array.from({ length: N }, () => tile(0))
  for (let i = 0; i < seals; i++) { const row = H - 1 - Math.floor(i / W), k = i % W, x = [3, 2, 4, 1, 5, 0, 6][k]; b[row * W + x].z = true }
  return mix(b, r)
}
// Otwiera pieczęcie od góry, żeby pod zamkniętą nie zrobiła się dziura
export function unseal(b, n) { const z = b.map((t, i) => (t.z ? i : -1)).filter(i => i >= 0).slice(0, n); return b.map((t, i) => (z.includes(i) ? { ...t, z: false } : t)) }
export function gift(b, r = Math.random) { const l = b.map((t, i) => (plays(t) && !t.s ? i : -1)).filter(i => i >= 0); if (!l.length) return b; const i = l[Math.floor(r() * l.length)]; return b.map((t, j) => (j === i ? { ...t, s: 'b' } : t)) }
// Poziom z numeru: rosną cele i pieczęcie, ruchów jest tyle samo
export function levelOf(n) {
  const t = Math.min(n, 24) - 1, a = (n * 2) % C, b = (a + 1 + (n % 3)) % C, need = Math.round(24 + t * 0.95)
  return { moves: 22, seals: n < 3 ? 0 : Math.min(9, 2 + Math.floor(t / 2)), goal: [[a, need], [b, need]], odp: n < 4 ? 2 : n < 12 ? 3 : 4 }
}
export const starsFor = left => (left >= 7 ? 3 : left >= 3 ? 2 : 1)
