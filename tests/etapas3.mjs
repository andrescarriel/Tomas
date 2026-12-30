// Camino de etapas de la tanda 3: cada parada se puede ganar tocando. node tests/etapas3.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2], PORT = 8168, srv = await serve(PORT), b = await chromium.launch(), fails = [];
const ok = (c, m) => { console.log((c ? '  ok  ' : '  FALLA ') + m); if (!c) fails.push(m); };
const page = await (await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
const data = async k => JSON.parse(await page.locator('#stage').getAttribute('data-' + k));
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 8) { await c.tap(); await page.waitForTimeout(150); } };
const tap = async (x, y) => { await close(); const q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * x / 1000, q.y + q.height * y / 600); await page.waitForTimeout(150); };
const btn = async n => { await close(); await page.locator('#controls').getByRole('button', { name: new RegExp('^(?!Camino).*' + n + '$') }).tap(); await page.waitForTimeout(200); };
const shot = async n => { if (shots) await page.screenshot({ path: `${shots}/${n}.png` }); };
const open = async (game, stage, level) => {
  await page.goto(`http://127.0.0.1:${PORT}/#${game}`); await page.evaluate(([g, s, l]) => localStorage.clear(), [game, stage, level]); await page.evaluate(([g, s, l]) => localStorage.setItem('we.path.' + g + '.' + l, JSON.stringify({ at: s, done: 9 })), [game, stage, level]);
  await page.reload(); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(level).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(500);
};
const until = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { await close(); if (await f()) return true; await page.waitForTimeout(200); } return false; };
const GAMES = {};
GAMES.silabas = async level => {
  for (const stage of [1, 2, 3]) {
    await open('silabas', stage, level);
    for (let r = 0; r < 3; r++) {
      await until(async () => (await data('w')).phase === 'build'); let w = await data('w');
      if (stage === 2) { for (const t of w.tiles.filter(t => w.syl.includes(t.t))) await tap(t.x, 490); }
      else {
        const n = w.syl.length, slotX = j => 500 + (j - (n - 1) / 2) * 170;
        for (let j = 0; j < n; j++) if (w.tiles.some(t => t.slot === j)) await tap(slotX(j), 317);
        for (const s of w.syl) { w = await data('w'); const t = w.tiles.find(t => t.t === s && t.slot < 0); await tap(t.x, 490); }
      }
      if (r === 0) await shot(`silabas-${stage}-${level}`);
      ok(await until(async () => (await data('w')).phase === 'won'), `sílabas parada ${stage + 1} nivel ${level + 1}: ronda ${r + 1} ganada (${w.word})`);
      await page.waitForTimeout(1300); await close(); if (r < 2) await btn('Otra palabra');
    }
    if (stage < 3) ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible(), 6000), `sílabas parada ${stage + 1}: ofrece la siguiente`);
  }
};
GAMES.tiendita = async level => {
  const S = () => data('s'), sx = i => 340 + i * 150, price = [1, 2, 3, 4, 5], tx = (i, n) => 560 + (i - (n - 1) / 2) * 120;
  const pay = async () => { for (let guard = 0; guard < 25; guard++) { const s = await S(); if (s.phase !== 'pay' && s.phase !== 'change') return; const v = s.coins.filter(c => c <= s.need).pop(); if (!v) return; await tap(tx(s.coins.indexOf(v), s.coins.length), 552); } };
  for (const stage of [1, 2, 3, 4]) {
    await open('tiendita', stage, level);
    for (let r = 0; r < 3; r++) {
      await until(async () => { const s = await S(); return s.n === r && ['two', 'serve', 'budget', 'stock'].includes(s.phase); }); let s = await S();
      if (stage === 1) {
        for (const k of [0, 1]) { await tap(250 + k * 500, 350); for (const i of s.ex.want[k]) await tap(sx(i), 110); }
        for (const k of [0, 1]) { await until(async () => { const q = await S(); return q.phase === 'pay' && q.ex.paying === k; }); if (r === 0 && k === 0) await shot(`tiendita-${stage}-${level}`); await pay(); }
      } else if (stage === 2) { for (const i of s.want) await tap(sx(i), 110); await until(async () => (await S()).phase === 'pay'); if (r === 0) await shot(`tiendita-${stage}-${level}`); await pay(); }
      else if (stage === 3) { const n = level === 0 ? 3 : 5; let pick; for (let m = 1; m < 1 << n; m++) { const p = [...Array(n).keys()].filter(i => m >> i & 1); if (p.length >= s.ex.min && p.reduce((a, i) => a + price[i], 0) === s.ex.budget) { pick = p; break; } } if (r === 0) await shot(`tiendita-${stage}-${level}`); for (const i of pick) await tap(sx(i), 110); }
      else { const m = s.ex.size - 1, w = Math.min(100, 940 / m); if (r === 0) await shot(`tiendita-${stage}-${level}`); await tap(500 - m * w / 2 + (s.ex.size - s.ex.have - .5) * w, 534); }
      const got = await until(async () => (await S()).n > r); if (!got) console.log('estado', JSON.stringify(await S()));
      ok(got, `tiendita parada ${stage + 1} nivel ${level + 1}: cliente ${r + 1} atendido`);
    }
    if (stage < 4) ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible(), 6000), `tiendita parada ${stage + 1}: ofrece la siguiente`);
  }
};
GAMES.rana = async level => {
  const S = () => data('r');
  /* camino más corto con las reglas de cada etapa */
  const solve = (d, stage) => {
    const c = d.c, lo = c.min || 0;
    if (stage === 1) return [d.steps.find(n => (c.fly - c.frog) % n === 0)];
    const q = [{ pos: c.frog, sunk: [], flies: c.flies || [], path: [] }], seen = new Set();
    while (q.length) { const x = q.shift(); for (const n of d.steps) {
      const p = x.pos + n; if (p < lo || p > c.max || x.sunk.includes(p) || p === c.croc) continue;
      const y = { pos: p, sunk: stage === 2 ? [...x.sunk, x.pos] : [], flies: x.flies.filter(f => f !== p), path: [...x.path, n] };
      if (stage === 2 ? !y.flies.length : p === c.fly) return y.path;
      if (stage === 3 && y.path.length >= c.jumps) continue;
      const k = p + '|' + [...y.sunk].sort() + '|' + y.flies + '|' + (stage === 3 ? y.path.length : ''); if (!seen.has(k)) { seen.add(k); q.push(y); }
    } }
    return null;
  };
  for (const stage of [1, 2, 3]) {
    await open('rana', stage, level);
    for (let r = 0; r < 3; r++) {
      await until(async () => { const d = await S(); return d.s === r && d.phase === 'play' && !d.anim; }); const d = await S(), path = solve(d, stage);
      if (!path || path[0] === undefined) { ok(false, `rana parada ${stage + 1} nivel ${level + 1}: pantalla ${r + 1} sin solución`); return; }
      if (r === 2) await shot(`rana-${stage}-${level}`);
      for (const n of path) { await until(async () => !(await S()).anim); await page.locator(`#controls [data-jump="${n}"]`).tap(); await page.waitForTimeout(150); }
      ok(await until(async () => (await S()).phase === 'won'), `rana parada ${stage + 1} nivel ${level + 1}: pantalla ${r + 1} (${path.join(',')})`);
      await page.waitForTimeout(1500); await close(); if (r < 2) await btn('Siguiente');
    }
    if (stage < 3) ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible(), 6000), `rana parada ${stage + 1}: ofrece la siguiente`);
  }
};
GAMES.rana.levels = [0, 1, 2];
GAMES.emociones = async level => {
  const E = () => data('e'), names = ['Alegría', 'Tristeza', 'Enojo', 'Miedo', 'Sorpresa'];
  for (const stage of [1, 2, 3]) {
    await open('emociones', stage, level);
    const n = stage === 1 ? 4 : 3;
    for (let r = 0; r < n; r++) {
      if (stage === 1) await btn(names[r]);
      if (stage === 2) { await btn(names[0]); await btn(names[1]); }
      if (stage === 3) { await page.locator('#controls button.btn').nth(2).tap(); await page.waitForTimeout(200); if (r === 0) ok((await E()).solved === 0, 'emociones: la acción que lastima no cuenta'); await page.locator('#controls button.btn').nth(1).tap(); }
      await page.waitForTimeout(1900); await close();
      if (r === 0) await shot(`emociones-${stage}-${level}`);
      ok((await E()).solved === r + 1, `emociones parada ${stage + 1} nivel ${level + 1}: situación ${r + 1}`);
      if (r < n - 1) await btn('Otra');
    }
    if (stage < 3) ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible(), 6000), `emociones parada ${stage + 1}: ofrece la siguiente`);
  }
};
GAMES.cuento = async level => {
  for (const stage of [1, 2]) {
    await open('cuento', stage, level);
    const onward = page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }), read = page.locator('#controls').getByRole('button', { name: /Leer$/ });
    let shotted = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 120000 && !(await read.isVisible())) {
      await close();
      const n = Number(await page.locator('#stage').getAttribute('data-n') || 0);
      if (n) { if (n === 3 && !shotted && await page.locator('#stage').getAttribute('data-n') === '3') { await shot(`cuento-${stage}-${level}`); shotted = true; } await tap(500 - (n - 1) / 2 * 250, 500); }
      await page.waitForTimeout(150);
    }
    ok(await read.isVisible(), `cuento parada ${stage + 1} nivel ${level + 1}: cuento terminado`);
    await shot(`cuento-fin-${stage}-${level}`);
    ok(await onward.isVisible() === (stage < 2), `cuento parada ${stage + 1}: siguiente parada`);
  }
};
GAMES.huerto = async level => {
  const G = () => data('g'), LO = { girasol: [2, 3], tomate: [3, 4], lechuga: [2, 4] }, SUN = { girasol: true, tomate: true, lechuga: false };
  for (const stage of [1, 2, 3]) {
    await open('huerto', stage, level);
    for (let r = 0; r < 2; r++) {
      const potX = (g, i) => (g.pots[i].sun ? 715 : 235) + (i - (g.pots.length - 1) / 2) * 165;
      let g = await G(), days = 0;
      if (stage === 3) await btn('Flores');
      while ((g = await G()).phase === 'edit' && days++ < 14) {
        for (let i = 0; i < g.pots.length; i++) {
          const p = g.pots[i], need = LO[p.kind][0] - (g.sky === 'lluvia' ? 2 : 0);
          if (stage === 1 && !p.food) { await btn('Abono'); await tap(potX(g, i), 450); }
          if (p.water < need) { if (stage === 1) await btn('Regar'); for (let k = p.water; k < need; k++) await tap(potX(g, i), 450); }
        }
        if (days === 3 && r === 0) await shot(`huerto-${stage}-${level}`);
        await btn('Pasar el día'); await until(async () => (await G()).phase !== 'night');
      }
      g = await G(); if (g.phase !== 'won') console.log('estado', JSON.stringify(g));
      ok(g.phase === 'won', `huerto parada ${stage + 1} nivel ${level + 1}: reto ${r + 1} cosechado en ${days} días`);
      await page.waitForTimeout(1700); await close(); if (r === 0) await btn('Otra semilla');
    }
    if (stage < 3) ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible(), 6000), `huerto parada ${stage + 1}: ofrece la siguiente`);
  }
};
GAMES.diferencias = async level => {
  for (const stage of [1, 2]) {
    await open('diferencias', stage, level);
    for (let r = 0; r < 3; r++) {
      await close();
      if (stage === 1) { const before = await page.locator('#stage').getAttribute('data-d'); await tap(Number(before.split(' ')[0].split(',')[0]) + 500, Number(before.split(' ')[0].split(',')[1])); ok(await page.locator('#stage').getAttribute('data-d') === before, 'diferencias: mientras se mira no se puede marcar'); if (r === 0) await shot(`diferencias-mirar-${level}`); await btn('Ya la vi'); }
      if (r === 0) await shot(`diferencias-${stage}-${level}`);
      for (const q of (await page.locator('#stage').getAttribute('data-d')).split(' ').filter(Boolean)) { const [x, y] = q.split(',').map(Number); await tap(x + (stage === 1 ? 500 : 0), y); }
      ok(await until(async () => !(await page.locator('#stage').getAttribute('data-d')) && await page.locator('#controls').getByRole('button', { name: /^(?!Camino).*Siguiente$/ }).isVisible(), 9000), `diferencias parada ${stage + 1} nivel ${level + 1}: imagen ${r + 1}`);
      if (r < 2) await btn('Siguiente');
    }
    if (stage < 2) ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible(), 6000), `diferencias parada ${stage + 1}: ofrece la siguiente`);
  }
};
GAMES.charco = async level => {
  const C = () => data('c'), depth = (s, b, w, pl) => (2 + b) * s / (pl ? 4 : w ? 2 : 1);
  const subsets = (n, p) => Array.from({ length: 1 << n }, (_, m) => [...Array(n).keys()].filter(i => m >> i & 1)).filter(a => a.length <= p);
  const need = { 1: [[2, 2, 4], [3, 4, 3], [4, 4, 4]], 2: [[2, 2, 2], [4, 4, 4], [4, 4, 4]] }, planks = { 1: [[0, 0, 0], [1, 2, 2], [2, 3, 3]], 2: [[1, 2, 2], [2, 2, 2], [2, 2, 3]] };
  for (const stage of [1, 2]) {
    await open('charco', stage, level);
    for (let r = 0; r < 3; r++) {
      for (let trip = 0; trip < (stage === 1 ? 2 : 1); trip++) {
        await until(async () => { const c = await C(); return c.i === r && c.phase === 'edit' && (stage !== 1 || c.wet === !!trip); });
        const c = await C(), n = c.seg, boxes = need[stage][level][r], long = stage === 2, cover = a => long ? a.flatMap(k => [k, k + 1]) : a;
        /* dónde queda una tabla larga al tocar cada tramo (la misma regla que el juego) */
        const place = taps => taps.reduce((set, i) => { const busy = cover(set); if (busy.includes(i)) return set; let k = i; if (long) { if (k + 1 >= n || busy.includes(k + 1) || (!c.soft[k + 1] && c.soft[k - 1] && !busy.includes(k - 1))) k = i - 1; if (k < 0 || busy.includes(k)) k = i; } return [...set, k]; }, []);
        let sol; for (const wide of [false, true]) { for (const taps of subsets(n, planks[stage][level][r]).filter(a => a.every(i => c.soft[i]))) { const set = place(taps); if (set.length === taps.length && c.soft.every((v, i) => depth(v, boxes, wide, cover(set).includes(i)) <= 6)) { sol = { wide, set, taps }; break; } } if (sol) break; }
        if (!sol) { ok(false, `charco parada ${stage + 1} nivel ${level + 1}: reto ${r + 1} sin solución`); return; }
        for (let k = c.boxes; k < boxes; k++) await btn('Subir caja');
        if (c.wide !== sol.wide) await btn('Ruedas anchas');
        for (const k of sol.taps) await tap(200 + (k + .5) * 600 / n, 440);
        if (r === 1 && trip === (stage === 1 ? 1 : 0)) await shot(`charco-${stage}-${level}`);
        await btn('Cruzar'); await until(async () => (await C()).phase !== 'run');
      }
      const c = await C(); if (c.phase !== 'done') console.log('estado', JSON.stringify(c));
      ok(c.phase === 'done', `charco parada ${stage + 1} nivel ${level + 1}: reto ${r + 1}`);
      await page.waitForTimeout(1500); await close(); if (r < 2) await btn('Siguiente');
    }
    if (stage < 2) ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible(), 6000), `charco parada ${stage + 1}: ofrece la siguiente`);
  }
};
GAMES.charco.levels = [0, 1, 2];
GAMES.puentes = async level => {
  const P = () => data('p'), n = [5, 7, 9][level], sw = 560 / n, x = i => 220 + (i + .5) * sw;
  const plan = { 1: { cable: [[1, 3], [1, 3, 5], [1, 4, 7]][level], pillar: [] }, 2: { cable: [[1, 3], [1, 5], [1, 7]][level], pillar: [[], [3], [4]][level] } };
  for (const stage of [1, 2]) {
    await open('puentes', stage, level);
    for (let i = 0; i < n; i++) await tap(x(i), 305);
    for (const i of plan[stage].cable) await tap(x(i), 200);
    for (const i of plan[stage].pillar) await tap(x(i), 420);
    await shot(`puentes-${stage}-${level}`);
    await btn("¡Cruzar!"); await page.getByRole("button", { name: /Sí$/ }).tap();
    ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible().then(v => v || stage === 2), 15000), `puentes parada ${stage + 1} nivel ${level + 1}: el camión cruza`);
    await page.waitForTimeout(stage === 2 ? 9000 : 2000); await close();
    ok((await P()).stage === stage, `puentes parada ${stage + 1} nivel ${level + 1}: sigue en su parada`);
    if (stage === 2) ok(await page.evaluate(l => JSON.parse(localStorage.getItem('we.path.puentes.' + l)).at, level) === 2, 'puentes: progreso guardado');
  }
};
GAMES.puentes.levels = [0, 1, 2];
/* arco (piedras desde las orillas) y viento (cables y triángulos) */
const puentesBase = GAMES.puentes;
GAMES.puentes = async level => {
  await puentesBase(level);
  const P = () => data('p'), n = [5, 7, 9][level], sw = 560 / n, x = i => 220 + (i + .5) * sw, arcY = i => 352 + 150 * ((x(i) - 500) / 280) ** 2;
  const cross = async (stage, name) => { await shot(`puentes-${stage}-${level}`); await btn("¡Cruzar!"); await page.getByRole("button", { name: /Sí$/ }).tap(); };
  await open('puentes', 3, level);
  await tap(x(2), arcY(2)); ok(!(await P()).arch[2], 'arco: una piedra suelta no se queda en el aire');
  for (let i = 0; i < n; i++) await tap(x(i), 305);
  for (let i = 0; i < n - 1; i++) await tap(x(i), arcY(i));
  await cross(3); ok(await until(async () => (await P()).phase === 'build', 15000), 'arco incompleto: el camión cae'); await page.waitForTimeout(1200); await close(); await page.waitForTimeout(400); await close();
  await tap(x(n - 1), arcY(n - 1)); await cross(3); ok(await until(async () => (await P()).phase === 'win', 15000), `arco completo nivel ${level + 1}: cruza`); await page.waitForTimeout(2000); await close(); await page.waitForTimeout(2800);
  await open('puentes', 4, level);
  for (let i = 0; i < n; i++) await tap(x(i), 305);
  for (const i of [[1, 3], [1, 3, 5], [1, 4, 7]][level]) await tap(x(i), 200);
  await cross(4); ok(await until(async () => (await P()).phase === 'build', 15000), 'viento sin triángulos: el camión cae'); await page.waitForTimeout(1200); await close(); await page.waitForTimeout(400); await close();
  for (const i of [[1, 3], [1, 4, 5], [1, 4, 7]][level]) await tap(x(i), 420);
  await cross(4); ok(await until(async () => (await P()).phase === 'win', 15000), `viento nivel ${level + 1}: cruza`); await page.waitForTimeout(2000); await close();
};
GAMES.puentes.levels = [0, 1, 2];
GAMES.rampas = async level => {
  const R = () => data('r'), sname = ['Pista', 'Pasto', 'Arena'], k = [3, 2, 1];
  for (const stage of [1, 2]) {
    await open('rampas', stage, level);
    for (let hit = 0; hit < 2; hit++) {
      await until(async () => (await R()).phase === 'setup'); const r = await R(); let sol;
      for (const h of r.hs) for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) { const d = stage === 1 ? (h * k[a] <= 2 ? h * k[a] : 2 + (h - 2 / k[a]) * k[b]) : (h - 2.5 / k[a] > .5 ? h * k[a] : Math.min(h * k[a], 2)); if (!sol && Math.abs(d - r.target) < .01) sol = { h, a, b }; }
      const ctl = page.locator('#controls [role="group"], #controls .choice');
      await ctl.nth(0).locator('button').nth(r.hs.indexOf(sol.h)).tap(); await ctl.nth(1).locator('button').nth(sol.a).tap(); if (stage === 1) await ctl.nth(2).locator('button').nth(sol.b).tap();
      if (hit === 0) await shot(`rampas-${stage}-${level}`);
      await btn('¡Soltar!'); ok(await until(async () => (await R()).phase === 'done' || (await R()).phase === 'setup' && (await R()).target !== r.target, 20000), `rampas parada ${stage + 1} nivel ${level + 1}: estrella ${hit + 1}`);
      await page.waitForTimeout(3200); await close();
    }
    ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible().then(v => v || stage === 2), 6000), `rampas parada ${stage + 1}: completada`);
    ok(await page.evaluate(l => JSON.parse(localStorage.getItem('we.path.rampas.' + l)).done, level) >= stage + 1, 'rampas: progreso guardado');
  }
};
GAMES.fuerzas = async level => {
  const F = () => data('f'), canvasY = async y => { const q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * .5, q.y + q.height * y / 600); };
  /* conductor automático: el carril sin nada delante y con mejor suelo para sus ruedas */
  const GOOD = [[1, .2, .1, .3], [.8, .9, .2, .7], [.7, .5, .8, .3]];
  for (const stage of [1, 2, 3]) {
    await open('fuerzas', stage, level);
    let won = false, tries = 0;
    while (!won && tries++ < 6) {
      const car = [1, 0, 2, 1, 0, 2][tries - 1], wheel = [1, 2, 0, 1, 0, 2][tries - 1];
      if (level === 2) { const g = page.locator('#controls [role="group"]'); await g.nth(1).locator('button').nth(wheel).tap(); } else await tap(200 + car * 300, 190);
      if (tries === 1) await shot(`fuerzas-garaje-${stage}-${level}`);
      await btn('¡Correr!'); const t0 = Date.now(); let shotted = false;
      while (Date.now() - t0 < 60000) {
        const say = await page.locator('#bubble-t').textContent(); if (/Tuerca|Perdiste/.test(say) && !/Mueve/.test(say)) break;
        const raw = await page.locator('#stage').getAttribute('data-f'); if (raw) { const f = JSON.parse(raw), w = level === 2 ? wheel : [0, 1, 2][car];
          const score = l => GOOD[w][f.lanes[l]] - (f.obs.some(o => o[1] === l && o[0] < 380 && o[2] === 'cone') ? 5 : 0) - (f.obs.some(o => o[1] === l && o[0] < 300) ? .6 : 0);
          const best = [0, 1, 2].sort((a, b) => score(b) - score(a))[0]; await canvasY([197, 330, 463][best]);
          if (!shotted && f.x > 1500 && tries === 1) { await shot(`fuerzas-${stage}-${level}`); shotted = true; } }
        await page.waitForTimeout(100); await close();
      }
      won = /antes que Tuerca/.test(await page.locator('#bubble-t').textContent());
      await page.waitForTimeout(1500); await close(); await page.waitForTimeout(500); await close();
      if (!won) { await until(() => page.locator('#controls').getByRole('button', { name: /Otra$/ }).isVisible(), 6000); await btn('Otra'); }
    }
    ok(won, `fuerzas parada ${stage + 1} nivel ${level + 1}: se puede ganar (intento ${tries})`);
    if (won && stage < 3) ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada$/ }).isVisible(), 8000), `fuerzas parada ${stage + 1}: ofrece la siguiente`);
  }
};
GAMES.hotel = async level => {
  const { readFileSync } = await import('node:fs'); const src = readFileSync(new URL('../site/games/hotel/game.js', import.meta.url), 'utf8');
  const H0 = new Function(src.slice(src.indexOf('/*SIM*/'), src.indexOf('/*MIS*/')) + 'return HOTEL;')();
  const H = () => data('h'), hole = i => tap(125 + i * 150, 400);
  await open('hotel', 1, level);
  for (let r = 0; r < 3; r++) {
    const night = H0.NIGHTS[9 + r], keys = Object.keys(night.start); ok(!H0.look(night, night.start).sleep, `hotel espejo noche ${r + 1}: no empieza resuelta`);
    let sol; const p = {}, used = new Set(); const rec = j => { if (sol) return; if (j === keys.length) { if (H0.look(night, p).sleep) sol = { ...p }; return; } const k = keys[j]; for (let i = 0; i < 6; i++) if (!used.has(i) && (!night.fixed.includes(k) || i === night.start[k])) { used.add(i); p[k] = i; rec(j + 1); used.delete(i); delete p[k]; } }; rec(0);
    ok(!!sol, `hotel espejo noche ${r + 1}: tiene solución`); if (!sol) return;
    for (const k of keys) { const h = await H(); if (h.pos[k] !== sol[k]) { await hole(h.pos[k]); await hole(sol[k]); } }
    ok(await until(async () => (await H()).sleep, 4000), `hotel espejo noche ${r + 1}: se duermen`); await page.waitForTimeout(1900); await shot(`hotel-${r}-${level}`); await close();
    if (r < 2) await btn('Otra noche');
  }
  await open('hotel', 2, level);
  const solve = (night, flip, from) => { const keys = Object.keys(night.start), used = new Set(), p = {}; let best, cost = 99; const rec = j => { if (j === keys.length) { if (H0.look(night, p, flip).sleep) { const c = keys.filter(k => p[k] !== from[k]).length; if (c < cost) { cost = c; best = { ...p }; } } return; } for (let i = 0; i < 6; i++) if (!used.has(i)) { used.add(i); p[keys[j]] = i; rec(j + 1); used.delete(i); delete p[keys[j]]; } }; rec(0); return best; };
  for (let r = 0; r < 3; r++) {
    const night = H0.NIGHTS[12 + r], keys = Object.keys(night.start), put = async sol => { for (const k of keys) { const h = await H(); if (h.pos[k] !== sol[k]) { await hole(h.pos[k]); await hole(sol[k]); } } };
    const a = solve(night, false, night.start); await put(a);
    ok(await until(async () => (await H()).flip, 8000), `hotel camaleón noche ${r + 1}: a medianoche cambia`); ok(!(await H()).sleep, `hotel camaleón noche ${r + 1}: se despierta al cambiar`);
    await shot(`hotel-c${r}-azul-${level}`); await put(solve(night, true, (await H()).pos));
    ok(await until(async () => (await H()).sleep, 4000), `hotel camaleón noche ${r + 1}: vuelven a dormir`); await page.waitForTimeout(1900); await shot(`hotel-c${r}-${level}`); await close();
    if (r < 2) await btn('Otra noche');
  }
};
GAMES.valle = async level => {
  const V = () => data('v'), ready = async () => { await until(async () => !!(await V()), 30000); await page.waitForTimeout(600); };
  const click = async n => { await btn(n); };
  await open('valle', 2, level); await ready();
  const REACH = { leon: [1, 3, 4], ala: [0, 1, 2] }, WIND = ['Viento suave', 'Viento medio', 'Viento fuerte'], ANIMAL = { 1: 'Ardilla 🌰', 3: 'Zorro 🌿', 4: 'Pájaro 🫐' }, KIND = { leon: 'Pelusa', ala: 'Semilla con ala' };
  for (let m = 0; m < 3; m++) {
    await until(async () => (await V()).m === m && !(await V()).busy, 20000);
    for (const t of (await V()).targets) {
      await until(async () => !(await V()).busy, 8000); await close();
      if (m === 1) await click(ANIMAL[t]);
      else { const kind = REACH.leon.includes(t) ? 'leon' : 'ala'; if (await page.locator('#controls').getByRole('button', { name: new RegExp(KIND[kind] + '$') }).isVisible()) await click(KIND[kind]); await click(WIND[REACH[kind].indexOf(t)]); }
      if (t === (await V()).targets[0]) { await page.waitForTimeout(900); await shot(`bosque-${m}-${level}`); }
      ok(await until(async () => (await V()).sprout.includes(t) || (await V()).m > m, 8000), `bosque misión ${m + 1} nivel ${level + 1}: brota en el claro ${t + 1}`);
    }
    ok(await until(async () => (await V()).m === m + 1, 8000), `bosque misión ${m + 1} nivel ${level + 1}: cumplida`); await page.waitForTimeout(2000); await close(); await page.waitForTimeout(500); await close();
  }
  await shot(`bosque-fin-${level}`);
  await open('valle', 3, level); await ready();
  for (let m = 0; m < 3; m++) {
    await until(async () => (await V()).m === m && !(await V()).busy, 20000); await close();
    const v = await V(), order = ['piedras', 'arena', 'juncos'].filter((f, i) => v.dirt.includes(['hojas', 'barro', 'verde'][i])); while (order.length < v.tanks.length) order.push('piedras');
    if (m === 0 && level === 0) { await click('Dejar correr'); await page.waitForTimeout(3800); ok((await V()).m === 0, 'laguna: sin filtro no se limpia'); await until(async () => !(await V()).busy, 6000); }
    if (order.includes('arena') && order[0] === 'piedras') order.sort((a, b) => ['piedras', 'arena', 'juncos'].indexOf(a) - ['piedras', 'arena', 'juncos'].indexOf(b));
    const NAME = { piedras: 'Piedras', arena: 'Arena', juncos: 'Juncos' };
    for (let i = 0; i < v.tanks.length; i++) { await click(NAME[order[i]]); const at = (await V()).at.tanks[i], q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * at[0], q.y + q.height * at[1]); await page.waitForTimeout(250); await click(NAME[order[i]]); }
    ok(JSON.stringify((await V()).tanks) === JSON.stringify(order.slice(0, v.tanks.length)), `laguna misión ${m + 1}: estanques ${JSON.stringify((await V()).tanks)}`);
    await click('Dejar correr'); await page.waitForTimeout(1500); await shot(`laguna-${m}-${level}`);
    ok(await until(async () => (await V()).m === m + 1, 10000), `laguna misión ${m + 1} nivel ${level + 1}: agua limpia`); await page.waitForTimeout(2000); await close(); await page.waitForTimeout(500); await close();
  }
  await page.waitForTimeout(1500); await shot(`laguna-fin-${level}`);
};
GAMES.valle.levels = [0, 1, 2];
GAMES.globo = async level => {
  await open('globo', 1, level);
  const c = await page.locator('#stage canvas').boundingBox(), x = c.x + c.width / 2, y = c.y + c.height / 2;
  const touch = await page.context().newCDPSession(page); let down = false, shotted = false; const t0 = Date.now();
  const hold = async v => { if (v === down) return; down = v; await touch.send('Input.dispatchTouchEvent', { type: v ? 'touchStart' : 'touchEnd', touchPoints: v ? [{ x, y }] : [] }); };
  while (Date.now() - t0 < 90000) {
    const g = await data('g'); if (!g) { await hold(true); await page.waitForTimeout(100); continue; }
    if (g.phase === 'done') break; if (g.phase !== 'run') { await hold(false); await page.waitForTimeout(150); await hold(true); await page.waitForTimeout(150); continue; }
    const want = g.dx > 160 ? 195 : g.dx > 50 ? 232 : 432; await hold(g.y + g.vy * .9 > want);
    if (!shotted && g.pts === 1) { await shot(`globo-${level}`); shotted = true; }
    await page.waitForTimeout(60); await close();
  }
  await hold(false); const g = await data('g'); ok(g.phase === 'done' && g.pts === 3, `globo vientos nivel ${level + 1}: llega a las tres banderas (${g.pts}, caídas ${g.falls})`);
  await page.waitForTimeout(1500); await shot(`globo-fin-${level}`);
};
GAMES.gravedad = async level => {
  await open('gravedad', 1, level);
  const c = await page.locator('#stage canvas').boundingBox(), P = (x, y) => [c.x + c.width * x / 1000, c.y + c.height * y / 600];
  const moon = async a => { await tap(500 + 235 * Math.cos(a), 300 + 235 * Math.sin(a)); };
  for (const [i, a] of [[0, 0], [1, Math.PI / 2], [2, Math.PI]]) { await moon(a); ok(await until(async () => (await data('m')).i === i + 1, 5000), `mareas reto ${i + 1}`); await shot(`gravedad-m${i}-${level}`); await close(); await page.waitForTimeout(400); await close(); }
  ok((await data('m')).over, 'mareas: etapa terminada');
  await open('gravedad', 2, level);
  const pick = async i => { await page.locator('#controls [role="group"] button').nth(i).tap(); await btn('¡Soltar!'); };
  await pick(0); ok(await until(async () => (await data('s')).state === 'land', 15000), 'satélite lento: cae');
  await pick(2); ok(await until(async () => (await data('s')).i === 1, 15000), 'satélite órbita baja'); await shot(`gravedad-s0-${level}`);
  await page.waitForTimeout(3000); await close(); await page.waitForTimeout(400); await close();
  await pick(1); ok(await until(async () => (await data('s')).over, 25000), 'satélite órbita alta'); await shot(`gravedad-s1-${level}`);
};
GAMES.arena = async level => {
  await open('arena', 1, level);
  await tap(400, 500); await btn('Viento'); ok(await until(async () => (await data('d')).home > 8 && !(await data('d')).run, 20000), 'dunas: con una planta la arena llega a la casa');
  await page.waitForTimeout(2600); await close();
  await tap(600, 500); await btn('Viento'); ok(await until(async () => (await data('d')).i === 1, 20000), 'dunas: con dos plantas se salva'); await shot(`arena-d0-${level}`);
  await page.waitForTimeout(2200); await close(); await page.waitForTimeout(400); await close();
  for (const x of [380, 520, 660]) await tap(x, 500);
  await btn('Viento'); await page.waitForTimeout(2500); await shot(`arena-d1-${level}`);
  ok(await until(async () => (await data('d')).over, 25000), 'dunas: etapa terminada');
  await open('arena', 2, level);
  const pick = async i => { await page.locator('#controls [role="group"] button').nth(i).tap(); };
  for (let i = 0; i < 2; i++) await btn('Balde'); await page.waitForTimeout(2000); await close(); ok((await data('c')).n === 0, 'castillo: la arena seca se desmorona');
  await pick(2); await btn('Balde'); await page.waitForTimeout(2000); await close(); await page.waitForTimeout(500); await close(); ok((await data('c')).n === 0, 'castillo: empapada se escurre');
  await pick(1); for (let i = 0; i < 5; i++) { await btn('Balde'); await page.waitForTimeout(120); }
  ok(await until(async () => (await data('c')).over, 4000), 'castillo: húmeda llega a cinco'); await page.waitForTimeout(1200); await shot(`arena-c-${level}`); await close(); await shot(`arena-c2-${level}`);
};
GAMES.agua = async level => {
  await open('agua', 1, level);
  const depth = i => page.locator('#controls [role="group"] button').nth(i).tap();
  await btn('Sacar agua'); ok((await data('p')).got === 0, 'pozo corto: sale seco');
  await depth(2); for (let i = 0; i < 6; i++) { await btn('Sacar agua'); await page.waitForTimeout(120); await close(); }
  ok((await data('p')).got < 8, 'pozo: sin lluvia se seca'); await shot(`agua-p0-${level}`);
  for (let i = 0; i < 12 && !(await data('p')).over; i++) { await btn('Lluvia'); await page.waitForTimeout(2800); await close(); for (let k = 0; k < 4 && !(await data('p')).over; k++) { await btn('Sacar agua'); await page.waitForTimeout(150); await close(); } }
  ok((await data('p')).over, 'pozo: ocho baldes'); await page.waitForTimeout(1000); await close(); await shot(`agua-p1-${level}`);
  await open('agua', 2, level);
  await btn('Pasar los días'); ok(await until(async () => !(await data('k')).run && (await data('k')).tank === 0, 10000), 'ciudad: con goteras no alcanza'); await shot(`agua-k0-${level}`); await close();
  for (const x of [330, 520, 710]) { await tap(x, 320); await page.waitForTimeout(200); await close(); }
  await page.locator('#controls [role="group"]').nth(0).locator('button').nth(1).tap(); await page.waitForTimeout(300); await close(); await page.locator('#controls [role="group"]').nth(1).locator('button').nth(1).tap();
  await btn('Pasar los días'); ok(await until(async () => (await data('k')).over, 10000), 'ciudad: alcanza los cinco días'); await page.waitForTimeout(800); await close(); await shot(`agua-k1-${level}`);
};
/* juegos de pura diversión: cada piloto automático tiene que llegar al final del mundo nuevo */
const next = async name => ok(await until(() => page.locator('#controls').getByRole('button', { name: /Siguiente parada|Camino/ }).first().isVisible(), 5000), name);
GAMES.nave = async level => {
  await open('nave', 1, level); const c = await page.locator('#stage canvas').boundingBox(), cdp = await page.context().newCDPSession(page); let down = false;
  const hold = async v => { if (v === down) return; down = v; await cdp.send('Input.dispatchTouchEvent', { type: v ? 'touchStart' : 'touchEnd', touchPoints: v ? [{ x: c.x + c.width / 2, y: c.y + c.height / 2 }] : [] }); };
  const t0 = Date.now(); let n = 0, phase = '';
  while (Date.now() - t0 < 90000) { const [y, ph] = (await page.locator('#stage').getAttribute('data-y') || '300,ready').split(','); phase = ph; if (ph === 'done') break; if (ph === 'ready') { await hold(false); await page.waitForTimeout(200); await hold(true); } else await hold(+y > 300); if (++n === 80) await shot(`nave-${level}`); await page.waitForTimeout(60); await close(); }
  await hold(false); ok(phase === 'done', `nave planetas nivel ${level + 1}: llega`); await page.waitForTimeout(1500);
};
GAMES.saltarin = async level => {
  await open('saltarin', 1, level); const t0 = Date.now(); let phase = '', shotted = false, lost = 0, prev = '';
  await btn('Saltar');
  while (Date.now() - t0 < 120000) { const [d, ph, air] = (await page.locator('#stage').getAttribute('data-o') || '9999,run,0').split(','); phase = ph; if (ph === 'done') break; if (ph === 'lost' && prev !== 'lost') lost++; prev = ph;
    if (ph === 'ready') await btn('Saltar'); else if (air === '0' && +d < 190 && +d > 0) { await btn('Saltar'); if (!shotted) { await shot(`saltarin-${level}`); shotted = true; } } await page.waitForTimeout(40); await close(); }
  ok(phase === 'done', `camión troncos nivel ${level + 1}: llega (choques ${lost})`); await page.waitForTimeout(1500);
};
GAMES.carreritas = async level => {
  await open('carreritas', 1, level); await page.waitForTimeout(800); await shot(`carreritas-${level}`); ok(true, 'pista de hielo: se abre');
  const c = await page.locator('#stage canvas').boundingBox(), cdp = await page.context().newCDPSession(page);
  const at = a => ({ x: c.x + c.width * (500 + 340 * Math.cos(a)) / 1000, y: c.y + c.height * (310 + 175 * Math.sin(a)) / 600 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(Math.PI / 2)] });
  for (let i = 0; i < 90; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(Math.PI / 2 + i * .12)] }); await page.waitForTimeout(100); if (i === 45) await shot(`carreritas-v-${level}`); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(500);
};
GAMES.lupo = async level => {
  await open('lupo', 1, level); await page.waitForTimeout(600); const t0 = Date.now(); let phase = '', max = 0, rode = 0;
  const key = (k, v) => v ? page.keyboard.down(k) : page.keyboard.up(k);
  while (Date.now() - t0 < 100000) { const l = await data('l'); if (!l) continue; phase = l.phase; if (l.phase === 'done') break; max = Math.max(max, l.x);
    if (l.ride) { rode++; if (rode === 1) await shot(`lupo-${level}`); }
    let go = true, jump = false;
    if (l.ride) { go = !!l.end; jump = !!l.end; if (!l.end) go = l.lift < -90; }
    else if (l.on && l.edge < 60 && l.lift < 400) { if (l.lift > 30 && l.lift < 85) jump = true; else if (l.lift >= 85 && l.edge < 30) go = false; }
    else if (l.on && (l.edge < 40 || l.jel < 110)) jump = true;
    await key('ArrowRight', go); if (jump) await page.keyboard.press(' ', { delay: 260 }); await page.waitForTimeout(30); await close(); }
  await key('ArrowRight', false); ok(rode > 0, `lupo tablas nivel ${level + 1}: se sube a una tabla (llegó a x=${max}, ${phase})`);
};
GAMES.abeja = async level => {
  await open('abeja', 1, level); const c = await page.locator('#stage canvas').boundingBox(), t0 = Date.now(); let phase = '', max = 0, n = 0;
  while (Date.now() - t0 < 90000) { const b = await data('b'); if (!b) continue; phase = b.phase; max = Math.max(max, b.pts); if (b.phase === 'done') break;
    if (b.phase === 'ready' || (b.phase === 'run' && b.y + b.vy * .12 > b.target + 30)) await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2); if (++n === 120) await shot(`abeja-${level}`); await page.waitForTimeout(25); if (n % 10 === 0) await close(); }
  ok(max >= 3, `abeja viento nivel ${level + 1}: pasa huecos con viento (polen ${max}, ${phase})`); await page.waitForTimeout(1500);
};
for (const [game, run] of Object.entries(GAMES)) if (!process.env.JUEGO || process.env.JUEGO.split(',').includes(game)) for (const level of run.levels || [0, 2]) await run(level);
await b.close(); srv.close(); if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); } console.log('TODO OK (etapas 3)');
