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
const shots = process.argv[2], srv = await serve(8165), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), cards = new Set();
const page = await (await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message)); page.on('console', m => { if (m.type() === 'error') fails.push('consola: ' + m.text().slice(0, 200)); });
page.setDefaultTimeout(90000);
const V = async () => JSON.parse(await page.locator('#stage').getAttribute('data-v'));
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 8) { cards.add(await page.locator('#card-h').textContent()); await c.tap(); await page.waitForTimeout(150); } };
const idle = async () => { for (let i = 0; i < 300; i++) { await close(); await page.waitForTimeout(150); if (!(await V()).busy) return; } };
const btn = async n => { await close(); await page.locator('#controls').getByRole('button', { name: new RegExp(n) }).tap(); await idle(); };
/* toca donde la escena dice que está la cosa; si queda fuera de la pantalla, camina hacia ese lado */
const touch = async f => { await idle(); await page.waitForTimeout(500);
  for (let i = 0; i < 9; i++) { const s = await V(), [fx, fy] = f(s.at), q = await page.locator('#stage canvas').boundingBox(); const at = (x, y) => page.touchscreen.tap(q.x + q.width * x, q.y + q.height * y);
    if (fx > .05 && fx < .95 && fy > 0 && fy < 1) { await at(fx, fy); await page.waitForTimeout(200); return idle(); }
    await at(fx <= .05 ? .08 : .92, s.at.ground[1]); await idle(); await page.waitForTimeout(600); } };
const shot = async n => { if (shots) { await page.evaluate(() => { window.WE_KEEPQ = 1; }); await page.waitForTimeout(900); await page.screenshot({ path: `${shots}/${n}.png` }); } };
const fast = () => page.evaluate(() => { window.WE_SPEED = 12; });
const open = async () => { await page.waitForSelector('#stage canvas'); await page.waitForSelector('#stage[data-v]'); await fast(); await page.waitForTimeout(800); };
await page.goto('http://127.0.0.1:8165/#valle'); await page.waitForSelector('#stage canvas'); await page.evaluate(() => localStorage.clear());
for (const l of (process.env.NIVELES === 'no' ? [] : (process.env.NIVELES || '012').split('').map(Number))) {
  await page.goto('http://127.0.0.1:8165/#valle'); await page.reload(); await open(); await page.locator('#levels button').nth(l).tap(); await page.waitForTimeout(500); await open();
  ok((await V()).m === 0, `nivel ${l + 1}: empieza dormido`); await shot(`va-${l}-0`);
  await btn('Vamos');
  await btn('Soltar'); await page.waitForTimeout(900); await idle(); ok((await V()).m === 1 && (await V()).phase === 'juego', 'soltar sin arreglar no basta');
  const D = DITCH[l], sol = solve(D).cells;
  for (let i = 0; i < sol.length; i++) { let h = D.cells[i]; if (h === sol[i]) continue; await btn(sol[i] < h ? 'Cavar' : 'Tapar'); while (h !== sol[i]) { await touch(a => a.cells[i]); h += sol[i] < h ? -1 : 1; } }
  ok(JSON.stringify((await V()).cells) === JSON.stringify(sol), 'la pala cambia el cauce donde se toca'); await shot(`va-${l}-1`);
  await btn('Soltar'); for (let i = 0; i < 60 && (await V()).phase !== 'listo'; i++) { await page.waitForTimeout(300); await close(); } await close(); ok((await V()).phase === 'listo', 'misión del agua cumplida'); await shot(`va-${l}-2`);
  await btn('Seguir');
  const S = SEEDS[l], good = S.spots.map((k, i) => [k, i]).filter(([k]) => k === 'humedo').slice(0, S.need), bad = S.spots.indexOf('seco');
  await touch(a => a.spots[bad]); await btn('Esperar'); await page.waitForTimeout(1500); await close(); ok((await V()).sprout.length === 0, 'en tierra seca no brota');
  await btn('Sembrar'); for (const [, i] of good) await touch(a => a.spots[i]);
  await shot(`va-${l}-3`); await btn('Esperar'); for (let i = 0; i < 40 && (await V()).phase !== 'listo'; i++) { await page.waitForTimeout(300); await close(); } await page.waitForTimeout(1500); await close(); ok((await V()).phase === 'listo', 'misión de las semillas cumplida');
  if (l === 0) { await page.reload(); await open(); ok((await V()).m === 3, 'al volver, el progreso está guardado'); } else await btn('Seguir');
  await touch(a => a.animals[0]); await page.waitForTimeout(600); await shot(`va-${l}-4`);
  await btn('Flores'); await touch(a => a.homes.orilla); ok(!(await V()).homes.orilla, 'una casa equivocada no atrae a nadie');
  for (const a of ANIMALS) { await btn({ tronco: 'Tronco', flores: 'Flores', nido: 'Casita' }[a.item]); await touch(at => at.homes[a.spot]); await page.waitForTimeout(600); await close(); const s = await V(); ok(!!s.homes[a.spot], `la casa de ${a.name} queda puesta` + (s.homes[a.spot] ? '' : ' ' + JSON.stringify({ x: s.x, tool: s.tool, at: s.at.homes[a.spot], m: s.m }))); }
  await page.waitForTimeout(2500); await close(); const s = await V(); ok(s.m === 4 && Object.keys(s.homes).length === 3, `nivel ${l + 1}: el valle despertó`);
  await idle(); await shot(`va-${l}-fin`); console.log('  gl', JSON.stringify((await V()).gl));
}
console.log('descubrimientos:', [...cards].join(' | '));
/* ——— zona 2, la montaña: cada misión se puede pasar y ninguna se gana sin tocar nada ——— */
const M2 = new Function(src.slice(src.indexOf('const COVERS'), src.indexOf('/*MIS*/')) + 'return { MOUNT, solveMount, melt };')();
M2.MOUNT.forEach((list, L) => list.forEach((mi, i) => {
  let sizes = mi.blocks.map(x => x.size), lazy = true; for (const w of mi.days) { const out = sizes.map((z, k) => M2.melt(mi.blocks[k], z, '', w)), sum = out.reduce((a, x) => a + x, 0); if (sum < mi.lo || sum > mi.hi) lazy = false; sizes = sizes.map((z, k) => z - out[k]); }
  ok(!!M2.solveMount(mi) && !lazy, `montaña nivel ${L + 1} misión ${i + 1}: tiene solución y sin hacer nada no se gana`);
}));
for (const L of [0, 2]) {
  await page.evaluate(l => { localStorage.setItem('we.path.valle.' + l, JSON.stringify({ at: 1, done: 1 })); const k = JSON.parse(localStorage.getItem('we.keep.valle') || '{}'); delete k['m' + l]; localStorage.setItem('we.keep.valle', JSON.stringify(k)); }, L);
  await page.goto('http://127.0.0.1:8165/#valle'); await page.reload(); await open(); await page.locator('#levels button').nth(L).tap(); await open();
  for (let n = 0; n < 3; n++) {
    await close(); const plan = M2.solveMount(M2.MOUNT[L][n]);
    ok((await V()).zone === 1 && (await V()).m === n, `montaña nivel ${L + 1}: misión ${n + 1} abierta`);
    if (n === 0) { await btn('Pasar el día'); await page.waitForTimeout(1500); ok((await V()).last !== 'ok' && (await V()).m === 0, 'pasar el día sin hacer nada no alcanza, y se puede repetir'); await page.waitForTimeout(1500); }
    for (let d = 0; d < plan.length; d++) {
      for (let i = 0; i < plan[d].length; i++) for (let t = 0; t < 3; t++) { await idle(); const v = await V(); if (v.covers[i] === plan[d][i]) break; const q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * v.at.blocks[i][0], q.y + q.height * v.at.blocks[i][1]); await page.waitForTimeout(350); }
      await shot(`montana-${L}-${n}-${d}`); await btn('Pasar el día'); await page.waitForTimeout(600); await idle();
    }
    await page.waitForTimeout(1500); await close(); await idle();
  }
  ok((await V()).m === 3, `montaña nivel ${L + 1}: las tres misiones se logran`); await shot(`montana-${L}-fin`);
}
await b.close(); srv.close(); if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); } console.log('TODO OK (valle)');
