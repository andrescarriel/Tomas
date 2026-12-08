# Decisiones técnicas

| Fecha | Decisión | Motivo |
|---|---|---|
| 2026-12-08 | HTML/CSS/JS + Canvas 2D, sin framework ni build | Tres juegos con física a medida de < 200 líneas cada uno; Phaser no aporta todavía. Revisar si un juego necesita colisiones/física general. |
| 2026-12-08 | Página única con rutas `#id` y juegos como scripts bajo demanda | Compatible con hosting estático y con artefactos de Claude; carga inicial pequeña. |
| 2026-12-08 | Sonido sintetizado (Web Audio), sin archivos de audio | Cero licencias y cero peso; suficiente para refuerzos. |
| 2026-12-08 | Narración con `speechSynthesis` solo si existe voz `es-*` | No depender de voces instaladas; una voz inglesa leyendo español confunde. |
| 2026-12-08 | Publicación inicial como artefacto privado de Claude | Enlace inmediato sin hacer público el repositorio. Alternativas en `deployment.md`. |
| 2026-12-08 | Sin `package.json`; pruebas con el Playwright del entorno | Evitar dependencias; fuera de este entorno: `npm i -D playwright`. |
| 2026-12-08 | Skills externas: ninguna instalada (ver `skills.md`) | Las necesidades están cubiertas por skills propias más cortas. |
| 2026-12-08 | Sin Graphify ni índices automáticos | Repositorio pequeño: CLAUDE.md + catálogo + BUILD_STATUS bastan. Reconsiderar a partir de ~20 juegos. |
| 2026-12-08 | Narración pregrabada con ElevenLabs (MP3 mono 64 kbps en `site/audio/`, reproducidos con Web Audio); voz del sistema como respaldo | Voz consistente y apta para quien aún no lee, sin costo al jugar. Las frases se detectan de los textos del código (`scripts/gen-voice.mjs`); los textos compuestos se arman con trozos grabados. |

- 2026-12-08 · Categoría `jugar` («Solo jugar»): juegos de diversión sin objetivo didáctico fuerte, a pedido del adulto. Siguen sin vidas, cronómetros ni recompensas compulsivas, y terminan en pausas naturales.
