// Aktualizacje na Androidzie: numer z ostatniego wydania na GitHubie i krótka lista nowości
export const newer = (a, b) => { const [x, y] = [a, b].map(v => String(v).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0)); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false }
export const news = body => String(body || '').split(/\r?\n/).filter(l => /^\s*- /.test(l)).map(l => '• ' + l.replace(/^\s*- /, '').replace(/\*\*|`/g, '').trim()).join('\n').slice(0, 1500)
export const API = 'https://api.github.com/repos/piotrusioo/apupit/releases/latest', APK = 'https://github.com/piotrusioo/apupit/releases/latest/download/apupit-Android.apk'
export async function check(http, now) {
  let r; try { r = await http(API) } catch { return { state: 'blad', error: 'Brak połączenia z internetem.' } }
  if (r.status === 403 || r.status === 429) return { state: 'blad', error: 'GitHub chwilowo nie odpowiada na pytania. Spróbuj za godzinę.' }
  const v = r.status === 200 && String(r.data?.tag_name || '').replace(/^v/, ''); if (!v) return { state: 'blad', error: 'Nie udało się sprawdzić wydania na GitHubie.' }
  return newer(v, now) ? { state: 'jest', version: v, notes: news(r.data.body) } : { state: 'brak', version: v }
}
