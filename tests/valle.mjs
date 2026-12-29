// El valle dormido: el cauce (modelo) y la aventura completa con toques en los tres niveles. node tests/valle.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/valle/game.js', import.meta.url), 'utf8');
const { DITCH, SEEDS, ANIMALS, flow, HMAX } = new Function(src.slice(src.indexOf('const DITCH'), src.indexOf('/*MIS*/')) + 'return { DITCH, SEEDS, ANIMALS, flow, HMAX };')();
const fails = [], ok = (c, m) => { console.log((c ? '  ok  ' : '  FALLA ') + m); if (!c) fails.push(m); };
const solve = D => { let best = null; (function rec(i, cells, cost) { if (best && cost >= best.cost) return; if (i === cells.length) { if (flow(D.h0, cells, D.water).ok) best = { cost, cells }; return; } for (let h = 0; h <= HMAX; h++) { const k = cells.slice(); k[i] = h; rec(i + 1, k, cost + Math.abs(h - D.cells[i])); } })(0, D.cells.slice(), 0); return best; };
ok(!flow(4, [5], 9).ok, 'el agua no sube por encima de donde salió');
ok(flow(4, [1, 2], 1).ok && !flow(4, [0, 2], 1).ok, 'un hoyo se llena antes de seguir y gasta agua');
DITCH.forEach((D, l) => ok(!flow(D.h0, D.cells, D.water).ok && solve(D), `nivel ${l + 1}: el cauce empieza cortado y tiene arreglo (${solve(D).cost} paladas)`));
const shots = process.argv[2], srv = await serve(8165), b = await chromium.launch(), cards = new Set();
const page = await (await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
const V = async () => JSON.parse(await page.locator('#stage').getAttribute('data-v'));
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 8) { cards.add(await page.locator('#card-h').textContent()); await c.tap(); await page.waitForTimeout(150); } };
const idle = async () => { for (let i = 0; i < 200; i++) { await close(); await page.waitForTimeout(120); if (!(await V()).busy) return; } };
const btn = async n => { await close(); await page.locator('#controls').getByRole('button', { name: new RegExp(n) }).tap(); await idle(); };
/* toca un punto del mundo; si está fuera de pantalla, camina hacia allá */
const world = async (x, y) => { const q = await page.locator('#stage canvas').boundingBox(); const at = sx => page.touchscreen.tap(q.x + q.width * sx / 1000, q.y + q.height * y / 600);
  for (let i = 0; i < 8; i++) { await idle(); const s = await V(), sx = x - s.cam; if (sx > 30 && sx < 970) { await at(sx); await page.waitForTimeout(150); return idle(); } const q2 = sx < 30 ? 60 : 940; await page.touchscreen.tap(q.x + q.width * q2 / 1000, q.y + q.height * 330 / 600); await page.waitForTimeout(200); } };
const shot = async n => { if (shots) await page.screenshot({ path: `${shots}/${n}.png` }); };
const SEEDX = i => 1745 + i * 92, SPOT = { orilla: [1130, 514], pradera: [1960, 466], arbol: [2470, 290] }, WAITX = i => 2545 + i * 88;
await page.goto('http://127.0.0.1:8165/#valle'); await page.waitForSelector('#stage canvas'); await page.evaluate(() => localStorage.clear());
for (let l = 0; l < 3; l++) {
  await page.goto('http://127.0.0.1:8165/#valle'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(l).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400);
  await page.evaluate(() => { window.WE_SPEED = 3; });
  ok((await V()).m === 0, `nivel ${l + 1}: empieza dormido`); await shot(`va-${l}-0`);
  await btn('Vamos');
  await btn('Soltar'); await page.waitForTimeout(600); await idle(); ok((await V()).m === 1 && (await V()).phase === 'juego', 'soltar sin arreglar no basta');
  const D = DITCH[l], sol = solve(D).cells;
  for (let i = 0; i < sol.length; i++) { let h = D.cells[i]; if (h === sol[i]) continue; await btn(sol[i] < h ? 'Cavar' : 'Tapar'); while (h !== sol[i]) { await world(330 + 88 * (i + .5), 520); h += sol[i] < h ? -1 : 1; } }
  ok(JSON.stringify((await V()).cells) === JSON.stringify(sol), 'la pala cambia el cauce donde se toca'); await shot(`va-${l}-1`);
  await btn('Soltar'); for (let i = 0; i < 40 && (await V()).phase !== 'listo'; i++) { await page.waitForTimeout(250); await close(); } await close(); ok((await V()).phase === 'listo', 'misión del agua cumplida'); await shot(`va-${l}-2`);
  await btn('Seguir');
  const S = SEEDS[l], good = S.spots.map((k, i) => [k, i]).filter(([k]) => k === 'humedo').slice(0, S.need), bad = S.spots.indexOf('seco');
  await world(SEEDX(bad), 500); await btn('Esperar'); await page.waitForTimeout(700); await close(); ok((await V()).sprout.length === 0, 'en tierra seca no brota');
  await btn('Sembrar'); for (const [, i] of good) await world(SEEDX(i), 500);
  await shot(`va-${l}-3`); await btn('Esperar'); for (let i = 0; i < 20 && (await V()).phase !== 'listo'; i++) { await page.waitForTimeout(250); await close(); } await page.waitForTimeout(800); await close(); ok((await V()).phase === 'listo', 'misión de las semillas cumplida');
  if (l === 0) { await page.reload(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(500); await page.evaluate(() => { window.WE_SPEED = 3; }); ok((await V()).m === 3, 'al volver, el progreso está guardado'); } else await btn('Seguir');
  await world(WAITX(0), 450); await shot(`va-${l}-4`);
  await btn('Flores'); await world(...SPOT.orilla); ok(!(await V()).homes.orilla, 'una casa equivocada no atrae a nadie');
  for (const a of ANIMALS) { await btn({ tronco: 'Tronco', flores: 'Flores', nido: 'Casita' }[a.item]); await world(...SPOT[a.spot]); await page.waitForTimeout(300); await close(); }
  await page.waitForTimeout(1200); await close(); const s = await V(); ok(s.m === 4 && Object.keys(s.homes).length === 3, `nivel ${l + 1}: el valle despertó`);
  await world(1400, 330); await page.waitForTimeout(600); await shot(`va-${l}-fin`);
}
console.log('descubrimientos:', [...cards].join(' | '));
await b.close(); srv.close(); if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); } console.log('TODO OK (valle)');
