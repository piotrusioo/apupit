// Gemini na kluczu użytkownika. Klucz idzie w nagłówku, nigdy w adresie
const URL_ = 'https://generativelanguage.googleapis.com/v1beta/models/'
const STOP = { MAX_TOKENS: 'Notatka jest za długa na jedno podejście. Podziel ją na dwie części.' }
const blad = (status, e) => {
  const powod = (e?.details || []).map(d => d.reason).join(' ')
  if (status === 401 || status === 403 || /API_KEY|authentication/i.test(powod)) return 'Klucz Gemini jest nieprawidłowy albo zablokowany. Nowy klucz działa czasem dopiero po minucie. Sprawdź go w Ustawieniach.'
  if (status === 402) return 'Na koncie Google skończyły się środki na Gemini.'
  if (status === 429) return 'Limit Gemini na teraz się skończył. Odczekaj minutę. Jeśli to nie pomoże, darmowy limit wróci jutro, a model płatny wymaga włączonych płatności.'
  if (status === 404) return 'Ten model Gemini nie jest już dostępny. Wybierz inny w Ustawieniach albo zaktualizuj apupit.'
  if (status >= 500) return 'Gemini jest teraz przeciążone. Spróbuj za chwilę.'
  return `Gemini zwróciło błąd ${status}: ${e?.message || 'bez opisu'}`
}
async function gemini({ key, model, prompt, images = [], signal, onText = () => {}, fetch: f = fetch }) {
  let r
  try {
    r = await f(`${URL_}${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ contents: [{ role: 'user', parts: [...images.map(data => ({ inline_data: { mime_type: 'image/jpeg', data } })), { text: prompt }] }], generationConfig: { maxOutputTokens: 65536 } }) })
    if (!r.ok) { let j = {}; try { j = await r.json(); if (Array.isArray(j)) j = j[0] } catch {} return { error: blad(r.status, j.error) } }
    const d = new TextDecoder(); let buf = '', text = '', koniec = '', err = ''
    const zdarzenie = l => {
      if (!l.startsWith('data:')) return; let j; try { j = JSON.parse(l.slice(5)) } catch { return }
      if (j.error) { err = blad(j.error.code, j.error); return }
      if (j.promptFeedback?.blockReason) koniec = j.promptFeedback.blockReason
      const c = j.candidates?.[0]; if (!c) return; if (c.finishReason) koniec = c.finishReason
      const t = (c.content?.parts || []).filter(p => !p.thought && p.text).map(p => p.text).join(''); if (t) { text += t; onText(t) }
    }
    for await (const b of r.body) { buf += d.decode(b, { stream: true }); const l = buf.split(/\r?\n/); buf = l.pop(); l.forEach(zdarzenie) }
    zdarzenie(buf + d.decode())
    if (err) return { error: err }
    if (koniec === 'STOP') return text.trim() ? { text } : { error: 'Gemini zwróciło pustą odpowiedź. Spróbuj jeszcze raz.' }
    if (STOP[koniec]) return { error: STOP[koniec] }
    return { error: koniec ? 'Gemini odmówiło odpowiedzi na tę notatkę. Użyj wersji bez internetu.' : 'Połączenie z Gemini się urwało. Spróbuj jeszcze raz.' }
  } catch (e) { return { error: e.name === 'AbortError' ? 'Przerwano.' : 'Brak połączenia z internetem.' } }
}
module.exports = { gemini }
