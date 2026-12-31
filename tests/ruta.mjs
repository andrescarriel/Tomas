// La ruta de los carritos: los 144 pedidos se pueden cumplir y piden algo; recorrido tocando los 4 lugares en los 3 niveles
// (vista sin 3D, para que dure poco); luego un pedido de cada tipo en 3D, el taller y el guardado. Estima la duración por lugar.
// node tests/ruta.mjs [carpeta para capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/ruta/game.js', import.meta.url), 'utf8');
const { mission, check, predict } = new Function(src.slice(src.indexOf('/*SIM*/'), src.indexOf('/*FIN*/')) + 'return { mission, check, predict };')();
const out = process.argv[2], fails = [], ok = (c, t) => { if (!c) fails.push(t); };

/* toques que cumplen un pedido desde su estado inicial */
function solve(m) {
  const t = [], rep = (id, n) => { for (let i = 0; i < n; i++) t.push(id); };
  if (m.t === 'juntar') { rep('p0', m.a); rep('p1', m.b); }
  else if (m.t === 'completar') rep('p0', m.n - m.a);
  else if (m.t === 'bolsas') { const s = [1, 2, 3, 4, 5, 6, 7].map(b => [0, 1, 2].filter(k => b & (1 << k))).find(s => s.reduce((a, k) => a + m.piles[k], 0) === m.n); if (s) s.forEach(k => t.push('p' + k)); }
  else if (m.mode === 'take') rep('c0', m.t === 'dejar' ? m.n - m.k : m.k);
  else if (m.t === 'repartir') for (let c = 0; c < m.nc; c++) rep('c' + c, m.k);
  else for (let c = m.t === 'copiar' ? 1 : 0; c < m.nc; c++) rep('c' + c, m.k);
  return t;
}
function apply(m, taps) {
  const carts = m.carts.slice(), piles = m.piles.slice();
  for (const id of taps) { const k = +id.slice(1); if (m.mode === 'load') { piles[k]--; carts[0]++; } else if (m.mode === 'bags') { carts[0] += piles[k]; piles[k] = 0; } else if (m.mode === 'take') { carts[0]--; piles[0]++; } else { piles[0]--; carts[k]++; } }
  return { carts, piles };
}
/* a) el generador */
const secs = {};
for (let p = 0; p < 4; p++) for (let l = 0; l < 3; l++) { let s = 0; for (let i = 0; i < [14, 12, 12][l]; i++) {
  const m = mission(p, l, i), tag = `lugar ${p} nivel ${l} pedido ${i} (${m.t})`, taps = solve(m), end = apply(m, taps);
  ok(!check(m, end.carts, end.piles), tag + ': la solución no cumple: ' + check(m, end.carts, end.piles));
  ok(check(m, m.carts, m.piles), tag + ': ya viene cumplido');
  ok(end.carts.concat(end.piles).every(v => v >= 0), tag + ': cantidades negativas');
  ok(Math.max(...end.carts, ...end.piles) <= [15, 25, 45][l], tag + ': demasiadas cosas a la vez ' + JSON.stringify(m));
  /* estimación a paso de niño: escuchar el pedido 8 s, predecir 6 s, 2,5 s por toque (mira y cuenta), comprobar y viajar 7 s */
  s += 8 + (l && predict(m) ? 6 : 0) + 2.5 * taps.length + 7;
} secs[p + '-' + l] = Math.round(s / 6) / 10; }
console.log('minutos estimados por lugar y nivel (no medidos con un niño):', JSON.stringify(secs));

/* b) recorrido tocando */
const PORT = +process.env.PORT || 8170, srv = await serve(PORT), b = await chromium.launch();
const open = async flat => {
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), page = await ctx.newPage();
  page.on('pageerror', e => fails.push('error JS: ' + e.message));
  await page.addInitScript(f => { window.WE_KEEPQ = 1; if (f) window.WE_NO3D = 1; }, flat);
  await page.goto('http://127.0.0.1:' + PORT + '/'); await page.evaluate(() => localStorage.setItem('we.variant', '0'));
  await page.goto('http://127.0.0.1:' + PORT + '/#ruta'); await page.reload();
  return page;
};
const st = async page => JSON.parse(await page.locator('#stage').getAttribute('data-r') || '{}');
const close = async page => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 10) { await c.tap(); await page.waitForTimeout(100); } };
let T = 14; const ready = async (page, i) => { for (let n = 0; n < 600; n++) { await close(page); const s = await st(page); if (s.i === i && (s.phase === 'juego' || s.phase === 'piensa')) return s; if (s.phase === 'fin' && i === T) return s; await page.waitForTimeout(100); } fails.push('no llegó el pedido ' + i + ': ' + JSON.stringify(await st(page))); return null; };
const answer = async page => { if ((await st(page)).phase === 'piensa') await page.locator('#ask button').first().tap(); };
const listo = page => page.locator('#controls').getByRole('button', { name: /Listo/ }).tap();

if (!process.env.SOLO3D) {
  const page = await open(true);
  for (let l = 0; l < 3; l++) {
    T = [14, 12, 12][l]; await page.locator('#levels button').nth(l).tap(); await page.waitForTimeout(300);
    for (let p = 0; p < 4; p++) {
      for (let i = 0; i < T; i++) {
        const s = await ready(page, i); if (!s) break;
        ok(s.p === p, `nivel ${l}: se esperaba el lugar ${p} y está en ${s.p}`);
        await answer(page);
        if (i === 0) { await listo(page); ok((await st(page)).i === 0 && (await st(page)).phase === 'juego', `nivel ${l} lugar ${p}: un error no debe cambiar de pedido`); }
        const sol = s.m.mode === 'bags' || s.m.mode === 'load' || s.m.mode === 'take' || s.m.mode === 'deal' ? solve(s.m) : [];
        for (const id of sol) await page.locator(`#stage [data-id="${id}"]`).tap();
        await listo(page);
        const t = await st(page); ok(t.phase === 'viaje', `lugar ${p} nivel ${l} pedido ${i} (${s.m.t}): no se cumplió ${JSON.stringify(t)}`);
        if (t.phase !== 'viaje') break;
      }
      const f = await ready(page, T); if (!f) break;
      await close(page); await page.waitForTimeout(200); await close(page);
      if (p < 3) await page.locator('#controls').getByRole('button', { name: /Siguiente lugar/ }).tap();
      console.log(`  ok  nivel ${l} lugar ${p}: ${T} pedidos, ${f.coins} monedas`);
    }
  }
  /* guardado: recargar conserva monedas y avance */
  const before = await page.evaluate(() => localStorage.getItem('we.keep.ruta'));
  await page.reload(); await page.waitForSelector('#stage [data-id], #controls button'); await page.waitForTimeout(400);
  ok(JSON.parse(before).coins === 304 && (await st(page)).coins === 304, 'al recargar no se conservan las monedas: ' + before);
  /* taller */
  await page.locator('#controls').getByRole('button', { name: /Taller/ }).tap();
  const item = page.locator('#stage [data-item="g2"]'); await item.tap(); ok((await st(page)).coins === 304, 'un solo toque no debe comprar'); await item.tap(); ok((await st(page)).coins === 298, 'no se compró la pinza');
  if (out) await page.screenshot({ path: `${out}/taller.png` });
  await page.close();
}
/* c) en 3D, tocando la escena: el primer pedido de cada lugar en el nivel Explorador */
{
  const page = await open(false);
  for (let p = 0; p < 4; p++) {
    await page.evaluate(p => { localStorage.setItem('we.path.ruta.0', JSON.stringify({ at: p, done: 3 })); }, p);
    await page.reload(); await page.waitForSelector('#stage canvas'); const s = await ready(page, 0); if (!s) break;
    await page.waitForTimeout(1500);
    if (out) await page.screenshot({ path: `${out}/3d-${p}-inicio.png` });
    for (const id of solve(s.m)) { const [x, y] = await page.evaluate(id => document.querySelector('#stage').ruta.at(id), id), q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * x, q.y + q.height * y); await page.waitForTimeout(350); }
    await page.waitForTimeout(1500); if (out) await page.screenshot({ path: `${out}/3d-${p}-lleno.png` });
    for (let n = 0; n < 40 && (await st(page)).phase === 'juego'; n++) { await listo(page); await page.waitForTimeout(400); }
    const t = await st(page); ok(t.i >= 0 && t.phase !== 'juego', `3D lugar ${p}: tocando la escena no se cumplió ${JSON.stringify(t)}`);
    ok(await ready(page, 1), `3D lugar ${p}: no llegó el segundo pedido`);
  }
  await page.goto('http://127.0.0.1:' + PORT + '/'); await page.waitForTimeout(500); ok(!await page.locator('#stage canvas').count(), 'al salir quedó la escena');
}
await b.close(); srv.close();
if (fails.length) { console.error('FALLÓ\n- ' + fails.slice(0, 25).join('\n- ')); process.exit(1); }
console.log('TODO OK (ruta)');
