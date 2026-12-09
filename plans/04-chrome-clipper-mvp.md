# Milestone: Chrome Clipper MVP — Fase de Ingesta (Captura HTML -> Studio)

**Estado:** Aprobado y listo para ejecución  
**Fecha:** 2026-12-08  
**Repositorios involucrados:**
- `ItineriaPlan` (`/var/home/wmorales/repos/ItineriaPlan`)
- `home-server` (`/var/home/wmorales/repos/home-server`)

**Relacionados:** [`00-master-plan.md`](00-master-plan.md), [`03-studio-deployment-rollout.md`](03-studio-deployment-rollout.md)

---

## 1. Objetivo y Principio de Diseño

Construir el primer corte vertical completo y funcional: que una usuaria no técnica pueda capturar páginas de alojamiento desde Google Chrome con **1 click**, enviando el HTML limpio a `https://studio.itineriaplan.com`, donde queda almacenado en PostgreSQL y visible en `/captures`.

**Principios clave:**
- **Primero ingesta, luego procesamiento bajo demanda:** en este milestone solo capturamos, almacenamos e inspeccionamos el HTML real. El procesamiento/extracción (determinista o con LLM) vendrá en el siguiente milestone sobre capturas reales ya guardadas.
- **Extensión mínima ("tonta"):** la extensión solo limpia el HTML de la pestaña activa y lo envía al backend. Usa `activeTab` + `scripting` (en lugar de `<all_urls>`) para evitar revisiones lentas en Chrome Web Store.

---

## 2. Alcance

### Incluido en este Milestone
1. Despliegue productivo de `apps/studio` en `home-server` (`mp-server`) detrás de `cloudflared` + `caddy` en `https://studio.itineriaplan.com`, incluyendo comando Ace para crear el usuario inicial y respaldo en `backup.sh`.
2. Tabla independiente `page_captures` en PostgreSQL (sin acoplar a `projects`, `proposals`, `stages` ni `lodging_options`).
3. Ingesta segura vía `POST /api/extension/captures` y `GET /api/extension/ping` autenticadas con `Authorization: Bearer <EXTENSION_API_KEY>`.
4. Vistas Inertia `/captures` y `/captures/:id` en Studio (reutilizando los estilos CSS propios de `apps/studio`, sin Tailwind) para listar, inspeccionar metadata/HTML y eliminar capturas.
5. Extensión Chrome MV3 mínima en `apps/extension` (WXT + React 19 + Tailwind v4, ejecutando directamente desde el popup sin Service Worker intermedio) lista para `Load Unpacked` y empaquetado `.zip` para Chrome Web Store.

### Explícitamente Fuera de Alcance (Siguiente Milestone)
- Procesamiento/extracción de datos desde `raw_html` (sin `cheerio`, sin extractores, sin cola/worker todavía).
- Vinculación de capturas con `projects`, `proposals`, `stages` o `lodging_options`.
- Modo Re-Check (`item_checks`) y paquete compartido `packages/schemas`.
- Tokens por usuario en base de datos (en MVP se usa `EXTENSION_API_KEY` en env var).

---

## 3. Decisiones Técnicas Fijadas

| Tema | Decisión |
| --- | --- |
| Auth extensión -> Studio | `Authorization: Bearer <EXTENSION_API_KEY>` validado con `crypto.timingSafeEqual`. La clave nunca va en el código de la extensión; se guarda en `chrome.storage.local` desde la UI de configuración. |
| CORS en Studio | Permitir orígenes `chrome-extension://` en `apps/studio/config/cors.ts` (o restringido vía `EXTENSION_ALLOWED_ORIGIN` env var opcional) para `/api/extension/*`. |
| Errores API | La extensión envía `Accept: application/json` y `apps/studio/app/exceptions/handler.ts` responde siempre JSON cuando la ruta empieza con `/api/`. |
| Cloudflare Zero Trust Access | Regla **Bypass** exclusivamente para `/api/extension/*` (protegido por Bearer token). El resto de `studio.itineriaplan.com` mantiene Google allowlist. |
| HTML capturado | Limpieza en el navegador antes de enviar (elimina scripts excepto `application/ld+json`, estilos, SVG, iframes, comentarios y atributos `style`/`on*`). Se guarda íntegro en `page_captures.raw_html` (`text`). |
| Límite de payload | Subir `json.limit` en `apps/studio/config/bodyparser.ts` a `'10mb'`. |
| Permisos Chrome MV3 | `permissions: ['activeTab', 'scripting', 'storage']`, `host_permissions: ['https://studio.itineriaplan.com/*']` (+ `'http://localhost:3333/*'` en desarrollo). |
| Postgres en `home-server` | Imagen `postgres:16` (**Debian, NO Alpine**) por UID `999:999` (`home-server/CLAUDE.md`), aislado en la red `default` del stack (`DB_HOST=postgres`); solo `studio` se conecta a `[default, homelab]`. |

---

## 4. Plan Paso a Paso

### Fase 1 — Preparar `apps/studio` para Producción y CI de Imagen

**Objetivo:** Permitir construir, probar y ejecutar `apps/studio` en Docker detrás de `cloudflared` + `caddy`, con imagen publicada en GHCR y comando para crear el usuario inicial.

1. **Habilitar `trustProxy` en `apps/studio/config/app.ts`:**
   - En `export const http = defineConfig({ ... })`, añadir `trustProxy: () => true` para respetar `X-Forwarded-Proto: https` (necesario para cookies `secure: app.inProduction`).

2. **Añadir endpoint `GET /health` en `apps/studio/start/routes.ts`:**
   - Ruta pública (fuera de `middleware.auth()` y `middleware.guest()`):
     - Ejecuta `await db.rawQuery('SELECT 1')`.
     - Retorna `200 { status: 'ok' }` o `503 { status: 'error' }` si falla la DB.

3. **Comando Ace para usuario inicial (`apps/studio/commands/create_user.ts`):**
   - Comando `node ace user:create` (aceptando `--email`, `--password`, `--full-name` o flags interactivas/env) que crea el usuario si no existe (o actualiza contraseña si se indica) usando `#models/user`. Evita quedar bloqueado en `/login` tras el primer despliegue.

4. **Crear `apps/studio/Dockerfile` (multi-stage, monorepo-aware) y `.dockerignore` en la raíz:**
   - **`.dockerignore` en raíz:** excluir `.git`, `node_modules`, `**/node_modules`, `dist`, `.playwright-mcp`, `plans`, y contenido de otros apps **conservando sus `package.json`** (`apps/landing/*`, `!apps/landing/package.json`, `apps/extension/*`, `!apps/extension/package.json`) para que `bun install --frozen-lockfile` resuelva el workspace completo.
   - **Builder:** imagen `oven/bun:1` (o Node 26 + Bun) desde el contexto raíz del monorepo; copia `package.json`, `bun.lock` y `apps/*/package.json`; ejecuta `bun install --frozen-lockfile`; copia `apps/studio`; ejecuta `bun run build:studio` (genera `apps/studio/build/`).
   - **Runner:** imagen `node:26-slim` (alineada con `package.json` raíz `>=26` y `@types/node` `~26.6.11`); copia `apps/studio/build/` a `/app`; instala dependencias de producción en `/app` con `npm install --omit=dev` (no `npm ci`, porque el repo usa `bun.lock`); expone `3333`; añade `HEALTHCHECK` contra `http://127.0.0.1:3333/health`; comando `node bin/server.js`.

5. **Crear workflow `.github/workflows/build-studio.yml`:**
   - Trigger: `push` a `main` con paths `apps/studio/**`, `package.json`, `bun.lock`, `.github/workflows/build-studio.yml` + `workflow_dispatch`.
   - Job `verify`:
     - Levanta servicio `postgres:16` con variables de entorno completas requeridas por `apps/studio/start/env.ts` (incluyendo `EXTENSION_API_KEY`).
     - Ejecuta `bun run lint:studio`, `bun run typecheck:studio` y `bun run test:studio`.
   - Job `publish` (`needs: verify`, solo en `push` a `main` o `workflow_dispatch`):
     - Build y push a GHCR (`ghcr.io/williamrolando88/itineriaplan-studio:latest` y `:<git-sha>`) con `GITHUB_TOKEN` (`packages: write`).

**Verificación Fase 1:**
- `docker build -f apps/studio/Dockerfile -t itineriaplan-studio:local .` finaliza sin errores.
- Al correr el contenedor contra Postgres local, `curl -sf http://localhost:3333/health` devuelve HTTP `200` y `node ace.js user:create` crea un usuario válido.

---

### Fase 2 — Acoplamiento en `home-server`

> **Regla del repo `home-server` (`CLAUDE.md`):** Nunca proponer `docker exec` ni editar `.env` reales en git. Todos los cambios van como archivos trackeados en `/var/home/wmorales/repos/home-server`. El flujo de despliegue es: **git push -> `./bin/sync.sh` en servidor -> Deploy en Dockge**.

1. **Crear `stacks/itineriaplan/compose.yaml` y `stacks/itineriaplan/.env.example`:**
   - Red interna `default` (aislada para DB) + red externa `homelab` (solo para `studio`):
     - `studio`:
       - `image: ghcr.io/williamrolando88/itineriaplan-studio:latest`
       - `restart: always`
       - Sin `ports:` publicados al host y sin `container_name:` fijo (permite futuro `docker-rollout`).
       - `networks: [default, homelab]`
       - `depends_on: postgres` (`condition: service_healthy`).
       - `env_file: .env` con `NODE_ENV=production`, `HOST=0.0.0.0`, `PORT=3333`, `APP_URL=https://studio.itineriaplan.com`, `SESSION_DRIVER=cookie`, `DB_HOST=postgres`, `DB_PORT=5432`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE`, `APP_KEY`, `EXTENSION_API_KEY`.
     - `postgres`:
       - `image: postgres:16` (**Debian, NO Alpine**).
       - `container_name: itineriaplan_postgres`
       - `restart: always`
       - `networks: [default]` (no expuesta a `homelab`).
       - Volumen: `/srv/data/itineriaplan/db:/var/lib/postgresql/data`
       - `healthcheck`: `pg_isready -U ${DB_USER} -d ${DB_DATABASE}`.

2. **Crear `stacks/cloudflared/compose.yaml` y `stacks/cloudflared/.env.example`:**
   - Servicio `cloudflared` (`cloudflare/cloudflared:latest`, `container_name: cloudflared`, `restart: always`, `command: tunnel --no-autoupdate run`, `TUNNEL_TOKEN=${CLOUDFLARE_TUNNEL_TOKEN}`, `networks: [homelab]`).

3. **Actualizar `stacks/caddy/Caddyfile`:**
   - Mantener intactos los bloques Tailscale de `nextcloud` e `immich_server`.
   - Agregar bloque HTTP interno para el túnel:
     ```caddyfile
     http://studio.itineriaplan.com {
     	encode zstd gzip
     	reverse_proxy studio:3333
     }
     ```

4. **Actualizar `bin/install.sh` y `backups/backup.sh`:**
   - En `bin/install.sh`: añadir `sudo mkdir -p /srv/data/itineriaplan/db` y `sudo chown -R 999:999 /srv/data/itineriaplan/db`.
   - En `backups/backup.sh`: agregar respaldo nocturno de `itineriaplan_postgres` siguiendo el mismo patrón `dump_db` existente.

5. **Checklist manual para el dueño (una sola vez en `mp-server` y Cloudflare):**
   - [ ] En Cloudflare Zero Trust: crear túnel `mp-server`, guardar token en `/opt/home-server/stacks/cloudflared/.env`, mapear Public Hostname `studio.itineriaplan.com` -> `http://caddy:80`.
   - [ ] En Cloudflare Zero Trust Access: crear aplicación para `studio.itineriaplan.com` (Google allowlist, duración `1 month`) y política **Bypass** para `studio.itineriaplan.com/api/extension/*`.
   - [ ] En `mp-server`: correr `./bin/sync.sh`, asegurar `/srv/data/itineriaplan/db` (`chown 999:999`), crear `stacks/itineriaplan/.env` con secretos generados (`openssl rand -hex 32`), y hacer Deploy de `caddy`, `cloudflared` e `itineriaplan` en Dockge.
   - [ ] Ejecutar migraciones y crear usuario inicial:
     ```bash
     docker compose -f /opt/home-server/stacks/itineriaplan/compose.yaml run --rm studio node ace.js migration:run --force
     docker compose -f /opt/home-server/stacks/itineriaplan/compose.yaml run --rm studio node ace.js user:create --email "<email>" --password "<password>" --full-name "<nombre>"
     ```
   - [ ] Verificar `https://studio.itineriaplan.com/health` devuelve `200` y login en `https://studio.itineriaplan.com/login` funciona.

---

### Fase 3 — Ingesta y Visualización de Capturas (`apps/studio`)

1. **Configuración, CORS, CSRF, Bodyparser y Errores JSON:**
   - `apps/studio/start/env.ts`: agregar `EXTENSION_API_KEY: Env.schema.secret()`. Actualizar `.env.example` y `.env` local.
   - `apps/studio/config/shield.ts`: excluir rutas de extensión de CSRF:
     ```ts
     exceptRoutes: (ctx) => ctx.request.url().startsWith('/api/extension/'),
     ```
   - `apps/studio/config/cors.ts`: permitir orígenes `chrome-extension://` en producción (ej. función `(requestOrigin) => app.inDev || requestOrigin.startsWith('chrome-extension://')`) para soportar requests/preflights desde la extensión.
   - `apps/studio/config/bodyparser.ts`: en `json`, añadir `limit: '10mb'`.
   - `apps/studio/app/exceptions/handler.ts`: en `handle()` / `shouldRenderAsJson()` (o sobrescribiendo para rutas `/api/*`), asegurar que cualquier error en `/api/*` (validación, 401, 404, 500) responda JSON en lugar de renderizar Inertia o redirigir `302`.

2. **Migración `apps/studio/database/migrations/<timestamp>_create_page_captures_table.ts`:**
   - Tabla `page_captures`:
     - `id`: `uuid`, PK, `defaultTo(this.raw('gen_random_uuid()'))`
     - `source_url`: `text`, not null
     - `provider`: `varchar(32)`, not null (`AIRBNB | BOOKING | EXPEDIA_TAAP | AZABACHE | OTHER`)
     - `page_title`: `varchar(300)`, nullable
     - `raw_html`: `text`, not null
     - `html_bytes`: `integer`, not null
     - `status`: `varchar(20)`, not null, default `'captured'` (`captured | processed | failed` — listo para futuro procesamiento bajo demanda)
     - `extracted_data`: `jsonb`, nullable (reservado para el siguiente milestone)
     - `captured_at`: `timestamptz`, not null
     - `processed_at`: `timestamptz`, nullable
     - `created_at`: `timestamptz`, not null, default `now()`
   - **Schema generator (`apps/studio/config/database.ts`):** tras correr `migration:run` en local, regenerar `database/schema.ts` y registrar el tipo de `extracted_data` en `database/schema_rules.ts` siguiendo la convención actual del proyecto.

3. **Modelo `apps/studio/app/models/page_capture.ts`:**
   - Extender el schema generado (siguiendo la convención de los modelos actuales en `apps/studio/app/models/`) y definir `CaptureStatus = 'captured' | 'processed' | 'failed'`.

4. **Middleware `apps/studio/app/middleware/extension_auth_middleware.ts`:**
   - Leer header `Authorization` -> verificar prefijo `Bearer `.
   - Comparar token contra `env.get('EXTENSION_API_KEY').release()` con `crypto.timingSafeEqual` (validando igualdad de longitud de buffers antes).
   - Si falla: `return ctx.response.unauthorized({ error: 'Unauthorized' })`.
   - Registrar en `apps/studio/start/kernel.ts` como `extensionAuth`.

5. **Validador y detector de proveedor:**
   - `apps/studio/app/validators/page_capture.ts`:
     - `url`: `vine.string().trim().url({ protocols: ['http', 'https'], require_protocol: true }).maxLength(2048)`
     - `pageTitle`: `vine.string().trim().maxLength(300).optional()`
     - `html`: `vine.string().minLength(1)`
     - `capturedAt`: `vine.string().trim().optional()`
   - `apps/studio/app/services/provider_detector.ts`:
     - Función pura `detectProvider(url: string): PlatformType` (`airbnb.` -> `AIRBNB`, `booking.com` -> `BOOKING`, `expedia.`/`expediataap.` -> `EXPEDIA_TAAP`, `azabache` -> `AZABACHE`, default `OTHER`).

6. **Controladores y Rutas (`apps/studio/start/routes.ts`):**
   - **API de extensión** (`/api/extension` con `middleware.extensionAuth()`):
     - `GET /api/extension/ping` -> `200 { ok: true }`
     - `POST /api/extension/captures` -> valida payload, detecta `provider`, calcula `htmlBytes = Buffer.byteLength(payload.html, 'utf8')`, inserta en `page_captures` con `status: 'captured'`, responde `201 { id, provider, status: 'captured', htmlBytes }`.
   - **Vistas Studio** (dentro del grupo `middleware.auth()`, con `.where('id', uuid)`):
     - `GET /captures` (`CapturesController.index`): lista las últimas 50 capturas seleccionando columnas **sin `raw_html`** (id, sourceUrl, provider, pageTitle, htmlBytes, status, capturedAt, createdAt).
     - `GET /captures/:id` (`CapturesController.show`): metadata completa + preview de `raw_html` (o `raw_html` completo bajo un bloque colapsable/descargable).
     - `GET /captures/:id/raw` (`CapturesController.raw`): descarga el `raw_html` como archivo `.html` (`Content-Disposition: attachment`) para inspeccionar o usar como fixture al construir parsers en el próximo milestone.
     - `DELETE /captures/:id` (`CapturesController.destroy`): elimina la captura, flash y redirect a `/captures`.

7. **Vistas Inertia (`apps/studio/inertia/`):**
   - Reutilizar las clases CSS existentes de `apps/studio/inertia/css/app.css` (sin añadir Tailwind a `apps/studio`).
   - `pages/captures/index.tsx`: tabla con fecha, badge de proveedor, título/URL, tamaño (KB), estado (`Capturado`), y acciones (Ver, Descargar HTML, Eliminar).
   - `pages/captures/show.tsx`: metadata (título, proveedor, URL original con link externo, fecha, tamaño en KB), botón **"Descargar HTML"**, vista colapsable del HTML capturado y botón **"Eliminar"**.
   - Añadir enlace **"Capturas"** en `inertia/layouts/app.tsx`.

8. **Tests en `apps/studio/tests/`:**
   - Unit test de `provider_detector`.
   - Functional test de `/api/extension/ping` y `/api/extension/captures` (401 sin token, 401 con token inválido, 422 JSON ante payload inválido, 201 con token válido y registro guardado en `page_captures`).
   - Functional test de `/captures/:id` con UUID inválido devolviendo `404`.

**Verificación Fase 3:**
- `bun run lint:studio && bun run typecheck:studio && bun run test:studio` pasan en verde.
- Probar `curl` a `POST http://localhost:3333/api/extension/captures` con `Accept: application/json` y comprobar que la captura aparece en `http://localhost:3333/captures` y se puede descargar su `.html`.

---

### Fase 4 — Extensión Chrome MV3 Mínima (`apps/extension`)

**Objetivo:** Extensión ultraligera con 1 botón de captura y configuración simple en español, ejecutando directamente desde el popup (sin `background.ts` / Service Worker en MVP).

1. **Scaffold WXT + React 19 + Tailwind v4 en `apps/extension/`:**
   - Eliminar `apps/extension/.gitkeep`.
   - Crear `apps/extension/package.json` (`name: "extension"`, scripts `dev`, `build`, `zip`, `typecheck`, `test`), `tsconfig.json`, `wxt.config.ts`.
   - Agregar scripts en root `package.json`: `dev:extension`, `build:extension`, `zip:extension`, `typecheck:extension`.
   - En `wxt.config.ts`:
     ```ts
     manifest: {
       name: 'ItineriaPlan Clipper',
       description: 'Captura páginas de alojamiento y las envía a ItineriaPlan Studio.',
       permissions: ['activeTab', 'scripting', 'storage'],
       host_permissions:
         process.env.NODE_ENV === 'production'
           ? ['https://studio.itineriaplan.com/*']
           : ['https://studio.itineriaplan.com/*', 'http://localhost:3333/*'],
     }
     ```

2. **Módulo de limpieza de HTML (`apps/extension/src/lib/clean_html.ts`):**
   - Función `extractCleanHtml(doc: Document, url: string)`:
     - Clona `doc.documentElement`.
     - Remueve `script:not([type="application/ld+json"])`, `style`, `svg`, `noscript`, `iframe`, `canvas`, `video`, `audio`, `link[rel="stylesheet"]`.
     - Remueve comentarios HTML y atributos `style` y `on*`.
     - Retorna `{ url, pageTitle: doc.title, html: clone.outerHTML, capturedAt: new Date().toISOString() }`.
   - Test unitario (`bun test`) verificando que elimina `<script>`/`<style>`/`<svg>` y conserva `<script type="application/ld+json">`.

3. **Cliente API y Storage (`apps/extension/src/lib/settings.ts` y `src/lib/api.ts`):**
   - `settings.ts`: lee/guarda `{ studioUrl, apiKey }` en `chrome.storage.local` (default `studioUrl: 'https://studio.itineriaplan.com'`).
   - `api.ts`: funciones `testConnection(settings)` (`GET /api/extension/ping`) y `sendCapture(settings, payload)` (`POST /api/extension/captures`) enviando siempre `Accept: application/json`, `Content-Type: application/json` y `Authorization: Bearer ${apiKey}`.

4. **Popup UI (`apps/extension/entrypoints/popup/`):**
   - Ejecuta directamente `chrome.tabs.query`, `chrome.scripting.executeScript` (inyectando la lógica de limpieza en la pestaña activa) y `sendCapture`. *(Nota: mantener el popup abierto durante el ~0.5s que tarda el envío; si en el futuro se requieren envíos largos en segundo plano, mover a `background.ts`.)*
   - **Vista Configuración** (si falta `apiKey` o al hacer click en el ícono de engranaje):
     - Input URL de Studio (prellenado `https://studio.itineriaplan.com`).
     - Input API Key (`type="password"` con toggle ver/ocultar).
     - Botón **"Probar y guardar"** (valida con `/api/extension/ping` antes de guardar).
   - **Vista Principal:**
     - Muestra título y dominio de la pestaña actual (si la pestaña no es `http://` o `https://`, deshabilita el botón y muestra aviso claro).
     - Botón principal **"Capturar página"**.
     - Estados: `Enviando...`, `¡Página capturada!` (con link **"Ver en Studio"** abriendo `${studioUrl}/captures/${id}` en pestaña nueva), o error claro en español (401 -> "Clave inválida", red -> "No se pudo conectar con Studio").

**Verificación Fase 4:**
- `bun run --filter extension typecheck && bun test` en verde.
- `bun run --filter extension build` genera `.output/chrome-mv3/`.
- `bun run --filter extension zip` genera `.zip` para Chrome Web Store.
- Prueba manual en Chrome (`chrome://extensions` -> Load Unpacked `.output/chrome-mv3`): capturar una página real de Booking o Airbnb -> confirmar `201` -> ver y descargar el HTML desde Studio `/captures`.

---

### Fase 5 — Uso Inmediato y Publicación en Chrome Web Store (Manual por el dueño)

1. **Para empezar a capturar de inmediato (sin esperar revisión):** instalar `.output/chrome-mv3` con **Load Unpacked** en el Chrome de tu esposa y configurar la `EXTENSION_API_KEY` una sola vez.
2. **En paralelo, publicar en Chrome Web Store:**
   - Crear cuenta en **Chrome Web Store Developer Dashboard** ($5 USD pago único).
   - Subir el `.zip` generado por `bun run --filter extension zip`.
   - Visibilidad: **Private (Trusted Testers)** (Google Group con los correos de ambos) o **Unlisted**.
   - Justificación de permisos:
     - `activeTab` + `scripting`: leer el HTML de la pestaña activa únicamente al hacer click en "Capturar página".
     - `storage`: guardar la URL y clave API del servidor privado del usuario.
     - `host_permissions`: enviar capturas exclusivamente a `https://studio.itineriaplan.com/*`.
   - Declaración de privacidad: no se vende ni comparte información con terceros; solo se envía al servidor privado del usuario bajo acción explícita.
3. Cuando Google apruebe la publicación, reemplazar la extensión `Load Unpacked` por la instalada desde Chrome Web Store para tener auto-updates silenciosos.

---

## 5. Criterio de "Milestone Completado"

- [ ] `https://studio.itineriaplan.com/health` responde `200` desde internet vía `cloudflared` + `caddy`.
- [ ] Login funcional en `https://studio.itineriaplan.com/login` con usuario creado vía `node ace user:create`.
- [ ] Al hacer click en **"Capturar página"** en la extensión desde Airbnb/Booking/Expedia/Azabache, el HTML limpio se guarda en `page_captures` (`201`) y aparece en `/captures`.
- [ ] Desde `/captures/:id` se puede inspeccionar metadata y descargar el `.html` limpio capturado.
- [ ] Extensión empaquetada en `.zip` lista para Chrome Web Store.
