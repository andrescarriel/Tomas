// El huerto: las reglas (cuidar bien cosecha, descuidar pierde) y los 9 retos jugados con toques. node tests/huerto.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/huerto/game.js', import.meta.url), 'utf8');
const { PLANTS, ROUNDS, newPot, day, GOAL } = new Function(src.slice(src.indexOf('const GOAL'), src.indexOf('/*MIS*/')) + 'return { PLANTS, ROUNDS, newPot, day, GOAL };')();
const fails = [], ok = (c, m) => { console.log((c ? '  ok  ' : '  FALLA ') + m); if (!c) fails.push(m); };
/* jardinero: elige el lugar y cuántas gotas agregar para que hoy sea un día bueno */
const care = (p, w) => { for (const sun of [PLANTS[p.kind].sun, !PLANTS[p.kind].sun]) for (let n = 0; n <= 6 - p.water; n++) { const q = day({ ...p, sun, water: p.water + n }, w); if (!q.why) return { sun, n }; } return { sun: PLANTS[p.kind].sun, n: 0 }; };
for (const [l, set] of ROUNDS.entries()) for (const [i, r] of set.entries()) {
  let pots = r.pots.map(([k, s]) => newPot(k, s)), d = 0;
  while (d < 20 && !pots.every(p => p.grow >= GOAL)) { const w = r.sky ? r.sky[d % r.sky.length] : 'sol'; pots = pots.map(p => { const c = care(p, w); return day({ ...p, sun: c.sun, water: p.water + c.n }, w); }); d++; }
  let lazy = r.pots.map(([k, s]) => newPot(k, s)); for (let k = 0; k < 20; k++) lazy = lazy.map(p => day(p, r.sky ? r.sky[k % r.sky.length] : 'sol'));
  ok(pots.every(p => p.grow >= GOAL && !p.dead) && !lazy.every(p => p.grow >= GOAL), `nivel ${l} reto ${i}: cuidando se cosecha en ${d} días; sin hacer nada no`);
}
let flood = newPot('girasol', true); for (let k = 0; k < 6; k++) flood = day({ ...flood, water: 6 }, 'sol'); ok(flood.dead && flood.why === 'ahogada', 'regar de más pierde la planta por ahogo');
const shots = process.argv[2], srv = await serve(8163), b = await chromium.launch(), cards = [];
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
const G = async () => JSON.parse(await page.locator('#stage').getAttribute('data-g'));
const btn = n => page.locator('#controls').getByRole('button', { name: new RegExp(n + '$') });
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 8) { cards.push(await page.locator('#card-h').textContent()); await c.tap(); await page.waitForTimeout(200); } };
const potTap = async i => { const g = await G(), p = g.pots[i], x = (p.sun ? 715 : 235) + (i - (g.pots.length - 1) / 2) * 165, q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * x / 1000, q.y + q.height * 440 / 600); await page.waitForTimeout(60); };
const pass = async () => { await btn('Pasar el día').tap(); for (let i = 0; i < 60 && (await G()).phase === 'night'; i++) await page.waitForTimeout(100); await page.waitForTimeout(100); await close(); };
await page.goto('http://127.0.0.1:8163/#huerto'); await page.waitForSelector('#stage canvas'); await page.evaluate(() => localStorage.clear());
for (let l = 0; l < 3; l++) {
  await page.goto('http://127.0.0.1:8163/#huerto'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(l).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(300);
  for (let i = 0; i < 3; i++) {
    let g = await G(); ok(g.i === i, `nivel ${l} reto ${i} abierto`);
    if (l === 0 && i === 0) {
      await potTap(0); ok((await G()).pots[0].water === 2, 'tocar la maceta riega'); await btn('Deshacer').tap(); ok((await G()).pots[0].water === 1, '«Deshacer» devuelve el día');
      await pass(); await pass(); g = await G(); ok(g.pots[0].why === 'seca' && g.phase === 'edit', 'sin agua, la planta lo muestra antes de perderse'); if (shots) await page.screenshot({ path: `${shots}/hu-seca.png` });
      await pass(); g = await G(); ok(g.phase === 'lost' && await btn('Sembrar otra vez').isVisible(), 'al tercer día se pierde y se puede sembrar otra vez'); if (shots) await page.screenshot({ path: `${shots}/hu-perdida.png` });
      await btn('Sembrar otra vez').tap(); ok((await G()).day === 0, 'empieza de nuevo');
    }
    for (let d = 0; d < 20; d++) {
      g = await G(); if (g.phase !== 'edit') break;
      for (let k = 0; k < g.pots.length; k++) {
        const p = (await G()).pots[k]; if (p.grow >= GOAL) continue; const c = care(p, g.sky);
        if (c.sun !== p.sun) { await btn('Sol o sombra').tap(); await potTap(k); }
        if (c.n) { if (l) await btn('Regar').tap(); for (let n = 0; n < c.n; n++) await potTap(k); }
      }
      if (shots && d === 2) { await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/hu-${l}-${i}.png` }); }
      await pass();
    }
    g = await G(); ok(g.phase === 'won', `nivel ${l} reto ${i}: cosecha en ${g.day} días`); await page.waitForTimeout(1600); await close(); if (shots && i === 2) await page.screenshot({ path: `${shots}/hu-${l}-fin.png` });
    if (i < 2) await btn('Otra semilla').tap(); else ok(await btn('Terminar').isVisible(), 'al final: «Terminar»'); await page.waitForTimeout(200);
  }
}
for (const t of ['De semilla a cosecha', 'Guarda su agua', 'No todas quieren sol', 'La lluvia también riega']) ok(cards.includes(t), 'descubrimiento: ' + t);
await b.close(); srv.close(); if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); } console.log('TODO OK (huerto)');
