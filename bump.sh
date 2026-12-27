#!/bin/sh
# Uso: ./bump.sh 1.0.1  — cambia la versión en la app, en version.json y en los imports y medios (para que el navegador no use archivos viejos)
V="$1"; [ -z "$V" ] && { echo "uso: ./bump.sh X.Y.Z"; exit 1; }
sed -i -E "s/(\.(js|m4a)\?v=)[0-9.]+/\1$V/g" index.html js/*.js
sed -i -E "s/export const VERSION = '[0-9.]+';/export const VERSION = '$V';/" js/main.js
printf '{"version":"%s"}\n' "$V" > version.json
