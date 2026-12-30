# Ficha: «La ruta de los carritos» (RPG de las cuatro operaciones) · diseño, sin construir

**Pregunta:** ¿qué pasa con las cosas cuando las junto, las quito, las repito o las reparto?
**Lazo:** un vecino pide algo → el niño predice → lo hace con objetos (cargar, pagar, repetir, repartir) → ve y oye el conteo → monedas → mejora en el taller que cambia cómo se juega → siguiente pedido.
**Regla:** la operación es la mecánica. No hay examen: el número sale de contar lo que se ve, y después se nombra (3 + 4 = 7).

| Nivel del viaje | Idea | Lugar | Mecánica |
|---|---|---|---|
| 1 | Sumar = juntar | El pueblo | completar un pedido cargando cajas de dos montones |
| 2 | Restar = quitar | El desierto | pagar peajes y gastar combustible; cuánto queda |
| 3 | Multiplicar = repetir grupos | El puerto | varios remolques con la misma cantidad |
| 4 | Dividir = repartir igual | La montaña | repartir de a uno; al final, mezcla de las cuatro |

- Explorador: hasta 10, objetos siempre visibles. Inventor: hasta 20, hay que predecir antes. Científico: hasta 50, restos en la división.
- Cada nivel: 10 pedidos de 3 tipos distintos para llegar a 5 minutos sin esperas; el avance se guarda pedido a pedido. La duración real solo se sabrá mirando jugar al niño; aquí se estima contando acciones.
- Tienda: solo monedas ganadas. Caja más grande (menos viajes), ruedas (terreno), pintura. Sin azar ni dinero real.
- Error: se ve qué sobra o falta, se cuenta junto y se corrige sin reiniciar.
- Carro: el del garaje (`WE.garage.get(WE.garage.sel())`: forma, color, calcomanías) en 3D, modelos inventados.
- Imagen: primero un cuadro (un carro en un camino, con cielo) comparado con la versión sin capas. Capas a probar: carrocería con bisel y reflejo, textura de asfalto y tierra por ruido, sombras suaves, polvo de ruedas, niebla de distancia, mapeo tonal. Bloom solo si un premio lo pide. Cada efecto con versión ligera.
- Referencias del Atlas: se usa el método ya anotado (fijar cámara y composición, cambiar una capa por vez, separar brillo de mate). No se ha consultado el repositorio del Atlas.
- Pruebas: recorrido automático de los cuatro niveles, cuadros del mundo, y medidas como en `tecnicas-3d.md`.
