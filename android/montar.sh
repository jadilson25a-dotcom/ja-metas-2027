#!/bin/bash
# Gera o APK. Antes: cd ../web && npm install && node montar.mjs
# Precisa de: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk
set -e; cd "$(dirname "$0")"
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
[ -f chave.jks ] && [ -f senha.txt ] || { echo "Faltam chave.jks e senha.txt (sem a mesma chave, o Android não atualiza por cima)"; exit 1; }
rm -rf obra; mkdir -p obra/cls assets; cp ../web/dist/index.html assets/
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath $JAR -d obra/cls $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output=obra/classes.dex obra/cls
aapt package -f -M AndroidManifest.xml -S res -A assets -I $JAR -F obra/a.apk
(cd obra && aapt add a.apk classes.dex >/dev/null)
zipalign -f -p 4 obra/a.apk obra/b.apk
apksigner sign --ks chave.jks --ks-pass file:senha.txt --out JA-Metas-2027.apk obra/b.apk
rm -rf obra JA-Metas-2027.apk.idsig; apksigner verify --verbose JA-Metas-2027.apk | head -4; aapt dump badging JA-Metas-2027.apk
