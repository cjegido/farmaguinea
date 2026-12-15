#!/usr/bin/env bash
# FarmaGuinea · auto-despliegue.
# Pensado para ejecutarse por cron cada minuto. Solo despliega si hay
# commits nuevos en origin/main, para no reiniciar la app sin motivo.
#
# Cron (cPanel → Cron Jobs), cada minuto:
#   * * * * * /bin/bash $HOME/repositories/farmaguinea/scripts/autodeploy.sh >> $HOME/farmaguinea-autodeploy.log 2>&1

REPO="$HOME/repositories/farmaguinea"
cd "$REPO" 2>/dev/null || { echo "$(date) repo no encontrado"; exit 0; }

# Traer refs sin fusionar
git fetch origin main --quiet 2>/dev/null || { echo "$(date) git fetch falló"; exit 0; }

LOCAL=$(git rev-parse HEAD 2>/dev/null)
REMOTE=$(git rev-parse origin/main 2>/dev/null)

if [ -z "$REMOTE" ] || [ "$LOCAL" = "$REMOTE" ]; then
  exit 0   # nada nuevo
fi

echo "=== $(date) desplegando $LOCAL -> $REMOTE ==="
bash "$REPO/deploy.sh"
echo "=== $(date) fin ==="
