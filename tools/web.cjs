// Wersja przez przeglądarkę (iPhone): z gotowego dist robi folder strona/ z ikoną, pełnym ekranem i pracą bez internetu
const fs = require('fs'), path = require('path'), { createHash } = require('crypto')
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), out = path.join(root, 'strona'), web = path.join(root, 'build/web')
const icons = fs.readdirSync(web).filter(f => f.endsWith('.png'))
fs.cpSync(dist, out, { recursive: true })
for (const f of icons) fs.copyFileSync(path.join(web, f), path.join(out, f))
fs.writeFileSync(path.join(out, 'apupit.webmanifest'), JSON.stringify({
  name: 'apupit', short_name: 'apupit', lang: 'pl', description: 'Notatki, quizy i zwierzak dla studentów prawa', start_url: './', scope: './', display: 'standalone', background_color: '#121b2e', theme_color: '#121b2e',
  icons: [192, 512].map(n => ({ src: `ikona-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })),
}))
const s = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
if (!s.includes('</title>')) throw new Error('index.html bez </title>')
const head = '<meta name="apupit-web" content="1"><meta name="theme-color" content="#121b2e"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="apupit"><meta name="format-detection" content="telephone=no"><link rel="apple-touch-icon" href="ikona-180.png"><link rel="icon" href="ikona-192.png"><link rel="manifest" href="apupit.webmanifest">'
fs.writeFileSync(path.join(out, 'index.html'), s.replace('</title>', '</title>\n' + head))
// Lista z bieżącej budowy, więc resztki po poprzedniej w folderze strona/ niczego nie psują
const files = [...fs.readdirSync(dist, { recursive: true }).map(f => f.replace(/\\/g, '/')).filter(f => fs.statSync(path.join(dist, f)).isFile() && f !== 'index.html'), ...icons, 'apupit.webmanifest'].sort()
const sw = fs.readFileSync(path.join(web, 'sw.js'), 'utf8'), h = createHash('sha256').update(sw)
for (const f of ['index.html', ...files]) h.update(f).update(fs.readFileSync(path.join(out, f)))
fs.writeFileSync(path.join(out, 'sw.js'), sw.replace('__HASZ__', h.digest('hex').slice(0, 12)).replace('__PLIKI__', () => JSON.stringify(['./', ...files])))
console.log('strona/', files.length + 2, 'plików')
