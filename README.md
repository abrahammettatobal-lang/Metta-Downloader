# Metta Downloader

Aplicación web para descargar videos o audio de YouTube. Pensada para uso legítimo con contenido propio, público, Creative Commons o con permiso explícito del titular.

**No necesitas instalar yt-dlp ni ffmpeg manualmente.** Los binarios se descargan automáticamente al ejecutar `npm install`. Desde cualquier dispositivo solo necesitas un navegador web.

## Características

- Búsqueda por URL o nombre de video (`ytsearch1`)
- Formatos MP3 (audio) y MP4 (video)
- Vista previa con título, miniatura, duración y canal
- Progreso de descarga/conversión en tiempo real
- Descarga del archivo final desde el navegador
- yt-dlp y ffmpeg incluidos (sin dependencias del sistema)
- Limpieza automática de archivos temporales
- Validaciones de seguridad (rate limit, path traversal, playlists bloqueadas)

## Requisitos

- **Node.js 18+** (solo en la máquina que ejecuta el servidor)
- **Navegador web** (en cualquier dispositivo: PC, móvil, tablet)

No hace falta instalar yt-dlp, ffmpeg, Python ni ninguna otra herramienta externa.

## Instalación

```bash
npm install
```

Este comando descarga automáticamente:
- **yt-dlp** → carpeta `bin/`
- **ffmpeg y ffprobe** → paquete npm `ffmpeg-ffprobe-static`

## Desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador. Puedes acceder desde otros dispositivos en la misma red usando la IP de tu PC (ej. `http://192.168.1.10:3000`).

## Producción local

```bash
npm run build
npm start
```

## Uso

1. Pega una URL de YouTube o escribe el nombre del video.
2. Elige **MP3** (solo audio) o **MP4** (video).
3. Haz clic en **Buscar** para ver la vista previa.
4. Marca el checkbox de confirmación legal.
5. Haz clic en **Descargar** y observa el progreso.
6. Cuando termine, usa **Guardar archivo** para descargarlo en tu equipo.

Los archivos temporales se guardan en `tmp-downloads/` y se eliminan automáticamente después de ~1 hora.

## Acceso desde otros dispositivos

1. Inicia el servidor con `npm run dev` o `npm start`.
2. En el móvil u otro dispositivo, abre el navegador y visita la IP del servidor (misma red Wi‑Fi).
3. No necesitas instalar nada en ese dispositivo.

## Estructura del proyecto

```
/app
  /api/metadata      POST — obtener metadata del video
  /api/download      POST — iniciar descarga
  /api/progress      GET  — progreso del job
  /api/file/[id]     GET  — descargar archivo final
/bin                 yt-dlp (descargado en postinstall)
/components          UI (DownloadForm, VideoPreview, etc.)
/lib                 Lógica backend (ytdlp, jobs, binaries)
/tmp-downloads       Archivos temporales
```

## Aviso legal

Esta herramienta **no** está diseñada para eludir DRM, paywalls, restricciones privadas ni controles de acceso. Solo debes usarla con contenido para el que tengas derecho de descarga. El usuario es responsable de cumplir con los términos de servicio de YouTube y las leyes de copyright aplicables.

## Limitaciones

- Duración máxima: 2 horas por video
- Máximo 2 descargas simultáneas por IP
- Playlists no permitidas
- Videos privados, en vivo o no disponibles son rechazados
- El servidor debe correr en Windows, macOS o Linux (x64/arm64)

## Licencia

Uso personal y local. No redistribuir contenido protegido por derechos de autor.
