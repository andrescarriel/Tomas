# Estado de construcción

Última actualización: 2026-12-08

## Hecho
- Portal + núcleo compartido (`site/shared/core.js`): rutas, audio, voz, escena táctil, predicciones, descubrimientos, misiones.
- Juegos en vivo: `rampas`, `agua`, `puentes` (3 niveles cada uno).
- Pruebas: `tests/smoke.mjs` (78 comprobaciones) y `tests/play.mjs` (recorridos completos) en verde en Chromium con emulación táctil 1024×768 y 768×1024.
- 6 skills propias, documentación y generador `scripts/new-game.mjs`.

## Publicación
- Artefacto privado de Claude "Mundo Explorador": https://claude.ai/artifact/9C6PZionx5rvXm78siRog6 · slug `42559ca2-fd60-417f-a929-bc54991588a3` · versión inicial `1796760907-8cae` (consultar la versión viva antes de republicar).
- No se verificó la carga dentro del visor de artefactos (rutas relativas, `fetch` del catálogo): confirmar al abrir el enlace.

## Sin probar (requiere una persona)
- Safari en iPad real: toques, voz en español, sonido, áreas seguras, rendimiento.
- Que un niño de 5 años entienda cada juego en < 30 s sin ayuda.

## Siguiente (por prioridad)
1. Sesión de juego real → skill `game-improvement` con lo observado.
2. Juegos candidatos: imanes (Laboratorio), patrones con trenes (Lógica), planta con agua/luz (Mundo), aventura con finales (Historias).
3. Extraer a `core.js` lo que se repita en el 4.º juego (estrella, agua con olas).
4. Decidir hosting propio si se quiere icono en la pantalla de inicio.

## Pendiente de aclarar con el dueño
- El encargo original llegó cortado en la sección 23 ("Volver al…"): faltan los requisitos posteriores.
