// Łączenie z telefonem przez domowe Wi-Fi. Działa dopiero po włączeniu w Ustawieniach, a treść jest zaszyfrowana kodem z QR
const http = require('http'), os = require('os'), crypto = require('crypto')
const TEST = !!process.env.APUPIT_DATA // test nie wystawia niczego do sieci
const PORT = 47615, MAX = 150e6, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const key = code => crypto.createHash('sha256').update('apupit-wifi:' + code).digest()
function seal(code, x, way) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(code), iv); c.setAAD(Buffer.from(way)); return Buffer.concat([iv, c.update(JSON.stringify(x), 'utf8'), c.final(), c.getAuthTag()]).toString('base64') }
function unseal(code, s, way) { const u = Buffer.from(s, 'base64'), c = crypto.createDecipheriv('aes-256-gcm', key(code), u.subarray(0, 12)); c.setAAD(Buffer.from(way)); c.setAuthTag(u.subarray(-16)); return JSON.parse(Buffer.concat([c.update(u.subarray(12, -16)), c.final()]).toString('utf8')) }
const newCode = () => Array.from({ length: 16 }, () => ABC[crypto.randomInt(ABC.length)]).join('')
// Prawdziwa karta sieciowa przed wirtualnymi
function hosts() {
  if (TEST) return ['127.0.0.1']
  const l = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.filter(x => x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254.')).map(x => ({ ip: x.address, v: /virtual|vethernet|wsl|vmware|vbox|docker|hyper-v|tailscale|vpn/i.test(n) + 0 })))
  return [...l.sort((a, b) => a.v - b.v).slice(0, 3).map(x => x.ip), ...(/^[\w-]+$/.test(os.hostname()) ? [os.hostname() + '.local'] : [])]
}
// ask(msg) pyta okno programu i zwraca odpowiedź albo null, gdy okno jest zamknięte
module.exports = function wifi({ load, save, ask, tell }) {
  let cfg = load() || { on: false }, srv, error = '', seen = 0, name = ''
  const nonces = new Set(), state = () => ({ on: !!cfg.on, code: cfg.code || '', port: cfg.port || PORT, hosts: hosts(), error, seen, name })
  async function handle(q, r) {
    const end = (code, d) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(d || {})) }
    if (q.method !== 'POST' || q.url !== '/apupit') return end(404)
    const parts = []; let n = 0; for await (const c of q) { n += c.length; if (n > MAX) { q.destroy(); return } parts.push(c) }
    let m; try { m = unseal(cfg.code, JSON.parse(Buffer.concat(parts)).d, 'pytanie') } catch { return end(403) }
    if (m.t === 'lacz' && !nonces.delete(m.nonce)) return end(409) // powtórzone cudze nagranie albo stara rozmowa
    const a = await ask(m); if (!a) return end(503)
    if (m.t === 'hej') { a.nonce = crypto.randomUUID(); nonces.add(a.nonce); if (nonces.size > 20) nonces.delete(nonces.values().next().value) }
    seen = Date.now(); name = String(m.name || 'Telefon').slice(0, 40); tell(state()); end(200, { d: seal(cfg.code, { ...a, re: m.id }, 'odpowiedz') })
  }
  function start(tries = cfg.port ? 1 : 5, port = cfg.port || PORT) {
    const s = http.createServer((q, r) => handle(q, r).catch(() => { try { r.writeHead(500); r.end() } catch {} }))
    s.on('error', e => { if (e.code === 'EADDRINUSE' && tries > 1) return start(tries - 1, port + 1); srv = null; error = e.code === 'EADDRINUSE' ? 'Inny program zajął to połączenie. Uruchom komputer ponownie.' : 'Nie udało się włączyć: ' + e.message; tell(state()) })
    s.listen(port, TEST ? '127.0.0.1' : '0.0.0.0', () => { srv = s; error = ''; if (cfg.port !== port) { cfg.port = port; save(cfg) } tell(state()) })
  }
  if (cfg.on) start()
  return {
    state,
    on(v) { cfg.on = !!v; if (v && !cfg.code) cfg.code = newCode(); save(cfg); if (v && !srv) start(); if (!v && srv) { srv.close(); srv.closeAllConnections(); srv = null } return state() },
    renew() { cfg.code = newCode(); seen = 0; name = ''; nonces.clear(); save(cfg); return state() },
  }
}
module.exports.seal = seal; module.exports.unseal = unseal
