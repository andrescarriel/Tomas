# Mundo Explorador

Juegos educativos interactivos en español para iPad (Safari). Sin instalación, sin anuncios, sin cuentas, sin costos al jugar.

| Juego | Pregunta | Categoría |
|---|---|---|
| El laboratorio de la arena | ¿Cómo se forma la arena? | Explorar el mundo |
| Rampas y ruedas | ¿Hasta dónde llega el camión? | Laboratorio |
| El viaje del agua | ¿De dónde viene la lluvia? | Explorar el mundo |
| Constructor de puentes | ¿Cómo cruza el camión el río? | Taller creativo |

```
node scripts/serve.mjs        # abrir http://127.0.0.1:8080
node scripts/check.mjs        # valida catálogo ↔ archivos
node tests/smoke.mjs          # humo: cada juego × nivel × orientación
node tests/play.mjs           # recorridos completos
```
Las pruebas usan el Playwright ya instalado en el entorno (no hay `package.json`). Guía de trabajo: `CLAUDE.md`.
