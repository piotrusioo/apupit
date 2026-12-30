// Po „npx cap add android”: ikona apupit i numer wersji z package.json
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), v = require('../package.json').version
fs.cpSync(path.join(root, 'build/android'), path.join(root, 'android/app/src/main/res'), { recursive: true })
const g = path.join(root, 'android/app/build.gradle'), [a, b, c] = v.split('.').map(Number), old = fs.readFileSync(g, 'utf8')
const out = old.replace(/versionCode \d+/, `versionCode ${a * 10000 + b * 100 + c}`).replace(/versionName "[^"]*"/, `versionName "${v}"`)
if (out === old) throw new Error('Nie znalazłem numeru wersji w build.gradle')
fs.writeFileSync(g, out); console.log('Android ' + v)
