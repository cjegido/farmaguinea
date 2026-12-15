#!/usr/bin/env bash
# FarmaGuinea · auto-despliegue.
# Pensado para ejecutarse por cron cada minuto. Solo despliega si hay
# commits nuevos en origin/main, para no reiniciar la app sin motivo.
#
# Cron (cPanel → Cron Jobs), cada minuto:
#   * * * * * /bin/bash $HOME/repositories/farmaguinea/scripts/autodeploy.sh >> $HOME/farmaguinea-autodeploy.log 2>&1

set -euo pipefail

LOCK_DIR="$HOME/.farmaguinea-autodeploy.lock"
if ! mkdir "$LOCK_DIR" 2>/dev/null; then
  echo "$(date) ya hay un auto-despliegue en curso; se omite esta ejecución"
  exit 0
fi

cleanup() {
  rm -f "$LOCK_DIR/pid"
  rmdir "$LOCK_DIR" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
printf '%s\n' "$$" > "$LOCK_DIR/pid"

REPO="$HOME/repositories/farmaguinea"
cd "$REPO" 2>/dev/null || { echo "$(date) ERROR: repo no encontrado: $REPO"; exit 1; }

# Traer refs sin fusionar
if ! git fetch origin main --quiet; then
  echo "$(date) ERROR: git fetch origin main falló"
  exit 1
fi

LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse origin/main)

if [ -z "$REMOTE" ] || [ "$LOCAL" = "$REMOTE" ]; then
  exit 0   # nada nuevo
fi

if ! git merge-base --is-ancestor "$LOCAL" "$REMOTE"; then
  echo "$(date) ERROR: HEAD diverge de origin/main; se cancela para evitar un merge inesperado"
  exit 1
fi

echo "=== $(date) desplegando $LOCAL -> $REMOTE ==="
if ! bash "$REPO/deploy.sh"; then
  echo "=== $(date) ERROR: despliegue fallido ==="
  exit 1
fi
echo "=== $(date) fin ==="
