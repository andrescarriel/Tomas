# Skills

## Propias (`.claude/skills/`)
| Skill | Cuándo |
|---|---|
| `educational-game-design` | Convertir una pregunta en la ficha de un juego |
| `game-science-validation` | Antes de programar y antes de publicar textos científicos |
| `game-scaffold` | Crear el esqueleto de un juego nuevo |
| `ipad-game-testing` | Probar cambios (automático + lista manual en iPad) |
| `game-deployment` | Publicar y verificar el enlace |
| `game-improvement` | Incorporar feedback de una sesión de juego |

## Evaluación de skills de Anthropic (verificado en GitHub el 2026-12-08)
`anthropics/skills` contiene 19 skills; las cuatro evaluadas existen en `skills/`. `anthropics/claude-plugins-official` (43 plugins, instalación con `/plugin install <nombre>@claude-plugins-official`) incluye `frontend-design` y `skill-creator`. Solo se leyó el SKILL.md de cada una, no su código ni su LICENSE.txt.

| Skill | Qué resuelve | Dependencias | Decisión |
|---|---|---|---|
| `frontend-design` | Criterio visual para UI distintiva | Ninguna | **Opcional.** Útil al rediseñar el portal; bajo riesgo (solo texto). No instalada: la dirección visual ya está fijada en `core.css`. |
| `webapp-testing` | Pruebas de apps locales con Playwright en Python + `with_server.py` | Python, Playwright | **No.** Duplica `tests/*.mjs`, que ya arrancan el servidor y son específicas de nuestros juegos. |
| `skill-creator` | Crear, evaluar y optimizar skills (evals, benchmarks, subagentes) | Python, CLI `claude` | **Más adelante.** Vale la pena si una skill propia no se activa bien; costoso en contexto y tokens para seis skills cortas. |
| `web-artifacts-builder` | Artefactos con React + TS + Tailwind + shadcn empaquetados | Node, Vite, Parcel, muchas dependencias npm | **No.** Contradice "la tecnología más simple": no usamos React ni bundler. |

Criterio general: pocas skills, cortas, con scripts determinísticos. No se ejecutó ni instaló código de terceros.

## Skills externas (copiadas tal cual, leídas antes de instalar; 2026-12-20)
| Skill | Origen (commit) | Licencia | Para qué aquí |
| --- | --- | --- | --- |
| `tdd` | github.com/mattpocock/skills · `skills/engineering/tdd` (6634aff) | MIT | Prueba que falla primero, luego el cambio mínimo. Probar solo desde la interfaz. |
| `webapp-testing` | github.com/anthropics/skills · `skills/webapp-testing` (c82f95b) | Apache 2.0 | Reconocer la página y luego actuar. Sus ejemplos son de Playwright en Python, que aquí no está instalado: se usa el Playwright de Node del proyecto. |
| `review-animations` | github.com/emilkowalski/skills · `skills/review-animations` (82d613b) | MIT | Revisar animaciones contra valores concretos (duración, curva, origen, movimiento reducido). Solo se invoca a mano. |
| `accessibility-engineering` | github.com/addyosmani/agent-skills · `skills/accessibility-engineering` (6d9652e) | MIT (copia en la carpeta) | Auditar accesibilidad (WCAG 2.2 AA): contraste, teclado, lector de pantalla. Solo esa carpeta; sin el plugin, comandos ni hooks. Su `scripts/audit-a11y.sh` descarga axe y pa11y con `npx`: no se ha ejecutado. |

No se ejecutó ningún script de esos repositorios. Solo contienen instrucciones, salvo `webapp-testing/scripts/with_server.py` (arranca los servidores locales que se le indiquen; no se usa aquí porque ya existe `scripts/serve.mjs`).
