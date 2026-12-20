# Workflows n8n — Pipeline Social ItineriaPlan

Importar en `automation.itineriaplan.com` (Menú -> Import from File):

1. `01-social-digest.json` — Indexa fotos nuevas del usuario dedicado `itineriaplan` en Immich, genera `tags` + `story` con `deepseek-v4.1-flash-eco` (OpenGateway), calcula embedding de `1536` dimensiones con `gemini-embedding-2` (Google AI Studio) y hace upsert en Studio (`POST /api/social/media`).
2. `02-social-explore-draft.json` — Recibe un tema vía webhook (`POST /webhook/social-explore`), busca fotos en Studio (`POST /api/social/media/search`), redacta copy + contenido de escenas con DeepSeek y crea el borrador en Studio (`POST /api/social/posts`).

## Variables de entorno en el contenedor n8n

- `IMMICH_URL`: `http://immich_server:2283` (red `homelab`)
- `IMMICH_API_KEY`: API key del usuario no-admin `itineriaplan`
- `OPENGATEWAY_URL`: URL base OpenAI-compatible de OpenGateway
- `OPENGATEWAY_API_KEY`: API key de OpenGateway
- `OPENGATEWAY_VISION_MODEL` / `OPENGATEWAY_TEXT_MODEL`: `deepseek-v4.1-flash-eco`
- `GEMINI_API_KEY`: Google AI Studio Paid Tier (`gemini-embedding-2`)
- `STUDIO_URL`: `http://itineriaplan-studio:3333` (red `homelab`)
- `SOCIAL_API_KEY`: mismo secreto configurado en `.env` de Studio
