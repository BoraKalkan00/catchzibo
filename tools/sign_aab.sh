#!/bin/bash
# Google Play için imzalı AAB üretir. Kullanım: tools/sign_aab.sh 'PAROLA'
# Parola yalnız Bora'da. Anahtar repoda şifreli durur: app_keys/upload.jks.enc
set -e
P="$1"; [ -z "$P" ] && { echo "Parola gerekli"; exit 1; }
D=$(mktemp -d); cd "$(dirname "$0")/.."
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in app_keys/upload.jks.enc -out "$D/upload.jks" -pass pass:"$P"
mkdir -p out_aab
for n in catchzibo:test-build ziboblocks:blocks-build; do
  app=${n%%:*}; tag=${n##*:}
  id=$(gh api repos/BoraKalkan00/catchzibo/releases/tags/$tag -q ".assets[]|select(.name==\"$app-unsigned.aab\")|.id")
  gh api -H "Accept: application/octet-stream" repos/BoraKalkan00/catchzibo/releases/assets/$id > "$D/$app.aab"
  jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$D/upload.jks" -storepass "$P" -keypass "$P" -signedjar "out_aab/$app.aab" "$D/$app.aab" upload >/dev/null
  jarsigner -verify "out_aab/$app.aab" | tail -1
done
rm -rf "$D"; ls -la out_aab
