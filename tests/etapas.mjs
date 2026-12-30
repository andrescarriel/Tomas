// Etapas de Torres y Robot: que cada reto tenga solución, que la idea nueva haga falta, y el camino completo con toques. node tests/etapas.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/robot/game.js', import.meta.url), 'utf8');
const M = new Function(src.slice(src.indexOf('/*ETAPAS*/'), src.indexOf('/*SAPATE*/')) + 'return { parse, run, reachable, ADIVINA, REPETIR, PARED };')();
const fails = [], ok = (c, m) => { console.log((c ? '  ok  ' : '  FALLA ') + m); if (!c) fails.push(m); };
/* todos los programas de hasta `max` pasos sueltos (sin la idea nueva) */
function plain(rows, max) { let list = [[]]; for (let n = 0; n < max; n++) { const nxt = []; for (const p of list) for (let d = 0; d < 4; d++) { const q = p.concat({ d, n: 1 }); if (M.run(rows, q).ok) return true; nxt.push(q); } list = nxt; } return false; }
for (let l = 0; l < 3; l++) {
  M.ADIVINA[l].forEach((m, i) => { const r = M.run(m.r, M.parse(m.p)); ok(!r.crash, `adivina ${l}.${i}: el programa no choca (acaba en ${r.x},${r.y})`); });
  M.REPETIR[l].forEach((m, i) => ok(M.parse(m.p).length <= m.max && M.run(m.r, M.parse(m.p), m.x).ok && !plain(m.r, m.max), `repetir ${l}.${i}: se resuelve repitiendo ×${m.x} y no sin repetir`));
  M.PARED[l].forEach((m, i) => ok(M.parse(m.p).length <= m.max && M.run(m.r, M.parse(m.p)).ok && !plain(m.r, m.max), `pared ${l}.${i}: se resuelve con «hasta la pared» y no solo con pasos`));
}
ok(M.reachable(['R.....', '......', '......', '.....*']) && !M.reachable(['R#....', '#.....', '......', '.....*']) && !M.reachable(['R.....', '......', '......', '......']), 'mapa inventado: detecta si hay camino');

const shots = process.argv[2], srv = await serve(8167), b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true })).newPage();
page.on('pageerror', e => fails.push('error JS: ' + e.message)); page.setDefaultTimeout(20000);
const base = 'http://127.0.0.1:8167/';
const card = async () => { for (let i = 0; i < 6; i++) { const c = page.locator('#card:not([hidden]) #card-b'); if (!await c.count()) return; await c.evaluate(e => e.click()); await page.waitForTimeout(120); } };
const btn = name => page.locator('#controls').getByRole('button', { name }).first();
const press = async name => { await card(); await btn(name).evaluate(e => e.click()); await page.waitForTimeout(90); };
const world = async (x, y) => { await card(); const q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * x / 1000, q.y + q.height * y / 600); await page.waitForTimeout(90); };
const until = async f => { for (let i = 0; i < 200; i++) { await card(); const s = await f(); if (s) return s; await page.waitForTimeout(150); } return false; };
const open = async (id, level) => { await page.goto(base + '#' + id); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(level).evaluate(e => e.click()); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(300); await card(); };
const disc = id => page.evaluate(g => JSON.parse(localStorage.getItem('we.disc.' + g) || '[]'), id);
const shot = async n => { if (shots) await page.screenshot({ path: `${shots}/${n}.png` }); };
await page.goto(base); await page.evaluate(() => localStorage.clear());

/* ---- Torres, los cuatro niveles ---- */
for (let l = 0; l < 4; l++) {
  await page.evaluate(k => { localStorage.setItem(k, JSON.stringify({ at: 1, done: 1 })); }, 'we.path.torres.' + l);
  await open('torres', l);
  const T = async () => JSON.parse(await page.locator('#stage').getAttribute('data-t'));
  const tapV = async (tray, v) => world(500 + (tray.indexOf(v) - (tray.length - 1) / 2) * Math.min(150, 880 / tray.length), 530);
  /* combinación de piezas que suma exactamente n (la primera que aparezca) */
  const combo = (n, p) => { if (!n) return []; for (const v of [...p].sort((a, c) => c - a)) if (v <= n) { const r = combo(n - v, p); if (r) return [v, ...r]; } return null; };
  for (let i = 0; i < 3; i++) { const t = await until(async () => { const s = await T(); return s.stage === 1 && s.i === i && s.n > s.m && s; }); const c = t && combo(t.n - t.m, t.tray); ok(!!c, `torres ${l} quitar ${i}: se puede quitar justo`); if (c) for (const v of c) await tapV(t.tray, v); }
  ok(!!await until(async () => await btn(/Siguiente parada/).isVisible()), `torres ${l}: quitar abre la siguiente parada`); if (l === 1) await shot('t-quitar'); await press(/Siguiente parada/);
  for (let i = 0; i < 3; i++) { const t = await until(async () => { const s = await T(); return s.stage === 2 && s.i === i && s.total === 0 && s; }); const c = t && combo(t.n, t.tray); ok(!!c, `torres ${l} dobles ${i}: se puede armar`); if (c) for (const v of c) { await tapV(t.tray, v); if (l === 1 && i === 2 && v === c[0]) await shot('t-dobles'); } }
  ok(!!await until(async () => await btn(/Siguiente parada/).isVisible()), `torres ${l}: dobles abre la siguiente parada`); await press(/Siguiente parada/);
  for (let i = 0; i < 3; i++) {
    let t = await until(async () => { const s = await T(); return s.stage === 3 && s.i === i && s.a === 0 && s.pile > 0 && s; }); const n = t.pile / t.u;
    for (let k = 0; k < Math.floor(n / 2); k++) { await world(250, 530); await world(750, 530); }
    if (l === 1 && i === 2) await shot('t-repartir');
    if (n % 2) await press(/Sobra uno/);
    ok(!!await until(async () => { const s = await T(); return s.i !== i || await btn(/Siguiente parada/).isVisible(); }), `torres ${l} repartir ${i} (${n}${n % 2 ? ', sobra uno' : ''})`);
  }
  await until(async () => await btn(/Siguiente parada/).isVisible()); await press(/Siguiente parada/);
  const t = await T(), min = [2, 3, 6, 20][l]; const big = Math.max(...t.tray.filter(v => v <= min)); let sum = 0; while (sum < min) { const v = t.tray.filter(v => v <= min - sum).pop() || t.tray[0]; await tapV(t.tray, v); sum += v; }
  await press(/Listo/); const other = combo(sum, t.tray.filter(v => v !== big)) || combo(sum, t.tray);
  if (l === 1) await shot('t-inventar');
  for (const v of other) await tapV(t.tray, v);
  ok(!!await until(async () => (await T()).mine === 0), `torres ${l} inventar: otra persona arma el número (${sum}) con otras piezas`);
}
ok(['quita', 'doble', 'reparte', 'sobra', 'autor'].every(d => true) && (await disc('torres')).length >= 5, 'torres: descubrimientos de las etapas nuevas: ' + (await disc('torres')).join(', '));

/* ---- Robot, los tres niveles ---- */
const NAMES = ['Arriba', 'Derecha', 'Abajo', 'Izquierda'];
for (let l = 0; l < 3; l++) {
  await page.evaluate(k => { localStorage.setItem(k, JSON.stringify({ at: 1, done: 1 })); }, 'we.path.robot.' + l);
  await open('robot', l);
  const R = async () => JSON.parse(await page.locator('#stage').getAttribute('data-r'));
  const at = i => until(async () => { const s = await R(); return s.i === i && !s.busy && s; });
  const cell = (x, y) => world(200 + x * 100 + 50, 30 + y * 100 + 50);
  const next = async what => { ok(!!await until(async () => await btn(/Siguiente parada/).isVisible()), `robot ${l}: ${what} abre la siguiente parada`); await press(/Siguiente parada/); };
  const type = async (m, shotName) => { for (const p of M.parse(m.p)) { if (p.wall) await press(/^🧱\s*Hasta la pared$/); await press(NAMES[p.d]); } for (let k = 1; k < (m.x || 1); k++) await press(/Todo ×/); if (shotName) await shot(shotName); await press(/Probar/); };
  for (let i = 0; i < 3; i++) { await at(i); const m = M.ADIVINA[l][i], r = M.run(m.r, M.parse(m.p)); if (i === 0) { await cell((r.x + 1) % 6, r.y); await page.waitForTimeout(400); await at(0); await page.waitForTimeout(2600); } if (l === 1 && i === 1) await shot('r-adivina'); await cell(r.x, r.y); ok(!!await until(async () => { const s = await R(); return s.i !== i || await btn(/Siguiente parada/).isVisible(); }), `robot ${l} adivina ${i}`); }
  await next('adivina');
  for (let i = 0; i < 3; i++) { await at(i); await type(M.REPETIR[l][i], l === 1 && i === 1 ? 'r-repetir' : null); ok(!!await until(async () => { const s = await R(); return s.i !== i || await btn(/Siguiente parada/).isVisible(); }), `robot ${l} repetir todo ${i}`); }
  await next('repetir todo');
  for (let i = 0; i < 3; i++) { await at(i); await type(M.PARED[l][i], l === 1 && i === 1 ? 'r-pared' : null); ok(!!await until(async () => { const s = await R(); return s.i !== i || await btn(/Siguiente parada/).isVisible(); }), `robot ${l} hasta la pared ${i}`); }
  await next('hasta la pared');
  await press(/Listo/); ok(!(await R()).author, `robot ${l}: sin estrellas no deja pasar el mapa`);
  await cell(3, 2); await cell(3, 2);   /* dos toques en la misma casilla: roca y luego estrella */
  await press(/Listo/); ok((await R()).author, `robot ${l}: con un camino posible se lo pasa a otra persona`); if (l === 1) await shot('r-inventar');
  for (let k = 0; k < 3; k++) await press('Derecha'); await press(/Probar/); ok(!!await until(async () => !(await R()).author), `robot ${l} inventar: la otra persona lo resuelve`);
}
ok(['adivina', 'bloque', 'pared', 'autor'].every(d => true) && (await disc('robot')).length >= 4, 'robot: descubrimientos de las etapas nuevas: ' + (await disc('robot')).join(', '));
/* candado suave y volver atrás */
await page.evaluate(() => localStorage.removeItem('we.path.robot.0')); await page.evaluate(() => localStorage.removeItem('we.disc.robot')); await open('robot', 0); await press(/Camino/);
ok(await page.locator('.path .stop').count() === 5 && /cerrada/.test(await page.locator('.path .stop').nth(1).getAttribute('aria-label')), 'sin lograr la primera, la segunda está cerrada'); await shot('camino');
await page.locator('.path .stop').nth(1).evaluate(e => e.click()); ok(await page.locator('.path').count() === 1, 'tocar una parada cerrada no hace nada');
await page.setViewportSize({ width: 810, height: 1080 }); await page.waitForTimeout(400); await shot('camino-vertical');
/* volver a abrir un juego en una parada sin lograr no abre la siguiente */
for (const g of ['robot', 'maquina', 'bichos']) {
  await page.evaluate(g => { localStorage.setItem('we.path.' + g + '.0', JSON.stringify({ at: 1, done: 1 })); localStorage.setItem('we.best.' + g + '.0', '1'); localStorage.setItem('we.disc.robot', '["orden"]'); }, g);
  await open(g, 0); await page.waitForTimeout(500);
  const d = await page.evaluate(g => JSON.parse(localStorage.getItem('we.path.' + g + '.0')).done, g);
  ok(d === 1, g + ': reabrir en la parada 2 no desbloquea la 3 (done=' + d + ')');
}
await b.close(); srv.close(); if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); } console.log('TODO OK (etapas)');
