# Mundo Explorador

Plataforma de juegos educativos web (iPad Safari primero, español) para un niño de 5 años, creciendo hasta ~10.
Meta: que juegue, experimente y diga "¡ahora entiendo cómo funciona!". No maximizar tiempo de pantalla.

## Principios (detalle: `docs/learning-principles.md`)
- Aprender haciendo: PREGUNTA → PREDICCIÓN → EXPERIMENTO → OBSERVACIÓN → DESCUBRIMIENTO → NUEVO RETO. Sin cuestionarios dentro de los juegos; la trivia del portal es opcional y va aparte (decisión del adulto, 2026-12-11).
- El error es una pista. Se puede perder una ronda y volver a intentarla (decisión del adulto, 2026-12-11), pero sin vidas acumuladas, sin cronómetros y sin puntuaciones de creatividad.
- Poco texto, pictogramas, narración opcional, botones ≥ 56 px. 3 niveles: Explorador / Inventor / Científico.
- Cada juego: un modelo científico simplificado pero honesto (`docs/scientific-sources.md`) + una misión en el mundo real.

## Arquitectura (detalle: `docs/architecture.md`)
- Estático, sin build ni dependencias: `site/index.html` + `site/shared/core.{js,css}` (portal, rutas por `#id`, audio, voz, escena canvas, tarjetas).
- Un juego = `site/games/<id>/game.js` (`WE.register(id, { mount(api) })`) + `thumb.svg` + entrada en `site/catalog/games.json`.
- Sin IA, servidores ni analytics en ejecución. `localStorage` solo para silencio, nivel y descubrimientos.

## Dónde está cada cosa
- Juegos y catálogo: `site/games/`, `site/catalog/games.json` · Componentes: `docs/architecture.md`
- Patrones de engagement sano y método para fusionar mecánica + tema: `docs/engagement-patterns.md` (investigación en `docs/research/`)
- Skills propias: `.claude/skills/` (índice en `docs/skills.md`) · Decisiones: `docs/decisions.md` · Historial, feedback y backlog: `docs/games-history.md`
- Estado y próximos pasos: `state/BUILD_STATUS.md` (léelo al empezar; actualízalo al terminar)

## Flujo para un juego nuevo o un cambio
1. Skill `educational-game-design` (ficha breve) → `game-science-validation`.
2. `node scripts/new-game.mjs <id> "<Título>" <categoría> "<Pregunta>"` → editar solo `site/games/<id>/`.
3. `node scripts/check.mjs && node tests/smoke.mjs` (+ recorrido en `tests/play.mjs`). Skill `ipad-game-testing`.
4. Publicar con skill `game-deployment` (`docs/deployment.md`). Actualizar `state/BUILD_STATUS.md`.

## Reglas
- Niños: sin anuncios, compras, cuentas, rastreadores, enlaces externos, rachas ni recompensas aleatorias. Lo adulto va en la zona para adultos.
- Privacidad: nunca nombre real, fecha de nacimiento ni datos personales del niño en código, textos, URLs o metadatos.
- Solo arte, sonido y personajes originales. Sin scripts de terceros sin revisar. Sin dependencias nuevas sin anotarlo en `docs/decisions.md`.
- Reutiliza lo que ya existe. Haz el cambio más pequeño que preserve el comportamiento y prueba el flujo afectado. No sacrifiques validaciones ni accesibilidad.
- Aquí van solo las reglas que siempre aplican; los flujos largos van en skills manuales del proyecto y se carga solo lo necesario para la tarea.
- Si basta un comando local, no agregar un MCP permanente; una herramienta nueva se integra solo en el proyecto que la usa.
- Lo que requiere criterio lo decide y escribe el modelo; lo mecánico (componer, transformar, renderizar) lo hace un script. No usar más agentes ni más contexto para repetir trabajo mecánico.
- Reducir las salidas antes de leerlas: primero el error relevante, el archivo y la línea; el log completo queda guardado y referenciado. Decisiones y pendientes van en archivos de este proyecto; memoria y permisos separados por proyecto.
- Descubrir una skill no es aprobarla: antes de instalar, revisar origen, versión, licencia, scripts, hooks, acceso a archivos y llamadas de red (SkillSpector, github.com/nvidia/skillspector, es un filtro adicional; no sustituye revisar permisos). Si el método cabe en una instrucción, no instalar; si hace falta la skill, alcance solo de proyecto.
- El efecto visual debe explicar una regla del juego: al tocar o mover algo, que se vea qué cambió y por qué. Diseñar para dedos en iPad y para que el niño pueda corregir una decisión sin reiniciar.
- Calidad visual no es complejidad técnica: el juego se queda en su tecnología web actual. Si un objeto necesita volumen, se genera aparte y se importa como recurso; no se convierte el juego a 3D por ese objeto. Excepción pedida por el adulto (2026-12-29): `valle` y `futbol` son 3D (`shared/tres.js`, Three.js local en `site/vendor/`).
- Lee solo los archivos del juego que tocas + `core.js` si necesitas la API. Ediciones localizadas, no regenerar archivos.
- Todo se publica en el mismo artefacto «Mundo Explorador» de siempre, nunca en uno nuevo (decisión del adulto, 2026-12-18).
- No declarar "probado en iPad" por pasar en Chromium: decir exactamente qué se probó.
