---
name: game-deployment
description: Publica Mundo Explorador y verifica el enlace. Úsala cuando haya cambios probados en site/ que deban llegar al enlace jugable, o al añadir un juego al catálogo publicado.
---

# Publicación

1. Verde obligatorio: `node scripts/check.mjs && node tests/smoke.mjs && node tests/play.mjs`.
2. Revisa privacidad: `grep -rniE "nacimiento|apellido" site/` y que ningún texto, id o metadato contenga nombres reales.
3. Publica según `docs/deployment.md`:
   - Artefacto de Claude: republicar **todos los archivos cambiados** de `site/` sobre el slug anotado en `state/BUILD_STATUS.md`, con `base_version` = versión viva (consultarla antes). Rutas servidas = rutas relativas a `site/`.
   - Nunca cambiar quién puede verlo: eso lo decide el dueño.
4. Commit + push a la rama de trabajo. Sin PR salvo que se pida.
5. Actualiza `state/BUILD_STATUS.md`: versión publicada, juegos en vivo, qué quedó sin probar.
6. Entrega: enlace + qué cambió + qué falta probar en iPad real (lista de `ipad-game-testing`).
