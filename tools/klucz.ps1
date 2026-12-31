#Requires -Version 7
# Tworzy stały klucz podpisu dla Androida i kopiuje go do schowka, żeby wkleić go w sekretach repozytorium.
# Uruchamia właściciel repozytorium, raz. Plik z kluczem zostaje na jego komputerze i nie trafia do repozytorium.
param([string]$Folder = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'apupit klucz'), [switch]$BezSchowka)
$ErrorActionPreference = 'Stop'
$plik = Join-Path $Folder 'apupit.keystore'
if (Test-Path -LiteralPath $plik) { Write-Host 'Klucz już jest, używam tego samego.' }
else {
  $ssl = @("$env:ProgramFiles\Git\ucrt64\bin\openssl.exe", "$env:ProgramFiles\Git\mingw64\bin\openssl.exe", "$env:ProgramFiles\Git\usr\bin\openssl.exe") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
  if (-not $ssl) { throw 'Nie znalazłem openssl. Zainstaluj Git dla Windows i spróbuj jeszcze raz.' }
  New-Item -ItemType Directory -Force -Path $Folder | Out-Null
  # Nazwa i hasło są takie, jakich szuka Android przy budowaniu. Tajny jest sam plik
  $pem = & $ssl req -x509 -newkey rsa:3072 -sha256 -nodes -days 12000 -subj '/CN=apupit' -keyout - 2>$null
  if ($LASTEXITCODE -ne 0 -or -not ($pem -match 'PRIVATE KEY') -or -not ($pem -match 'BEGIN CERTIFICATE')) { throw 'Nie udało się utworzyć klucza.' }
  $pem | & $ssl pkcs12 -export -name androiddebugkey -passout pass:android -keypbe AES-256-CBC -certpbe AES-256-CBC -macalg sha256 -out $plik
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $plik)) { throw 'Nie udało się zapisać klucza.' }
  Write-Host 'Klucz utworzony.'
}
Write-Host "Plik: $plik"
if (-not $BezSchowka) {
  Set-Clipboard -Value ([Convert]::ToBase64String([IO.File]::ReadAllBytes($plik)))
  Write-Host 'Klucz jest w schowku. Wklej go na GitHubie w polu Secret, a w polu Name wpisz ANDROID_KLUCZ.'
}
Write-Host 'Zrób kopię tego pliku, np. na pendrive, i nikomu go nie wysyłaj.'
