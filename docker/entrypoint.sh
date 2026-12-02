#!/bin/sh
# Démarrage du conteneur : prépare la base et la clé secrète, puis lance le site.
set -e

export DATABASE_URL="${DATABASE_URL:-file:/app/data/payload.db}"

# Clé secrète de Payload : si elle n'est pas fournie, elle est générée au premier
# démarrage et conservée dans le volume des données (jamais dans le dépôt Git).
if [ -z "$PAYLOAD_SECRET" ]; then
  SECRET_FILE=/app/data/.payload-secret
  if [ ! -s "$SECRET_FILE" ]; then
    umask 077
    node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))" > "$SECRET_FILE"
    echo "Clé secrète créée dans $SECRET_FILE"
  fi
  PAYLOAD_SECRET="$(cat "$SECRET_FILE")"
  export PAYLOAD_SECRET
fi

# Les migrations de la base sont appliquées automatiquement au démarrage (prodMigrations).
exec "$@"
