#!/bin/bash
# Uygulamalari magazaya koyar; surum numarasi buyuduyse gunceller.
set -e
yayinla() { # modul paket ad aciklama surumAdi surumKodu
  local apk="app-$6.apk" icon="icon-$6.png" cover="" extra=""
  if [ -f "$1/kapak.jpg" ]; then cover="cover-$6.jpg"; cp "$1/kapak.jpg" "$cover"; extra=",\"cover\":\"$cover\""; fi
  local notes="{\"pkg\":\"$2\",\"name\":\"$3\",\"desc\":\"$4\",\"versionName\":\"$5\",\"versionCode\":$6,\"apk\":\"$apk\",\"icon\":\"$icon\"$extra}"
  cp "$1/build/outputs/apk/release/$1-release.apk" "$apk"
  cp "$1/src/main/res/drawable-nodpi/ikon.png" "$icon"
  if old=$(gh release view "$2" --json body -q .body 2>/dev/null); then
    [ "$(echo "$old" | jq -r .versionCode)" = "$6" ] && return 0
    gh release upload "$2" "$apk" "$icon" $cover --clobber
    gh release edit "$2" --notes "$notes"
    for f in $(gh release view "$2" --json assets -q '.assets[].name'); do
      [ "$f" = "$apk" ] || [ "$f" = "$icon" ] || [ "$f" = "$cover" ] || gh release delete-asset "$2" "$f" -y
    done
  else
    gh release create "$2" "$apk" "$icon" $cover --title "$3" --notes "$notes"
  fi
}
yayinla eslem com.emirvia.eslemnine "Eslem Nine" "Zeytin Tepesi oyunu" 1.2 3
yayinla sinif com.emirvia.sinifsavasi "Sınıf Savaşı" "7H oyunu" 12.1 19
yayinla esek com.emirvia.esek "Eşek ve Prenses" "Hikâyeli macera oyunu" 1.3 4
yayinla bulut com.emirvia.bulutyarisi "Bulut Yarışı" "Bulutların üstünde yarış" 2.0 2
