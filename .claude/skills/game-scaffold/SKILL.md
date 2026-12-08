---
name: game-scaffold
description: Crea rápidamente un juego nuevo de Mundo Explorador reutilizando el núcleo compartido. Úsala cuando ya exista la ficha de diseño y haya que generar los archivos del juego.
---

# Esqueleto de un juego

1. `node scripts/new-game.mjs <id> "<Título>" <ciencia|mundo|crear|logica|historias|misiones> "<Pregunta>"`
   Crea `site/games/<id>/game.js` + `thumb.svg` y la entrada `draft` en el catálogo.
2. Lee **solo** la tabla de API en `docs/architecture.md` y, si ayuda, el juego existente más parecido. No leas los demás.
3. Programa dentro de `site/games/<id>/game.js`:
   - Estado en un objeto `st`; física en `draw(ctx, t, dt)`; mundo lógico 1000×600.
   - Niveles con `api.level`; predicciones con `api.ask`; explicaciones con `api.discover`; nunca `alert`.
   - Zonas táctiles ≥ 56 unidades lógicas; todo arrastre con botón alternativo.
   - Temporizadores con `api.after` (no `setTimeout`).
4. Dibuja `thumb.svg` (320×200, original, trazo `#16264a`).
5. Completa catálogo: `concept`, `discoveries` (= nº de ids distintos en `api.discover`), `mission`, `status: "live"`.
6. Narración: `node scripts/gen-voice.mjs --list` (revisa que solo salgan frases habladas; ajusta `SKIP`/`EXTRA` en el script) y luego `node scripts/gen-voice.mjs`. Usa créditos de ElevenLabs solo para frases nuevas.
7. Añade un recorrido a `tests/play.mjs`. Ejecuta `node scripts/check.mjs && node tests/smoke.mjs && node tests/play.mjs`.

No toques `core.js` salvo que falte una capacidad; si la añades, documéntala en la tabla de `docs/architecture.md`.
