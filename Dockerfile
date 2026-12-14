# Image de production du site (Next.js + Payload CMS, base SQLite).
# Ordre pensé pour le cache : seul ce qui change à chaque version (le code) est refait.
# Le serveur Next « standalone » ne contient que les modules réellement utilisés : image ~5× plus légère
# que node_modules complet, donc copie, enregistrement et démarrage bien plus rapides à chaque déploiement.
FROM node:22-bookworm-slim AS build
WORKDIR /app
# Adresse publique (utilisée aussi côté navigateur, donc fixée à la construction).
ARG NEXT_PUBLIC_SERVER_URL=https://mmtb.ggz.ovh
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_SERVER_URL=$NEXT_PUBLIC_SERVER_URL
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
# Valeurs factices pour la construction seulement : la vraie clé est créée au démarrage (voir docker/entrypoint.sh).
RUN DATABASE_URL=file:/tmp/build.db PAYLOAD_SECRET=construction-seulement npm run build

FROM node:22-bookworm-slim
WORKDIR /app
# Tout ce qui ne dépend pas du code vient avant les copies : ces étapes restent en cache d'une version à l'autre.
# Police pour le filigrane texte des galeries clients (l'image « slim » n'en a aucune).
RUN apt-get update && apt-get install -y --no-install-recommends fonts-dejavu-core fontconfig && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /app/data /app/media /app/galeries && chown node:node /app /app/data /app/media /app/galeries
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod 755 /usr/local/bin/entrypoint.sh
# sharp (libvips) cherche sa configuration de polices ailleurs : on lui indique celle du système.
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 FONTCONFIG_PATH=/etc/fonts
USER node
EXPOSE 3000
VOLUME ["/app/data", "/app/media", "/app/galeries"]
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["node", "server.js"]
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
