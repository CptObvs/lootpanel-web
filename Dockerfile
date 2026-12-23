FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM caddy:2-alpine
# Not root. Ports below 1024 need the capability NET_BIND_SERVICE.
RUN adduser -D -H -u 10001 lootpanel && chown -R lootpanel:lootpanel /data /config
USER lootpanel
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/lootpanel-web/browser /srv
