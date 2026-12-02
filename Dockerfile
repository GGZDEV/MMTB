# Image de production du site (Next.js + Payload CMS, base SQLite).
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
# Adresse publique (utilisée aussi côté navigateur, donc fixée à la construction).
ARG NEXT_PUBLIC_SERVER_URL=https://mmtb.ggz.ovh
ENV NEXT_PUBLIC_SERVER_URL=$NEXT_PUBLIC_SERVER_URL
# Valeurs factices pour la construction seulement : la vraie clé est créée au démarrage (voir docker/entrypoint.sh).
RUN DATABASE_URL=file:/tmp/build.db PAYLOAD_SECRET=construction-seulement npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app /app
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod 755 /usr/local/bin/entrypoint.sh && mkdir -p /app/data /app/media && chown node:node /app/data /app/media
USER node
EXPOSE 3000
VOLUME ["/app/data", "/app/media"]
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["npx", "next", "start", "-H", "0.0.0.0", "-p", "3000"]
