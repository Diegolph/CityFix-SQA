# syntax=docker/dockerfile:1
# API REST de CityFix: Express + Prisma + TypeScript ejecutado con tsx.
# El contexto es la raíz del monorepo (necesita shared/ y el package-lock de la raíz):
#   docker build -f backend/Dockerfile -t cityfix-backend .
#   docker run -p 3000:3000 -e DATABASE_URL=postgresql://... -e JWT_ACCESS_SECRET=... cityfix-backend

# ---------- deps / build ----------
FROM node:22-alpine AS build
RUN apk add --no-cache openssl
WORKDIR /app
# Primero solo manifiestos: la capa de dependencias se reutiliza mientras no cambie el lockfile.
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY web/package.json web/
RUN npm ci --workspace @cityfix/backend --workspace @cityfix/shared --include-workspace-root --ignore-scripts --no-audit --no-fund
COPY shared shared
COPY backend backend
RUN npx prisma generate --schema=backend/prisma/schema.prisma
RUN npm run build --workspace @cityfix/backend

# ---------- dependencias de producción ----------
FROM node:22-alpine AS prod
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY web/package.json web/
RUN npm ci --workspace @cityfix/backend --workspace @cityfix/shared --omit=dev --omit=peer --ignore-scripts --no-audit --no-fund
COPY backend/prisma backend/prisma
RUN npx prisma generate --schema=backend/prisma/schema.prisma && npm cache clean --force
# Recorte: motores wasm de otras bases de datos y de runtimes edge, TypeScript (solo peer opcional) y mapas.
RUN rm -rf node_modules/typescript \
 && find node_modules/@prisma/client/runtime -name '*.wasm-base64.*' -delete \
 && find node_modules/prisma/build \( -name '*mysql*' -o -name '*sqlite*' -o -name '*sqlserver*' -o -name '*cockroachdb*' \) -delete \
 && find node_modules -name '*.map' -delete

# ---------- runtime ----------
FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    UPLOAD_DIR=/app/backend/uploads \
    TRUST_PROXY=1
COPY --from=build /app/package.json ./
COPY --from=prod /app/node_modules ./node_modules
COPY --from=build /app/shared ./shared
COPY --from=build /app/backend/package.json ./backend/
COPY --from=build /app/backend/tsconfig.json ./backend/
COPY --from=build /app/backend/src ./backend/src
COPY --from=build /app/backend/prisma ./backend/prisma
RUN mkdir -p /app/backend/uploads && chown -R node:node /app/backend/uploads
USER node
WORKDIR /app/backend
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=30s --start-interval=2s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["sh", "-c", "/app/node_modules/.bin/prisma migrate deploy && exec /app/node_modules/.bin/tsx src/server.ts"]
