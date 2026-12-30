// Po „npx cap add android”: ikona apupit, widgety i numer wersji z package.json
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), v = require('../package.json').version
fs.cpSync(path.join(root, 'build/android'), path.join(root, 'android/app/src/main/res'), { recursive: true })
fs.cpSync(path.join(root, 'build/android-java'), path.join(root, 'android/app/src/main/java/pl/apupit/app'), { recursive: true })
const g = path.join(root, 'android/app/build.gradle'), [a, b, c] = v.split('.').map(Number), old = fs.readFileSync(g, 'utf8')
const out = old.replace(/versionCode \d+/, `versionCode ${a * 10000 + b * 100 + c}`).replace(/versionName "[^"]*"/, `versionName "${v}"`)
if (out === old) throw new Error('Nie znalazłem numeru wersji w build.gradle')
// Android 17 blokuje sieć domową aplikacjom celującym w niego, a starszym daje ją bez pytania
const edit = (f, ...p) => { let t = fs.readFileSync(f, 'utf8'); for (const [x, y] of p) { if (!t.includes(x)) throw new Error('Brak „' + x + '” w ' + f); t = t.replace(x, y) } fs.writeFileSync(f, t) }
edit(path.join(root, 'android/variables.gradle'), ['targetSdkVersion = 37', 'targetSdkVersion = 36'])
edit(path.join(root, 'android/app/src/main/AndroidManifest.xml'), ['android:supportsRtl', 'android:usesCleartextTraffic="true"\n        android:supportsRtl'], ['    </application>', ['Zwierzak', 'Nauka', 'Licznik'].map(n => `        <receiver\n            android:name=".Widget${n}"\n            android:exported="false"\n            android:label="@string/widget_${n.toLowerCase()}">\n            <intent-filter>\n                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />\n            </intent-filter>\n            <meta-data\n                android:name="android.appwidget.provider"\n                android:resource="@xml/widget_${n.toLowerCase()}" />\n        </receiver>\n`).join('') + '    </application>'], ['</manifest>', '    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n</manifest>'])
fs.writeFileSync(g, out); console.log('Android ' + v)
