// Guardianes del huerto: equilibrio (sin defender se pierde, jugando bien se gana) y el juego con toques. node tests/bichos.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/bichos/game.js', import.meta.url), 'utf8');
const S = new Function(src.slice(src.indexOf('const COLS'), src.indexOf('/*MIS*/')) + 'return { KINDS, LEVELS, rules, newGame, plant, step, at, cx };')();
const { KINDS, LEVELS, rules, newGame, plant, step, at, cx } = S, fails = [], ok = (c, m) => { console.log((c ? '  ok  ' : '  FALLA ') + m); if (!c) fails.push(m); };
/* una jugada razonable: girasol atrás, defensa donde viene un bicho, después las plantas de la meta. Devuelve [planta, fila, columna] o null */
function move(g) {
  const L = LEVELS[g.l], have = k => g.plants.filter(p => p.kind === k).length, free = (r, cols) => cols.find(c => !at(g, r, c));
  const put = (k, r, cols) => { const c = free(r, cols); return c !== undefined && g.seeds >= KINDS[k].cost ? [k, r, c] : null; };
  const any = (k, cols) => { for (let r = 0; r < L.rows; r++) { const m = put(k, r, cols); if (m) return m; } return null; };
  if (!have('girasol')) return put('girasol', 0, [0, 1]);
  for (const b of g.bugs) {
    if (b.type === 'pulgon') { if (!g.plants.some(p => p.kind === 'mariquita' && p.row === b.row)) return put('mariquita', b.row, [3, 2, 4]); continue; }
    if (!g.plants.some(p => p.row === b.row && ['espanta', 'trampa', 'menta'].includes(p.kind) && cx(p.col) < b.x + 40)) return put(L.cards.includes('trampa') && g.seeds >= 3 ? 'trampa' : 'espanta', b.row, [4, 3, 2].filter(c => cx(c) < b.x));
  }
  if (L.bird && !have('espanta') && g.seeds >= 2) return put('espanta', 1, [3, 2]);
  if (have('girasol') < 2 && g.seeds >= 2) return any('girasol', [0, 1]);
  for (const k of L.goal) if (!have(k)) return any(k, [1, 0, 2]);
  return null;
}
for (let l = 0; l < 3; l++) for (let r = 0; r < 3; r++) {
  const run = f => { const g = newGame(l, r); plant(g, 'girasol', 0, 0); let acc = 0; while (g.state === 'play' && g.t < 400) { step(g, .05); g.events.length = 0; acc += .05; if (acc > 1.5) { acc = 0; f(g); } } return g; };
  const good = run(g => { const m = move(g); if (m) plant(g, ...m); }), lazy = run(() => {});
  const sow = run(g => { const L = LEVELS[l], k = L.goal.find(k => !g.plants.some(p => p.kind === k)); if (k) for (let row = 0; row < L.rows; row++) { const c = [1, 0, 2, 3].find(c => !at(g, row, c)); if (c !== undefined && plant(g, k, row, c)) break; } });
  ok(good.state === 'won' && lazy.state === 'lost' && sow.state === 'lost', `nivel ${l} huerto ${r}: defendiendo se gana (${Math.round(good.t)} s); sin defender se pierde`);
}
/* etapas nuevas: con la idea de la etapa bien usada se gana; sin defender se pierde */
function smart(g) {
  const L = g.L, have = k => g.plants.filter(p => p.kind === k).length, free = (r, cols) => cols.find(c => !at(g, r, c));
  const put = (k, r, cols) => { const c = free(r, cols); return c !== undefined && g.seeds >= KINDS[k].cost ? [k, r, c] : null; };
  const any = (k, cols) => { for (let r = 0; r < L.rows; r++) { const m = put(k, r, cols); if (m) return m; } return null; };
  if (!have('girasol')) return put('girasol', 0, [0, 1]);
  for (const b of g.bugs) {
    const ahead = [4, 3, 2].filter(c => cx(c) < b.x - 30);
    if (b.type === 'caracol') { if (!g.plants.some(p => p.row === b.row && p.kind === 'piedras' && cx(p.col) < b.x)) return put('piedras', b.row, ahead); continue; }
    if (g.plants.filter(p => p.row === b.row && ['espanta', 'trampa', 'menta'].includes(p.kind) && cx(p.col) < b.x + 40).length < (b.type === 'brinca' && !b.jumped ? 2 : 1)) return put(L.cards.includes('trampa') && g.seeds >= 3 ? 'trampa' : 'espanta', b.row, ahead);
  }
  if (have('girasol') < 2 && g.seeds >= 2) return any('girasol', [0, 1]);
  for (const k of L.goal) if (!have(k)) {
    if (!L.bees || k === 'girasol') return any(k, [1, 0, 2]);
    for (const s of g.plants.filter(p => p.kind === 'girasol')) { const m = put(k, s.row, [s.col + 1, s.col - 1, s.col + 2, s.col - 2].filter(c => c >= 0 && c < 6)); if (m) return m; }
    return null;
  }
  return null;
}
for (let s = 1; s <= 4; s++) for (let l = 0; l < 3; l++) for (let r = 0; r < 3; r++) {
  const run = f => { const g = newGame(l, r, s); plant(g, 'girasol', 0, 0); let acc = 0; while (g.state === 'play' && g.t < 300) { step(g, .05); g.events.length = 0; acc += .05; if (acc > 1.5) { acc = 0; f(g); } } return g; };
  const good = run(g => { const m = smart(g); if (m) plant(g, ...m); }), lazy = run(() => {}), sow = run(g => { const k = g.L.goal.find(k => !g.plants.some(p => p.kind === k)); if (k) for (let row = 0; row < g.L.rows; row++) { const c = [1, 0, 2, 3].find(c => !at(g, row, c)); if (c !== undefined && plant(g, k, row, c)) break; } });
  ok(good.state === 'won' && lazy.state === 'lost' && sow.state !== 'won', `etapa ${s} nivel ${l} huerto ${r}: defendiendo se gana (${Math.round(good.t)} s); sin defender no`);
}
const shots = process.argv[2], srv = await serve(8164), b = await chromium.launch(), cards = [];
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
const B = async () => JSON.parse(await page.locator('#stage').getAttribute('data-b'));
const btn = n => page.locator('#controls').getByRole('button', { name: new RegExp(n) });
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 8) { cards.push(await page.locator('#card-h').textContent()); await c.tap(); await page.waitForTimeout(150); } };
const cell = async (l, row, col) => { const q = await page.locator('#stage canvas').boundingBox(), y = [[330], [260, 430], [190, 330, 470]][l][row]; await page.touchscreen.tap(q.x + q.width * cx(col) / 1000, q.y + q.height * y / 600); await page.waitForTimeout(50); };
await page.goto('http://127.0.0.1:8164/#bichos'); await page.waitForSelector('#stage canvas'); await page.evaluate(() => localStorage.clear());
for (let l = 0; l < 3; l++) {
  await page.goto('http://127.0.0.1:8164/#bichos'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(l).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(300);
  if (l === 0) {
    let s = await B(); await page.waitForTimeout(1500); ok((await B()).bugs.length === 0, 'los bichos esperan la primera planta');
    await btn('^\\D*Girasol').tap(); await cell(0, 0, 0); s = await B(); ok(s.plants.length === 1 && s.seeds === 2, 'tocar planta y casilla siembra y gasta semillas');
    await btn('Quitar').tap(); await cell(0, 0, 0); s = await B(); ok(s.plants.length === 0 && s.seeds === 3, '«Quitar» devuelve la mitad');
    await btn('Pausa').tap(); await page.waitForTimeout(300); ok((await B()).paused, 'hay pausa');  await btn('Pausa').tap();
    await btn('^\\D*Girasol').tap(); await cell(0, 0, 0); await page.evaluate(() => { window.WE_SPEED = 8; });
    for (let i = 0; i < 100 && (await B()).state === 'play'; i++) { await close(); await page.waitForTimeout(150); }
    s = await B(); ok(s.state === 'lost' && await btn('Intentar otra vez').isVisible(), 'sin defender se pierde, con una pista y botón para reintentar'); if (shots) await page.screenshot({ path: `${shots}/bi-perdido.png` });
    await page.evaluate(() => { window.WE_SPEED = 1; }); await btn('Intentar otra vez').tap(); ok((await B()).plants.length === 0, 'reintentar limpia el huerto');
  }
  await page.evaluate(() => { window.WE_SPEED = 3; });
  let shot = false, t0 = Date.now();
  await btn('^\\D*Girasol').tap(); await cell(l, 0, 0);
  while (Date.now() - t0 < 150000) {
    await close(); const s = await B(); if (s.state !== 'play') break;
    /* el jugador mira la pantalla: reconstruye lo que ve y decide como en la simulación */
    const g = { l, seeds: s.seeds, plants: s.plants.map(([kind, row, col]) => ({ kind, row, col })), bugs: s.bugs.map(([type, row, x]) => ({ type, row, x })) };
    const m = move(g); if (m) { try { await btn('^\\D*' + KINDS[m[0]].name).tap({ timeout: 1500 }); await cell(l, m[1], m[2]); } catch (e) { await close(); } }
    if (shots && !shot && s.bugs.length && s.plants.length > 3) { shot = true; await page.screenshot({ path: `${shots}/bi-${l}.png` }); }
    await page.waitForTimeout(120);
  }
  const s = await B(); ok(s.state === 'won', `nivel ${l + 1} con toques: ${s.state} ${s.why || ''}`); await page.waitForTimeout(1600); await close(); if (shots) await page.screenshot({ path: `${shots}/bi-${l}-fin.png` });
  ok(await btn('Otro huerto').isVisible(), 'al ganar: «Otro huerto»');
}
console.log('descubrimientos:', [...new Set(cards)].join(' | '));
await b.close(); srv.close(); if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); } console.log('TODO OK (bichos)');
