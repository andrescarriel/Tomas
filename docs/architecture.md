# Arquitectura

Sitio estático de una sola página. `site/index.html` contiene portal y marco de juego; cada juego es un script que se carga al entrar (`#id`).
Motivo de la ruta por hash y de la página única: funciona igual en un hosting estático y dentro de un artefacto de Claude (que solo conserva `#nombre`).

## Contrato de un juego
```js
WE.register('id', { mount(api) { /* montar */ return { destroy() {} }; } });
```
Cambiar de nivel o tocar ↺ desmonta y vuelve a montar. `api.alive()` es falso tras desmontar; `api.after` ya lo respeta.

## Componentes reutilizables (`site/shared/core.js`)
| Componente | API | Notas |
|---|---|---|
| Escena canvas | `api.scene({ w,h, draw(ctx,t,dt), down,move,up, label })` | Mundo lógico 1000×600 escalado, DPR ≤ 2, Pointer Events, `touch-action:none` solo en el canvas |
| Instrucción + voz | `api.say(texto, silencioso?)` | Burbuja siempre visible; usa el audio grabado si todo el texto está en `site/audio/manifest.json`, si no la voz `es-*` del sistema; tocar la burbuja repite. **Tras cambiar o añadir textos: `node scripts/gen-voice.mjs`** |
| Predicción | `api.ask(texto, [{icon,label,value}])` → Promise | Botones grandes; oculta los controles mientras pregunta |
| Descubrimiento | `api.discover(id, icono, título, texto, luego?)` / `api.has(id)` | Una vez por dispositivo; tras 2 lanza la misión del catálogo |
| Controles | `api.toggle(icono, texto, fn(on))`, `api.button(icono, texto, fn, 'go'?)`, `api.choice(etiqueta, opciones, idx, fn)` | Añadir a `api.controls` |
| Sonido | `api.sfx('tap'|'pop'|'good'|'star'|'oops'|'go'|'splash'|'drop'|'honk')` | Web Audio sintetizado, se desbloquea al primer toque, respeta silencio |
| Arte | `api.art.truck/cloud/hills/text/rr` | Camión lateral con ruedas que giran y ángulo |
| Temporizador seguro | `api.after(ms, fn)` | No dispara si el juego ya se desmontó |
| Nivel | `api.level` (0,1,2…) | Por defecto 3 niveles; un juego puede declarar los suyos con `levels: [[icono, nombre], …]` en el catálogo |
| Tarjeta libre | `api.card(icono, antetítulo, título, texto, luego?)`, `api.mission()` | Resúmenes finales; `missionAuto: false` en el catálogo evita la misión automática |

Extraer algo nuevo a `core.js` solo cuando lo use un segundo juego.

## Catálogo (`site/catalog/games.json`)
`id, title, category (ciencia|mundo|inventos|crear|logica|letras|historias|misiones), question, concept, ages, discoveries (nº de api.discover distintos), status (live|draft), mission{title,text}`. Opcionales: `levels`, `isNew` (insignia hasta abrirlo), `missionAuto`, `parents{real,model,sources}` (ficha de la zona para adultos). Solo `live` aparece en el portal.

## Zona para adultos
Botón al pie del portal, se abre manteniendo presionado 2 s. Muestra la ficha de cada juego (qué es real, qué se simplificó, fuentes) y "Borrar progreso". Sin enlaces externos en ninguna pantalla.

## URL por juego
Cada juego tiene una ruta estable `<enlace del portal>#<id>` (p. ej. `#arena`).

## Datos guardados (localStorage, prefijo `we.`)
`muted`, `level`, `level.<id>` (juegos con niveles propios), `disc.<id>` (lista de ids), `mis.<id>`, `seen.<id>`. No cambiar estas claves ni los ids de descubrimiento sin migrar.

## Capa de plataforma (2026-12-09)
- `#base`: estantes por juego; `api.discover` guarda icono y título en `we.toy.<id>` para mostrarlos como objetos tocables. `#yo`: explorador por piezas (`we.avatar`).
- API nueva: `api.home()` (volver al portal), `api.mark()` y `api.best(v)` (marca propia por juego y nivel).
- Chispa: SVG en `core.js` (`CHISPA`), reglas en `docs/character.md`. Sus frases se declaran en `scripts/gen-voice.mjs` (paquete `core`).

## Historia
`site/catalog/story.json`: lista de capítulos `{game, disc, level, icon, title, intro, outro}`. `core.js` la muestra en `#historia`; «¡Vamos!» guarda `we.story.go`, fija el nivel y abre el juego. El capítulo se cierra (`we.story` + 1) cuando ese capítulo fue empezado y el descubrimiento `disc` ya está en `we.disc.<game>`: dentro del juego aparece una tarjeta «Historia de Chispa» con `outro`. `gen-voice.mjs` narra título, intro y outro en el paquete `core`.

## Garaje
`WE.garage` (core.js): `count`, `total()` (descubrimientos de toda la plataforma), `open(i)`, `need(i)`, `sel()`, `get(i)` → `{name, col, w, top, m, need, shape, st}`. `WE.art.car(ctx, x, y, c, k, rot, dark)` dibuja el carro visto desde arriba con sus calcomanías. Estado en `we.garage` = `{sel, p:{<i>:{col, st:[[emoji,x,y]…]}}}`. Pantalla `#garaje`.

## Taller
`WE.shop`: `has(id)`, `earned()`, `left()`. Artículos en `SHOP` (core.js): `[id, zona (yo|car|base), precio, tipo (av|col|emo), valor]`. Canjeados en `we.shop` (lista de ids). Los adornos `ac4-7` y colores `co6-7` amplían el explorador; `st4-11`, `pa9-11` y `fl` el garaje; `de0-7` aparecen en la base.

- `api.bag(clave, n)`: variantes de un mismo reto sin repetir (ver `docs/decisions.md`, 2026-12-11). Botón `#b-dice` del portal: juego sorpresa.

## Juegos en 3D
`shared/tres.js` (`WE.tres`) crea la escena dentro del escenario: texturas por código, toques y proyección, calidad que baja sola (resolución → sombras y reflejos → menos pasto) y limpieza de memoria al salir. Los juegos lo cargan con `WE.need('vendor/three.min.js', 'shared/tres.js')`. En `futbol` las reglas viven en `game.js` y `vista3d.js` solo dibuja y traduce toques.

## Camino de etapas y dibujo con volumen
`api.path([[icono, nombre]], go)` da el botón «Camino», el mapa de paradas y `done()` / `next()`. `art` trae `tone`, `vol`, `lin`, `blob`, `shadow`, `grain` y `meter()` (baja la calidad si la partida va lenta).
