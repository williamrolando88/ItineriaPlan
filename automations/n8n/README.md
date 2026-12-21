# Workflows n8n — Pipeline Social ItineriaPlan

Importar en `automation.itineriaplan.com` (Menú -> Import from File):

1. `01-social-digest.json` — Sincroniza fotos activas del usuario dedicado `itineriaplan` en Immich bajo demanda (`POST /webhook/social-digest`, disparado desde el botón **Sincronizar Immich** en Studio) más respaldo diario a las 03:00. Primero llama `POST /api/social/media/sync-diff` en Studio para eliminar fotos borradas/deduplicadas en Immich y obtener solo las no indexadas; únicamente para esas nuevas fotos genera `tags` + `story` con `deepseek-v4.1-flash-eco` (OpenGateway), calcula embedding de `1536` dims con Gemini y hace upsert (`POST /api/social/media`).
2. `02-social-explore-draft.json` — Recibe un tema vía webhook autenticado (`POST /webhook/social-explore`), busca fotos en Studio (`POST /api/social/media/search`), redacta copy + contenido de escenas con DeepSeek y crea el borrador en Studio (`POST /api/social/posts`).

## Autenticación de Webhooks (Header Auth)

Al importar ambos workflows, asigna en los nodos Webhook una credencial **Header Auth** en n8n:
- **Name:** `Authorization`
- **Value:** `Bearer <SOCIAL_API_KEY>` (el mismo `SOCIAL_API_KEY` de Studio)

En Studio (`.env`), configura `N8N_SOCIAL_DIGEST_WEBHOOK_URL=https://automation.itineriaplan.com/webhook/social-digest` para habilitar el botón **Sincronizar Immich**.

## Variables de entorno en el contenedor n8n

- `IMMICH_URL`: `http://immich_server:2283` (red `homelab`)
- `IMMICH_API_KEY`: API key del usuario no-admin `itineriaplan`
- `OPENGATEWAY_URL`: URL base OpenAI-compatible de OpenGateway
- `OPENGATEWAY_API_KEY`: API key de OpenGateway
- `OPENGATEWAY_VISION_MODEL` / `OPENGATEWAY_TEXT_MODEL`: `deepseek-v4.1-flash-eco`
- `GEMINI_API_KEY`: Google AI Studio Paid Tier
- `GEMINI_EMBEDDING_MODEL`: `gemini-embedding-2` (opcional; default `gemini-embedding-2`)
- `STUDIO_URL`: `http://itineriaplan-studio:3333` (red `homelab`)
- `SOCIAL_API_KEY`: mismo secreto configurado en `.env` de Studio
