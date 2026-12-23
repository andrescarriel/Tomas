// «La rana saltarina»: recorre las tres pantallas con toque y con clic. node tests/rana.mjs
import { createRequire } from 'node:module';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const srv = await serve(Number(process.env.PORT) || 8153), b = await chromium.launch(); let bad = 0;
const ok = (c, m) => { console.log((c ? '  ok  ' : '  FALLA ') + m); if (!c) bad++; };
for (const mode of ['toque', 'clic']) {
  const ctx = await b.newContext(mode === 'toque' ? { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(); page.on('pageerror', e => { console.log('ERR', e.message); bad++; });
  let cards; const R = async () => JSON.parse(await page.locator('#stage').getAttribute('data-r'));
  const btn = name => page.locator('#controls').getByRole('button', { name });
  const press = async l => { await cards(); const x = typeof l === 'number' ? page.locator(`#controls [data-jump="${l}"]`) : btn(l); mode === 'toque' ? await x.tap() : await x.click(); };
  const settle = async () => { for (let i = 0; i < 80 && (await R()).anim; i++) await page.waitForTimeout(50); await page.waitForTimeout(150); };
  cards = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 6) { mode === 'toque' ? await c.tap() : await c.click(); await page.waitForTimeout(250); } };
  const shot = async () => {};
  console.log('== ' + mode);
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 8153) + '/#rana'); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(1200);
  let r = await R(); ok(r.s === 0 && r.pos === 1, 'pantalla 1: rana en 1'); if (mode === 'toque') await shot('1-demo');
  const box = await page.locator('#controls [data-jump="1"]').boundingBox(); ok(box.width >= 56 && box.height >= 56, `botón de salto ≥ 56 px (${Math.round(box.width)}×${Math.round(box.height)})`);
  await press(3); await settle(); r = await R(); ok(r.phase === 'fail' && r.pos === 4, 'pantalla 1: salto de 3 se pasa (queda en 4) y muestra la distancia'); if (mode === 'toque') await shot('1-fail');
  await press('Otra vez'); r = await R(); ok(r.phase === 'play' && r.pos === 1 && r.path.length === 0, 'reintentar reinicia la pantalla 1');
  await press(1); await settle(); await press(1); await settle(); r = await R(); ok(r.phase === 'won' && r.path.join() === '1,1', 'pantalla 1: dos saltos de 1 (pasando por 2) también vale');
  await page.waitForTimeout(1600); await cards(); if (mode === 'toque') await shot('1-won');
  await press('Siguiente'); await page.waitForTimeout(400); r = await R(); ok(r.s === 1 && r.pos === 2, 'pantalla 2: rana en 2'); if (mode === 'toque') { await page.waitForTimeout(1300); await shot('2-demo'); }
  // doble toque durante la animación
  await press(1); await press(1); await page.waitForTimeout(60); const mid = await R(); await settle(); r = await R();
  ok(mid.anim && r.pos === 3 && r.path.length === 1, 'doble toque durante la animación: solo cuenta un salto (queda en 3)');
  await press(1); await settle(); r = await R(); ok(r.phase === 'croc' && r.pos === 4, 'aterrizar en el 4 activa al cocodrilo'); ok(await btn('Otra vez').isVisible(), 'aparece el botón de reintento'); if (mode === 'toque') { await page.waitForTimeout(300); await shot('2-croc'); }
  await press('Otra vez'); r = await R(); ok(r.phase === 'play' && r.pos === 2 && r.done[0] === true && r.s === 1, 'reintentar reinicia el reto sin borrar la pantalla 1 hecha');
  await press(2); await settle(); r = await R(); ok(r.phase === 'croc', 'salto de 2 desde el 2 también cae en el cocodrilo'); await press('Otra vez');
  await press(3); await settle(); r = await R(); ok(r.phase === 'play' && r.pos === 5, 'pasar por encima del 4 (2→5) no activa al cocodrilo');
  await press(1); await settle(); r = await R(); ok(r.phase === 'won' && r.trails === 2 && r.prev.join() === '3,1', 'pantalla 2: 3 + 1 llega y deja las huellas de ambos saltos'); if (mode === 'toque') { await page.waitForTimeout(700); await shot('2-won'); }
  await press('Siguiente'); await page.waitForTimeout(400); r = await R(); ok(r.s === 2 && r.prev.join() === '3,1', 'pantalla 3: muestra el camino anterior (3 + 1)'); if (mode === 'toque') await shot('3-start');
  await press(3); await settle(); await press(1); await settle(); r = await R(); ok(r.phase === 'same', 'pantalla 3: repetir el mismo camino no vale'); if (mode === 'toque') await shot('3-same');
  await press('Otra vez'); r = await R(); ok(r.phase === 'play' && r.prev.join() === '3,1' && r.done[1] === true, 'reintentar conserva el camino anterior');
  await press(1); await settle(); await press(2); await settle(); r = await R(); ok(r.phase === 'fail' && r.pos === 5, 'pantalla 3: 1 + 2 se queda corto y muestra lo que falta'); await press('Otra vez');
  if (mode === 'toque') { await press(1); await settle(); await press(3); await settle(); } else { await press(2); await settle(); await press(2); await settle(); }
  r = await R(); ok(r.phase === 'won', 'pantalla 3: ' + (mode === 'toque' ? 'invertir el orden (1 + 3)' : '2 + 2') + ' vale'); await page.waitForTimeout(1700); await cards(); if (mode === 'toque') await shot('3-won');
  const play = async (moves) => { for (const n of moves) { await press(n); await settle(); } await page.waitForTimeout(1500); await cards(); return await R(); };
  const screens = async (list, name) => { for (const [i, moves] of list.entries()) { if (i) { await press('Siguiente'); await page.waitForTimeout(300); } const r = await play(moves); ok(r.phase === 'won', `${name} pantalla ${r.s + 1}: ${moves.join(', ')} llega`); } ok(await btn('Terminar').isVisible() && await btn('Desde el inicio').isVisible(), name + ' final: Terminar y Desde el inicio'); };
  await press('Siguiente'); await page.waitForTimeout(300); ok((await play([2, 3, 2])).phase === 'won', 'pantano pantalla 4: 2, 3, 2 llega'); await press('Siguiente'); await page.waitForTimeout(300); ok((await play([3, 3, 2])).phase === 'won', 'pantano pantalla 5: 3, 3, 2 llega'); ok(await btn('Terminar').isVisible(), 'pantano final');
  for (const [lv, name, list] of [[1, 'río', [[-3], [-2, -3], [-2, -3, -2], [-2, -3], [-3, -2]]], [2, 'lago', [[5, 5], [5, 5, 2], [2, 5, 5], [5, 5, 2, 1], [1, 2, 5, 5]]]]) {
    await page.locator('#levels button').nth(lv).click(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400); await screens(list, name); await page.screenshot({ path: `/tmp/claude-0/s/906759062426/scratchpad/rana-${lv}-${mode}.png` }).catch(() => {}); }
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 8153) + '/'); await page.waitForTimeout(800); ok((await page.content()).includes('rana saltarina'), 'la rana aparece en el menú del portal');
  await ctx.close();
}
await b.close(); srv.close(); if (bad) { console.error('FALLAS: ' + bad); process.exit(1); } console.log('TODO OK');
