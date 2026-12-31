# Pedidos del adulto en cola (recibidos 2026-12-30)

Orden: 1) publicar las etapas en curso · 2) La máquina loca en 3D · 3) etapas que falten · 4) RPG de carritos.
Todo en el mismo Mundo Explorador, visible en el menú. Alcance: solo Mundo Explorador (no la biblioteca del Atlas ni reels).

## RPG de carritos (sumar, restar, multiplicar, dividir)
Palabras del adulto: «hazme un juego que le ayude a entender cómo sumar, multiplicar, restar y dividir. Rpg, con carritos, que cuando avance pueda elegir más y comprar más. Este si te pido que lo hagas como un súper juego, toma las buenas referencias del atlas para construir gráficos con capas 3D, texturas, cielos realistas y otros skills que tenemos. Sino busca los skills para crear uno así de bueno. Incluso los carros del garage se puedan usar y cambien a autos más realistas en ese juego. Comienza con 4 niveles que al menos duren 5 minutos la resolución de cada uno.»

Ideas propuestas (se pueden mejorar):
- La operación es la mecánica, no un examen: sumar = juntar carga; restar = gastar combustible o monedas; multiplicar = varios carros con la misma cantidad; dividir = repartir por igual. Primero objetos, después números.
- Una idea principal por nivel y mezcla al final del cuarto. 5 minutos con misiones y decisiones distintas, sin esperas; medirlo a ritmo de niño; guardar el avance dentro del nivel.
- Tienda solo con monedas ganadas jugando; las compras cambian cómo se juega. Al fallar, pista y corregir sin reiniciar.
- El carro del garaje (WE.garage) con su color y calcomanías, en 3D; modelos inventados. Calidad que baja sola.
- Primero un cuadro del mundo con un carro en 3D, comparado y corregido; después los niveles.
- Skills: instalar solo si agregan una capacidad que no hay; revisar licencia y contenido; nada con costo sin su sí.
- Atlas: repo L-M-admin, docs/research/laboratorio-mercadeo/atlas/ (dato de otra sesión, sin verificar). Método: fijar cámara y composición, cambiar una capa a la vez comparando el mismo cuadro, separar brillo de mate, reflejos del mismo mundo.

## Guía de 12 técnicas 3D
Palabras del adulto (dirigidas al Atlas; aquí se usan como guía visual): «Quiero elevar la calidad de las animaciones 3D […] 1. Mallas esculpidas y geometrías detalladas. 2. Rigging. 3. Simulación de tela. 4. Ondas de Gerstner. 5. Ruido procedural. 6. Sombras suaves. 7. Partículas. 8. Dispersión de luz y translucidez. 9. Reflejos dinámicos. 10. Niebla e iluminación volumétrica. 11. Bloom. 12. Mapeo tonal y color. No quiero que simplemente agreguemos estas palabras a los prompts […] desarrollen, documenten y validen cada técnica como un recurso reutilizable […] Debemos elegirlas por su aporte narrativo y visual, no aplicarlas todas por defecto. Quiero comparar una misma escena antes y después, midiendo calidad, tiempo de render y recursos consumidos.»
Referencia: un reel de Instagram (no se ha visto). Lugar natural para las técnicas: `site/shared/tres.js`. Medidas: cuadros por segundo, tiempo por cuadro, memoria, carga y peso (en Chromium; no equivale al iPad).

## La máquina loca en 3D
Palabras del adulto: «La máquina hay que mejorarla, hacerla 3D y demás. Todas las buenas prácticas y también el movimiento mucho más fluido y real».
- `simulate()` sigue decidiendo el resultado (Predecir, Arreglar, Rebobinar, soluciones y pruebas dependen de eso). Encima, movimiento continuo: caída que acelera, giro según distancia, rampa que da velocidad, rebote leve, resorte, arco del salto, globo con balanceo, hilo que cae, camión que cabecea; al rebobinar, el mismo camino. Nunca contradecir la regla. Sonidos al contacto.
- 3D de taller (madera, metal, goma, tela), cámara casi de frente y estable, huecos fáciles de tocar.
- Se conservan los 20 retos, el estadio, las paradas del Camino, el avance y la versión plana sin WebGL. Comparar antes y después (imagen y fluidez).

## Al entregar
Versión publicada, qué se probó, medidas, técnicas usadas y descartadas, duración de cada nivel del RPG y cómo se midió, y qué falta ver en un iPad real.

## Pedido E · «Taller de reacciones» en La máquina loca (enviado 2026-12-30T23:04:22Z, desde otro chat con el permiso del adulto) · EN ESPERA DE FABLE
«Pedido nuevo para La máquina loca, para hacer con Fable: las 12 etapas del "Taller de reacciones" y su biblioteca de elementos. El diseño completo está en este documento: https://claude.ai/artifact/7LJvzfD5KexoPzc7AVZt34 (si no puedes abrirlo, dilo aquí y no inventes las etapas). Si al leer esto estás en otro modelo, guarda el pedido en docs/pedidos.md y no construyas estas etapas hasta que se cambie a Fable.»
Orden sugerido: terminar antes La ruta de los carritos. Diseño transcrito y sugerencias: `docs/taller-de-reacciones.md`. Se publica en el mismo Mundo Explorador; al cerrar cada tanda, dejar escrito qué se publicó, qué se probó y qué no.
Recibido con la sesión en otro modelo: guardado, sin construir. Después el adulto cambió la sesión a Fable (comprobado con get_session) y se empezó por la tanda 1; estado en `docs/taller-de-reacciones.md`.
