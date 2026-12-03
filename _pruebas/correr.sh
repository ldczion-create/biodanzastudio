#!/bin/sh
# Corre las pruebas de la lógica de la comunidad en Chrome sin ventana (no hay Node en esta computadora).
# Uso: sh _pruebas/correr.sh   — sale con error si alguna falla.
cd "$(dirname "$0")/.." || exit 1
perfil=$(mktemp -d)
trap 'rm -rf "$perfil"' EXIT
google-chrome --headless=new --disable-gpu --no-first-run --user-data-dir="$perfil" --allow-file-access-from-files \
  --virtual-time-budget=5000 --dump-dom "file://$PWD/_pruebas/logica.html" 2>/dev/null | python3 -c '
import html, re, sys
m = re.search(r"<pre id=\"resultado\">(.*?)</pre>", sys.stdin.read(), re.S)
texto = html.unescape(m.group(1)) if m else "No se pudo correr (¿está Chrome?)"
print(texto)
sys.exit(0 if texto.startswith("OK ") else 1)'
