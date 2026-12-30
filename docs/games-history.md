# Historial de juegos

Feedback: solo el que cuente el adulto. Sin seguimiento automático del niño.

| # | Juego (`id`) | Categoría | Conceptos | Edad | Mecánicas | Componentes reutilizados | Versión | Estado |
|---|---|---|---|---|---|---|---|---|
| 001 | El laboratorio de la arena (`arena`) | Mundo | Meteorización, transporte, desgaste, sedimentación, tipos de arena | 5-8 | 4 etapas: activar lluvia/hielo · variar corriente · lupa arrastrable · creación libre | escena, ask, discover, card, choice, nubes, colinas | 1 | En vivo |
| 002 | Rampas y ruedas (`rampas`) | Laboratorio | Altura, velocidad, fricción | 5-8 | Predicción tocando bandera, reto de estrella, tabla | escena, discover, choice, camión | 1 | En vivo |
| 003 | El viaje del agua (`agua`) | Mundo | Ciclo del agua, conservación | 5-8 | Sol, nube arrastrable, viento, frío, contadores | escena, ask, discover, nube | 1 | En vivo |
| 004 | Constructor de puentes (`puentes`) | Taller creativo | Apoyos, tramo libre, triángulos | 5-9 | Construir por toques, predicción 👍/👎, recursos limitados | escena, ask, discover, camión | 1 | En vivo |
| 005 | El mundo de la gravedad (`gravedad`) | Laboratorio | Caída libre, resistencia del aire, gravedad en otros mundos, inercia, órbita | 5-8 | Soltar dos objetos con predicción · saltar en 4 mundos con regla · lanzar objetos con la gravedad apagada · cañón de Newton | escena, ask, discover, choice, toggle (extraído a core), camión | 1 | En vivo |

URL: enlace del portal en `state/BUILD_STATUS.md` + `#<id>`. Fuentes y límites: `docs/scientific-sources.md`.

## Etapas (2026-12-30)
Camino de etapas en los juegos que figuran en `docs/plan-etapas.md`; la primera parada es siempre el juego anterior. Sin feedback todavía sobre las etapas nuevas.

## Feedback de los padres
_(vacío: añadir fecha · juego · qué pasó · qué se cambió)_

## Mejoras pendientes
- arena: la playa creativa es poco moldeable (no se puede mover montañas ni dibujar el paisaje); el pedido incluía "distribución del paisaje".
- arena/viaje: las piedras grandes nunca llegan al mar; valorar una etapa de playa de piedras.
- todos: narración con voz grabada si se decide un servicio de voz (hoy: voz del sistema, si existe en español).

## Próximos juegos
Ver `docs/roadmap.md` (62 temas del dueño y orden). Lista anterior, ya superada:
1. **¿Por qué flota un barco?** (Laboratorio) — cargar barcos de formas y materiales distintos; predecir flota/se hunde. Reutiliza agua con olas, predicción, descubrimientos. Introduce densidad sin nombrarla.
2. **¿Cómo funciona el Canal de Panamá?** (Mundo) — abrir y cerrar compuertas para subir un barco por esclusas. Local, vehículos, causa-efecto en secuencia. Requiere validar con fuente de la ACP.
3. **Máquina de engranajes** (Lógica) — conectar ruedas para que gire la última; sentido y velocidad. Primera experiencia de la categoría Lógica.
4. Imanes · ¿Cómo crecen las plantas? · Diseña tu planeta · Aventura con personajes inventados · Diseña una ciudad · ¿Qué pasa cuando comemos? · Fabrica un vehículo.

Ya cubiertos del listado original: puente para un camión, rampas, ¿por qué llueve?

## 2026-12-08 · emociones y robot
- Pedido: "Más juegos". Se construyeron El planeta de las emociones (n.º 21) y El robot confundido (n.º 47).
- Audio reempaquetado: un MP3 por juego para no chocar con el límite de archivos del enlace.
- Feedback: el adulto confirma que el sonido ya se oye en el iPad.
- Pendiente: observar si entiende "mantén el dedo" en Respira y si las flechas absolutas del robot le resultan claras.

## 2026-12-08 · saltarin
- Pedido: "algo más divertido y quizás no tan educativo, así lo mantiene jugando". Se creó El camión saltarín en la categoría nueva `jugar`.
- Decisión: mantener las reglas de la plataforma (sin vidas, reloj, rachas ni recompensas aleatorias); la diversión viene del movimiento, no de mecánicas de enganche.

## 2026-12-08 · nave
- Pedido: "otro tipo Mario bros o uno de nave que vuele y vaya avanzando si picas y no se cae". Se creó La nave saltaestrellas (original, categoría `jugar`). Queda pendiente el de plataformas.

## 2026-12-08 · carreritas
- Pedido: "otro juego de carreritas pero que tenga como darse vueltas y meterse en distintos lugares". Se creó Carreritas locas (vista superior, auto sigue al dedo, trompos, pista con rivales y ciudad con túnel/lavadero/pintura/garaje/lodo, modo noche).

## 2026-12-09 · lupo
- Pedido: "ahora uno tipo Mario bros". Se creó Lupo el saltarín: plataformas con personaje, enemigos y meta originales (zorrito, gelatinas, resortes, globo). Primer juego con controles de mantener apretado (flechas) y teclado.

## fuerzas — Carrera de las fuerzas (2026-12-09)
Pedido del adulto: carrera con elección de distintos carros (le encanta en Roblox). Filtros de fusión: isomorfismo sí (elegir ruedas = entender fricción), sustitución no (con otro tema el juego no funciona), tramposo no (no se gana sin leer la pista). Niveles: Pista (suelo parejo, 4 temas que rotan), Rutas (cada carril un suelo), Taller (armar ruedas + carga). Equilibrado con bot en Chromium: barro→tacos, hielo→clavos, liso→lisas. Sin feedback real todavía.

## diferencias — Busca las diferencias (2026-12-09)
Pedido del adulto: diferencias entre dos imágenes, mínimo 39 imágenes, de 7 a 20 diferencias. Comprobado en Chromium: 39 imágenes distintas y conteos 7→20. Sin feedback real todavía; vigilar si 16–20 en media pantalla de iPad resulta demasiado denso.

## torres — Torres de bloques (2026-12-10)
Pedido del adulto: juego de números que suba de dificultad (¿de cuántos 2 y 3 se arma un 5?, ¿un 20 con 5, 10, 3 y 2?), con decenas y luego centenas, y descomponer cuando haga falta («3 de 10 hacen un gran 30»). Decisión del adulto: pares con dos ojos, impares con uno. Comprobado con bot en Chromium: todos los retos de los 4 niveles tienen solución con las formas pedidas; fusión y martillo funcionan. Pendiente: centenas. Sin feedback real todavía.

## maquina — La máquina loca (2026-12-10)
Pedido del adulto: juego de lógica para armar recorridos donde una pelotita active un botón, una tijera corte el hilo de un globo que empuje algo y otra pelotita entre en un aro; máquinas a medio formar donde el niño adivina qué pieza usar, con varias formas de hacerlo bien o mal para aprender qué pasa en cada caso. Ficha: PREGUNTA ¿qué pieza falta? → PREDICCIÓN elegir la pieza del hueco → EXPERIMENTO soltar → OBSERVACIÓN ver dónde se detiene → DESCUBRIMIENTO (7) → NUEVO RETO otra forma o siguiente máquina. Comprobado en Chromium: un bot resolvió los 11 retos; un verificador contó las soluciones de cada uno. Pendiente si gusta: más retos, piezas nuevas (dominó, balancín, polea) y un modo libre para inventar máquinas. Sin feedback real todavía.

## tiendita — La tiendita (2026-12-11)
Pedido del adulto (desde otra conversación): atender un puesto, cobrar con monedas y dar el vuelto, para practicar contar, sumar y restar con algo que ve en el súper; debía ser dinámico. Ficha: PREGUNTA ¿cuánto es y cuánto vuelto doy? → PREDICCIÓN elegir la moneda → EXPERIMENTO ponerla en la barra → OBSERVACIÓN cabe, falta o se pasa → DESCUBRIMIENTO (6) → NUEVO RETO siguiente cliente. Niveles: Cobrar (hasta 5, monedas 1 y 2), Sumar (hasta 10, + moneda de 5), Vuelto (paga con 10 o 20). Comprobado con bot en Chromium: un día completo en cada nivel. Sin feedback real todavía; vigilar si el nivel Vuelto con barra de 20 es demasiado para 5 años.

### torres · feedback 2026-12-11
El niño intentaba armar el 4 con las mismas piezas en distintos órdenes (2+1+1, 1+2+1…) y le gustaba; el juego le decía que esa forma ya estaba. Cambio: cada orden nuevo se celebra y enseña que el orden no cambia la suma. Pedido del adulto: que pueda decir la suma él mismo al terminar para soltar la voz en inglés → botón «In English» con Pocket y turno para repetir. Pendiente de observar: si repite en voz alta sin que nadie lo escuche.

## silabas — Sílabas sonoras (2026-12-11)
Pedido del adulto (desde otra conversación): primer juego de letras y lectura. Ficha: PREGUNTA «¿cómo se arma una palabra?» · EXPERIMENTO tocar fichas-sílaba que suenan y llenar las casillas · OBSERVACIÓN el juego lee lo armado (to-pa no es pato) · DESCUBRIMIENTOS sílabas que se juntan, el orden importa, palabra escondida (sopa/paso, lobo/bolo), intrusa, palabras largas, cinco palabras · NUEVO RETO intrusas y tres sílabas. Patrones: construir y probar, fallo barato que muestra hacia dónde corregir, final natural a las cinco palabras. Pendiente: que el adulto escuche las sílabas grabadas; probar en iPad real.

## globo — El globo viajero · abeja — La abeja Zum (2026-12-21)
Pedido del adulto: «un juego como flappy que sea tocando que se impulsa y cuando dejas de tocar cae, va avanzando y agarrando cosas que dan puntos». Ya existía `nave` con esa mecánica; el adulto eligió dos juegos nuevos y distintos: «el de globo es presionando sube más por el aire caliente y el otro es de toquecitos».
- `globo` (ciencia): el dedo cambia el calor y el calor cambia la altura (termómetro, color del globo y flecha de empuje lo muestran). Cometas = puntos. Chocar la canasta pierde el viaje. Niveles: Pradera, Montañas, Tormenta. Descubrimientos: caliente, frio, antes (este solo desde Montañas).
- `abeja` (jugar): cada toque es un impulso; huecos entre flores y enredaderas; polen = puntos; chocar pierde el vuelo. Personaje y arte propios (no recrea ningún juego existente). Niveles: Jardín, Pradera, Bosque. Descubrimientos: colmena, polen, bosque.
- Sin probar con el niño: si los huecos de la abeja (310/255/220 de 600) y el retraso del globo son adecuados para 5 años. Ajustar con `game-improvement` tras verlo jugar.

## maquina · Estadio (2026-12-22)
Idea del adulto (18-12): el camión frena y toca la bocina; rebobinar a justo antes de que la pelota pase por el botón; tocar pieza → tocar hueco. Observar con el niño: si pulsa «Rebobinar» sin que se lo sugieran y cambia algo con intención.

## charco — Patrulla Charco (2026-12-23)
Idea del adulto: «que el camión se detenga con las ruedas medio hundidas cuenta mejor el problema que cualquier ícono». Tres niveles de cinco retos: Ruedas, Tablas, Viajes. Observar: si cambia una cosa con intención al atascarse.

## rana — tres niveles (2026-12-23)
Pantano (ahora cinco pantallas), Río (saltos hacia atrás) y Lago (hasta 20 con saltos de 1, 2 y 5): lo que había quedado para después.

## hotel — nueve noches (2026-12-23)
Pedido del adulto: «Más niveles del hotel». Tres pisos de tres noches; seis nuevas: lamparita, tortuga friolera, pingüino, dos biombos con luna, tortuga y pingüino con luna, hotel lleno. «Otra noche» queda siempre visible para que una noche difícil no lo trabe. Observar: si predice la zona de calor antes de mover.

## futbol — Fútbol: la revancha (2026-12-23)
Pedido del adulto: buena jugabilidad y transiciones, perder no es malo, decir qué mejorar y animar a entrenar. Un toque: pasar, patear, atajar; carteles entre jugadas, medio tiempo, pista única al final, «Entrenar eso». Observar: si usa la pista o solo pide revancha.
- 2026-12-23 · futbol: se agregan penales de frente (pedido del adulto): patear tocando o deslizando, atajar adivinando, dorsales que cambian. Observar: si nota que repetir lado ayuda al arquero.

## huerto — El huerto (2026-12-24)
Pedido del adulto: «Haz El huerto». Regar, sol o sombra, pasar el día; la planta avisa con hojas y tierra; una pista al perderla. Observar: si mira la tierra antes de regar.

## bichos — Guardianes del huerto (2026-12-24)
Pedido del adulto: versión de defensa del huerto, con personajes propios. Gana al tener las plantas distintas de la meta; pierde si un bicho llega al fondo; una pista. Observar: si siembra girasol primero y usa la pausa.

## valle — El valle dormido (2026-12-29)
Pedido del adulto: «con los aprendizajes del atlas», mejorar juegos o hacer uno más RPG y más realista con capas. Tres direcciones del mismo cuadro (lado con reflejos, tres cuartos pintada, 3D con Three.js); elegida la primera. Una zona, 3 misiones. Observar: si entiende tocar para caminar, la línea del nivel del agua y los animales.

## 2026-12-29 · `valle` y `futbol` en 3D
Pedido del adulto. Observar en iPad: fluidez y temperatura, si toca bien a los jugadores, si entiende la vista detrás de su arquero y los penales.

## 2026-12-30 · `valle`: zona 2 «La montaña»
Camino: El valle · La montaña (se abre al terminar el valle en ese nivel). Tres misiones: tierra oscura para derretir, paja para que el hielo dure varios días, y leer el tiempo de cada día. Observar: si mira el dibujo de sol o nube bajo cada bloque antes de cubrirlo.

## 2026-12-30 · Etapas de `futbol`
Camino: Partido · Barrera · Al hueco · Cambios · Táctica · Torneo (dos equipos propios más: Los Pumas y Las Olas). El partido de siempre y los penales no cambian. Observar: si entiende «por arriba», si toca delante del que corre y si nota que el rival juega distinto.

## 2026-12-30 · Etapas de `bichos` y `maquina`
Pedido del adulto: más etapas, tanda 1 del plan. Guardianes: Huerto · Saltones · Lluvia · Noche · Abejas. Máquina loca: Armar · Predecir · Arreglar · Imán · Inventar. El juego de siempre es la primera parada. Corregido de paso: reabrir un juego (Robot, ya publicado) podía abrir la parada siguiente sin lograr la actual.
No hecho del plan: pájaro jefe (el pájaro ya existe en el nivel alto), palanca y polea. Observar: si entiende «predecir» tocando el lugar, y si usa dos defensas contra el saltón.

## 2026-12-29 · Aspecto de `bichos` y `lupo`; etapas de `torres` y `robot`
Observar: si entiende el candado del camino, si «quitar» y «repartir» se entienden sin leer, si usa «repetir todo» y «hasta la pared».
