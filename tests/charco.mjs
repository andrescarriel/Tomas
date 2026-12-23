// Patrulla Charco: los 15 retos tienen solución (cálculo) y se juegan tocando los botones; atascarse se puede deshacer. node tests/charco.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/charco/game.js', import.meta.url), 'utf8');
const { stuckAt, LEVELS, MAX } = new Function(src.slice(src.indexOf('const LIMIT'), src.indexOf('/*MIS*/')) + 'return { stuckAt, LEVELS, MAX };')();
const subsets = (n, p) => Array.from({ length: 1 << n }, (_, m) => [...Array(n).keys()].filter(i => m >> i & 1)).filter(a => a.length <= p);
/* mejor jugada de un viaje: la que lleva las cajas pedidas (o la mayor carga posible en «Viajes») */
const solve = (lv, left) => { for (const boxes of lv.need ? [lv.need] : [...Array(Math.min(MAX, left)).keys()].map(i => Math.min(MAX, left) - i)) for (const wide of [false, true]) for (const planks of subsets(lv.seg.length, lv.p)) if (stuckAt(lv.seg, boxes, wide, planks) < 0) return { boxes, wide, planks }; };
const shots = process.argv[2], srv = await serve(8161), b = await chromium.launch(), fails = [], cards = [];
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
const C = async () => JSON.parse(await page.locator('#stage').getAttribute('data-c'));
const btn = n => page.locator('#controls').getByRole('button', { name: new RegExp(n + '$') });
const until = async f => { for (let i = 0; i < 120 && !f(await C()); i++) await page.waitForTimeout(100); await page.waitForTimeout(80); return C(); };
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 8) { cards.push(await page.locator('#card-h').textContent()); await c.tap(); await page.waitForTimeout(200); } };
const mud = async (i, n) => { const q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * (200 + (i + .5) * 600 / n) / 1000, q.y + q.height * 440 / 600); await page.waitForTimeout(80); };
await page.goto('http://127.0.0.1:8161/#charco'); await page.waitForSelector('#stage canvas'); await page.evaluate(() => localStorage.clear());
for (let l = 0; l < 3; l++) {
  await page.goto('http://127.0.0.1:8161/#charco'); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(l).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(300);
  for (let i = 0; i < LEVELS[l].length; i++) {
    const lv = LEVELS[l][i], tag = `nivel ${l} reto ${i}`; let c = await C(); if (c.i !== i) { fails.push(tag + ': se esperaba ese reto, está en ' + c.i); break; }
    /* una vez por nivel: atascarse a propósito y sacar el camión */
    if (i === 0) { const full = lv.need || Math.min(MAX, lv.total); for (let k = 0; k < full; k++) await btn('Subir caja').tap(); await btn('Cruzar').tap(); c = await until(x => x.phase !== 'run'); if (c.phase !== 'stuck') fails.push(tag + ': con ruedas angostas debía atascarse (' + c.phase + ')');
      if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/charco-${l}.png` }); }
      await btn('Sacar el camión').tap(); c = await C(); if (c.phase !== 'edit') fails.push(tag + ': no se pudo sacar el camión'); }
    for (let trip = 0; trip < 8; trip++) {
      c = await C(); const s = solve(lv, c.left); if (!s) { fails.push(tag + ': sin solución'); break; }
      for (let k = c.boxes; k < s.boxes; k++) await btn('Subir caja').tap(); for (let k = c.boxes; k > s.boxes; k--) await btn('Bajar caja').tap();
      if (c.wide !== s.wide) await btn('Ruedas anchas').tap();
      for (const k of c.planks) if (!s.planks.includes(k)) await mud(k, lv.seg.length); for (const k of s.planks) if (!(await C()).planks.includes(k)) await mud(k, lv.seg.length);
      await btn('Cruzar').tap(); c = await until(x => x.phase !== 'run');
      if (c.phase === 'done') break; if (c.phase !== 'arrived') { fails.push(`${tag}: debía llegar (${JSON.stringify(c)})`); break; } await until(x => x.phase === 'edit');
    }
    if ((await C()).phase !== 'done') { fails.push(tag + ': no se completó'); break; }
    await page.waitForTimeout(1500); await close();
    if (i < LEVELS[l].length - 1) await btn('Siguiente').tap(); else if (!(await btn('Terminar').isVisible())) fails.push(tag + ': falta Terminar');
    await page.waitForTimeout(200);
  }
}
for (const t of ['Ruedas anchas', 'La tabla reparte el peso', 'Repartir la carga']) if (!cards.includes(t)) fails.push('faltó el descubrimiento ' + t);
await b.close(); srv.close();
if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('TODO OK (15 retos de Patrulla Charco)');
