# syntax=docker/dockerfile:1

FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------------------------------------------------------------- зависимости
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# ---------------------------------------------------------------- сборка
FROM deps AS builder
COPY . .
RUN npm run build

# ---------------------------------------------------------------- миграции
# Отдельный образ: drizzle-kit и tsx — devDependencies, в рантайм-образ они
# не попадают. Этот сервис отрабатывает один раз перед стартом приложения.
FROM deps AS migrator
COPY drizzle.config.ts ./
COPY db ./db
COPY lib ./lib
COPY scripts ./scripts
COPY legacy ./legacy
CMD ["sh", "-c", "npx drizzle-kit migrate && npx tsx db/seed.ts"]

# ---------------------------------------------------------------- приложение
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
