// Prueba de partida real: juega un recorrido completo de cada juego con toques y comprueba el resultado.
// node tests/play.mjs
import { createRequire } from 'node:module';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const srv = await serve(8124), base = 'http://127.0.0.1:8124/';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const fails = [];
page.on('pageerror', e => fails.push('error JS: ' + e.message));
const bubble = () => page.locator('#bubble-t').textContent();
const cards = [];
const closeCards = async () => { const b = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await b.count() && n++ < 8) { cards.push(await page.locator('#card-h').textContent()); await b.tap(); await page.waitForTimeout(200); } };
const open = async (id, level) => { await page.goto(base + '#' + id); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(level).tap(); await page.waitForSelector('#stage canvas'); };
// toque en coordenadas lógicas del mundo 1000×600
const world = async (x, y) => { const b = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(b.x + b.width * x / 1000, b.y + b.height * y / 600); };
const expect = (c, m) => { if (!c) fails.push(m); };

// Rampas (Explorador): altura media en pista → bandera 6; luego baja → 3 ⇒ descubrimiento "altura"
await open('rampas', 0);
await world(290 + 6 * 65, 500); await page.getByRole('button', { name: /Soltar/ }).tap(); await page.waitForTimeout(3500);
expect(/Justo/.test(await bubble()), 'rampas: altura 2 en pista debía llegar a la bandera 6 → ' + await bubble());
await page.getByRole('button', { name: /Baja/ }).tap(); await world(290 + 5 * 65, 500);
await page.getByRole('button', { name: /Soltar/ }).tap(); await page.waitForTimeout(3500);
expect(/bandera 3/.test(await bubble()), 'rampas: altura 1 debía llegar a la 3 → ' + await bubble());
await page.waitForTimeout(800); await closeCards();
expect(cards.includes('Más alto, más lejos'), 'rampas: faltó el descubrimiento de altura');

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

await browser.close(); srv.close();
if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('OK: recorridos completos. Descubrimientos vistos: ' + cards.join(' · '));
