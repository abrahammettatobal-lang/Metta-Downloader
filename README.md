# Metta Downloader

Aplicación web para buscar y descargar videos o audio de YouTube. Pensada para uso legítimo con contenido propio, público, Creative Commons o con permiso explícito del titular.

**Sin cookies ni pop-ups.** Búsqueda con youtubei.js; descarga con cadena multi-proveedor en el servidor.

## Características

- Búsqueda por URL o nombre (hasta 10 resultados)
- Formatos MP3 (audio) y MP4 (video)
- Preview con reproductor YouTube embebido
- Cadena de descarga automática: **Piped → Invidious → Innertube → yt-dlp** (Railway) o **Innertube → yt-dlp → Piped → Invidious** (local)
- Progreso en tiempo real y botón **Guardar archivo** (sin ventanas emergentes)
- Health check: `GET /api/health/providers`

## Requisitos

- Node.js 18+
- Navegador web

## Instalación

```bash
npm install
```

## Desarrollo

```bash
npm run dev
```

## Producción

```bash
npm run build
npm start
```

## Uso

1. Busca por URL o nombre.
2. Elige MP3 o MP4 en un resultado.
3. Reproduce el preview y pulsa **Descargar**.
4. Cuando termine, **Guardar archivo**.

## Variables de entorno

| Variable | Descripción |
|----------|-------------|
| `DOWNLOAD_PROVIDER_ORDER` | Orden manual: `piped,invidious,innertube,ytdlp` |
| `DOWNLOAD_DISABLE_PROVIDERS` | Desactivar proveedores: `ytdlp` |
| `RAILWAY_ENVIRONMENT` | Auto-detectado en Railway; prioriza Piped/Invidious |

## Arquitectura

```
/app/api/download     POST — orquestador multi-proveedor
/app/api/progress     GET  — progreso + providerUsed
/app/api/file/[id]    GET  — descarga final (sin popup)
/lib/download/        orchestrator, providers, registries
```

## Limitaciones

- YouTube puede bloquear algunos videos desde IPs de datacenter
- No hay garantía 100% de éxito en todos los videos
- Duración máxima: 2 horas

## Licencia

Uso personal y local.
