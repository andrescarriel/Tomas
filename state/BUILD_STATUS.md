# Estado de construcción

Última actualización: 2026-12-30

## La ruta de los carritos (2026-12-31) · publicada `1798691347-2257` (v51)
- Batería en verde: check, ruta, smoke, controls, play.
- `site/games/ruta/` (game.js reglas + vista3d.js mundo), `tests/ruta.mjs` (puerto 8170; `SOLO3D=1` y `PORT=` para iterar). 4 lugares × 3 niveles, 12 pedidos (14 en Explorador), taller con monedas. Diseño `docs/rpg-carritos.md`, medidas `docs/tecnicas-3d.md`.
- Duración estimada por lugar (toques a paso de niño, no medida): Explorador 5–7 min, Inventor 6–9, Científico 9–14.
- Sin probar: iPad real, fluidez real, voz (frases nuevas con voz del dispositivo). No se consultó el repositorio del Atlas.
- Taller de reacciones: ver sección propia abajo.

## Taller de reacciones (2026-12-31) · publicado `1798693859-41ac` (v52)
- Batería en verde: check, taller, maquina, maquina3d, etapas, estadio, smoke, controls, play (Chromium). Sin probar: iPad real, enlace publicado, audio.
- Nivel 6 de `maquina` («🧪 Taller»): 12 etapas en `site/games/maquina/taller.js`; diseño y adaptaciones en `docs/taller-de-reacciones.md`; prueba `tests/taller.mjs` (puerto 8171). Catálogo: maquina 18 descubrimientos.
- Construido con la sesión en Fable (condición del pedido E).

## Últimas etapas (2026-12-30) · publicadas `1798631362-a51c` y `1798636234-0c0d` (v50)
- Puentes (arco, viento), Hotel (El camaleón), Valle (El bosque, La laguna). Con esto queda construido `docs/plan-etapas.md`.
- `tests/etapas3.mjs` completo ya tarda más de 40 min: darle 3600 s o partirlo con `JUEGO=`.
- Sin probar en iPad real; audio sin escuchar; enlace sin abrir.
- **Sigue:** el RPG de carritos (`docs/rpg-carritos.md`), empezando por un primer cuadro.

## La máquina loca en 3D (2026-12-30) · publicada `1798627026-9877` (v48)
- `motion()` en game.js + `vista3d.js`; textura de madera y encuadre fijo en `tres.js`. Pruebas: `tests/maquina.mjs` (incluye continuidad del movimiento) y `tests/maquina3d.mjs` (puerto 8169). Técnicas y medidas: `docs/tecnicas-3d.md`.
- Sin probar: iPad real, fluidez real (aquí el 3D se dibuja por software).

## Pedidos en cola
`docs/pedidos.md`: después de la máquina y las etapas que faltan, RPG de carritos para las cuatro operaciones.

## Tanda 3 de etapas (2026-12-30) · 3a publicada `1798616018-0458`, 3b publicada `1798622029-d784`
- Construidas, en batería antes de publicar: Sílabas (escondida, rimas, frase), Tiendita (dos clientes, pocas monedas, presupuesto, reponer), Rana (saltos iguales, hojas que se hunden, bajo cero), Emociones (escuela, dos a la vez, qué hago), Silly Story (amigos nuevos, ayer), Huerto (abono, estaciones, abejas), Diferencias (de memoria, mundos nuevos).
- Prueba nueva: `tests/etapas3.mjs` (juega cada etapa tocando). `check.mjs` ahora detecta un game.js que no compila.
- Segunda parte (3b), construida después: Puentes, Rampas, Charco, Hotel (espejo), Carrera de las fuerzas, Agua (bajo tierra, ciudad), Gravedad (mareas, satélite), Arena (dunas, castillo), Globo (vientos) y un mundo nuevo en la abeja, Lupo, carreritas, nave y camión.
- Voz: la cuota de ElevenLabs se agotó (401 quota_exceeded, queda 1 crédito de 40 000). 4 frases de la abeja sin grabar: las dice la voz del dispositivo. No cambiar frases ya grabadas hasta que haya cuota (se perdería su audio).
- Sin construir del plan: zonas 3 y 4 del valle, «huésped que cambia de noche» (hotel), puentes en arco y viento.

## Tanda 2 de etapas (2026-12-30) · publicada `1798611127-77c8` (v46)
`futbol`: Camino de 6 paradas. `valle`: zona 2 «La montaña» (3 misiones). Sin probar en iPad real; audio sin escuchar.

## Tanda 1 de etapas (2026-12-30) · publicada `1798606997-baad` (v45)
`bichos` y `maquina` tienen Camino de 5 paradas; corregido el desbloqueo al reabrir (también `robot`). Sigue: tanda 2 (`valle` «La montaña», `futbol`), tanda 3 (resto de `docs/plan-etapas.md`). Sin probar en iPad real; audio sin escuchar.

## v43 y v44 publicadas (2026-12-29)
v44 = `1798579547-b7c5` (mismo enlace). v43: `bichos` y `lupo` con luz, sombras y materiales (`art.vol/lin/shadow/grain/meter`). v44: camino de etapas (`api.path`), `torres` (quitar, dobles, repartir, inventar) y `robot` (adivina, repetir todo, hasta la pared, inventar).
Batería completa en verde (incluye `tests/etapas.mjs`). Sin probar en iPad real, audio nuevo sin escuchar, enlace publicado sin abrir.
Fuera del encargo, sin hacer: etapas de Guardianes, La máquina loca y Fútbol; «La montaña» del valle.

## v42 publicada (2026-12-29): `valle` y `futbol` en 3D
Versión `1798526383-246e`, 27 juegos, 94 archivos, mismo enlace. Batería completa en verde (incluye `tests/futbol3d.mjs` y 700 comprobaciones de humo).
- Medido (Chromium, dibujo por software): Three.js 765 KB (~195 KB comprimido), solo al abrir esos dos juegos; valle ~280–420 llamadas y 200–315 mil triángulos; fútbol ~170 llamadas y ~100 mil.
- Sin medir: fluidez, temperatura y memoria en iPad real; nadie abrió el enlace ya publicado; audio nuevo sin escuchar.
- Memoria: al salir, la página no conserva la escena (solo el depurador de las pruebas).
- Fútbol en vertical funciona, con jugadores más chicos y césped sobrante abajo.
- Pendiente: capas visuales de Guardianes del huerto y Lupo; etapas (`docs/plan-etapas.md`, sin construir).

## Hecho
- Portal + núcleo compartido (`site/shared/core.js`): rutas, audio, voz, escena táctil, predicciones, descubrimientos, misiones.
- Juegos en vivo: `arena` (Juego 001, 4 etapas), `rampas`, `agua`, `puentes` (3 niveles cada uno). Historial y backlog: `docs/games-history.md`.
- `gravedad` (4 etapas) en vivo y narrado; 189 frases grabadas en total. Hoja de ruta de 62 temas: `docs/roadmap.md`.
- OJO: el artefacto va por 204 de 256 archivos; empaquetar audio antes del siguiente juego con voz.
- Zona para adultos (fichas por juego + borrar progreso), insignia ¡Nuevo!, niveles propios por juego.
- Pruebas: `tests/smoke.mjs` (116 comprobaciones, incluye peticiones externas y zona de adultos) y `tests/play.mjs` (recorridos completos) en verde en Chromium con emulación táctil 1024×768 y 768×1024.
- 6 skills propias, documentación y generador `scripts/new-game.mjs`.

## Publicación
- Artefacto privado de Claude "Mundo Explorador": https://claude.ai/artifact/9C6PZionx5rvXm78siRog6 · slug `42559ca2-fd60-417f-a929-bc54991588a3` · versión viva v41 (87 archivos; consultar la versión con get_artifact antes de republicar) (7 juegos; `mode: replace`, 26 archivos); el dueño lo hizo **público** (republicar con `shared_live: public` y `artifact_title`) (anteriores recuperables: `1796764844-c252`, `1796762554-4ab1`, `1796761514-188d`, `1796760907-8cae`) (consultar la versión viva antes de republicar).
- Comprobado en el visor de artefactos (emulador de la sesión, Chromium): en v3 el portal y `arena`; en v6 el portal lista los 7 juegos sin errores (los juegos nuevos solo se recorrieron en Chromium local).
- Narración grabada: 251 frases empaquetadas en un MP3 por juego (`site/audio/<id>.mp3` + `manifest.json` con [paquete, inicio, longitud]; frases sueltas en `voice/cut/`) (ElevenLabs, voz Valeria subida ~2 semitonos). Originales sin procesar en `voice/raw/` para cambiar el tono con `node scripts/gen-voice.mjs --reprocess` sin gastar créditos.

## Feedback
- 2026-12-08 · iPad real: no se oían instrucciones ni otros sonidos. Cambio: el audio ahora se desbloquea en `touchend`/`click` (antes solo `pointerdown`), sesión de audio `playback` + bucle silencioso para el modo silencio, y botón "Probar sonido y voz" con estado en la zona de adultos. **Confirmado por el adulto el 2026-12-08: ya se oye.**

## Juegos añadidos el 2026-12-08
- `emociones` (Caras / Qué siente / Respira, 6 descubrimientos, sin respuestas incorrectas) y `robot` (programar con flechas, depurar, repetir ×n; 4 descubrimientos; modo libre al terminar los mapas). Fuentes citadas de memoria, no consultadas en línea.
- Nadie ha escuchado aún las 62 frases nuevas.

- `saltarin` (categoría nueva «Solo jugar»): carrera con saltos y volteretas, sin vidas ni reloj; pedido del adulto de algo más divertido y menos educativo. Meta cada ~30 s como pausa natural.

- `nave` (Solo jugar): nave que sube al mantener el dedo; anillos, estrellas, rocas que se rompen; 3 mundos. Publicado como v9 `1796768810`→ver historial.

- `carreritas` (Solo jugar): vista superior, el auto sigue al dedo; trompos, pista con rivales y vueltas, ciudad con túnel/lavadero/pintura/garaje turbo/lodo, modo noche con faros. Publicado como v10.

- `lupo` (Solo jugar): plataformas original; flechas que se mantienen + botón de salto (también teclado); burbuja de rescate en vez de perder. Publicado como v11. Riesgo: usar dos dedos a la vez en iPad no está probado en dispositivo real.

## Investigación de engagement (2026-12-09)
- Tres informes en `docs/research/` y síntesis en `docs/engagement-patterns.md` (12 patrones, tabla por edad, filtros de fusión, auditoría de los 11 juegos). Solo se pudo usar el buscador; ver límites en la guía.
- Ampliada con Roblox/Fortnite y videos cortos (2 informes más). Propuesta ajustada: personaje propio + base que crece como centro de la capa de plataforma; aperturas «en mitad de la acción».
- Siguiente propuesto: capa de plataforma (álbum con siluetas, creaciones guardadas, despedida con misión, ficha de observación) y luego juegos nuevos de «construir y probar».

## Capa de plataforma (2026-12-09, v12)
- Chispa (guía con voz; reglas en `docs/character.md`), explorador propio opcional (`#yo`), base con un objeto por descubrimiento y siluetas (`#base`), despedida con la misión real, ficha de observación en la zona de adultos, marca propia + botón Terminar en `saltarin`, `nave` y `lupo`.
- Hecho (v13): historia de Chispa en 8 capítulos (`site/catalog/story.json`, `#historia`) con aperturas en mitad de la acción, y finales con drama de decorado en `saltarin`, `nave` y `lupo`. Probado en Chromium táctil (smoke + play); no en iPad real; nadie ha escuchado aún las 24 frases nuevas.
- Hecho (v14): `fuerzas` (Carrera de las fuerzas), 12 juegos en vivo. Probado en Chromium táctil; no en iPad real; nadie ha escuchado sus 38 frases.
- Hecho (v15): `diferencias` (Busca las diferencias), 13 juegos en vivo. Probado en Chromium táctil; no en iPad real.
- Hecho (v17): garaje de plataforma (`#garaje`): 9 carros por descubrimientos, pintura y calcomanías; lo usan `fuerzas` y `carreritas`. Probado en Chromium táctil; no en iPad real.
- Hecho (v18): taller de Chispa con chispas canjeables para explorador, garaje y base. Probado en Chromium táctil; no en iPad real.
- Hecho (v19): `cuento` (Silly Story, inglés con TPRS) y amigo Pocket. 14 juegos en vivo. Probado en Chromium táctil; nadie ha escuchado la voz en inglés.
- Hecho (v20): `torres` (Torres de bloques, 4 niveles hasta 100), 15 juegos en vivo. Probado en Chromium táctil; no en iPad real; nadie ha escuchado sus frases por trozos. Pendiente: nivel de centenas.
- Hecho (v21): `maquina` (La máquina loca, reacciones en cadena, 11 retos en 3 niveles), 16 juegos en vivo. Probado en Chromium táctil; no en iPad real; nadie ha escuchado sus 26 frases.
- Hecho (v22): `tiendita` (La tiendita: servir, cobrar y dar vuelto; 3 niveles), 17 juegos en vivo. Probado en Chromium táctil; no en iPad real; nadie ha escuchado sus frases. Sigue pendiente: `maquina` sin probar en iPad real y sus 26 frases sin escuchar.
- Hecho (v23): variantes con `api.bag` en `maquina`, `torres`, `rampas` y `robot`, y botón Sorpresa en el portal. Probado en Chromium táctil (variante forzada); el reparto al azar real no corre bajo automatización. Pendiente: variantes en los demás juegos.
- Hecho (v24): `torres` con órdenes como hallazgo y «In English» con Pocket (9 descubrimientos). Probado en Chromium táctil; nadie ha escuchado las 77 frases nuevas (casi todas trozos en inglés).
- Hecho (v25): se puede perder en `nave`, `fuerzas` y `diferencias`; `maquina` con nivel «Locas» (14 máquinas); trivia del portal (3 preguntas por juego). Probado en Chromium táctil; nadie ha escuchado las ~230 frases nuevas. Pendiente: perder en `saltarin`, `lupo` y `carreritas`.
- Pendiente de lo aprobado: explorador dentro de los juegos, guardar creaciones (mapa del robot, puente), retos «te reto», pistas con «una idea y un giro» en los juegos de acción.
- Sin confirmar en iPad: que `localStorage` sobreviva entre días (el adulto respondió «ok» sin detalle).

## Sin probar (requiere una persona)
- Safari en iPad real: toques, voz en español, sonido, áreas seguras, rendimiento.
- Que un niño de 5 años entienda cada juego en < 30 s sin ayuda.

## Siguiente (por prioridad)
1. Sesión de juego real → skill `game-improvement` con lo observado.
2. Juegos candidatos: imanes (Laboratorio), patrones con trenes (Lógica), planta con agua/luz (Mundo), aventura con finales (Historias).
3. Extraer a `core.js` lo que se repita en el 4.º juego (estrella, agua con olas).
4. Decidir hosting propio si se quiere icono en la pantalla de inicio.

## Bloqueos y límites del entorno
- Sin WebKit: el entorno solo trae Chromium y no se debe instalar otro navegador. Pruebas = Chromium con emulación táctil.
- Red limitada: NOAA/NPS/USGS no se pueden abrir; la ciencia de `arena` se verificó con resúmenes de búsqueda.
- Voz: la clave de ElevenLabs está como secreto de red del entorno Default (el proxy la inyecta; nunca va en el repo). Nadie ha escuchado aún los 138 audios completos: el asistente no puede oír.
- Hosting público propio (GitHub Pages/Cloudflare) requiere autorización del dueño; hoy se publica como artefacto privado.

## 2026-12-11 (tarde) · perder + 5 etapas + repisa Inventos
- Perder en `saltarin`, `lupo` y `carreritas` (Pista). `maquina` 20 máquinas, `robot` 15 mapas (5 por nivel). Categoría `inventos` con `maquina`, `puentes`, `rampas`.
- Pendiente: piezas cruzadas en `maquina` (tablas con pilar, superficies que frenan); 4.º nivel solo donde haya contenido (torres con centenas, robot con condiciones); variantes en los juegos restantes; prueba en iPad real; que el adulto escuche las frases y efectos nuevos.
- `silabas` (Sílabas sonoras, categoría `letras`): 19 palabras de dos sílabas y 12 de tres, 6 descubrimientos, trivia y misión. 111 grabaciones nuevas (sílabas sueltas incluidas) que nadie ha escuchado: las sílabas aisladas son lo más arriesgado de la voz sintética; pedir al adulto que las oiga.

## 2026-12-18 · prototipo `rana` (borrador, NO publicado)
- Abrir: `node scripts/serve.mjs 8080` → `http://127.0.0.1:8080/?borrador=rana#rana`. Prueba: `node tests/rana.mjs` (toque emulado y clic, en verde). No está en el artefacto; no publicarlo sin que el adulto lo pida.
- Prototipo `hotel` (borrador, NO publicado): `http://127.0.0.1:8080/?borrador=hotel#hotel` · prueba `node tests/hotel.mjs`. Pendiente del adulto: comprobar en el iPad si el portal publicado conserva datos al cerrar Safari por completo (p. ej. el garaje).
- Pendiente de decisión del adulto: estadio como reto dentro de `maquina` (ver `docs/decisions.md`, 2026-12-18).

## 2026-12-20 · skills externas y primeras pruebas (publicado en v31)
- Publicado en v31 (el adulto dijo «Si»): ↺ del hotel (`api.fresh`), tres ajustes de movimiento en `core.css` y `mount()` que espera a que cargue el juego. Antes: check, smoke, controls, hotel, rana y `tests/play.mjs` completos en verde (Chromium). Sin abrir el enlace ni probar en iPad.
- Skill `accessibility-engineering` instalada; primera auditoría (rana, hotel) con hallazgos SIN arreglar: ver `docs/decisions.md` (hotel sin teclado, naranja 2.83:1, tarjeta sin Escape ni trampa de foco). Esperan decisión del adulto.
- Pruebas nuevas: `node tests/controls.mjs`.

## 2026-12-21 · globo y abeja (publicado en v32)
- Juegos nuevos en el menú (primeros, «¡Nuevo!»): `globo` (El globo viajero, ciencia) y `abeja` (La abeja Zum, jugar). 22 juegos, 1253 frases.
- Probado en Chromium: check, smoke (556), `tests/play.mjs` completo (84 descubrimientos) con recorridos de ambos; piloto automático terminó los tres niveles de cada uno. Sin iPad, sin abrir el enlace, audio sin oír.
- Pendiente tras verlo jugar: dificultad (huecos de la abeja, retraso del globo). Sigue pendiente la decisión sobre accesibilidad (naranja, Escape en tarjetas, etiquetas de salto).

## 2026-12-22 · v33 accesibilidad y v34 estadio (publicadas)
- v33: naranja #cc4410, Escape y Tab en las tarjetas, «Saltar N». Batería completa en verde sobre esa versión.
- v34: `maquina` nivel «Estadio» (etapa 1: el tope), `maquina` primera en el menú. Pruebas: check, smoke (564), controls, hotel, rana, `tests/estadio.mjs` y `tests/play.mjs` en verde (play falló una vez en `saltarin`, intermitente; la repetición pasó).
- Falta en iPad: color naranja; en el estadio, tocar tope → hueco, rebobinar, que el camión y el «¡Bip!» se vean, la cabecera con 5 niveles, y oír las 12 frases nuevas y la bocina.
- Pendiente: observar si el niño rebobina solo; orden de dos salidas y túnel bajo; `saltarin` intermitente en play.mjs.

## 2026-12-23 · v35 y v36 publicadas (versión viva `1797987218-f776`)
- v35: La máquina loca, 20 retos con pausa en la falla, Rebobinar y pieza → hueco (`tests/maquina.mjs`).
- v36: Patrulla Charco (nuevo, 15 retos, `tests/charco.mjs`) y rana con 3 niveles × 5 pantallas. 23 juegos.
- Batería completa en Chromium en verde. No abierto el enlace; no probado en iPad; audio sin escuchar.
- Pendiente en iPad: botones de piezas y Rebobinar; tocar el lodo para poner tablas; botones de la rana en Río (seis en fila) y casillas hasta 20; oír las frases nuevas.


## 2026-12-23 · v37 publicada (versión viva `1798046826-7271`)
- Hotel: 9 noches en 3 pisos (6 nuevas). Batería completa en Chromium en verde; enlace no abierto, iPad sin probar, audio sin escuchar.
- En iPad: ¿entiende la zona de calor y las caras?; botones de piso; si recordaba noche 2 o 3, abre en piso 2 o 3.
- Sigue pendiente: estadio etapa 2 (orden de dos salidas).

## 2026-12-23 · v38 publicada (versión viva `1798053499-9701`)
- Juego nuevo `futbol` (Fútbol: la revancha), `tests/futbol.mjs`. 24 juegos. Batería completa en Chromium en verde; enlace no abierto, iPad sin probar, audio sin escuchar.
- En iPad: ritmo y dificultad con el niño real; tocar compañeros en movimiento; la flecha del que patea; si usa la pista o solo pide revancha.
- Sigue pendiente: estadio etapa 2 (orden de dos salidas).

## 2026-12-23 · v39 publicada (versión viva `1798056321-7cdd`)
- Fútbol: tanda de penales de frente (pedido del adulto), dorsales que cambian. Batería completa en Chromium en verde; enlace no abierto, iPad sin probar, audio sin escuchar.
- En iPad: deslizar para patear; si se notan las pistas del que patea; tamaño del arquero.

## 2026-12-24 · v40 y v41 publicadas (versión viva `1798150613-2d09`)
- v40: `huerto` (El huerto). v41: `bichos` (Guardianes del huerto). 26 juegos. Batería completa en Chromium en verde; enlace no abierto, iPad sin probar, audio sin escuchar.
- En iPad: si mira la tierra antes de regar; ritmo de Guardianes, pausa y los 10 botones del nivel 3.
- Sigue pendiente: estadio etapa 2 (orden de dos salidas). Ideas propuestas: orquesta, «Un día con Lupo» (reloj).
