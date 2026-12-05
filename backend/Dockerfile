FROM oven/bun:1 AS base

WORKDIR /app

# Install dependencies
COPY package.json bun.lock* ./
RUN bun install

# Copy source
COPY . .

# Build TypeScript
RUN bun run build

# Production image
FROM oven/bun:1-slim AS production
WORKDIR /app

COPY --from=base /app/dist ./dist
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/package.json ./
COPY --from=base /app/src/db/migrations ./src/db/migrations
COPY --from=base /app/scripts ./scripts
COPY entrypoint.sh ./
COPY scripts/migrate-cli.sh ./migrate

RUN chmod +x entrypoint.sh migrate && mkdir -p uploads

EXPOSE 5500
ENTRYPOINT ["./entrypoint.sh"]
CMD ["bun", "dist/index.js"]
