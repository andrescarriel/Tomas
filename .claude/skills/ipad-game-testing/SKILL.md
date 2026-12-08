---
name: ipad-game-testing
description: Prueba juegos de Mundo Explorador para iPad Safari - automatizado con Playwright (táctil, dos orientaciones) y lista manual para dispositivo real. Úsala después de cualquier cambio en site/ y antes de publicar.
---

# Pruebas

## Automático (obligatorio)
```
node scripts/check.mjs      # catálogo ↔ archivos ↔ descubrimientos
node tests/smoke.mjs        # cada juego × 3 niveles × horizontal/vertical: errores JS, tamaño de canvas y botones ≥ 48 px
node tests/play.mjs         # recorridos completos con toques reales
node tests/smoke.mjs --shots <dir>   # capturas; mira una por juego tocado
```
Si un recorrido falla, el mensaje incluye el texto de la burbuja: úsalo para diagnosticar antes de abrir código.

## Qué NO prueban
Corren en Chromium con emulación táctil. No verifican Safari/WebKit real, voces, audio, áreas seguras ni rendimiento del dispositivo.
**Di siempre exactamente qué se probó.** Nunca "compatible con iPad" sin prueba en dispositivo.

## Sonido en iPad (aprendido 2026-12-08)
Safari solo desbloquea audio en `touchend`/`click`, nunca en `pointerdown`/`touchstart`; Chromium no reproduce este fallo. Si no se oye: zona de adultos → "Probar sonido y voz" muestra el estado (`activo`, `bloqueado`, nº de frases).

## Manual en iPad (pedir al adulto; ≈5 min)
1. Abre el enlace en Safari, horizontal y vertical: ¿se ve todo sin desplazarse dentro del juego?
2. Primer toque: ¿suena? ¿El botón 🔊 silencia? ¿Hay voz en español al cambiar la instrucción?
3. Arrastrar (rampa, nube): ¿la página se mueve o hace zoom por accidente?
4. Dejar al niño solo 30 s: ¿sabe qué tocar? ¿Qué intenta que no funciona?
5. ¿Va fluido? ¿Algo queda bajo la barra o el borde?
Anota respuestas en `state/BUILD_STATUS.md` y aplica `game-improvement`.
