#!/bin/sh
# Uso: ./bump.sh 0.7.4  — cambia la versión en la app, en version.json y en los imports (para que el navegador no use código viejo)
V="$1"; [ -z "$V" ] && { echo "uso: ./bump.sh X.Y.Z"; exit 1; }
sed -i -E "s/(\.js\?v=)[0-9.]+/\1$V/g" index.html js/*.js
sed -i -E "s/const VERSION = '[0-9.]+';/const VERSION = '$V';/" js/app.js
printf '{"version":"%s"}\n' "$V" > version.json
