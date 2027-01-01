// Ręczne zmiany w pytaniach: poprawione zostaje mimo edycji notatki, a ukryte nie wraca ani tutaj, ani z drugiego urządzenia
const take = (q, ks) => Object.fromEntries(ks.filter(k => q[k] !== undefined).map(k => [k, q[k]]))
export const stan = q => take(q, ['box', 'last', 'seen', 'ok', 's', 'd', 'od'])
const tresc = q => take(q, ['q', 'answer', 'wrong', 'explain', 'own', 'mod'])
// a dostaje postęp i poprawki z b, jeśli są nowsze
export const join = (a, b) => ({ ...a, ...((b.last || 0) > (a.last || 0) ? stan(b) : {}), ...((b.mod || 0) > (a.mod || 0) ? tresc(b) : {}) })
export const keep = (fresh, old) => ({ ...fresh, ...stan(old), ...(old.own ? tresc(old) : {}) })
export const hidden = n => Object.entries(n.ukryte || {}).filter(([, x]) => x.off && x.q).map(([, x]) => x.q)
export const hide = (n, id, at = Date.now()) => ({ questions: n.questions.filter(q => q.id !== id), ukryte: { ...n.ukryte, [id]: { at, off: true, q: n.questions.find(q => q.id === id) } } })
export const show = (n, id, at = Date.now()) => ({ questions: [...n.questions.filter(q => q.id !== id), n.ukryte[id].q], ukryte: { ...n.ukryte, [id]: { at, off: false } } })
export const fix = (n, id, p, at = Date.now()) => ({ questions: n.questions.map(q => (q.id === id ? { ...q, ...p, own: true, mod: at } : q)) })
export const joinHidden = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) if (!o[k] || b[k].at > o[k].at) o[k] = b[k]; return o }
