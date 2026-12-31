# Técnicas 3D en uso (Mundo Explorador)

Base reutilizable: `site/shared/tres.js` (escena, sombras, mapeo tonal, texturas por código, calidad que baja sola, proyección y toques).
Se elige cada técnica por lo que aporta a esa escena. Regla: el movimiento y la imagen no pueden contradecir la regla del juego.

## La máquina loca (`games/maquina/vista3d.js`, 2026-12-30)
| Técnica de la guía | Uso | Cómo se comprobó |
|---|---|---|
| 1 Geometría detallada | extrusiones con bisel, resorte en hélice, aros, imán, tijera, camión | capturas en Chromium |
| 5 Ruido procedural | veta de madera (`tex('wood')`, nueva en tres.js), grano de la goma | capturas |
| 6 Sombras suaves | una luz de sol con sombra PCF sobre el tablero | capturas; se apaga en calidad baja |
| 7 Partículas | polvo al golpear, papelitos al ganar | se apagan o reducen en calidad baja |
| 9 Reflejos | mapa de entorno pintado (fijo, no reflejos en tiempo real) en pelotas, globo y metal | capturas |
| 12 Mapeo tonal | ACES | capturas |

Descartadas aquí: rigging y tela (no hay personajes ni telas), ondas de Gerstner (no hay agua), translucidez (nada que la pida),
niebla (el tablero es plano), resplandor (pide postproceso y cuesta cuadros en el iPad). El movimiento no usa motor de física:
`motion()` recalcula cómo se ve cada paso de `simulate()`.

Encuadre: `tres.create(host, { ratio: true, frame })` deja el plano z=0 igual a la vista de 1000×600; así los toques y las pruebas sirven para las dos vistas.

### Antes y después (mismo nivel, misma máquina de pruebas)
Chromium sin tarjeta gráfica (render por software), 1024×768 a densidad 2, calidad fija al máximo. **No equivale al iPad.**

| | Plana (antes) | 3D |
|---|---|---|
| Cuadro (mediana / p95) | 16,7 / 16,8 ms | 317 / 400 ms |
| Llamadas de dibujo por cuadro | 0 (canvas 2D) | 69 |
| Memoria JS | 10 MB | 13 MB |
| Archivos propios que se cargan | 49 KB | 818 KB (Three.js, ya incluido por fútbol y valle) |
| Movimiento | lineal, una casilla cada 0,2 s | acelera, gira, rebota; salto máximo 0,19 casillas entre cuadros en 848 máquinas |

El tiempo por cuadro de la 3D aquí lo domina el dibujo por software; falta medirlo en un iPad real.

## La ruta de los carritos (2026-12-31)
Mismo cuadro (pueblo, carro con llamas, un remolque, dos montones), con `window.WE_PLANO` (sin capas) y sin él. Medido en Chromium con dibujo por software, **no en iPad**.

| | Sin capas | Con capas |
|---|---|---|
| Tiempo por cuadro | 62 ms | 215 ms |
| Llamadas de dibujo | 244 | 436 |
| Triángulos | 45 574 | 56 890 |
| Texturas | 1 | 10 |

**Usadas, y para qué:** cielo con nubes por ruido (da hora y lugar a cada parada); reflejos tomados de ese mismo cielo (la pintura del carro se lee brillante contra el suelo mate); carrocería con bisel y barniz; texturas por código en suelo, madera y roca; sombras suaves (asientan carro y cajas); niebla de distancia (separa el fondo de la zona de juego); polvo al arrancar y al caer una caja (marca el momento del cambio); tela del banderín y agua del puerto que ondulan; mapeo tonal.
**Descartadas:** bloom (nada emite luz que importe), translucidez, volumétricos, esqueletos y reflejos dinámicos: no explican ninguna regla y cuestan en iPad.
**Para aligerar:** la calidad baja sola (`tres.js`); el agua deja de ondular en calidad baja; sin WebGL hay vista de botones con las mismas reglas.
**Pendiente:** las llamadas de dibujo son altas (cada caja es una malla); si en iPad va lento, usar instancias.
