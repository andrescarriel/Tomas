// Prueba de humo reutilizable: node tests/smoke.mjs [--shots dir]
// Abre el portal en tamaños de iPad (táctil), entra a cada juego × nivel, toca controles y falla ante cualquier error JS.
// Motor: Chromium con emulación táctil. NO sustituye una prueba en Safari de iPad real.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // usa el Playwright global del entorno o el local si existe
import { readFile, mkdir } from 'node:fs/promises';
import { serve } from '../scripts/serve.mjs';
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const catalog = JSON.parse(await readFile(new URL('../site/catalog/games.json', import.meta.url))).filter(g => g.status === 'live');
const srv = await serve(8123), base = 'http://127.0.0.1:8123/';
const browser = await chromium.launch();
const errors = []; let checks = 0;
const ok = (c, m) => { checks++; if (!c) errors.push(m); };
if (shots) await mkdir(shots, { recursive: true });
for (const vp of [{ name: 'landscape', width: 1024, height: 768 }, { name: 'portrait', width: 768, height: 1024 }]) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: shots ? 2 : 1, locale: 'es-PA' });
  const page = await ctx.newPage();
  page.on('request', r => { const u = r.url(); if (!u.startsWith(base) && !/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u) && !u.startsWith('data:') && !u.startsWith('blob:')) errors.push(`[${vp.name}] petición externa: ${u}`); });
  page.on('pageerror', e => errors.push(`[${vp.name}] ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_/.test(m.text())) errors.push(`[${vp.name}] console: ${m.text()}`); });
  await page.goto(base); await page.waitForSelector('.game');
  ok(await page.locator('.game').count() === catalog.length, 'el portal no muestra todos los juegos');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `[${vp.name}] scroll horizontal en el portal`);
  if (shots) await page.screenshot({ path: `${shots}/home-${vp.name}.png` });
  for (const g of catalog) for (let level = 0; level < (g.levels ? g.levels.length : 3); level++) {
    const tag = `[${vp.name}] ${g.id} nivel ${level}`;
    await page.goto(base + '#' + g.id); await page.waitForSelector('#stage canvas');
    await page.locator('#levels button').nth(level).tap(); await page.waitForSelector('#stage canvas');
    // responder preguntas de predicción si las hay
    const answer = async () => { const a = page.locator('#ask:not([hidden]) .btn').first(); if (await a.count()) await a.tap(); };
    await answer();
    const box = await page.locator('#stage canvas[role=img]').boundingBox();
    ok(box.width >= 300 && box.height >= 180, `${tag}: canvas demasiado pequeño (${box.width}×${box.height})`);
    ok(box.x >= 0 && box.x + box.width <= vp.width + 1 && box.y + box.height <= vp.height + 1, `${tag}: canvas fuera de pantalla`);
    // botones con tamaño táctil suficiente
    const small = await page.$$eval('#play button', bs => bs.filter(b => b.offsetParent && (b.offsetWidth < 48 || b.offsetHeight < 48)).map(b => b.textContent.trim() + ' ' + b.offsetWidth + '×' + b.offsetHeight));
    ok(small.length === 0, `${tag}: botones < 48px: ${small.join(', ')}`);
    // toques repartidos por la escena y por todos los controles
    for (const [fx, fy] of [[0.6, 0.85], [0.3, 0.55], [0.5, 0.55], [0.7, 0.55], [0.5, 0.8], [0.12, 0.16], [0.5, 0.3]]) await page.touchscreen.tap(box.x + box.width * fx, box.y + box.height * fy);
    for (const b of await page.locator('#controls button:visible').all()) { await b.tap({ timeout: 2500 }).catch(() => {}); await answer(); }
    await page.waitForTimeout(1800);
    const dismiss = page.locator('#card:not([hidden]) #card-b'); let n = 0;
    while (await dismiss.count() && n++ < 6) { await dismiss.tap(); await page.waitForTimeout(150); }
    ok(await page.evaluate(() => document.getElementById('bubble-t').textContent.length > 0), `${tag}: sin instrucción visible`);
    if (shots) await page.screenshot({ path: `${shots}/${g.id}-${level}-${vp.name}.png` });
  }
  await page.goto(base + '#' + catalog[0].id); await page.waitForSelector('#stage canvas'); await page.locator('#b-home').tap();
  ok(await page.locator('#home').isVisible(), `[${vp.name}] el botón de inicio no vuelve al portal`);
  await page.locator('#b-grown').dispatchEvent('pointerdown'); await page.waitForTimeout(2200);
  ok(await page.locator('#grown-list article').count() === catalog.length, `[${vp.name}] la zona de adultos no muestra todas las fichas`);
  await page.locator('#b-wipe').tap(); ok(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('we.')).length === 0), `[${vp.name}] borrar progreso no limpió el almacenamiento`);
  await page.locator('#b-grown-close').tap(); ok(await page.locator('#home').isVisible(), `[${vp.name}] no se pudo salir de la zona de adultos`);
  await ctx.close();
}
await browser.close(); srv.close();
if (errors.length) { console.error('FALLÓ\n- ' + errors.join('\n- ')); process.exit(1); }
console.log(`OK: ${checks} comprobaciones, ${catalog.length} juegos × todos sus niveles × 2 orientaciones, sin errores JS ni peticiones externas inesperadas.`);
