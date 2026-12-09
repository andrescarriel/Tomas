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

- 2026-12-09 · Tras la investigación de engagement (`docs/engagement-patterns.md`), el adulto aprueba: (1) explorador propio opcional, sin texto libre; (2) personaje recurrente con voz — Chispa, con lista de lo que nunca dice en `docs/character.md`; (3) finales con drama por sucesos del mundo y «superar tu propia marca», sin reloj visible; (4) apoyarse en el guardado local (`localStorage`).
- 2026-12-09 · Capa de plataforma: base con un objeto por descubrimiento (`we.toy.<id>`), siluetas de lo que falta, explorador (`we.avatar`), marca propia por juego y nivel (`we.best.<id>.<nivel>`), despedida de Chispa con la misión real al volver al portal tras ≥ 40 s de juego, ficha de observación en la zona de adultos. Rutas nuevas: `#base`, `#yo`. Audio del portal en el paquete `core`.
- 2026-12-09 · Historia por capítulos (`site/catalog/story.json`, ruta `#historia`, `we.story` y `we.story.go`): 8 capítulos encadenados con «pero… por eso…» que llevan a juegos existentes (rampas → puentes → agua → arena → gravedad → robot → emociones → nave). Cada capítulo abre en mitad de la acción, se cierra con un descubrimiento concreto y deja un cabo suelto. Nunca avanza solo ni cuenta días; los capítulos futuros son siluetas, no promesas de premio. Las frases se comprobaron contra `docs/character.md`.
- 2026-12-09 · Finales con drama solo de decorado (atardecer en `saltarin`, `nave` Cielo y `lupo`; cometa en `nave` Espacio; llama del globo en `lupo`): no añaden reloj, presión ni forma de perder.
- 2026-12-09 · `fuerzas` (Carrera de las fuerzas), primera fusión mecánica × tema: la elección de carro es el experimento (ruedas lisas / tacos / clavos, liviano / pesado). Garaje de 6 carros; 3 se abren con 2, 3 y 4 descubrimientos del propio juego (determinista, sin azar ni compras). Tuerca, la rival, va a velocidad constante y solo sirve de comparación: perder da una pista sobre el suelo donde se cedió más tiempo. `api.stage.dataset.x` expone la posición solo para pruebas.
- 2026-12-09 · `diferencias`: imágenes generadas por el juego a partir de una semilla (17 objetos vectoriales propios, 5 temas, 6 tipos de cambio). 39 imágenes fijas (13 por nivel; 7–10, 11–15, 16–20 diferencias) + «Sorpresa» sin límite. Sin reloj ni penalización; la pista señala una zona. `api.stage.dataset.d` expone las diferencias pendientes solo para pruebas.
