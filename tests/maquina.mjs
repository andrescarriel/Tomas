// La máquina loca, los 20 retos: fallar a propósito → pausa → rebobinar → poner la solución tocando pieza y hueco → desde ahí se gana. node tests/maquina.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/maquina/game.js', import.meta.url), 'utf8');
const { simulate, motion, LEVELS, MAGNET, predictions, broken } = new Function(src.slice(src.indexOf('const W = 12'), src.indexOf('WE.register')) + 'return { simulate, motion, LEVELS, MAGNET, predictions, broken };')();
const all = lv => Object.keys(lv.slots).reduce((a, k) => a.flatMap(p => ['', ...lv.slots[k]].map(c => ({ ...p, [k]: c }))), [{}]);
const srv = await serve(8159), b = await chromium.launch(), fails = [], times = [];
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
const M = async () => JSON.parse(await page.locator('#stage').getAttribute('data-m'));
const btn = n => page.locator('#controls').getByRole('button', { name: new RegExp(n + '$') });
const until = async (s, max = 140) => { for (let i = 0; i < max && (await M()).state !== s; i++) await page.waitForTimeout(100); await page.waitForTimeout(80); return (await M()).state; };
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 10) { await c.tap(); await page.waitForTimeout(150); } };
const hole = async (m, j) => { const [c, r] = m.s[j], q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * (20 + c * 80 + 40) / 1000, q.y + q.height * (20 + r * 80 + 40) / 600); await page.waitForTimeout(100); };
const NAME = { '#': 'Piso', '\\': 'Rampa', '/': 'Rampa', S: 'Resorte', '>': 'Aire ➡', '<': '⬅ Aire' };
/* movimiento continuo: en cada casilla coincide con la regla, no da saltos y la caída acelera (todas las máquinas con todas sus elecciones) */
{ let runs = 0, worst = 0, longest = 0;
  for (const lv of [...LEVELS.flat(), ...MAGNET]) for (const p of all(lv)) {
    const R = simulate(lv, p), m = motion(R), bad = []; runs++; longest = Math.max(longest, m.end);
    R.frames.forEach((f, i) => { const now = m.at(m.T[i]); f.e.forEach((e, j) => { const q = now.ents[j]; if (e.gone || (R.frames[i + 1] && R.frames[i + 1].e[j].gone)) return; const tx = q.kind === 'truck' ? 1.01 : .02; if (Math.abs(q.x - e.c) > tx || q.y - e.r > .02 || e.r - q.y > .25) bad.push(`casilla ${i} ${q.kind}: ${q.x.toFixed(2)},${q.y.toFixed(2)} ≠ ${e.c},${e.r}`); }); });
    let prev = m.at(0); for (let t = 1 / 60; t <= m.end + .5; t += 1 / 60) { const now = m.at(t); now.ents.forEach((q, j) => { if (q.alpha > .5) worst = Math.max(worst, Math.hypot(q.x - prev.ents[j].x, q.y - prev.ents[j].y)); }); prev = now; }
    if (bad.length) { fails.push('movimiento: ' + bad[0]); break; }
  }
  if (worst > .3) fails.push('movimiento: un salto de ' + worst.toFixed(2) + ' casillas entre dos cuadros');
  if (longest > 11) fails.push('movimiento: una máquina tarda ' + longest.toFixed(1) + ' s');
  const fall = motion(simulate({ map: ['.o..........', '............', '............', '............', '............', '............', '############'], slots: {} }, {})), d = [1, 2, 3].map(i => fall.T[i] - fall.T[i - 1]);
  if (!(d[0] > d[1] && d[1] >= d[2])) fails.push('movimiento: la caída no acelera ' + d.map(x => x.toFixed(2)));
  console.log('movimiento:', runs, 'máquinas · salto máximo entre cuadros', worst.toFixed(3), 'casillas · la más larga', longest.toFixed(1), 's');
}
await page.addInitScript(() => { window.WE_NO3D = true; });   // reglas y toques en la vista plana (el 3D se prueba en maquina3d.mjs)
await page.goto('http://127.0.0.1:8159/'); await page.evaluate(() => localStorage.setItem('we.variant', '0'));
for (let l = 0; l < 4; l++) {
  await page.goto('http://127.0.0.1:8159/#maquina'); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(l).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(300);
  for (let i = 0; i < 5; i++) {
    for (let n = 0; n < 8 && (await M()).i !== i; n++) { await btn('Otra').tap(); await page.waitForTimeout(150); }
    const lv = LEVELS[l][i], sols = all(lv).filter(p => simulate(lv, p).won), lose = !simulate(lv, {}).won, tag = `nivel ${l} reto ${i}`;
    if (!lose) { fails.push(tag + ': sin piezas ya gana'); continue; }
    await btn('Soltar').tap(); if (await until('fail') !== 'fail') { fails.push(tag + ': no quedó en pausa al fallar'); continue; }
    await btn('Rebobinar').tap(); if (await until('edit') !== 'edit') { fails.push(tag + ': no rebobinó'); continue; }
    times.push((await M()).t0);
    const sol = sols[0], keys = [...new Set(lv.map.join('').match(/[1-9]/g))], m = await M();
    for (let j = 0; j < m.s.length; j++) { const [c, r] = m.s[j], k = lv.map[r][c], ch = sol[k]; if (!ch) continue;
      const chip = page.locator(`#controls .chips [data-p="${ch.replace('\\', '\\\\')}"]`); await chip.tap(); await hole(m, j);
      const got = (await M()).p[k]; if (got !== ch) fails.push(`${tag}: tocar ${NAME[ch]} y el hueco ${k} puso ${JSON.stringify(got)}`); }
    await btn('Soltar').tap(); const end = await until('won'); if (end !== 'won') fails.push(tag + ': la solución tras rebobinar no ganó (' + end + ')');
    await page.waitForTimeout(2500); for (let n = 0; n < 4; n++) { await close(); await page.waitForTimeout(250); }
  }
}
/* ---------- camino de etapas: predecir, arreglar, imán e inventar ---------- */
for (let l = 0; l < 4; l++) { if (predictions(LEVELS[l]).length < 3) fails.push('nivel ' + l + ': faltan máquinas para predecir'); if (broken(LEVELS[l]).length < 3) fails.push('nivel ' + l + ': faltan máquinas rotas'); }
MAGNET.forEach((m, i) => { const w = all(m).filter(p => simulate(m, p).won); if (!w.length || w.some(p => !Object.values(p).includes('@'))) fails.push('imán ' + i + ': no se resuelve o se gana sin imán'); });
const cell = async (c, r) => { const q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * (20 + c * 80 + 40) / 1000, q.y + q.height * (20 + r * 80 + 40) / 600); await page.waitForTimeout(120); };
const chip = ch => page.locator(`#controls .chips [data-p="${ch.replace('\\', '\\\\')}"]`);
const settle = async () => { await page.waitForTimeout(2200); for (let n = 0; n < 4; n++) { await close(); await page.waitForTimeout(250); } await page.waitForTimeout(1300); };
const stop = async name => { await close(); await page.getByRole('button', { name: /^Camino de etapas/ }).tap(); await page.locator('.stop', { hasText: name }).tap(); await page.waitForTimeout(300); };
await page.evaluate(() => { window.WE_SPEED = 1; });
for (const l of [0, 2]) {
  await page.evaluate(l => { localStorage.removeItem('we.path.maquina.' + l); localStorage.setItem('we.path.maquina.' + l, JSON.stringify({ at: 0, done: 1 })); }, l);
  await page.goto('http://127.0.0.1:8159/#maquina'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(l).tap(); await page.waitForTimeout(400);
  await page.getByRole('button', { name: /^Camino de etapas/ }).tap(); if (!await page.locator('.stop', { hasText: 'Arreglar' }).getAttribute('aria-label').then(a => a.includes('cerrada'))) fails.push('Arreglar debía estar cerrada'); await page.getByRole('button', { name: 'Volver', exact: true }).tap();
  await stop('Predecir');
  for (let i = 0; i < 3; i++) {
    const lv = predictions(LEVELS[l])[i].lv, f = simulate(lv, {}).frames, end = f[f.length - 1].e[0];
    if (i === 0) { await cell((end.c + 3) % 12, end.r); if (await until('fail') !== 'fail') fails.push('predecir: una respuesta mala no falló'); await until('edit'); }
    await cell(end.c, end.r); if (await until('won') !== 'won') fails.push(`nivel ${l} predecir ${i}: no ganó`); await settle();
  }
  await stop('Arreglar');
  for (let i = 0; i < 3; i++) {
    const x = broken(LEVELS[l])[i], k = Object.keys(x.sol).find(k => x.sol[k] !== x.picks[k]), m = await M(), j = m.s.findIndex(([c, r]) => x.lv.map[r][c] === k);
    await chip(x.sol[k]).tap(); await hole(m, j); await btn('Soltar').tap(); if (await until('won') !== 'won') fails.push(`nivel ${l} arreglar ${i}: no ganó`); await settle();
  }
  await stop('Imán');
  for (let i = 0; i < 3; i++) {
    const lv = MAGNET[i], sol = all(lv).find(p => simulate(lv, p).won), m = await M();
    for (let j = 0; j < m.s.length; j++) { const [c, r] = m.s[j], ch = sol[lv.map[r][c]]; await chip(ch).tap(); await hole(m, j); }
    await btn('Soltar').tap(); if (await until('won') !== 'won') fails.push(`nivel ${l} imán ${i}: no ganó`); await settle();
  }
  await stop('Inventar');
  /* pelota en la columna 1, aro abajo en la 3 y una rampa que la lleva hasta él */
  await cell(1, 0); await chip('O').tap(); await cell(2, 6); await chip('\\').tap(); await cell(1, 2);
  await btn('Soltar').tap(); await page.waitForTimeout(2500);
  if ((await M()).make) fails.push('inventar: la máquina propia no pasó a «resolver» (' + (await M()).state + ')');
  else { const m = await M(); await chip('\\').tap(); await hole(m, 0); await btn('Soltar').tap(); if (await until('won') !== 'won') fails.push('inventar: la otra persona no pudo ganar'); await settle(); if (!(await M()).make) fails.push('inventar: no volvió a empezar'); }
}
await b.close(); srv.close();
if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('TODO OK (20 retos) · fotograma al que rebobina:', times.join(' '));
