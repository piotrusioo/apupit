import test from 'node:test'
import assert from 'node:assert/strict'
import g from '../electron/gemini.cjs'
const enc = new TextEncoder(), sse = (l, cut = 7) => { const b = enc.encode(l.map(x => 'data: ' + JSON.stringify(x) + '\r\n\r\n').join('')), k = []; for (let i = 0; i < b.length; i += cut) k.push(b.slice(i, i + cut)); return { ok: true, status: 200, body: k } }
const c = (t, r, x = {}) => ({ candidates: [{ content: { parts: [{ text: t, ...x }] }, ...(r ? { finishReason: r } : {}) }] }), run = (r, o = {}) => g.gemini({ key: 'KLUCZ', model: 'gemini-3.8-flash', prompt: 'hej', fetch: async (...a) => { o.a = a; if (r instanceof Error) throw r; return r } })
test('gemini: składa odpowiedź z kawałków, bez myśli modelu, klucz tylko w nagłówku', async () => {
  const o = {}, r = await run(sse([c('myśl', '', { thought: true }), c('Zażółć '), c('gęślą', 'STOP')]), o); assert.deepEqual(r, { text: 'Zażółć gęślą' }); assert.ok(!o.a[0].includes('KLUCZ')); assert.equal(o.a[1].headers['x-goog-api-key'], 'KLUCZ')
})
test('gemini: błędy po polsku', async () => {
  const no = (status, error) => ({ ok: false, status, json: async () => ({ error }) })
  assert.match((await run(no(400, { details: [{ reason: 'API_KEY_INVALID' }] }))).error, /nieprawidłowy/); assert.match((await run(no(429, {}))).error, /Limit/); assert.match((await run(no(404, {}))).error, /model/)
  assert.match((await run(sse([c('x', 'MAX_TOKENS')]))).error, /za długa/); assert.match((await run(sse([{ promptFeedback: { blockReason: 'SAFETY' } }]))).error, /odmówiło/); assert.match((await run(sse([c('ucięte')]))).error, /urwało/)
  assert.match((await run(new TypeError('fetch failed'))).error, /internetem/); assert.equal((await run(Object.assign(new Error('x'), { name: 'AbortError' }))).error, 'Przerwano.')
})
