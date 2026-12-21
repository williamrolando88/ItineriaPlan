FROM oven/bun:1 AS bun-bin

FROM node:26-slim AS builder
COPY --from=bun-bin /usr/local/bin/bun /usr/local/bin/bun

WORKDIR /repo

COPY package.json bun.lock ./
COPY apps/studio/package.json ./apps/studio/
COPY apps/landing/package.json ./apps/landing/
COPY apps/extension/package.json ./apps/extension/
COPY packages/brand/package.json ./packages/brand/
COPY packages/social-templates/package.json ./packages/social-templates/

RUN bun install --filter studio --frozen-lockfile

COPY packages/brand ./packages/brand
COPY packages/social-templates ./packages/social-templates
COPY apps/studio ./apps/studio

RUN bun run build:studio && \
    node -e "const fs=require('fs'),p='/repo/apps/studio/build/package.json',d=JSON.parse(fs.readFileSync(p,'utf8'));delete d.devDependencies;fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n');"

FROM node:26-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3333

COPY --from=builder /repo/apps/studio/build ./

RUN npm install --omit=dev && npm cache clean --force

COPY --from=builder /repo/packages/social-templates/package.json ./node_modules/@itineriaplan/social-templates/package.json
COPY --from=builder /repo/packages/social-templates/src/validator.mjs ./node_modules/@itineriaplan/social-templates/src/validator.mjs

EXPOSE 3333

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3333/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

USER node

CMD ["sh", "-c", "node ace migration:run --force --no-schema-generate && exec node bin/server.js"]
