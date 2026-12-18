#!/usr/bin/env bash
# FarmaGuinea · despliegue en un solo comando.
# Uso en la Terminal de cPanel:   bash ~/repositories/farmaguinea/deploy.sh
set -eo pipefail
set +u

REPO="$HOME/repositories/farmaguinea"
APP="$HOME/farmaguinea_app"
VENV="$HOME/nodevenv/farmaguinea_app/22/bin/activate"

echo "→ Actualizando desde GitHub…"
cd "$REPO"
git pull --ff-only origin main

echo "→ Copiando archivos a la app…"
cp -R src views public db scripts app.js package.json package-lock.json "$APP"/

echo "→ Instalando dependencias (si hay nuevas)…"
# shellcheck disable=SC1090
CL_VIRTUAL_ENV="${CL_VIRTUAL_ENV:-}"
source "$VENV"
cd "$APP"
npm install --no-audit --no-fund --silent

echo "→ Aplicando migraciones de BD…"
node scripts/migrate.js

echo "→ Actualizando las fichas de farmacias…"
node scripts/importar-farmacias-demo.js --apply

echo "→ Reiniciando la aplicación…"
mkdir -p tmp && touch tmp/restart.txt

echo "✅ DEPLOY OK  ·  v(css)=$(stat -c %Y public/css/styles.css)  v(js)=$(stat -c %Y public/js/app.js)"
