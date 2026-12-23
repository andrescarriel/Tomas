// Reinicio (↺), guardado y controles, probados desde la interfaz (sin mirar dentro del código). node tests/controls.mjs
// Costuras acordadas: el botón ↺ de la cabecera · lo que queda tras recargar la página · los botones y toques del juego.
import { createRequire } from 'node:module';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const srv = await serve(8155), b = await chromium.launch(), base = 'http://127.0.0.1:8155/'; let bad = 0;
const test = async (name, fn) => { const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  try { await fn(page); if (errs.length) throw new Error('error JS: ' + errs[0]); console.log('  ok  ' + name); } catch (e) { bad++; console.log('  FALLA ' + name + '\n        ' + String(e.message).split('\n')[0]); } await ctx.close(); };
const eq = (a, e, m) => { if (JSON.stringify(a) !== JSON.stringify(e)) throw new Error(`${m}: esperaba ${JSON.stringify(e)}, salió ${JSON.stringify(a)}`); };
const open = async (page, id, level) => { await page.goto(base + '#' + id); await page.waitForSelector('#stage canvas'); if (level != null) { await page.locator('#levels button').nth(level).tap(); await page.waitForSelector('#stage canvas'); } await page.waitForTimeout(500); };
const data = async (page, k) => JSON.parse(await page.locator('#stage').getAttribute('data-' + k));
const cards = async page => { await page.waitForTimeout(1700); const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 6) { await c.tap(); await page.waitForTimeout(300); } };
const jump = async (page, n) => { await page.locator(`#controls [data-jump="${n}"]`).tap(); for (let i = 0; i < 80 && (await data(page, 'r')).anim; i++) await page.waitForTimeout(50); await page.waitForTimeout(150); };
const hole = async (page, i) => { const r = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(r.x + r.width * (125 + i * 150) / 1000, r.y + r.height * 400 / 600); await page.waitForTimeout(120); };

await test('rana · controles: cada botón avanza exactamente esa cantidad de casillas', async page => {
  await open(page, 'rana'); await jump(page, 1); eq((await data(page, 'r')).pos, 2, 'desde la casilla 1, el botón 1');
  await page.locator('#b-reset').tap(); await page.waitForTimeout(400); await jump(page, 2); eq((await data(page, 'r')).pos, 3, 'desde la casilla 1, el botón 2');
});
await test('rana · controles: tocar el pantano no mueve a la rana; solo los botones', async page => {
  await open(page, 'rana'); const r = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(r.x + r.width * .6, r.y + r.height * .6); await page.waitForTimeout(600);
  eq((await data(page, 'r')).pos, 1, 'casilla tras tocar el lienzo');
});
await test('rana · controles: al ganar se esconden los botones de salto y aparece «Siguiente»', async page => {
  await open(page, 'rana'); await jump(page, 2); await cards(page);
  eq(await page.locator('#controls [data-jump="1"]').isVisible(), false, 'botón de salto visible'); eq(await page.locator('#controls').getByRole('button', { name: 'Siguiente' }).isVisible(), true, '«Siguiente» visible');
});
await test('accesibilidad · tarjeta: Tab no se sale y Escape la cierra; los saltos se anuncian con su número', async page => {
  await open(page, 'rana'); eq(await page.locator('#controls [data-jump="2"]').getAttribute('aria-label'), 'Saltar 2', 'etiqueta del botón');
  await jump(page, 2); await page.waitForSelector('#card:not([hidden])'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  eq(await page.evaluate(() => document.activeElement.id), 'card-b', 'foco tras dos Tab'); for (let i = 0; i < 4; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  eq(await page.locator('#card').isVisible(), false, 'tarjeta tras Escape');
});
await test('rana · reinicio: ↺ vuelve a la primera pantalla aunque vaya por la segunda', async page => {
  await open(page, 'rana'); await jump(page, 2); await cards(page); await page.locator('#controls').getByRole('button', { name: 'Siguiente' }).tap(); await page.waitForTimeout(400); await jump(page, 1);
  eq([(await data(page, 'r')).s, (await data(page, 'r')).pos], [1, 3], 'antes de reiniciar (pantalla, casilla)');
  await page.locator('#b-reset').tap(); await page.waitForTimeout(500); const r = await data(page, 'r'); eq([r.s, r.pos, r.path.length], [0, 1, 0], 'tras ↺ (pantalla, casilla, saltos)');
});
await test('rana · reinicio: ↺ no borra los descubrimientos ganados', async page => {
  await open(page, 'rana'); await jump(page, 2); await cards(page); eq(await page.locator('#stars').textContent(), '★ 1/4', 'estrellas tras ganar la pantalla 1');
  await page.locator('#b-reset').tap(); await page.waitForTimeout(500); eq(await page.locator('#stars').textContent(), '★ 1/4', 'estrellas tras ↺');
});
await test('guardado: un descubrimiento sigue ahí al recargar la página', async page => {
  await open(page, 'rana'); await jump(page, 2); await cards(page); await page.reload(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400);
  eq(await page.locator('#stars').textContent(), '★ 1/4', 'estrellas tras recargar');
});
await test('guardado: el silencio elegido sigue al recargar la página', async page => {
  await open(page, 'rana'); await page.locator('#b-mute').tap(); eq(await page.locator('#b-mute').getAttribute('aria-pressed'), 'true', 'silencio tras tocar');
  await page.reload(); await page.waitForSelector('#stage canvas'); eq(await page.locator('#b-mute').getAttribute('aria-pressed'), 'true', 'silencio tras recargar');
});
await test('guardado: la noche elegida en el hotel sigue al recargar la página', async page => {
  await open(page, 'hotel', 1); eq((await data(page, 'h')).night, 1, 'noche tras elegirla'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400); eq((await data(page, 'h')).night, 1, 'noche tras recargar');
});
await test('hotel · reinicio: ↺ devuelve la habitación al desorden del principio de esa noche', async page => {
  await open(page, 'hotel', 0); const start = (await data(page, 'h')).pos; await hole(page, 1); await hole(page, 5);
  eq((await data(page, 'h')).pos.lamp, 5, 'lámpara tras moverla al último hueco');
  await page.locator('#b-reset').tap(); await page.waitForTimeout(500); eq((await data(page, 'h')).pos, start, 'habitación tras ↺');
});
await test('hotel · reinicio: después de ↺, recargar no revive la habitación vieja', async page => {
  await open(page, 'hotel', 0); const start = (await data(page, 'h')).pos; await hole(page, 1); await hole(page, 5); await page.locator('#b-reset').tap(); await page.waitForTimeout(500);
  await page.reload(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400); eq((await data(page, 'h')).pos, start, 'habitación tras ↺ y recargar');
});
await b.close(); srv.close(); if (bad) { console.error('FALLAS: ' + bad); process.exit(1); } console.log('TODO OK');
