---
name: game-improvement
description: Incorpora feedback de una sesión de juego real (lo que el niño hizo, dijo o no entendió) en un juego existente de Mundo Explorador. Úsala cuando el adulto cuente cómo fue una sesión o pida ajustar dificultad, claridad o diversión.
---

# Mejora a partir de feedback

1. **Traduce la observación a una causa** antes de tocar código:
   | Observación | Causa probable | Cambio típico |
   |---|---|---|
   | No supo qué tocar | Primer paso invisible | Pulso/asa en el objeto, instrucción más corta, demostración |
   | Tocó sin mirar el resultado | Predicción sin peso | Hacer la predicción visible en la escena; pausar antes del resultado |
   | Se frustró | Salto de dificultad o motricidad | Paso intermedio, objetivo más grande, botón alternativo |
   | Se aburrió rápido | Pocas variables o sin sorpresa | Desbloquear variable antes; reto con varias soluciones |
   | Preguntó "¿por qué?" | ¡Éxito! | Nueva tarjeta, nivel Científico o juego nuevo sobre esa pregunta |
   | Ignoró las tarjetas | Demasiado texto o interrumpen | Acortar, retrasar a una pausa natural |
2. **Un cambio por causa**, localizado en `site/games/<id>/game.js`. No reescribir el juego.
3. No añadir puntos, cronómetros ni rachas para "enganchar".
4. Si el cambio toca una explicación → `game-science-validation`. Luego `ipad-game-testing` y `game-deployment`.
5. Registra en `state/BUILD_STATUS.md`: fecha, observación, cambio. Si el aprendizaje sirve a todos los juegos, añádelo a `docs/learning-principles.md` en una línea.
6. Mantén ids de descubrimiento y claves de `localStorage`: lo ya ganado no se pierde.
