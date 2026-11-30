# syntax=docker/dockerfile:1
# Panel web de CityFix: build con Node y servido por nginx. En docker-compose el tráfico lo reparte el
# servicio proxy; el reenvío de /api y /uploads de esta imagen solo se usa al correrla sola.
# El contexto es la raíz del monorepo (necesita shared/ y el package-lock de la raíz):
#   docker build -f web/Dockerfile -t cityfix-web .
#   docker run -p 8080:80 -e BACKEND_URL=http://backend:3000 cityfix-web

# ---------- build ----------
FROM node:22-alpine AS build
WORKDIR /app
# Primero solo manifiestos: la capa de dependencias se reutiliza mientras no cambie el lockfile.
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY web/package.json web/
RUN npm ci --workspace @cityfix/web --include-workspace-root --ignore-scripts --no-audit --no-fund
COPY shared shared
COPY web web
# Vacío = mismo origen (nginx hace de proxy). Solo cambiarlo si la API vive en otro dominio.
ARG VITE_API_URL=
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build --workspace @cityfix/web

# ---------- runtime ----------
FROM nginx:1.27-alpine
# La imagen oficial sustituye variables de entorno en /etc/nginx/templates/*.template al arrancar.
ENV BACKEND_URL=http://backend:3000
COPY web/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --start-interval=2s CMD wget -qO- http://127.0.0.1/healthz || exit 1
