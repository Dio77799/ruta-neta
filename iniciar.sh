#!/bin/sh
# Ruta Neta: servidor local para Mac o Linux. Uso: sh iniciar.sh
cd "$(dirname "$0")" || exit 1
echo "Ruta Neta en http://localhost:8080  (Ctrl+C para apagar)"
( sleep 2; if command -v open >/dev/null 2>&1; then open http://localhost:8080/index.html; elif command -v xdg-open >/dev/null 2>&1; then xdg-open http://localhost:8080/index.html; fi ) &
python3 -m http.server 8080 --bind 127.0.0.1
