---
name: educational-game-design
description: Transforma una pregunta del mundo real ("¿por qué flotan los barcos?") en la ficha de un juego interactivo para 5-10 años. Úsala antes de programar cualquier juego nuevo de Mundo Explorador o al replantear la mecánica de uno existente.
---

# Diseño de un juego educativo

Escribe la ficha **en la respuesta** (no crear documento), máx. 15 líneas, y pasa a construir.

Antes de la ficha, lee `docs/engagement-patterns.md`: elige 2-3 de los 12 patrones y pasa los tres filtros (isomorfismo, sustitución, tramposo).

1. **Pregunta** tal como la haría un niño. Una sola.
2. **Lo que debe comprender** en una frase que él mismo podría decir.
3. **Mecánica = concepto.** ¿Qué toca y qué variable representa? Prueba de fuego: si se puede completar sin entender, cambia la mecánica. Prohibido: cuestionario de botones.
4. **Bucle:** pregunta → predicción (tocar un lugar, 👍/👎) → experimento → observación → tarjeta de descubrimiento (1–2 frases, *después* de verlo) → nuevo reto.
5. **Tres niveles** (variables, no velocidad): Explorador 1 variable guiada · Inventor reto con varias soluciones o recursos limitados · Científico números, tabla, regla.
6. **Tipo de cada reto:** respuesta correcta / varias soluciones / creación libre. Al menos uno no tiene respuesta única.
7. **Descubrimientos** (3–6): id, icono, título ≤ 5 palabras, texto ≤ 25 palabras, condición exacta que lo dispara.
8. **Conceptos erróneos** probables y cómo el juego los confronta.
9. **Misión en casa** con objetos comunes y un adulto.
10. **Primeros 30 segundos:** qué ve, qué toca primero, qué pasa. Sin leer.

Luego: `game-science-validation` → `game-scaffold`.
Criterios completos: `docs/learning-principles.md`. Ejemplos reales: `site/games/rampas/game.js` (predicción + reto), `puentes` (construcción), `agua` (sistema).
