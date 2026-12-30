// Prueba de partida real: juega un recorrido completo de cada juego con toques y comprueba el resultado.
// node tests/play.mjs
import { createRequire } from 'node:module';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const srv = await serve(8124), base = 'http://127.0.0.1:8124/';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const fails = []; await page.addInitScript(() => { Object.defineProperty(window, "WE_NO3D", { get: () => location.hash === "#maquina" }); });   // la máquina en 3D se prueba en maquina3d.mjs
let audioHits = 0; page.on('response', r => { if (/\/audio\/[a-z-]+\.mp3$/.test(r.url())) { if (r.ok()) audioHits++; else fails.push('audio no cargó: ' + r.url()); } });
page.on('pageerror', e => fails.push('error JS: ' + e.message));
const bubble = () => page.locator('#bubble-t').textContent();
const cards = [];
const closeCards = async () => { const b = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await b.count() && n++ < 8) { cards.push(await page.locator('#card-h').textContent()); await b.tap(); await page.waitForTimeout(200); } };
const open = async (id, level) => { await page.goto(base + '#' + id); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(level).tap(); await page.waitForSelector('#stage canvas'); };
// toque en coordenadas lógicas del mundo 1000×600
const world = async (x, y) => { const b = await page.locator('#stage canvas[role=img]').boundingBox(); await page.touchscreen.tap(b.x + b.width * x / 1000, b.y + b.height * y / 600); };
const expect = (c, m) => { if (!c) fails.push(m); };

// Rampas (Explorador): altura media en pista → bandera 6; luego baja → 3 ⇒ descubrimiento "altura"
// Historia: el capítulo 1 se abre desde la pantalla de historia y lleva a rampas; al descubrir "altura" aparece la tarjeta de Chispa
await page.goto(base + '#historia'); await page.waitForSelector('#b-story-go');
expect(/cuaderno rodó/.test(await page.locator('#story-t').textContent()), 'historia: debía empezar en mitad de la acción');
expect(await page.locator('.chap.miss').count() === 7, 'historia: los capítulos futuros debían verse como siluetas');
await page.locator('#b-story-go').tap(); await page.waitForSelector('#stage canvas');
await world(290 + 6 * 65, 500); await page.getByRole('button', { name: /Soltar/ }).tap(); await page.waitForTimeout(3500);
expect(/Justo/.test(await bubble()), 'rampas: altura 2 en pista debía llegar a la bandera 6 → ' + await bubble());
await page.getByRole('button', { name: /Baja/ }).tap(); await world(290 + 5 * 65, 500);
await page.getByRole('button', { name: /Soltar/ }).tap(); await page.waitForTimeout(3500);
expect(/bandera 3/.test(await bubble()), 'rampas: altura 1 debía llegar a la 3 → ' + await bubble());
await page.waitForTimeout(800); await closeCards();
expect(cards.includes('Más alto, más lejos'), 'rampas: faltó el descubrimiento de altura');
expect(cards.includes('El cuaderno que rodó'), 'historia: faltó la tarjeta de cierre del capítulo 1');

// Puentes (Explorador): sin pilar se cae; con pilar central cruza
await open('puentes', 0);
for (let i = 0; i < 5; i++) await world(220 + (i + 0.5) * 112, 309);
await page.getByRole('button', { name: /Cruzar/ }).tap(); await page.getByRole('button', { name: 'Sí' }).tap(); await page.waitForTimeout(5200);
expect(/lejos de un apoyo/.test(await bubble()), 'puentes: sin pilares debía caerse → ' + await bubble());
await closeCards();
await world(220 + 2.5 * 112, 440);
await page.getByRole('button', { name: /Cruzar/ }).tap(); await page.getByRole('button', { name: 'Sí' }).tap(); await page.waitForTimeout(5500);
expect(/aguantó/.test(await bubble()), 'puentes: con pilar central debía cruzar → ' + await bubble());
await page.waitForTimeout(1500); await closeCards();
expect(cards.includes('Los pilares sostienen'), 'puentes: faltó el descubrimiento de apoyo');

// Puentes (Científico): pilares en 2 y 6 + triángulo central
await open('puentes', 2); const SW = 560 / 9;
for (let i = 0; i < 9; i++) await world(220 + (i + 0.5) * SW, 309);
await world(220 + 2.5 * SW, 440); await world(220 + 6.5 * SW, 440); await world(220 + 4.5 * SW, 220);
await page.getByRole('button', { name: /Cruzar/ }).tap(); await page.getByRole('button', { name: 'Sí' }).tap(); await page.waitForTimeout(5500);
expect(/aguantó/.test(await bubble()), 'puentes científico: la solución con triángulo debía cruzar → ' + await bubble());
await page.waitForTimeout(1500); await closeCards();
expect(cards.includes('El poder del triángulo'), 'puentes: faltó el descubrimiento del triángulo');

// Agua (Explorador): mucho sol → nube → lluvia; viento a la montaña → río → mar
await open('agua', 0);
await page.getByRole('button', { name: /Sube al cielo/ }).tap(); await page.getByRole('button', { name: /Mucho/ }).tap();
await page.getByRole('button', { name: /Viento/ }).tap();
for (let i = 0; i < 30 && !cards.includes('El agua vuelve al mar'); i++) { await page.waitForTimeout(1000); await closeCards(); }
for (const t of ['El agua sube', 'Así nace una nube', '¡Llueve!', 'El agua vuelve al mar']) expect(cards.includes(t), 'agua: faltó "' + t + '"');

// Arena · Montaña: lluvia + hielo → se rompe, viaja, se desgasta
await open('arena', 0);
await page.getByRole('button', { name: /Se rompe/ }).tap(); await page.getByRole('button', { name: /Lluvia/ }).tap(); await page.getByRole('button', { name: /Hielo/ }).tap();
for (let i = 0; i < 25 && !cards.includes('Cada vez más pequeños'); i++) { await page.waitForTimeout(1000); await closeCards(); }
for (const t of ['Las rocas se rompen', 'El río se los lleva', 'Cada vez más pequeños']) expect(cards.includes(t), 'arena/montaña: faltó "' + t + '"');
// Arena · Viaje: lenta → sedimento; media → lo pequeño viaja; fuerte → mueve piedras grandes
await open('arena', 1);
await page.getByRole('button', { name: /granito/ }).tap();
for (let i = 0; i < 20 && !cards.includes('Se quedan en el camino'); i++) { await page.waitForTimeout(1000); await closeCards(); }
await page.getByRole('button', { name: /Media/ }).tap();
for (let i = 0; i < 20 && !cards.includes('Lo pequeño viaja más'); i++) { await page.waitForTimeout(1000); await closeCards(); }
await page.getByRole('button', { name: /Fuerte/ }).tap();
for (let i = 0; i < 20 && !cards.includes('Corriente fuerte'); i++) { await page.waitForTimeout(1000); await closeCards(); }
for (const t of ['Se quedan en el camino', 'Lo pequeño viaja más', 'Corriente fuerte']) expect(cards.includes(t), 'arena/viaje: faltó "' + t + '"');
// Arena · Lupa: botones (alternativa a arrastrar) y arrastre real
await open('arena', 2);
await page.getByRole('button', { name: /No, diferente/ }).tap();
for (const n of [/Roca/, /Volcán/]) { await page.locator('#controls').getByRole('button', { name: n }).tap(); await page.waitForTimeout(2600); await closeCards(); }
{ const b = await page.locator('#stage canvas[role=img]').boundingBox(), P = (x, y) => [b.x + b.width * x / 1000, b.y + b.height * y / 600];
  await page.mouse.move(...P(500, 420)); await page.mouse.down(); await page.mouse.move(...P(700, 430), { steps: 5 }); await page.mouse.move(...P(820, 430), { steps: 5 }); await page.mouse.up(); }
await page.waitForTimeout(2600); await closeCards();
for (const t of ['Arena de roca', 'Arena de volcán', 'Arena de conchas y coral']) expect(cards.includes(t), 'arena/lupa: faltó "' + t + '"');
// Arena · Tu playa: dos orígenes + lluvia → mezcla; Terminar → 3 resúmenes + pregunta familiar
await open('arena', 3);
await page.getByRole('button', { name: /Arrecife/ }).tap(); await page.getByRole('button', { name: /Lluvia/ }).tap(); await page.getByRole('button', { name: /Viento/ }).tap();
for (let i = 0; i < 25 && !cards.includes('Tu playa es una mezcla'); i++) { await page.waitForTimeout(1000); await closeCards(); }
expect(cards.includes('Tu playa es una mezcla'), 'arena/playa: faltó la mezcla');
await page.getByRole('button', { name: /Terminar/ }).tap(); await page.waitForTimeout(300); await closeCards();
for (const t of ['Los pedazos viajan', 'Cada arena es distinta', 'Para conversar en familia']) expect(cards.includes(t), 'arena/final: faltó "' + t + '"');

// Gravedad · Caer: pesada vs pelota (juntas) → pluma (el aire frena) → Luna (juntas)
await open('gravedad', 0);
const soltar = async () => { await page.getByRole('button', { name: /Soltar/ }).tap(); await page.getByRole('button', { name: 'Juntas' }).tap(); };
await soltar(); await page.waitForTimeout(3200); expect(/mismo tiempo/.test(await bubble()), 'gravedad: pesada y pelota debían llegar juntas → ' + await bubble()); await closeCards();
await page.getByRole('group', { name: 'Derecha' }).getByRole('button', { name: /Pluma/ }).tap(); await soltar(); await page.waitForTimeout(7500);
expect(/bola pesada/.test(await bubble()), 'gravedad: la bola debía ganar a la pluma con aire → ' + await bubble()); await closeCards();
await page.locator('#controls').getByRole('button', { name: /Luna/ }).tap(); await soltar(); await page.waitForTimeout(5500);
expect(/mismo tiempo/.test(await bubble()), 'gravedad: en la Luna debían llegar juntas → ' + await bubble()); await closeCards();
for (const t of ['Todo cae hacia abajo', 'Pesado y liviano caen juntos', 'El aire frena la pluma', 'En la Luna caen juntas']) expect(cards.includes(t), 'gravedad/caer: faltó "' + t + '"');
// Gravedad · Saltar: Tierra, Luna, Júpiter
await open('gravedad', 1); await page.getByRole('button', { name: /En la Luna/ }).tap();
for (const [w, ms] of [[/Tierra/, 1800], [/Luna/, 6500], [/Júpiter/, 1800]]) { await page.getByRole('group', { name: 'Mundo' }).getByRole('button', { name: w }).tap(); await page.locator('#controls').getByRole('button', { name: /Saltar/ }).tap(); await page.waitForTimeout(ms); await closeCards(); }
for (const t of ['En la Luna pesas menos', 'Planeta gigante, mucha gravedad']) expect(cards.includes(t), 'gravedad/saltar: faltó "' + t + '"');
// Gravedad · Flotar: apagar, empujar, encender
await open('gravedad', 2);
await page.locator('#controls').getByRole('button', { name: /Gravedad/ }).tap(); await world(180, 480); await world(340, 480); await page.waitForTimeout(3500); await closeCards();
await page.locator('#controls').getByRole('button', { name: /Gravedad/ }).tap(); await page.waitForTimeout(1500); await closeCards();
for (const t of ['Sin gravedad, nada cae', 'Sigue y sigue derecho', 'La gravedad nunca descansa']) expect(cards.includes(t), 'gravedad/flotar: faltó "' + t + '"');
// Gravedad · Órbita: suave y medio caen; fuerte orbita; fortísimo escapa
await open('gravedad', 3); await page.getByRole('button', { name: /Da la vuelta/ }).tap();
for (const [f, ms] of [[/Suave/, 2500], [/Medio/, 3500], [/Fuerte/, 6500], [/Fortísimo/, 6000]]) { await page.locator('#controls').getByRole('button', { name: f }).tap(); await page.locator('#controls').getByRole('button', { name: /Lanzar/ }).tap(); await page.waitForTimeout(ms); await closeCards(); }
for (const t of ['Más fuerza, más lejos', '¡Está en órbita!', 'Demasiado rápido']) expect(cards.includes(t), 'gravedad/órbita: faltó "' + t + '"');

// Emociones: cara de alegría con botones; elegir dos emociones en una historia; tres respiraciones
await open('emociones', 0);
for (let i = 0; i < 3; i++) await page.locator('#controls').getByRole('button', { name: /Ojos/ }).tap();
await page.locator('#controls').getByRole('button', { name: /Boca/ }).tap(); await page.waitForTimeout(500);
expect(/Parece alegría/.test(await bubble()), 'emociones: ojos felices + sonrisa debía leerse como alegría → ' + await bubble()); await closeCards();
expect(cards.includes('La cara habla'), 'emociones: faltó "La cara habla"');
await open('emociones', 1);
await page.locator('#controls').getByRole('button', { name: /Tristeza/ }).tap(); await page.waitForTimeout(300);
expect(/Muchos se sentirían así/.test(await bubble()), 'emociones: tristeza por el helado es habitual → ' + await bubble());
await page.locator('#controls').getByRole('button', { name: /Alegría/ }).tap(); await page.waitForTimeout(300);
expect(/No todos sentimos lo mismo/.test(await bubble()), 'emociones: ninguna respuesta se marca como mala → ' + await bubble()); await closeCards();
expect(cards.includes('Dos emociones a la vez'), 'emociones: faltó "Dos emociones a la vez"');
await open('emociones', 2);
{ const b = await page.locator('#stage canvas[role=img]').boundingBox(), x = b.x + b.width * .7, y = b.y + b.height * .5;
  for (let i = 0; i < 3; i++) { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(3300); await page.mouse.up(); await page.waitForTimeout(4400); } }
await closeCards(); expect(cards.includes('Respirar para calmarse'), 'emociones: tres respiraciones debían calmar a Pipo');
await page.getByRole('button', { name: /abrazo/ }).tap(); await page.waitForTimeout(300);
expect(/Buena idea/.test(await bubble()), 'emociones: cualquier opción final es válida → ' + await bubble());

// Robot: chocar con el borde (depurar), luego programa correcto; en Científico, una sola flecha repetida ×5
await open('robot', 0);
const arrow = n => page.locator('#controls').getByRole('button', { name: n });
const probar = () => page.locator('#controls').getByRole('button', { name: /Probar/ }).tap();
await arrow('Izquierda').tap(); await probar(); await page.waitForTimeout(600);
expect(/chocó/.test(await bubble()), 'robot: salir del tablero debía chocar → ' + await bubble()); await closeCards(); await page.waitForTimeout(1800);
await page.locator('#controls').getByRole('button', { name: /Borrar/ }).tap();
for (let i = 0; i < 3; i++) await arrow('Derecha').tap();
await probar(); await page.waitForTimeout(2200); await closeCards();
expect(cards.includes('Cazar el error') && cards.includes('Paso a paso'), 'robot: faltaron descubrimientos de error y orden');
await open('robot', 2);
for (let i = 0; i < 5; i++) await arrow('Derecha').tap();
await probar(); await page.waitForTimeout(2800); await closeCards();
expect(cards.includes('Repetir ahorra pasos'), 'robot: →×5 debía resolver el mapa y descubrir el bucle');

// Saltarín: arrancar, saltar varias veces (con voltereta) y llegar a la meta sin poder perder
await open('saltarin', 0);
await world(500, 300);
{ /* primero se deja chocar con una roca (perder la pista y volver a empezar); luego un piloto que salta antes de cada roca y da volteretas cuando no hay ninguna cerca */
  const O = async () => { const [d, ph, air] = (await page.locator('#stage').getAttribute('data-o')).split(','); return { d: +d, ph, air: +air }; };
  for (let i = 0; i < 400 && !/Chocaste con la roca/.test(await bubble()); i++) await page.waitForTimeout(100);
  expect(/Chocaste con la roca/.test(await bubble()), 'saltarin: chocar con una roca debía perder la pista → ' + await bubble()); await page.waitForTimeout(2600); await world(500, 300);
  let flips = 0;
  for (let i = 0; i < 1500 && !/meta/.test(await bubble()); i++) { const o = await O(); if (o.ph === 'ready') await world(500, 300); else if (o.ph === 'run' && !o.air && o.d > 40 && o.d < 150) await world(500, 300); else if (o.ph === 'run' && !o.air && o.d > 700 && flips < 3) { flips++; await world(500, 300); await page.waitForTimeout(220); await world(500, 300); } await page.waitForTimeout(40); } }
await page.waitForTimeout(2500); expect(/meta/.test(await bubble()), 'saltarin: debía llegar a la meta → ' + await bubble()); await closeCards();
expect(cards.includes('¡A la meta!') && cards.includes('¡Voltereta!'), 'saltarin: faltaron descubrimientos de meta y voltereta');
await page.locator('#controls').getByRole('button', { name: /Otra/ }).tap();

// Nave: subir y bajar con toques largos hasta llegar al planeta; no se puede perder
await open('nave', 1);
{ const b = await page.locator('#stage canvas[role=img]').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  /* primero se deja caer: tocar el suelo es perder el viaje y volver a empezar; luego un piloto que sube cuando baja de la mitad */
  await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(200); await page.mouse.up();
  for (let i = 0; i < 40 && !/se cayó/.test(await bubble()); i++) await page.waitForTimeout(200);
  expect(/se cayó/.test(await bubble()), 'nave: tocar el suelo debía perder el viaje → ' + await bubble()); await page.waitForTimeout(2600);
  let held = false; for (let i = 0; i < 700 && !/planeta/.test(await bubble()); i++) { const yy = +(await page.locator('#stage').getAttribute('data-y')).split(',')[0]; if (yy > 300 && !held) { await page.mouse.down(); held = true; } else if (yy < 260 && held) { await page.mouse.up(); held = false; } await page.waitForTimeout(50); }
  if (held) await page.mouse.up(); }
await page.waitForTimeout(1500); expect(/planeta/.test(await bubble()), 'nave: debía llegar al planeta → ' + await bubble()); await closeCards();
expect(cards.includes('¡Aterrizaje!'), 'nave: faltó el descubrimiento de aterrizaje');

// Carreritas (Ciudad): arrastrar el dedo por lodo → lavadero → garaje → pintura → túnel ⇒ "Explorador de la ciudad"
await open('carreritas', 1);
{ const b = await page.locator('#stage canvas[role=img]').boundingBox(), P = (x, y) => [b.x + b.width * x / 1000, b.y + b.height * y / 600];
  await page.mouse.move(...P(500, 330)); await page.mouse.down();
  for (const [x, y] of [[500, 350], [200, 130], [500, 100], [800, 130], [910, 480]]) { await page.mouse.move(...P(x, y), { steps: 4 }); await page.waitForTimeout(3200); }
  await page.mouse.up(); }
await page.waitForTimeout(2200); await closeCards();
expect(cards.includes('Explorador de la ciudad'), 'carreritas: visitar los 5 lugares debía dar el descubrimiento → ' + await bubble());

// Lupo (Playa, con huecos): mantener la flecha derecha y saltar seguido hasta llegar al globo; las caídas se rescatan
await open('lupo', 1);
{ const r = await page.locator('#controls').getByRole('button', { name: 'Derecha' }).boundingBox(), j = await page.locator('#controls').getByRole('button', { name: /Saltar/ }).boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); let ok = false;
  /* un piloto que salta justo antes de cada borde (de la plataforma alta del resorte se deja caer) y de cada gelatina; caer a un hueco pierde el intento y se vuelve al inicio */
  const Lp = async () => JSON.parse(await page.locator('#stage').getAttribute('data-l'));
  for (let i = 0; i < 2500 && !ok; i++) { const l = await Lp(); if (l.on && ((l.edge < 36 && l.y > 250) || l.jel < 120)) { await page.keyboard.down('Space'); for (let k = 0; k < 12 && (await Lp()).on; k++) await page.waitForTimeout(15); for (let k = 0; k < 60 && !(await Lp()).on; k++) await page.waitForTimeout(15); await page.keyboard.up('Space'); } else await page.waitForTimeout(30); if (i % 10 === 0) ok = /Llegaste al globo/.test(await bubble()); }
  await page.mouse.up(); expect(ok, 'lupo: debía llegar al globo manteniendo la flecha y saltando → ' + await bubble()); expect(j.width >= 120, 'lupo: el botón de salto debe ser grande'); }
await page.waitForTimeout(1500); await closeCards(); expect(cards.includes('¡Al globo!'), 'lupo: faltó el descubrimiento del globo');

// Carrera de las fuerzas: en barro gana el carro de tacos (descubrimiento); en hielo, el de ruedas lisas pierde y recibe una pista, no un castigo
await open('fuerzas', 0);
{ const run = async car => { await world(200 + car * 300, 190); await page.getByRole('button', { name: /Correr/ }).tap(); for (let i = 0; i < 80 && !/Tuerca/.test(await bubble()); i++) await page.waitForTimeout(500); const b = await bubble(); await page.waitForTimeout(1600); await closeCards(); await page.waitForTimeout(400); await closeCards(); return b; };
  expect(/barro/.test(await bubble()), 'fuerzas: la primera pista debía ser de barro → ' + await bubble());
  let b = await run(1); expect(/antes que Tuerca/.test(b), 'fuerzas: Trepador debía ganar en el barro → ' + b); expect(cards.includes('Tacos para el barro'), 'fuerzas: faltó el descubrimiento de los tacos');
  await page.getByRole('button', { name: 'Otra' }).tap(); expect(/hielo/.test(await bubble()), 'fuerzas: la segunda pista debía ser de hielo');
  b = await run(0); expect(/hielo tu carro resbaló|Chocaste con un cono/.test(b), 'fuerzas: Rayo debía perder en el hielo (resbala o choca con un cono) → ' + b);
}

// Diferencias: 7 en la primera imagen; un toque fuera no resta; al tocarlas todas (en cualquiera de los dos lados) se completa
await open('diferencias', 0);
{ const left = async () => (await page.locator('#stage').getAttribute('data-d')).split(' ').filter(Boolean);
  let d = await left(); expect(d.length === 7, 'diferencias: la imagen 1 debía tener 7 → ' + d.length); expect(/Hay 7 diferencias/.test(await bubble()), 'diferencias: debía decir cuántas hay');
  await world(500, 300); expect((await left()).length === 7, 'diferencias: tocar fuera no debía cambiar nada');
  { const d0 = await left(), [fx, fy] = d0[0].split(',').map(Number); await world(fx, fy); expect((await left()).length === 6, 'diferencias: debía marcar una');
    const free = [[60, 90], [60, 500], [440, 90], [440, 500], [250, 300]].filter(([px, py]) => d0.every(q => { const [qx, qy] = q.split(',').map(Number); return Math.hypot(qx - px, qy - py) > 70; }));
    await world(free[0][0], free[0][1]); await page.waitForTimeout(150); await world(free[1][0], free[1][1]); await page.waitForTimeout(150);
    expect(/Perdiste esta ronda/.test(await bubble()) && (await left()).length === 7, 'diferencias: tres toques donde no hay diferencia debían perder la ronda y reiniciarla → ' + await bubble()); }
  await page.getByRole('button', { name: /Pista/ }).tap(); expect(/zona/.test(await bubble()), 'diferencias: la pista debía señalar una zona');
  for (const [i, q] of d.entries()) { const [x, y] = q.split(',').map(Number); await world(x + (i % 2 ? 500 : 0), y); await page.waitForTimeout(80); }
  expect((await left()).length === 0 && /todas/.test(await bubble()), 'diferencias: debía completarse → ' + await bubble());
  await page.waitForTimeout(1500); await closeCards(); await page.waitForTimeout(400); await closeCards(); expect(cards.includes('Ojo de explorador') && cards.includes('Mirar por zonas'), 'diferencias: faltaron descubrimientos');
  await page.getByRole('button', { name: /Siguiente/ }).tap(); expect((await left()).length === 7, 'diferencias: debía cargar la imagen siguiente'); }

// Silly Story: armar un cuento en inglés eligiendo dibujos, responder las preguntas, releerlo; Pocket aparece luego en el portal
await open('cuento', 0);
{ const said = []; let t0 = Date.now();
  while (!(await page.getByRole('button', { name: /Leer/ }).isVisible()) && Date.now() - t0 < 120000) {
    const b = await bubble(); if (said[said.length - 1] !== b) said.push(b);
    const n = +(await page.locator('#stage').getAttribute('data-n') || 0); if (n) await world(500 + (0 - (n - 1) / 2) * 250, 500);
    await page.waitForTimeout(250);
  }
  const all = said.join(' | ');
  expect(/A cat!/.test(all) && /The cat is big\./.test(all) && /The cat wants pizza\./.test(all) && /The cat has pizza!/.test(all) && /The end!/.test(all), 'cuento: el cuento debía armarse con las elecciones → ' + all);
  expect(/Is the cat (big|small)\?/.test(all) && /(Yes|No)! The cat is big\./.test(all), 'cuento: debía haber pregunta en círculo con la frase repetida → ' + all);
  await page.getByRole('button', { name: /Leer/ }).tap(); for (let i = 0; i < 80 && !/Great story/.test(await bubble()); i++) await page.waitForTimeout(500);
  await page.waitForTimeout(3500); await closeCards(); await page.waitForTimeout(400); await closeCards();
  expect(cards.includes('Tu primer cuento en inglés'), 'cuento: faltó el descubrimiento del primer cuento');
  await page.goto(base); await page.waitForSelector('.game'); expect(await page.locator('#b-pocket').isVisible(), 'portal: Pocket debía aparecer tras el primer cuento');
  await page.locator('#b-pocket').tap(); expect(/Pocket/.test(await page.locator('#chispa-t').textContent()), 'portal: Pocket debía saludar en inglés'); }

// Torres de bloques: armar el número de todas las formas pedidas; pasarse no se castiga; la suma se dice y se guarda en el cuaderno
await open('torres', 0);
{ const T = async () => JSON.parse(await page.locator('#stage').getAttribute('data-t'));
  const tapV = async v => { const t = await T(), i = t.tray.indexOf(v), n = t.tray.length; await world(500 + (i - (n - 1) / 2) * Math.min(150, 880 / n), 530); await page.waitForTimeout(150); };
  const ways = (n, ps) => { const out = []; (function go(rest, from, acc) { if (!rest) { out.push(acc.slice()); return; } for (let i = from; i < ps.length; i++) if (ps[i] <= rest) { acc.push(ps[i]); go(rest - ps[i], i, acc); acc.pop(); } })(n, 0, []); return out; };
  let t = await T(); const big = Math.max(...t.tray);
  for (let i = 0; i <= t.n / big; i++) await tapV(big);
  expect((await T()).total <= t.n && /pasa/.test(await bubble()), 'torres: pasarse debía rechazarse con una pista → ' + await bubble());
  await page.getByRole('button', { name: /Otro/ }).tap(); await page.waitForTimeout(300);
  t = await T(); const all = ways(t.n, t.tray.slice().sort((a, b) => b - a)); let eq = '';
  for (let k = 0; k < t.w; k++) { for (const v of all[k]) await tapV(v); eq += await bubble() + ' | '; await page.waitForTimeout(3200); await closeCards(); await page.waitForTimeout(300); await closeCards(); }
  expect(/hacen \d+\./.test(eq), 'torres: debía decir la suma armada → ' + eq);
  expect((await T()).found >= t.w, 'torres: las formas encontradas debían guardarse');
  expect(cards.includes('Los números se arman'), 'torres: faltó el descubrimiento de armar un número');
  /* las mismas piezas en otro orden son un hallazgo nuevo; luego Pocket dice la suma en inglés y da el turno */
  const mix = all.find(w => new Set(w).size > 1), o0 = (await T()).ord;
  if (mix) { for (const v of mix.slice().reverse()) await tapV(v); expect(/otro orden/.test(await bubble()) && (await T()).ord === o0 + 1, 'torres: el mismo número en otro orden debía celebrarse → ' + await bubble());
    await page.waitForTimeout(2700); await closeCards(); await page.waitForTimeout(300); await closeCards(); expect(cards.includes('El orden no cambia la suma'), 'torres: faltó el descubrimiento del orden');
    await page.getByRole('button', { name: /In English/ }).tap(); await page.waitForTimeout(400);
    expect(/^[A-Z][a-z]+ and .* make [a-z-]+\.$/.test(await bubble()) && (await T()).en === 1, 'torres: Pocket debía decir la suma en inglés → ' + await bubble());
    for (let i = 0; i < 40 && (await T()).en !== 2; i++) await page.waitForTimeout(300); expect(/Your turn/.test(await bubble()), 'torres: debía dar el turno para decirla → ' + await bubble());
    for (let i = 0; i < 60 && !/Great job/.test(await bubble()); i++) await page.waitForTimeout(300); await page.waitForTimeout(1800); await closeCards(); expect(cards.includes('Lo dije en inglés'), 'torres: faltó el descubrimiento de decirlo en inglés'); } }

// La máquina loca: soltar con huecos vacíos falla con pista; con las piezas correctas la pelota entra al aro; otra combinación también vale
await open('maquina', 0);
{ const M = async () => JSON.parse(await page.locator('#stage').getAttribute('data-m'));
  const run = async () => { await page.getByRole('button', { name: /Soltar/ }).tap(); for (let n = 0; n < 80 && (await M()).state === 'run'; n++) await page.waitForTimeout(150); return (await M()).state; };
  const slot = async j => { const m = await M(); await world(20 + m.s[j][0] * 80 + 40, 20 + m.s[j][1] * 80 + 40); await page.waitForTimeout(120); };
  expect(await run() === 'fail' && /afuera/.test(await bubble()), 'maquina: sin piezas debía fallar con una pista → ' + await bubble());
  await page.waitForTimeout(2000); expect((await M()).state === 'fail', 'maquina: la falla debía quedarse en pausa');
  await page.getByRole('button', { name: /Rebobinar/ }).tap(); for (let n = 0; n < 60 && (await M()).state !== 'edit'; n++) await page.waitForTimeout(150); await slot(0); await slot(1);
  expect(await run() === 'won', 'maquina: con dos rampas la pelota debía entrar al aro → ' + await bubble());
  await page.waitForTimeout(2800); await closeCards(); await page.waitForTimeout(400); await closeCards();
  expect(cards.includes('Una cosa mueve a la otra') && cards.includes('Fallar da pistas'), 'maquina: faltaron los descubrimientos de cadena y de fallar');
  await slot(1); await slot(1);
  expect(await run() === 'won' && (await M()).wins === 2, 'maquina: la segunda forma (rampa + piso) también debía funcionar');
  await page.waitForTimeout(2800); await closeCards(); await page.waitForTimeout(400); await closeCards();
  expect(cards.includes('Hay más de un camino'), 'maquina: faltó el descubrimiento de la segunda forma'); }

// La tiendita (nivel Vuelto): servir el pedido, pasarse con el vuelto no castiga, dar el vuelto exacto
await open('tiendita', 2);
{ const S = async () => JSON.parse(await page.locator('#stage').getAttribute('data-s'));
  const coinTap = async (s, v) => { const i = s.coins.indexOf(v); await world(560 + (i - (s.coins.length - 1) / 2) * 120, 552); await page.waitForTimeout(250); };
  let over = false, served = 0;
  for (let n = 0; n < 200 && served < 2; n++) {
    await closeCards(); const s = await S();
    if (s.phase === 'serve' && s.want.length) await world(340 + s.want[0] * 150, 120);
    else if (s.phase === 'change' && s.need > 0) {
      if (!over && s.need < 10) { await coinTap(s, 10); over = /mucho vuelto/.test(await bubble()) && (await S()).need === s.need; expect(over, 'tiendita: pasarse con el vuelto debía rechazarse con una pista → ' + await bubble()); }
      expect(s.paid > s.total && s.need <= s.paid - s.total, 'tiendita: el vuelto debía ser lo pagado menos el precio');
      await coinTap(s, s.coins.filter(c => c <= s.need).pop()); if ((await S()).phase === 'bye') served++;
    }
    await page.waitForTimeout(250);
  }
  expect(served === 2, 'tiendita: debía poder atender a dos clientes con vuelto exacto');
  await page.waitForTimeout(1800); await closeCards(); await page.waitForTimeout(400); await closeCards();
  expect(cards.includes('Contar lo que piden') && cards.includes('El vuelto es lo que falta'), 'tiendita: faltaron los descubrimientos de pedido y vuelto'); }

// Variantes: con la variante 1 forzada, la máquina sale en espejo y se resuelve igual; torres ofrece otro reto resoluble; el botón Sorpresa abre un juego
await page.evaluate(() => localStorage.setItem('we.variant', '1'));
await open('maquina', 0);
{ const M = async () => JSON.parse(await page.locator('#stage').getAttribute('data-m'));
  await page.getByRole('button', { name: /Antes/ }).tap(); await page.getByRole('button', { name: /Otra/ }).tap(); await page.waitForTimeout(300);
  let m = await M(); for (let i = 0; i < 12 && m.i !== 0; i++) { await page.getByRole('button', { name: /Otra/ }).tap(); await page.waitForTimeout(150); m = await M(); }
  expect(m.s[0][0] === 10, 'variantes: la primera máquina debía salir en espejo (hueco en la columna 10) → ' + JSON.stringify(m.s));
  for (const j of [0, 1]) { await world(20 + m.s[j][0] * 80 + 40, 20 + m.s[j][1] * 80 + 40); await page.waitForTimeout(120); }
  await page.getByRole('button', { name: /Soltar/ }).tap(); for (let n = 0; n < 80 && (await M()).state === 'run'; n++) await page.waitForTimeout(150);
  expect((await M()).state === 'won', 'variantes: la máquina en espejo debía resolverse con las mismas piezas → ' + await bubble());
  await page.waitForTimeout(2800); await closeCards(); }
await page.evaluate(() => localStorage.removeItem('we.variant'));
await page.goto(base); await page.waitForSelector('.game'); await page.locator('#b-dice').tap(); await page.waitForSelector('#stage canvas');
expect(/^#[a-z]+$/.test(await page.evaluate(() => location.hash)), 'portal: Sorpresa debía abrir un juego');

// Trivia: tres preguntas de un juego ya jugado; fallar deja probar otra respuesta; 3 de 3 a la primera da 2 chispas una sola vez
await page.goto(base); await page.waitForSelector('.game');
{ const quiz = await page.evaluate(() => fetch('catalog/quiz.json').then(r => r.json())), sparks = async () => +(await page.locator('#shop-n').textContent());
  const answer = async wrongFirst => { const q = Object.values(quiz).flat().find(q => q.q === qText), right = q.o[q.a][1], bs = page.locator('.quiz-b');
    if (wrongFirst) { await bs.filter({ hasNotText: right }).first().tap(); expect(/Casi/.test(await page.locator('#quiz-w').textContent()), 'trivia: fallar debía invitar a probar otra respuesta'); }
    await bs.filter({ hasText: right }).first().tap(); expect((await page.locator('#quiz-w').textContent()) === q.why, 'trivia: acertar debía explicar el porqué'); await page.locator('#quiz-n').tap(); };
  let qText = '';
  const s0 = await sparks(); await page.locator('#b-quiz').tap(); await page.waitForSelector('#quiz');
  for (let i = 0; i < 3; i++) { qText = await page.locator('#quiz-q').textContent(); await answer(i === 0); }
  expect(/^2 de 3/.test(await page.locator('#quiz-q').textContent()), 'trivia: con un fallo debía quedar 2 de 3 → ' + await page.locator('#quiz-q').textContent());
  await page.locator('#quiz-done').tap(); expect(await sparks() === s0, 'trivia: 2 de 3 no debía dar chispas');
  let won = false; for (let k = 0; k < 40 && !won; k++) { await page.locator('#b-quiz').tap(); await page.waitForSelector('#quiz'); for (let i = 0; i < 3; i++) { qText = await page.locator('#quiz-q').textContent(); await answer(false); }
    won = true; await page.locator('#quiz-done').tap(); }
  expect(await sparks() === s0 + 2, 'trivia: 3 de 3 a la primera debía dar 2 chispas → ' + s0 + ' → ' + await sparks()); }

// Plataforma: la base muestra los descubrimientos como objetos y siluetas; el explorador se guarda; Chispa habla al tocarla
await page.goto(base + '#base'); await page.waitForSelector('.toy');
expect(await page.locator('.toy:not(.miss)').count() >= 10, 'base: debía mostrar los descubrimientos ganados');
expect(await page.locator('.toy.miss').count() >= 1, 'base: debía mostrar siluetas de lo que falta');
await page.locator('.toy:not(.miss)').first().tap(); expect((await page.locator('#base-t').textContent()).length > 3, 'base: tocar un objeto debía decir su nombre');
await page.locator('.toy.miss').first().tap(); expect(/misterio/.test(await page.locator('#base-t').textContent()), 'base: la silueta debía invitar a descubrir');
await page.goto(base + '#yo'); await page.waitForSelector('#me-ctl button'); await page.locator('#me-ctl button').first().tap(); await page.locator('#me-ctl button').nth(3).tap();
expect(JSON.stringify(await page.evaluate(() => JSON.parse(localStorage.getItem('we.avatar')))) === '[1,0,0,1]', 'explorador: debía guardarse la elección');
await page.locator('#b-me-close').tap(); await page.waitForSelector('.game'); await page.locator('#b-chispa').tap();
expect(/Chispa|descubrimos|base/.test(await page.locator('#chispa-t').textContent()), 'portal: Chispa debía hablar al tocarla');

// Garaje: se pinta, se pega una calcomanía tocando el carro y se guarda; los carros que faltan piden descubrimientos
await page.goto(base + '#garaje'); await page.waitForSelector('#garage-stage canvas'); await page.waitForSelector('.sw');
await page.locator('.sw').nth(4).tap(); await page.locator('.stk:not(.miss)').first().tap();
{ const r = await page.locator('#garage-stage canvas').boundingBox(); await page.touchscreen.tap(r.x + r.width * .45, r.y + r.height * .5); await page.waitForTimeout(150);
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem('we.garage'))); expect(g && g.p[0] && g.p[0].col === '#3aa0e8' && g.p[0].st.length === 1, 'garaje: debía guardar pintura y calcomanía → ' + JSON.stringify(g));
  expect(await page.locator('.stk:not(.miss)').count() >= 4, 'garaje: debía haber calcomanías disponibles'); }

// Taller: el saldo sale de lo descubierto; canjear pide dos toques, descuenta el precio y lo canjeado aparece en el garaje y en la base
await page.goto(base + '#taller'); await page.waitForSelector('.item');
{ const n = async () => +(await page.locator('#shop-big').textContent()).replace(/\D/g, ''), before = await n();
  expect(before >= 20, 'taller: con tantos descubrimientos debía haber chispas → ' + before);
  await page.locator('.item[data-id="st7"]').tap(); expect(await n() === before, 'taller: el primer toque solo debía elegir'); expect(/otra vez/.test(await page.locator('#shop-t').textContent()), 'taller: debía pedir confirmar');
  await page.locator('.item[data-id="st7"]').tap(); expect(await n() === before - 2, 'taller: canjear debía descontar 2 → ' + await n());
  await page.locator('.item[data-id="de4"]').tap(); await page.locator('.item[data-id="de4"]').tap(); expect(await n() === before - 5, 'taller: el adorno debía costar 3');
  await page.locator('.item[data-id="st7"]').tap(); expect(await n() === before - 5 && /Ya es tuyo/.test(await page.locator('#shop-t').textContent()), 'taller: lo canjeado no se cobra dos veces');
  await page.goto(base + '#garaje'); await page.waitForSelector('.stk'); expect(await page.locator('.stk:not(.miss)').count() === 5, 'garaje: debía aparecer la calcomanía canjeada');
  await page.goto(base + '#base'); await page.waitForSelector('.toy'); expect(await page.locator('.toy.deco').count() === 1, 'base: debía aparecer el adorno canjeado'); }

// Historia: no avanza sola; el capítulo 2 se cierra al volver de un juego cuyo descubrimiento ya se tiene
await page.goto(base + '#historia'); await page.waitForSelector('#b-story-go');
expect(await page.locator('.chap.done').count() === 1, 'historia: debía haber 1 capítulo terminado');
expect(/río/.test(await page.locator('#story-t').textContent()), 'historia: el capítulo 2 debía plantear el río');
await page.locator('#b-story-go').tap(); await page.waitForSelector('#stage canvas'); expect(/#puentes$/.test(page.url()), 'historia: el capítulo 2 debía abrir puentes');
await page.goto(base + '#historia'); await page.waitForSelector('#b-story-go');
expect(await page.locator('.chap.done').count() === 2, 'historia: el capítulo 2 debía cerrarse');
expect(/nube enorme/.test(await page.locator('#story-t').textContent()), 'historia: debía mostrar el cabo suelto del capítulo 2');
await page.locator('.chap.done').first().tap(); expect(/más alto/.test(await page.locator('#story-t').textContent()), 'historia: un capítulo terminado debía poder repasarse');

// Sílabas sonoras: mal orden se oye y da pista; bien → descubrimientos; «sopa» al revés es «paso»; tres fallos pierden la palabra; nivel de tres sílabas
{ const W = async () => JSON.parse(await page.locator('#stage').getAttribute('data-w'));
  const build = async syl => { for (const s of syl) { const t = (await W()).tiles.find(t => t.t === s && t.slot < 0); await world(t.x, t.y); await page.waitForTimeout(250); } };
  const nextWord = async () => { await page.locator('#controls').getByRole('button', { name: 'Otra palabra' }).tap(); await page.waitForTimeout(900); return W(); };
  await open('silabas', 0); await page.waitForTimeout(5200); let w = await W();
  expect(w.word === 'pato' && w.tiles.length === 2, 'silabas: la primera palabra debía ser pato con dos fichas → ' + JSON.stringify(w));
  await build(['to', 'pa']); await page.waitForTimeout(3300);
  expect((await W()).miss === 1 && /otro orden/.test(await bubble()), 'silabas: to-pa debía contar un intento y dar la pista del orden → ' + await bubble());
  await build(['pa', 'to']); await page.waitForTimeout(4400); expect((await W()).phase === 'won', 'silabas: pa-to debía armar la palabra'); await closeCards();
  expect(cards.includes('Sílabas que se juntan') && cards.includes('El orden importa'), 'silabas: faltaron los descubrimientos de sílabas y de orden');
  w = await nextWord(); expect(w.word === 'sopa' && w.rev, 'silabas: la segunda palabra debía ser sopa');
  await build(['pa', 'so']); await page.waitForTimeout(3800); await closeCards();
  expect(cards.includes('Palabra escondida') && (await W()).miss === 0, 'silabas: pa-so debía descubrir la palabra escondida sin contar fallo');
  await build(['so', 'pa']); await page.waitForTimeout(4400); await closeCards(); expect((await W()).count === 2, 'silabas: debía llevar dos palabras');
  w = await nextWord(); await build(w.syl); await page.waitForTimeout(4400); await closeCards();   // lobo: al revés es bolo, no sirve para perder
  w = await nextWord(); for (let k = 0; k < 3; k++) { await build(w.syl.slice().reverse()); await page.waitForTimeout(3300); }
  expect((await W()).phase === 'show' && /Perdiste esta palabra/.test(await bubble()), 'silabas: tres fallos debían perder la palabra → ' + await bubble());
  await page.waitForTimeout(8500); expect((await W()).phase === 'build' && (await W()).word !== w.word, 'silabas: tras perder debía venir otra palabra');
  await open('silabas', 2); await page.waitForTimeout(1500); w = await W();
  expect(w.syl.length === 3 && w.tiles.length === 5, 'silabas: el nivel 3 debía tener tres sílabas y dos intrusas');
  await build(w.syl); await page.waitForTimeout(5200); await closeCards(); expect(cards.includes('Palabras largas'), 'silabas: faltó el descubrimiento de palabras largas'); }

// Globo (Pradera): sin fuego la canasta choca (perder); luego un piloto calienta y enfría hasta aterrizar ⇒ "El aire caliente sube" y "Si se enfría, baja"
await open('globo', 0);
{ const b = await page.locator('#stage canvas[role=img]').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, d = async () => JSON.parse(await page.locator('#stage').getAttribute('data-g'));
  await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up();
  for (let i = 0; i < 80 && (await d()).phase !== 'lost'; i++) await page.waitForTimeout(150);
  expect(/chocó/.test(await bubble()), 'globo: sin fuego debía chocar y perder el viaje → ' + await bubble()); await page.waitForTimeout(2600);
  await page.mouse.down(); await page.waitForTimeout(1100); const hot = await d(); expect(hot.heat > .8 && hot.y < 250, 'globo: con el dedo puesto debía calentarse y subir → ' + JSON.stringify(hot)); await page.mouse.up(); await page.waitForTimeout(1700);
  const cold = await d(); expect(cold.heat < .3 && cold.vy > 0, 'globo: al soltar debía enfriarse y bajar → ' + JSON.stringify(cold));
  let held = false; for (let i = 0; i < 1600; i++) { const s = await d(); if (s.phase !== 'run') break; const want = s.y + s.vy * .9 > s.safe; if (want && !held) { await page.mouse.down(); held = true; } else if (!want && held) { await page.mouse.up(); held = false; } await page.waitForTimeout(40); }
  if (held) await page.mouse.up(); }
await page.waitForTimeout(1500); expect(/Aterrizaste/.test(await bubble()), 'globo: debía aterrizar → ' + await bubble()); await closeCards();
expect(cards.includes('El aire caliente sube') && cards.includes('Si se enfría, baja'), 'globo: faltaron los descubrimientos de caliente y frío');

// Abeja (Jardín): sin toques cae y pierde el vuelo; luego un piloto de toquecitos pasa todos los huecos hasta la colmena
await open('abeja', 0);
{ const b = await page.locator('#stage canvas[role=img]').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, d = async () => JSON.parse(await page.locator('#stage').getAttribute('data-b'));
  await page.mouse.click(x, y); for (let i = 0; i < 60 && (await d()).phase !== 'lost'; i++) await page.waitForTimeout(150);
  expect(/chocó/.test(await bubble()), 'abeja: sin toques debía caer y perder el vuelo → ' + await bubble()); await page.waitForTimeout(2600);
  for (let i = 0; i < 2500; i++) { const s = await d(); if (s.phase === 'done' || s.phase === 'lost') break; if (s.phase === 'ready' || (s.y > s.target + 25 && s.vy > -80)) await page.mouse.click(x, y); await page.waitForTimeout(30); } }
await page.waitForTimeout(1500); expect(/colmena/.test(await bubble()), 'abeja: debía llegar a la colmena → ' + await bubble()); await closeCards();
expect(cards.includes('Toquecitos') && cards.includes('De flor en flor'), 'abeja: faltaron descubrimientos');

await browser.close(); srv.close();
if (audioHits < 4) fails.push('se esperaba narración grabada; paquetes cargados: ' + audioHits);
if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('OK: recorridos completos, ' + audioHits + ' paquetes de narración cargados. Descubrimientos: ' + cards.length);
