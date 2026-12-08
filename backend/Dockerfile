FROM oven/bun:1-alpine AS base

WORKDIR /app

# Install dependencies (wajib menghormati lockfile jika tersedia)
COPY package.json package-lock.json* bun.lock* ./
RUN if [ -f bun.lock ]; then bun install --frozen-lockfile; else bun install; fi

# Copy source
COPY . .

# Build TypeScript & salin file migrasi SQL ke dist/
RUN bunx tsc && bun scripts/copy-migrations.js

# Production image (non-root)
FROM oven/bun:1-slim AS production
WORKDIR /app

ENV NODE_ENV=production

COPY --from=base /app/dist ./dist
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/package.json ./
COPY --from=base /app/src/db/migrations ./src/db/migrations
COPY --from=base /app/scripts ./scripts
COPY entrypoint.sh ./
COPY scripts/migrate-cli.sh ./migrate

RUN chmod +x entrypoint.sh migrate \
  && mkdir -p uploads/psmb private_uploads/psmb \
  && chown -R bun:bun /app

USER bun

EXPOSE 5500
ENTRYPOINT ["./entrypoint.sh"]
CMD ["bun", "dist/index.js"]
