# Publicación

## Actual: artefacto privado de Claude
- Publicar todos los archivos de `site/` conservando rutas (`index.html`, `shared/…`, `catalog/…`, `games/<id>/…`).
- Datos del artefacto en `state/BUILD_STATUS.md` (slug). Para actualizar: republicar sobre el mismo slug con `base_version` = versión viva.
- El artefacto nace privado; el dueño decide compartirlo desde su página en claude.ai. En iPad: abrir el enlace en Safari con la sesión de claude.ai iniciada.
- Límites del marco: sin descargas, sin `alert`, solo rutas `#nombre`, audio solo tras un toque (ya respetado).

## Alternativa: hosting estático propio (para "Añadir a pantalla de inicio" sin iniciar sesión)
`site/` es autocontenido; sirve cualquier hosting estático (GitHub Pages, Cloudflare Pages, Netlify). Requiere decisión del dueño porque hace el sitio público:
1. GitHub Pages: Settings → Pages → Source "GitHub Actions" y un workflow `actions/upload-pages-artifact` con `path: site`. En plan gratuito exige repositorio público, y el nombre del repositorio aparecería en la URL: usar un repositorio con nombre neutro.
2. Verificar tras publicar: portal carga, los 3 juegos abren, sonido tras el primer toque, orientación vertical y horizontal.

## Lista previa a publicar
`node scripts/check.mjs && node tests/smoke.mjs && node tests/play.mjs` en verde · sin datos personales · `state/BUILD_STATUS.md` actualizado.
