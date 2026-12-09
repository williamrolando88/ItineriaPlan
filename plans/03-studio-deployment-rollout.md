# Studio Auto-Deploy & Zero-Downtime Rollout Strategy

**Status:** Proposed  
**Date:** 2026-12-03  
**Scope:** `apps/studio` deployment to Ubuntu Home Server (`mp-server`) via Cloudflare Tunnel, Caddy, GitHub Actions (GHCR), and `docker-rollout`.  
**Related:** [`00-master-plan.md`](00-master-plan.md) (Sections 4 & 5)

---

## 1. Goal

Enable automatic, Cloud Run–style deployments whenever code is pushed to `main`:

1. Build and publish a new container image automatically on `push` to `main`.
2. Run database migrations safely before switching live traffic.
3. Perform an **opportunistic, zero-downtime rollover** on the single Ubuntu home server—aborting automatically without dropping the live version if migrations or the healthcheck fail.
4. Keep **zero inbound ports** open on the home router.

---

## 2. Traffic & Network Architecture

All services communicate over the external Docker bridge network `homelab` on `mp-server`:

```text
Internet
  │ HTTPS + Cloudflare Zero Trust Access (Google allowlist / Service Token)
  ▼
Cloudflare Edge
  │ Outbound encrypted tunnel (no router port forwarding)
  ▼
cloudflared (Docker) ──► caddy (:80, Docker) ──► studio (:3333, 1..2 replicas) ──► postgres (:5432)
```

### Why each component is in the path

- **`cloudflared`**: Establishes an outbound tunnel to Cloudflare; exposes zero host/router ports.
- **`caddy`**: Acts as the internal Docker reverse proxy (`reverse_proxy studio:3333`). During a rollout, Docker DNS temporarily resolves `studio` to both the old and new container IPs; Caddy re-resolves Docker DNS and retries failed upstreams so in-flight requests do not drop.
- **`studio`**: Publishes **no `ports:`** on the host and sets **no `container_name`** (Docker must be able to run 2 replicas concurrently during rollover). Uses `SESSION_DRIVER=cookie` (`apps/studio/config/session.ts`), making HTTP sessions stateless across rolling containers.
- **`postgres`**: Single persistent `postgres:16` instance backed by host storage (e.g., `/srv/data/itineriaplan/db`), never scaled by `docker-rollout`.
- **`restart: always`**: Used on `cloudflared`, `caddy`, `studio`, and `postgres` so all production services come back automatically after a power outage or host reboot (see BIOS "Restore on AC Power Loss").

---

## 3. Code Prerequisites in `apps/studio`

Before the first automated rollout, `apps/studio` needs four production additions:

1. **Multi-stage `Dockerfile` (monorepo-aware):**
   - Stage 1 (builder): installs workspace dependencies from root `bun.lock` (`bun install --frozen-lockfile`) and builds `apps/studio` (`node ace build` / `bun run build:studio`).
   - Stage 2 (runner): Node runtime matching `package.json` (`>= 24` / `>= 26` slim image), installs production dependencies inside the `build/` output directory, runs `node bin/server.js`.
2. **Proxy trust (`apps/studio/config/app.ts`):**
   - Enable `trustProxy` on the HTTP config so AdonisJS honors `X-Forwarded-Proto: https` from `cloudflared`/`caddy`. Required because `cookie.secure` in `config/session.ts` and `config/app.ts` is enabled when `NODE_ENV=production`.
3. **Healthcheck endpoint (`apps/studio/start/routes.ts`):**
   - Add a lightweight `GET /health` route returning HTTP `200` once the app (and optionally DB connection) is ready.
   - Define a Docker `HEALTHCHECK` in the `Dockerfile` or `compose.yaml` pointing to `http://127.0.0.1:3333/health`.
4. **Production environment variables (`apps/studio/start/env.ts`):**
   - `NODE_ENV=production`
   - `HOST=0.0.0.0`
   - `PORT=3333`
   - `APP_URL=https://studio.itineriaplan.com`
   - `APP_KEY=<generated-secret>`
   - `SESSION_DRIVER=cookie`
   - `DB_HOST=postgres`, `DB_PORT=5432`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE`

---

## 4. CI/CD & Rollout Pipeline

### Step 1 — Build & Push (GitHub Actions)

Workflow triggered on `push` to `main` (path-filtered to `apps/studio/**`, `packages/**`, `infra/**`, root `package.json` / `bun.lock`):

1. Run lint, typecheck, and tests (`bun run lint:studio`, `bun run typecheck:studio`, `bun run test:studio`).
2. Build the multi-stage Docker image.
3. Push to GitHub Container Registry:
   - `ghcr.io/williamrolando88/itineriaplan-studio:latest`
   - `ghcr.io/williamrolando88/itineriaplan-studio:<git-sha>`

### Step 2 — Trigger Deployment on `mp-server`

Choose one trigger mechanism (both keep router ports closed):

- **Option A — Authenticated Webhook over Cloudflare Tunnel (lightweight):**
  - GitHub Actions sends a signed `POST` (HMAC secret + optional Cloudflare Access Service Token) to a small webhook container on `mp-server` (`adnanh/webhook` or tiny script), which runs `deploy.sh`.
- **Option B — Self-Hosted GitHub Actions Runner (already noted in `00-master-plan.md`):**
  - Outbound-only runner on `mp-server` pulls the new GHCR image and executes `deploy.sh` directly.

### Step 3 — Zero-Downtime Rollover (`deploy.sh`)

```bash
#!/usr/bin/env bash
set -euo pipefail

COMPOSE_FILE="/opt/home-server/stacks/itineriaplan/compose.yaml"

# 1. Pull new image without touching running containers
docker compose -f "$COMPOSE_FILE" pull studio

# 2. Run migrations first; abort before rollout if any migration fails
docker compose -f "$COMPOSE_FILE" run --rm --no-deps studio \
  node ace.js migration:run --force

# 3. Opportunistic rollover:
#    - Scales studio to 2 (starts new container alongside old one)
#    - Waits for new container HEALTHCHECK to pass
#    - Stops and removes old container only after new one is healthy
#    - Aborts and keeps old container running if new one fails healthcheck
docker rollout -f "$COMPOSE_FILE" studio

# 4. Clean up dangling images
docker image prune -f
```

---

## 5. Database Migration Safety Rule

During the few seconds of `docker rollout`, **both** the old and new `studio` containers share the same PostgreSQL database. Every schema change must be **backward-compatible with the outgoing container**:

- **Safe in one deploy:** adding nullable columns, adding columns with defaults, adding new tables/indexes.
- **Requires 2 deploys (expand → contract):** renaming or dropping columns/tables, tightening `NOT NULL` constraints. Deploy 1 adds the new column and stops reading/writing the old one; Deploy 2 drops the old column.

---

## 6. One-Time Server Setup Checklist (`mp-server`)

- [ ] Install the [`docker-rollout`](https://github.com/wowu/docker-rollout) Docker CLI plugin for the `mp-server` user.
- [ ] Add Cloudflare Tunnel stack (`cloudflared`) on the `homelab` network and route `studio.itineriaplan.com` → `http://caddy:80`.
- [ ] Configure Cloudflare Zero Trust Access policy for `studio.itineriaplan.com` (Google allowlist + Service Token) with **Session Duration = `1 month`** (max allowed; overrides the `24h` default so browser users only re-authenticate monthly via `CF_Authorization`, while automated clients/webhooks use non-interactive Service Token headers).
- [ ] Update Caddy (`Caddyfile`) with an HTTP site block (`:80` / `http://studio.itineriaplan.com`) reverse-proxying to `studio:3333` with active/passive retries.
- [ ] Create `itineriaplan` stack (`studio` + `postgres:16`) in `home-server` repo with `/srv/data/itineriaplan/db` and `.env` secrets.
- [ ] Configure trigger mechanism (Webhook or self-hosted runner) and verify rollback behavior with a deliberately failing `/health` test.
