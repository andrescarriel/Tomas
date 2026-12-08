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
| Instrucción + voz | `api.say(texto, silencioso?)` | Burbuja siempre visible; habla solo si hay voz `es-*`; tocar la burbuja repite |
| Predicción | `api.ask(texto, [{icon,label,value}])` → Promise | Botones grandes; oculta los controles mientras pregunta |
| Descubrimiento | `api.discover(id, icono, título, texto, luego?)` / `api.has(id)` | Una vez por dispositivo; tras 2 lanza la misión del catálogo |
| Controles | `api.button(icono, texto, fn, 'go'?)`, `api.choice(etiqueta, opciones, idx, fn)` | Añadir a `api.controls` |
| Sonido | `api.sfx('tap'|'pop'|'good'|'star'|'oops'|'go'|'splash'|'drop'|'honk')` | Web Audio sintetizado, se desbloquea al primer toque, respeta silencio |
| Arte | `api.art.truck/cloud/hills/text/rr` | Camión lateral con ruedas que giran y ángulo |
| Temporizador seguro | `api.after(ms, fn)` | No dispara si el juego ya se desmontó |
| Nivel | `api.level` (0,1,2) | |

Extraer algo nuevo a `core.js` solo cuando lo use un segundo juego.

## Catálogo (`site/catalog/games.json`)
`id, title, category (ciencia|mundo|crear|logica|historias|misiones), question, concept, ages, discoveries (nº de api.discover distintos), status (live|draft), mission{title,text}`. Solo `live` aparece en el portal.

## Datos guardados (localStorage, prefijo `we.`)
`muted`, `level`, `disc.<id>` (lista de ids), `mis.<id>`. No cambiar estas claves ni los ids de descubrimiento sin migrar.
