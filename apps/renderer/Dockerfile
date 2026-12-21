FROM oven/bun:1 AS bun-bin

FROM node:26-bookworm-slim AS runner
COPY --from=bun-bin /usr/local/bin/bun /usr/local/bin/bun

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    fonts-dejavu-core \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libdrm2 \
    libgbm1 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxkbcommon0 \
    libxrandr2 \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /repo

COPY package.json bun.lock ./
COPY apps/renderer/package.json ./apps/renderer/
COPY packages/social-templates/package.json ./packages/social-templates/

RUN bun install --filter renderer --frozen-lockfile

COPY packages/social-templates ./packages/social-templates
COPY apps/renderer ./apps/renderer

WORKDIR /repo/apps/renderer

RUN node -e "import('@remotion/renderer').then((m) => m.ensureBrowser())" && \
    npm run bundle && \
    chown -R node:node /repo

ENV NODE_ENV=production \
    PORT=4000 \
    SOCIAL_MEDIA_DIR=/data/social-media \
    STUDIO_INTERNAL_URL=http://studio:3333

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

USER node

CMD ["npm", "run", "start"]
