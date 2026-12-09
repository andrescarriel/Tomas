# Mecánicas y bucles de los juegos que más enganchan a niños de 5 a 12 años

Fecha del análisis: 2026-12-09. Objetivo: extraer patrones de mecánica reutilizables para Mundo Explorador. No se copia ningún juego (personajes, arte, niveles ni nombres); solo se analiza por qué funcionan sus mecánicas.

## Cómo leer las marcas de verificación

- **[VB]** = dato visto en esta sesión en resultados de búsqueda web (resumen o extracto del buscador). **No pude abrir ninguna fuente primaria**: la red de la sesión bloqueó todas las descargas directas (ofcom.org.uk, qustodio.com, kidscreen.com, about.roblox.com). Por tanto, todo [VB] es "verificado de segunda mano" y conviene contrastarlo con el PDF original antes de citarlo fuera.
- **[CG]** = conocimiento general del analista sobre el diseño de esos juegos, no verificado en línea en esta sesión. Las descripciones de bucles de juego son casi todas [CG]: son análisis de diseño, no datos medidos.
- No hay cifras inventadas. Donde no encontré dato, lo digo.

## Resumen (10 líneas)

1. Los datos disponibles no desglosan títulos por las franjas 5-7 / 8-10 / 11-12; lo que sí muestran es que Roblox, Minecraft y Fortnite dominan de los 8 años en adelante y que el juego en móvil/tableta domina por debajo de los 8 [VB].
2. En 5-8 años el tiempo de juego diario subió de 40 a 64 minutos entre 2020 y 2024 en EE. UU. (Common Sense) [VB]: hay apetito, y la tableta es el dispositivo principal.
3. Lo que más juegan los pequeños no son "juegos con reto" sino juguetes digitales y roleplay (Toca Boca, Brookhaven, Adopt Me): control total, sin fallo, historias propias.
4. Lo que más retiene de los 8 en adelante es construir + compartir + estar con amigos; esto último no es reproducible sin servidor y tampoco lo queremos.
5. Los patrones más potentes que **no** dependen de manipulación son: construir y luego probar, juguete sin fallo, reintento instantáneo, una idea por nivel con giro, física con humor y colección finita.
6. Los patrones que **sí** suelen depender de manipulación son: rachas y recompensas diarias, cajas de botín, mascota que "sufre" si no vuelves, cosméticos de pago, rankings sociales y progresión infinita de números.
7. Varios juegos educativos con buen engagement (Prodigy) lo consiguen envolviendo ejercicios en un RPG con monetización; los que mejor encajan con nuestros principios (DragonBox, Zoombinis, Lightbot, Kerbal) hacen que la mecánica **sea** el concepto.
8. Para un desarrollador con Canvas 2D y localStorage son viables casi todos los patrones de un jugador; no lo son el multijugador en línea, el contenido compartido entre usuarios, los mundos 3D y los catálogos enormes de arte.
9. El bucle del proyecto (pregunta, predicción, experimento, observación, descubrimiento, nuevo reto) coincide con el patrón "construir y luego probar" de Angry Birds, Kerbal y los juegos de puentes: es la apuesta más segura.
10. Top 10 recomendado al final; la duda principal es qué funciona a los 5 años concretos, porque casi todos los datos empiezan a los 8.

## 1. Popularidad por edad (con fuentes)

Advertencia: ningún informe que pude consultar da ranking de títulos para 5-7, 8-10 y 11-12 por separado. La tabla coloca cada dato en la franja más cercana e indica la franja real de la fuente.

| Franja | Qué se juega (títulos/géneros) | Dato | Fuente y año | Marca |
|---|---|---|---|---|
| 5-7 | Juego en móvil/tableta, sobre todo | Niños de 5-8 años: 64 min/día de videojuegos (40 en 2020). Menores de 8 en conjunto: 38 min/día, de ellos 21 en móvil/tableta, 13 en consola, 4 en ordenador. El tiempo total de juego sube un 65 % desde 2020 | Common Sense Census 0-8, 2025 (encuesta a 1.578 padres en EE. UU., agosto 2024), vía cobertura de Kidscreen | [VB] |
| 5-7 | Juguetes digitales (tipo Toca Boca), apps preescolares, roleplay sencillo | Toca Boca declara unos 62 millones de jugadores mensuales (probablemente todo su catálogo, no una sola app) | Licensing Magazine, oct. 2025, citando a Spin Master | [VB] |
| 5-7 | Títulos concretos más jugados | No encontré ranking fiable para esta franja | — | sin dato |
| 8-10 | Roblox | Roblox alcanza al 61 % de los niños británicos de 8-14 años en un mes; es la app de juegos de mayor alcance | Ofcom, "top trends" (informe 2025) | [VB] |
| 8-10 | Roblox | 61 % de los niños australianos de 6-13 años juegan a Roblox | Roy Morgan, dic. 2025 | [VB] |
| 8-10 | Roblox, Minecraft, Fortnite como "lugar donde están los amigos" | Encuesta a 1.500 niños de 8-12 (EE. UU. y Canadá, abril 2026); no vi el ranking numérico | YPulse, 2026 | [VB] |
| 8-10 y 11-12 | Juego en línea en general | 72 % de los niños de 8-17 juegan en línea; jugar es la actividad de ocio más elegida (43 %); la mitad juega con gente que no conoce en persona | Ofcom, "Growing up Gaming", 13 oct. 2026 | [VB] |
| 8-12 (muestra 4-18) | Roblox | 76 min/día en móvil de media global (137 en ordenador); 63 min/día en España. El tiempo de juego total bajó respecto a 2024 | Qustodio, informe anual 2025 (unas 400.000 familias, 6 países) | [VB] |
| 11-12 (el artículo habla de "adolescentes") | Clash Royale, Brawl Stars, Among Us en España | 22, 20 y 15 min/día respectivamente en móvil | Qustodio 2025 vía prensa española (El Debate); no confirmado en la fuente oficial | [VB], débil |
| Todas (plataforma) | Roblox | 151,5 millones de usuarios activos diarios en el T3 2025; unos dos tercios tienen 13 años o más (luego cerca de un tercio es menor de 13). 39,7 millones de menores de 13 diarios en el T2 2025 | Carta a accionistas T3 2025 / GamesBeat / Statista | [VB] |
| Todas (plataforma) | Experiencias de Roblox con más visitas: un roleplay de ciudad, un RPG de acción de anime y un juego de adopción de mascotas | 73,2, 55,3 y 40,6 miles de millones de visitas (oct. 2025). Búsquedas más frecuentes de 2025: un roleplay de ciudad, un juego de cultivar un jardín y un juego de "robar" criaturas | Exploding Topics (oct. 2025); Roblox Replay (dic. 2025) | [VB] |
| Todas (plataforma) | Género "roleplay y simulación de avatar" en Roblox | 116 millones de visitas diarias (ventana T1 2021 a T2 2025) | Newzoo vía GameDev Reports | [VB] |
| Todas (plataforma) | Minecraft | Más de 350 millones de copias (abril 2025); 155 millones de usuarios mensuales (llamada de resultados de Microsoft, 29 oct. 2025) | Agregadores que citan a Mojang/Microsoft | [VB], secundario |

Lecturas para el proyecto:
- Para 5-7 hay muy poco dato público por título. Lo razonable es apoyarse en el género (juguete digital, roleplay, colección sencilla) y en la observación directa del niño.
- De 8 en adelante, el factor dominante es social (amigos dentro del juego), algo que este proyecto no debe ni puede replicar. Lo aprovechable es lo que esos juegos ofrecen además de lo social: construir, coleccionar, personalizar, dominar una habilidad.
- No encontré datos utilizables de Dubit/Kids Insights (requieren registro) ni cifras del censo 2026 de Common Sense por título.

## 2. Fichas de casos

Formato: **5 s** (qué hace el jugador cada pocos segundos) · **2 min** (ciclo corto) · **sesión** · **progreso** · **por qué vuelven** · **ojo** (dependencia de manipulación o límite para nosotros). Salvo indicación, todo es [CG].

### Minecraft, modo creativo
- 5 s: colocar o quitar un bloque; mirar el resultado.
- 2 min: terminar una pieza (pared, puerta, torre) y decidir la siguiente.
- Sesión: un proyecto propio ("mi casa", "un castillo") sin objetivo impuesto.
- Progreso: el mundo persistente que crece; el niño ve lo construido ayer.
- Vuelven porque: es suyo, no hay fallo y siempre queda "una cosa más" que añadir.
- Ojo: el núcleo no necesita manipulación. El coste real está en la variedad de bloques y en la persistencia.

### Minecraft, supervivencia
- 5 s: picar, recoger, colocar, esquivar.
- 2 min: reunir materiales, fabricar una herramienta mejor.
- Sesión: ciclo día/noche: explorar y recolectar de día, protegerse de noche.
- Progreso: escalera de herramientas (madera, piedra, hierro...) que abre zonas nuevas; refugio cada vez mejor.
- Vuelven porque: metas propias encadenadas y descubrimiento de recetas (el sistema no te lo cuenta todo).
- Ojo: la amenaza nocturna da tensión; para 5 años es demasiado. La "escalera de herramientas" sí es trasladable.

### Roblox: obby (carrera de obstáculos)
- 5 s: saltar a la siguiente plataforma; caer y reaparecer en el último punto de control.
- 2 min: superar un tramo y alcanzar un punto de control numerado.
- Sesión: avanzar N etapas; enseñar a un amigo hasta dónde llegaste.
- Progreso: número de etapa visible; puntos de control frecuentes.
- Vuelven porque: fallo barato, meta siempre a la vista, dificultad que sube poco a poco.
- Ojo: muchos venden "saltar etapa" por dinero; el patrón base (puntos de control densos) es limpio.

### Roblox: tycoon
- 5 s: recoger dinero acumulado; pisar un botón para comprar la siguiente pieza.
- 2 min: ver cómo aparece una nueva máquina o habitación de la base.
- Sesión: completar una planta del edificio; "renacer" para empezar con multiplicador.
- Progreso: la base se materializa pieza a pieza; números que suben.
- Vuelven porque: recompensa visual inmediata y constante, cero frustración.
- Ojo: bucle de "números que suben" con espera; se presta a compras para acelerar. Lo aprovechable es "cada acción añade una pieza visible al mundo".

### Roblox: simuladores (mascotas, cultivar, coleccionar)
- 5 s: tocar/recoger; ver salir monedas.
- 2 min: abrir un huevo o plantar una semilla; comparar rareza.
- Sesión: desbloquear una zona nueva; intercambiar con otros.
- Progreso: colección por rarezas, zonas, multiplicadores.
- Vuelven porque: recompensa variable, eventos temporales, comercio entre jugadores, crecimiento mientras no estás.
- Ojo: es el género más dependiente de mecánicas manipuladoras (azar tipo caja de botín, miedo a perderse eventos, presión social). Solo es rescatable la colección finita sin azar. Un juego de cultivar y otro de "robar" criaturas fueron de lo más buscado en 2025 [VB].

### Roblox: roleplay (ciudad, familia, mascotas)
- 5 s: moverse, abrir una puerta, coger un objeto, cambiar de ropa.
- 2 min: montar una escena ("soy la médica", "vamos al cole").
- Sesión: una historia improvisada con amigos, sin objetivo ni final.
- Progreso: casi ninguno; casas, vehículos y atuendos.
- Vuelven porque: juego simbólico con amigos; es el género con más visitas de la plataforma [VB].
- Ojo: el valor es social; en solitario equivale al juguete digital (ver Toca Boca).

### Plataformas de Nintendo (familias Mario y Kirby)
- 5 s: correr, saltar, recoger; el control responde al instante y es agradable por sí mismo.
- 2 min: un tramo que enseña una idea sin texto.
- Sesión: 2-4 niveles cortos; mapa de mundo que avanza.
- Progreso: mundos temáticos, coleccionables opcionales por nivel, secretos.
- Diseño de nivel: estructura en cuatro pasos atribuida al director Koichi Hayashida y relacionada con el kishōtenketsu: presentar una mecánica en lugar seguro, desarrollarla, darle un giro inesperado y cerrar con una prueba final; cada nivel usa una idea y luego la descarta [VB: Engadget 2015, Kotaku, Game Maker's Toolkit, Wikipedia; la entrevista original de 2012 no la pude abrir].
- Dificultad amable: la ruta principal es fácil y el reto está en lo opcional; ayudas tras fallar varias veces; en la familia Kirby casi no se puede perder.
- Ojo: no depende de manipulación. El coste está en el diseño de niveles a mano.

### Mario Kart
- 5 s: girar, derrapar, coger una caja de objetos.
- 2 min: una carrera de tres vueltas.
- Sesión: una copa de cuatro carreras o partidas sueltas en el sofá.
- Progreso: copas, cilindradas, piezas de vehículo; contrarreloj contra el propio fantasma.
- Vuelven porque: los objetos ayudan más al que va detrás, así que el pequeño puede ganar al mayor; ayudas de conducción para principiantes; juego en el mismo sofá.
- Ojo: limpio en consola. La "goma elástica" y el fantasma propio son trasladables; el cronómetro choca con la regla del proyecto si se presenta como presión.

### Pokémon
- 5 s: elegir una acción en un combate por turnos o explorar hierba.
- 2 min: un encuentro: capturar o vencer.
- Sesión: llegar al siguiente pueblo o gimnasio.
- Progreso: álbum con huecos visibles (siluetas), criaturas que suben de nivel y evolucionan, medallas.
- Vuelven porque: completar el álbum, apego a "mi equipo", sorpresa de la evolución, sistema de tipos que se aprende por experimentación (causa y efecto).
- Ojo: el núcleo es limpio; el intercambio es social. La colección con siluetas y la evolución visible son muy trasladables.

### Animal Crossing
- 5 s: recoger, pescar, hablar, colocar un mueble.
- 2 min: una pequeña tarea (regar, vender, decorar un rincón).
- Sesión: 15-30 minutos de "ronda diaria" y se acaba lo que hay que hacer hoy.
- Progreso: la isla y la casa mejoran, museo que se llena, estaciones reales.
- Vuelven porque: el juego va con el reloj real y cada día hay algo nuevo; no hay fallo.
- Ojo: el reloj real es mecánica de cita diaria. Tiene una virtud (la sesión se agota sola) y un riesgo (obligación de volver). Para nosotros: usar el "se acaba por hoy", no el "vuelve mañana o pierdes".

### Toca Boca World / Toca Life
- 5 s: arrastrar un personaje u objeto y soltarlo; algo reacciona (se abre, suena, cambia).
- 2 min: montar una escena o descubrir una interacción escondida.
- Sesión: una historia inventada, sin objetivo, puntuación ni final.
- Progreso: ninguno formal; nuevos lugares y secretos por descubrir.
- Vuelven porque: control total, todo responde, humor (comida rara, disfraces), el estado se conserva.
- Ojo: el juego en sí es limpio; el modelo de negocio vende lugares. El coste es de contenido: muchísimos objetos interactivos. "Niños con control total" es la descripción que usa la propia marca [VB].

### Sago Mini
- 5 s: tocar algo y obtener una reacción graciosa y segura.
- 2 min: un mini recorrido (llevar un personaje de A a B con sorpresas por el camino).
- Sesión: 5-10 minutos; el niño cierra cuando quiere.
- Progreso: ninguno; repetición por placer.
- Vuelven porque: no se puede fallar, sorpresa en cada toque, personajes cálidos.
- Ojo: referencia directa para 3-5 años. Limpio.

### LEGO (juegos y construcción)
- 5 s (videojuegos): romper objetos y recoger piezas; (construcción) encajar una pieza.
- 2 min: construir algo con las piezas sueltas que resuelve el obstáculo.
- Sesión: un nivel; se puede repetir en "juego libre" con otros personajes para abrir zonas antes cerradas.
- Progreso: catálogo de personajes, porcentaje de completado, piezas especiales.
- Vuelven porque: cooperativo en el mismo sofá en el que el adulto puede entrar y salir, "morir" no cuesta nada, humor sin texto.
- Ojo: limpio. Muy trasladable: fallo sin coste y volver a niveles con habilidades nuevas.

### Angry Birds y juegos de física
- 5 s: tensar y soltar (apuntar es predecir).
- 2 min: un nivel con 3-5 lanzamientos; ver el derrumbe.
- Sesión: 5-10 niveles; "uno más".
- Progreso: mapa de niveles, 3 estrellas por nivel, tipos de proyectil nuevos.
- Vuelven porque: entrada de un solo gesto, resultado físico espectacular y gracioso incluso al fallar, reintento instantáneo.
- Ojo: el original era limpio; las versiones posteriores añadieron vidas y compras. Es literalmente predicción, experimento y observación.

### Cut the Rope
- 5 s: cortar una cuerda en el momento justo.
- 2 min: un nivel de una sola pantalla.
- Sesión: una "caja" de niveles con un elemento nuevo (burbujas, fuelles...).
- Progreso: 3 estrellas recogibles dentro del nivel (no por puntuación), cajas temáticas.
- Vuelven porque: personaje adorable que reacciona, un elemento nuevo cada pocos niveles, puzles de causa y efecto legibles.
- Ojo: las estrellas como objetos físicos opcionales son mejor modelo para nosotros que las estrellas por puntuación.

### Subway Surfers y corredores infinitos
- 5 s: deslizar para cambiar de carril, saltar o agacharse.
- 2 min: una carrera completa hasta chocar.
- Sesión: muchas carreras; misiones cortas.
- Progreso: récord personal, monedas, personajes, misiones diarias.
- Vuelven porque: partida de un minuto, reinicio inmediato, velocidad creciente (estado de flujo).
- Ojo: el núcleo es limpio pero la retención se apoya en rachas diarias, recompensas aleatorias y anuncios. Además es reflejo puro: poco que entender. Bajo encaje con el proyecto.

### Geometry Dash
- 5 s: tocar al ritmo de la música para saltar.
- 2 min: decenas de intentos del mismo tramo.
- Sesión: avanzar el porcentaje de un nivel.
- Progreso: porcentaje completado, modo práctica con puntos de control, niveles creados por usuarios.
- Vuelven porque: reintento en menos de un segundo, música sincronizada, maestría visible, editor de niveles.
- Ojo: limpio, pero muy difícil; apropiado de 9 en adelante. Lo trasladable: reintento instantáneo y modo práctica.

### Fall Guys / Stumble Guys
- 5 s: correr, saltar, tropezar de forma graciosa.
- 2 min: una ronda de eliminación.
- Sesión: 3-5 partidas.
- Progreso: disfraces, pase de temporada.
- Vuelven porque: caos físico en el que perder hace reír, rondas cortas y variadas, la suerte iguala a novatos y expertos.
- Ojo: depende de muchos jugadores en línea y de cosméticos de pago. Lo trasladable es la física torpe y el fallo gracioso.

### Among Us
- 5 s: moverse, hacer una mini tarea.
- 2 min: una reunión para discutir quién es el impostor.
- Sesión: 2-4 partidas de 10 minutos.
- Progreso: casi ninguno (cosméticos).
- Vuelven porque: deducción social, engaño permitido, cada partida es distinta por las personas.
- Ojo: depende por completo de multijugador y chat. No trasladable. Sí lo son sus mini tareas: micro puzles táctiles de 10 segundos.

### Brawl Stars
- 5 s: mover, apuntar, disparar.
- 2 min: una partida completa.
- Sesión: 5-10 partidas.
- Progreso: trofeos, personajes por desbloquear, niveles de poder, pase de temporada.
- Vuelven porque: partidas cortísimas, muchos personajes distintos, juego con amigos.
- Ojo: el más dependiente de monetización y presión social de toda la lista. Solo se rescata "partida de 2 minutos" y "cada personaje se juega distinto".

### Scribblenauts
- 5 s: escribir una palabra y ver aparecer el objeto.
- 2 min: probar si ese objeto resuelve el problema; probar otro más absurdo.
- Sesión: varios puzles; rato de juego libre en la pantalla inicial.
- Progreso: niveles, premio por usar soluciones distintas.
- Vuelven porque: "¿y si pongo un...?": la creatividad del niño es la solución y lo inesperado funciona.
- Ojo: el diccionario gigante es inviable. Sí es viable "varias soluciones válidas con una caja de herramientas pequeña".

### Programar: Human Resource Machine, Lightbot, ScratchJr
- 5 s: arrastrar un bloque de instrucción a la secuencia.
- 2 min: pulsar "ejecutar", ver al personaje seguir las órdenes paso a paso, corregir.
- Sesión: 3-6 puzles (Lightbot, HRM) o un proyecto libre (ScratchJr).
- Progreso: instrucciones nuevas (bucles, funciones); en HRM, retos opcionales de tamaño y velocidad.
- Vuelven porque: ver el programa ejecutarse es la recompensa; el error se ve exactamente dónde ocurre.
- Ojo: limpio. Lightbot y ScratchJr funcionan desde los 5 con bloques pictográficos; HRM es de 10 en adelante.

### Monument Valley
- 5 s: tocar para caminar; girar o deslizar una pieza de la arquitectura.
- 2 min: descubrir cómo una perspectiva imposible conecta dos caminos.
- Sesión: 1-2 capítulos; el juego entero es corto.
- Progreso: capítulos, cada uno con una idea visual nueva.
- Vuelven porque: asombro y belleza; no hay fallo ni prisa.
- Ojo: limpio. Lección: corto y memorable vale más que largo. Coste artístico alto.

### Prodigy Math
- 5 s: elegir un hechizo; responder una pregunta de matemáticas para lanzarlo.
- 2 min: un combate por turnos.
- Sesión: misiones, mascotas, exploración.
- Progreso: nivel del mago, mascotas, equipo; dificultad adaptativa.
- Vuelven porque: envoltorio de RPG y componente social en clase.
- Ojo: las matemáticas son un peaje, no la mecánica (lo contrario de nuestro principio "nada de cuestionarios"), y la membresía de pago ha sido criticada por presionar a los niños. Ejemplo de engagement que no queremos imitar.

### DragonBox
- 5 s: arrastrar una carta para cancelarla con su opuesta.
- 2 min: aislar "la caja" en un lado del tablero.
- Sesión: un capítulo de unos 10-20 puzles.
- Progreso: los dibujos se van sustituyendo poco a poco por símbolos algebraicos; 3 estrellas por eficiencia; una criatura que crece.
- Vuelven porque: las reglas del juego son las reglas del álgebra; el niño las descubre manipulando.
- Ojo: limpio. Mejor ejemplo de "la mecánica es el concepto" y de abstracción progresiva.

### Teach Your Monster to Read
- 5 s: tocar la letra o el sonido correcto dentro de un minijuego.
- 2 min: un minijuego completo.
- Sesión: avanzar por una isla; recoger premios para el monstruo.
- Progreso: mapa de islas, monstruo personalizable.
- Vuelven porque: el monstruo es suyo (lo diseñan al empezar) y lo "enseñan": el niño es el maestro.
- Ojo: limpio. Lo trasladable: el niño enseña a un personaje (invertir el rol).

### Khan Academy Kids
- 5 s: tocar, arrastrar, trazar.
- 2 min: una actividad corta guiada por un personaje.
- Sesión: un camino adaptativo de actividades más biblioteca libre.
- Progreso: objetos coleccionables para los personajes.
- Vuelven porque: variedad, personajes narradores cálidos, sin anuncios.
- Ojo: limpio. Depende de mucho contenido.

### PBS Kids Games
- 5 s: interacción simple con personajes conocidos de la tele.
- 2 min: un minijuego.
- Sesión: saltar entre varios juegos de un catálogo.
- Progreso: poco; algunos juegos tienen niveles.
- Vuelven porque: personajes ya queridos, catálogo amplio de juegos web cortos.
- Ojo: modelo más parecido a nuestro portal: muchos juegos pequeños e independientes. Limpio.

### Duolingo ABC
- 5 s: trazar una letra, emparejar un sonido.
- 2 min: una lección de pocas actividades.
- Sesión: 2-3 lecciones.
- Progreso: camino lineal, celebraciones.
- Vuelven porque: lecciones muy cortas y respuesta inmediata.
- Ojo: la versión infantil es más contenida que la adulta, cuyas rachas son el ejemplo clásico de mecánica de presión. Lo aprovechable: lecciones de 2 minutos.

### Kerbal Space Program (10 años en adelante)
- 5 s: colocar una pieza del cohete o ajustar el empuje.
- 2 min: lanzar y ver qué pasa (normalmente explota de forma cómica).
- Sesión: iterar un diseño hasta alcanzar la órbita o aterrizar.
- Progreso: hitos reales (órbita, luna), piezas nuevas.
- Vuelven porque: física honesta, fracaso gracioso e informativo, logros que se sienten ganados.
- Ojo: limpio. Es el bucle del proyecto para mayores: diseñar, predecir, lanzar, observar, corregir.

### Zoombinis
- 5 s: elegir qué criatura mandar por qué camino.
- 2 min: deducir la regla oculta del puzle a partir de quién pasa y quién no.
- Sesión: un viaje de varios puzles con el grupo.
- Progreso: criaturas rescatadas; la dificultad sube sola si lo haces bien.
- Vuelven porque: cada fallo da información (prueba de hipótesis), las criaturas se crean combinando rasgos.
- Ojo: limpio. Modelo de "el error es una pista". Los rasgos combinables dan variedad a bajo coste artístico.

## 3. Taxonomía de patrones de mecánica

Coste = implementación en un juego web 2D pequeño (Canvas, un desarrollador). "Manipulación" indica si el patrón necesita monetización, rachas, azar tipo botín o presión social para funcionar. Edades y costes son juicio de diseño [CG].

| # | Patrón | Necesidad que satisface | Mejor edad | Coste | ¿Depende de manipulación? | Viable local |
|---|---|---|---|---|---|---|
| 1 | Juguete / sandbox sin fallo | Autonomía, exploración segura | 3-8 | Medio (muchas interacciones) | No | Sí |
| 2 | Construir y luego probar | Competencia, curiosidad ("¿funcionará?") | 5-12 | Medio | No | Sí |
| 3 | Reintento instantáneo, fallo barato | Seguridad para arriesgar | 5-12 | Bajo | No | Sí |
| 4 | Una idea por nivel con giro (4 pasos) | Aprender sin texto, sorpresa | 5-12 | Medio (diseño a mano) | No | Sí |
| 5 | Física caótica y humor | Risa, sorpresa; el fallo divierte | 4-12 | Medio (física sencilla propia) | No | Sí |
| 6 | Causa-efecto en cadena | Asombro, comprensión de sistemas | 5-10 | Medio | No | Sí |
| 7 | Colección con álbum y siluetas | Completar, ordenar, anticipar | 5-11 | Bajo | No si es finita y sin azar; sí si hay rareza aleatoria | Sí |
| 8 | Objetivos opcionales en capas (3 estrellas, piezas extra) | Reto a medida de cada niño | 6-12 | Bajo | No, si no bloquean el avance ni puntúan | Sí |
| 9 | Desbloqueo de mundos / mapa | Progreso visible, anticipación | 5-12 | Bajo | No, salvo muros de espera o pago | Sí |
| 10 | Herramientas nuevas que reabren lo ya visto | Dominio, redescubrimiento | 7-12 | Medio | No | Sí |
| 11 | Secretos y sorpresas escondidas | Curiosidad, complicidad ("mira lo que encontré") | 4-12 | Bajo | No | Sí |
| 12 | Personalización / avatar | Identidad, pertenencia | 5-12 | Bajo-medio | En juegos comerciales sí (cosméticos de pago); puede hacerse limpio | Sí |
| 13 | Compañero o mascota que crece | Cuidado, apego | 4-9 | Medio | Riesgo alto: culpa por no volver. Limpio solo si nunca empeora en tu ausencia | Sí, con cuidado |
| 14 | Evolución / transformación visible | Sorpresa, recompensa del esfuerzo | 5-10 | Bajo-medio | No | Sí |
| 15 | Enseñar al personaje (rol invertido) | Competencia, sentirse mayor | 4-8 | Bajo | No | Sí |
| 16 | Programación por pasos con bloques | Planificar, ver ejecutarse tu idea | 5-12 | Medio | No | Sí |
| 17 | Regla oculta por deducir | Razonamiento, "¡ya lo tengo!" | 7-12 | Medio | No | Sí |
| 18 | Varias soluciones válidas | Creatividad, autoría | 6-12 | Medio | No | Sí |
| 19 | Abstracción progresiva (del dibujo al símbolo) | Sentirse capaz de "lo difícil" | 6-12 | Medio | No | Sí |
| 20 | Editor de niveles / retos propios | Autoría, retar a otros | 7-12 | Medio-alto | No | Sí en el dispositivo; compartir en línea no |
| 21 | Roleplay de oficios y escenas | Juego simbólico, imitar a los mayores | 3-8 | Medio-alto (contenido) | No | Sí, en pequeño |
| 22 | Cooperativo o por turnos en el mismo dispositivo | Vínculo con adulto o hermano | 4-12 | Bajo-medio | No | Sí |
| 23 | Contra tu propio fantasma / mejor marca | Maestría, superarse | 7-12 | Medio | No, pero introduce cronómetro | Sí (choca con "sin cronómetros" para 5 años) |
| 24 | Ayuda al que va atrás (goma elástica, ayuda tras fallar) | Inclusión, evitar frustración | 4-10 | Bajo | No | Sí |
| 25 | Partida de 1-2 minutos, "una más" | Encaja en ratos cortos | 5-12 | Bajo | Neutro: combinado con rachas se vuelve compulsivo | Sí |
| 26 | Sesión que se agota sola ("por hoy ya está") | Cierre natural, calma | 4-12 | Bajo | No si es límite amable; sí si obliga a volver mañana | Sí |
| 27 | Rasgos combinables / criaturas generadas | Variedad, "la mía es única" | 5-10 | Bajo-medio | No | Sí |
| 28 | Mundo persistente que crece con tus acciones | Pertenencia, orgullo | 5-12 | Medio | No | Sí (estado pequeño) |
| 29 | Idle / números que suben mientras no estás | Progreso sin esfuerzo | 7-12 | Bajo | Sí: diseñado para volver por compulsión | Técnicamente sí; no recomendable |
| 30 | Recompensa diaria, rachas, azar tipo botín, eventos temporales | Anticipación, miedo a perderse algo | — | Bajo | Sí, por definición | Prohibido por las reglas del proyecto |
| 31 | Multijugador en línea, comercio, rankings | Estatus, amistad | 8-12 | Alto | Presión social inherente | No (sin servidor) |

## 4. Viabilidad con Canvas 2D, sin servidor y con localStorage

**Viables sin reservas:** 2, 3, 4, 5, 6, 7, 8, 9, 11, 14, 15, 16, 17, 18, 19, 24, 25, 26, 27. Son lógica de un jugador con estado pequeño (listas de identificadores, niveles superados).

**Viables con límites:**
- 1 y 21 (juguete y roleplay): el motor es fácil; lo caro es dibujar y dar reacción a decenas de objetos. Hacer escenas pequeñas y densas (10-15 objetos que reaccionan todos) en vez de mundos.
- 5 (física): sin dependencias hay que escribir una física propia simplificada (gravedad, colisiones de círculos y cajas, palancas). Suficiente y además más "honesta" de explicar; no intentar simulación rígida general.
- 12 y 13 (avatar, compañero): viables; mantener pocas opciones y nunca castigar la ausencia.
- 20 (editor): guardar creaciones como JSON pequeño en localStorage es viable; compartir entre dispositivos solo podría hacerse con un código o URL que el adulto copie, y eso roza la regla de no enlaces externos: mejor dejarlo en "retos guardados en este iPad".
- 22 (cooperativo local): viable con multitáctil en iPad; hay que diseñar zonas de pantalla separadas.
- 23 (fantasma): viable técnicamente (grabar posiciones por fotograma); reservar para el nivel Científico por la regla de no cronómetros.
- 28 (mundo persistente): viable si el estado es compacto. Riesgo técnico: Safari puede borrar el almacenamiento de sitios que no se visitan durante un tiempo [CG, conviene comprobarlo en un iPad real y en `docs/decisions.md`]; no prometer al niño que nada se pierde.

**No viables o descartados:** 31 (cualquier cosa en línea), compartir contenido entre usuarios, mundos 3D abiertos tipo bloques, diccionarios gigantes tipo "escribe cualquier palabra", catálogos de cientos de objetos ilustrados, y 29-30 por principio.

## 5. Top 10 de patrones recomendados para Mundo Explorador

Criterios: encaja con el bucle pregunta, predicción, experimento, observación, descubrimiento, nuevo reto; funciona a los 5 años y escala hasta los 10; no necesita manipulación; coste asumible por una persona.

1. **Construir y luego probar (2).** Es el bucle del proyecto hecho mecánica: el niño monta algo (rampa, puente, cohete, circuito), predice y pulsa "probar". Es el núcleo común de los juegos de física de lanzar, de Kerbal y de los de construcción. Debería ser la plantilla por defecto de cada juego nuevo.
2. **Reintento instantáneo con fallo gracioso (3 + 5).** El fallo debe costar menos de un segundo y hacer reír (el puente se comba, el cohete da vueltas). Convierte "el error es una pista" en algo que el niño siente, no que se le dice.
3. **Una idea por nivel con giro (4).** Cada reto: mostrar la idea en lugar seguro, desarrollarla, darle un giro que rompe la expectativa (ahí nace el descubrimiento) y cerrar. Sustituye al texto explicativo, clave con un niño que aún no lee.
4. **Modo juguete sin fallo en cada juego (1).** Antes o además de los retos, un espacio libre donde todo reacciona. A los 5 años es lo que más se juega según el género dominante en esa edad, y es donde surgen las preguntas propias.
5. **Álbum de descubrimientos finito y sin azar (7 + 14).** Siluetas de lo que falta por descubrir ("¿qué pasará si...?"), cada una ligada a un experimento concreto, nunca a suerte ni a tiempo. Ya encaja con el uso previsto de localStorage para descubrimientos.
6. **Objetivos opcionales como objetos, no como nota (8 + 11).** En vez de puntuar, colocar 2-3 retos extra visibles dentro de la escena ("¿puedes hacerlo con solo dos piezas?") y algún secreto. Sirve a la vez a los tres niveles Explorador / Inventor / Científico sin menús de dificultad.
7. **Causa-efecto en cadena (6).** Montajes tipo reacción en cadena: muy visuales, enseñan sistemas y se prestan a la misión en el mundo real (construirlo con juguetes).
8. **Programación por pasos con pictogramas (16).** Secuencia de flechas o bloques, botón de ejecutar, error visible en el paso exacto. Funciona desde los 5 y crece hasta bucles y condiciones a los 9-10.
9. **Enseñar al personaje y compañero que reacciona (15 + 13 en versión limpia).** El niño "explica" o demuestra al personaje lo descubierto y este reacciona; el compañero celebra y recuerda, pero nunca se pone triste ni empeora si el niño no vuelve.
10. **Retos propios y juego a dos en el mismo iPad (20 + 22).** El niño prepara un montaje y reta al adulto o hermano a resolverlo; guardado solo local. Da autoría, alarga la vida de cada juego sin más contenido y fomenta la conversación con el adulto, que es donde se consolida el "ahora entiendo".

Mención aparte: **sesión que se agota sola (26)** como principio transversal ("por hoy ya descubriste tres cosas; ¿probamos en la vida real?"), coherente con no maximizar el tiempo de pantalla.

Patrones a evitar expresamente aunque "enganchen": rachas y premios diarios, azar con rarezas, números que suben solos, mascota que sufre, cronómetros como presión, ejercicios disfrazados de combate.

## 6. Dudas abiertas

- No hay datos públicos fiables por título para 5-7 años; lo observado en sesiones reales con el niño vale más que cualquier informe.
- Todas las cifras son [VB] de segunda mano. Para citarlas fuera hay que abrir los originales (Ofcom, Qustodio, Common Sense, carta a accionistas de Roblox); requiere permitir esos dominios en la red de la sesión.
- El dato de España de Qustodio (Clash Royale, Brawl Stars, Among Us) viene de prensa y habla de adolescentes; no confirmado.
- La atribución exacta de las palabras de Hayashida sobre el kishōtenketsu no se pudo comprobar en la entrevista original.
- ¿Cuánta física propia hace falta? Decidir un mini motor común en `core.js` frente a física ad hoc por juego (decisión de arquitectura, anotar en `docs/decisions.md`).
- Persistencia en Safari de iPad: comprobar cuándo se borra localStorage antes de apoyarse en álbum o mundo persistente.
- Los fantasmas y mejores marcas chocan con "sin cronómetros": ¿se admiten en el nivel Científico (9-10 años) como reto opcional?
- El editor de retos: ¿basta con guardarlos en el dispositivo o el adulto querrá pasarlos a otro iPad?

## 7. Fuentes vistas en resultados de búsqueda (no abiertas directamente)

- Common Sense Media, censo 0-8 de 2025: https://www.commonsensemedia.org/2025census · cobertura: https://kidscreen.com/?p=220203
- Common Sense Media, censo de preadolescentes y adolescentes 2026: https://commonsensemedia.org/2026census
- Ofcom, tendencias del informe infantil: https://www.ofcom.org.uk/media-use-and-attitudes/media-habits-children/top-trends-from-our-latest-look-at-uk-childrens-online-lives
- Ofcom, Growing up Gaming (oct. 2026): https://www.ofcom.org.uk/online-safety/protecting-children/growing-up-gaming-research-insights
- Ofcom, informe 2025: https://www.ofcom.org.uk/media-use-and-attitudes/media-habits-children/children-and-parents-media-use-and-attitudes-report-2025
- Qustodio, informe anual 2025: https://www.qustodio.com/en/research/annual-report-2025/ · en español: https://www.qustodio.com/es/research/annual-report-2025/
- El Debate (datos de España de Qustodio): https://www.eldebate.com/familia/20260127/familias-hartan-tiktok-cinco-cada-diez-piden-no-puedan-usar-redes-hasta-16-anos_378370.html
- Roblox, carta a accionistas T3 2025: https://s27.q4cdn.com/984876518/files/doc_financials/2025/q3/Q3-2025-Shareholder-Letter.pdf
- GamesBeat, usuarios diarios de Roblox T3 2025: https://gamesbeat.com/roblox-had-151m-daily-active-users-in-q3-2025/
- Statista, usuarios diarios de Roblox: https://www.statista.com/statistics/1190309/daily-active-users-worldwide-roblox
- Exploding Topics, estadísticas de Roblox: https://explodingtopics.com/blog/roblox-stats
- Roblox, resumen de búsquedas 2025: https://about.roblox.com/newsroom/2025/12/roblox-replay-decoded-search-style
- Newzoo vía GameDev Reports: https://gamedevreports.substack.com/p/newzoo-roblox-as-a-platform-in-2025
- Roy Morgan (Australia, dic. 2025): https://www.roymorgan.com/findings/10136-yas-roblox-for-young-australians-survey-december-2025
- YPulse, preadolescentes y juego (2026): https://www.ypulse.com/report/2026/06/30/tweens-gaming/
- Minecraft, cifras recopiladas: https://www.windowscentral.com/gaming/minecraft/minecraft-end-of-year-stats-2025 · https://hosthavoc.com/blog/minecraft-statistics
- Toca Boca, jugadores mensuales: https://issuu.com/bmsrl/docs/lm_oct_2025/62 · https://www.vidcon.com/anaheim/sponsors/toca-boca/
- Diseño de niveles en cuatro pasos: https://www.engadget.com/2015/03/17/super-mario-3d-world-design/ · https://kotaku.com/what-made-super-mario-3d-world-so-great-1691916400 · https://en.wikipedia.org/wiki/Koichi_Hayashida
