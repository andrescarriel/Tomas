// Fútbol: la revancha. Un jugador automático toca la cancha: gana un partido, pierde otro, lee la pista y entrena. node tests/futbol.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/futbol/game.js', import.meta.url), 'utf8');
const F = new Function(src.slice(src.indexOf('/*SIM*/'), src.indexOf('/*MIS*/')) + 'return FUT;')();
const shots = process.argv[2], srv = await serve(8162), b = await chromium.launch(), fails = [], cards = [];
const ok = (c, m) => { console.log((c ? '  ok  ' : '  FALLA ') + m); if (!c) fails.push(m); };
// en cada jugada hay al menos un pase libre al empezar, en todos los niveles
for (let n = 1; n <= 3; n++) ok(F.PLAYS.every(p => [1, 2].some(k => F.free(p[0], p[k], F.DEFS.slice(0, n)))), `con ${n} defensa(s), toda jugada empieza con algún pase libre`);
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); await page.addInitScript(() => { window.WE_NO3D = true; });   // reglas y partidos completos en la cancha plana (el 3D se prueba en futbol3d.mjs)
page.on('pageerror', e => fails.push('error JS: ' + e.message));
const S = async () => JSON.parse(await page.locator('#stage').getAttribute('data-f'));
const tap = async (x, y) => { const q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * x / 1000, q.y + q.height * y / 600); await page.waitForTimeout(60); };
const btn = n => page.locator('#controls').getByRole('button', { name: new RegExp(n + '$') });
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); if (await c.count()) { cards.push(await page.locator('#card-h').textContent()); await c.tap(); await page.waitForTimeout(150); } };
const shot = async n => { if (shots) await page.screenshot({ path: `${shots}/fu-${n}.png` }); };
const seen = new Set();
/* juega hasta la pantalla de resultado; good = intenta hacerlo bien */
async function play(good) {
  const t0 = Date.now(); let tapped = '';
  while (Date.now() - t0 < 150000) {
    await close(); const s = await S();
    if (shots && !seen.has(s.phase)) { seen.add(s.phase); await shot(s.phase); }
    if (s.phase === 'end') return s;
    if (s.phase === 'attack' && good) {
      const me = s.men[s.carrier], c = { x: me[0], y: me[1] }, defs = s.defs.map(d => ({ x: d[0], y: d[1] }));
      const mates = s.men.map((m, i) => ({ x: m[0], y: m[1], i })).filter(m => m.i !== s.carrier && F.free(c, m, defs) && m.x > c.x + 40).sort((p, q) => q.x - p.x);
      if (s.train === 'pase') { const any = s.men.map((m, i) => ({ x: m[0], y: m[1], i })).filter(m => m.i !== s.carrier && F.free(c, m, defs)); if (any.length) await tap(any[0].x, any[0].y); }
      else if (c.x < 540 && mates.length && s.train !== 'tiro') await tap(mates[0].x, mates[0].y);
      else if (Math.abs(s.keeper - 300) > 45) await tap(950, s.keeper > 300 ? 215 : 385);
    } else if (s.phase === 'attack') { if (s.train !== 'pase') await tap(950, s.keeper); }
    else if (s.phase === 'defend') { const want = good ? s.shotY : (s.shotY === 225 ? 375 : 225), k = s.def + ':' + s.tries + ':' + want; if (tapped !== k) { tapped = k; await tap(100, want); } }
    await page.waitForTimeout(90);
  }
  return S();
}
await page.goto('http://127.0.0.1:8162/#futbol'); await page.waitForSelector('#stage canvas'); await page.evaluate(() => localStorage.clear());
await page.goto('http://127.0.0.1:8162/#futbol'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(500); await shot('menu');
const t0 = (await S()).team; await btn('Cambiar equipo').tap(); await page.waitForTimeout(200); ok(t0 === 0 && (await S()).team === 1, 'se puede cambiar de equipo'); await shot('equipo'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400); ok((await S()).team === 1, 'el equipo elegido se recuerda'); await btn('Cambiar equipo').tap();
await btn('Jugar').tap(); let s = await play(false); await page.waitForTimeout(2600); await close();
ok(s.phase === 'end' && s.them > s.us, `jugando mal se pierde (${s.us}-${s.them})`); await shot('perdido');
ok(await btn('Entrenar eso').isVisible() && await btn('Revancha').isVisible(), 'al perder: «Entrenar eso» y «Revancha»');
ok(cards.includes('Perder enseña'), 'descubrimiento al perder → ' + cards.join(' | '));
await btn('Entrenar eso').tap(); s = await play(true); ok(s.phase === 'end' && s.skill.some(v => v === 1), `entrenar bien sube un nivel: ${s.train} ${s.hits}/5 → ${s.skill}`); await page.waitForTimeout(2000); await close(); await shot('entreno');
for (const kind of ['Puntería', 'Pases', 'Atajar']) { await close(); await page.goto('http://127.0.0.1:8162/#futbol'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(300);
  await btn('Entrenar').tap(); await btn(kind).tap(); s = await play(true); ok(s.hits >= 3, `entrenamiento ${kind}: ${s.hits} de 5`); await page.waitForTimeout(1800); await close(); }
await btn('Jugar').tap(); s = await play(true); await page.waitForTimeout(2600); await close();
ok(s.phase === 'end' && s.us > s.them && s.cup === 1, `jugando bien se gana (${s.us}-${s.them}) y avanza la copa`); await shot('ganado');
await page.reload(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400); const s2 = await S(); ok(s2.cup === 1 && s2.skill.join() === s.skill.join(), 'al recargar sigue la copa y lo entrenado');
for (const l of [1, 2]) { await page.locator('#levels button').nth(l).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400); await btn('Jugar').tap(); s = await play(true); ok(s.phase === "end" && s.us >= 1, `nivel ${l + 1}: se puede marcar (${s.us}-${s.them}) ${JSON.stringify(s.why)}`); await page.waitForTimeout(2600); await close(); await close(); }
// penales: reglas puras y tandas completas en los tres niveles (una deslizando el dedo)
ok(F.over([1,1,1],[0,0,0]) && !F.over([1,1],[0,0]) && !F.over([1,1,1,1,1],[1,1,1,1,1]) && F.over([1,1,1,1,1,1],[1,1,1,1,1,0]), 'la tanda termina cuando ya no se puede alcanzar, y en empate sigue');
ok(F.habit([0,2,0]) === 0 && F.habit([0,1,2]) === -1, 'el arquero aprende el lado repetido');
const zone = (z, l) => [170 + 660 * (z.c + .5) / 3, l === 0 ? 266 : z.r ? 320 : 190];
for (const l of [0, 1, 2]) {
  await page.goto('http://127.0.0.1:8162/#futbol'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(l).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400);
  await btn('Penales').tap(); const nums = new Set(); let kicks = 0, t0 = Date.now(), swiped = false, shotN = 0;
  while (Date.now() - t0 < 120000) {
    await close(); const s = await S(), q = s.pen; if (q.phase === 'end') break;
    if (q.phase === 'ready') {
      nums.add(q.num); const save = q.mine.length > q.theirs.length;
      if (shots && shotN < 2) { await page.waitForTimeout(250); await shot(`penal-${l}-${save ? 'atajo' : 'pateo'}`); shotN++; }
      if (l === 0 && !swiped && !save) { swiped = true; const q2 = await page.locator('#stage canvas').boundingBox(), P = (x, y) => [q2.x + q2.width * x / 1000, q2.y + q2.height * y / 600]; await page.mouse.move(...P(500, 505)); await page.mouse.down(); await page.mouse.move(...P(420, 320), { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(100); ok((await S()).pen.zone && (await S()).pen.zone.c === 0, 'deslizar hacia la izquierda desde la pelota patea a la izquierda'); }
      else { const z = save ? { c: l < 2 ? q.hint : 1, r: 1 } : { c: kicks++ % 3, r: kicks % 2 }; await tap(...zone(z, l)); }
      if (shots && shotN === 2) { await page.waitForTimeout(1150); await shot(`penal-${l}-vuelo`); shotN++; }
    }
    await page.waitForTimeout(150);
  }
  const q = (await S()).pen; ok(q.phase === 'end', `penales nivel ${l + 1}: la tanda termina (${q.mine.join('')} / ${q.theirs.join('')})`); ok(nums.size >= 4, `patean números distintos: ${[...nums].join(' ')}`);
  if (l === 0) ok(q.theirs.every(v => v === 0), 'en Barrio, seguir la pista del cuerpo ataja siempre');
  await page.waitForTimeout(2600); await close(); await shot(`penal-${l}-fin`);
  ok(await btn(q.result === 'Esta vez no' ? 'Revancha' : 'Otra tanda').isVisible(), 'al final se puede repetir');
  await btn('Volver').tap(); ok((await S()).mode === 'menu', '«Volver» regresa al menú');
}
console.log('descubrimientos:', [...new Set(cards)].join(' | '));
await b.close(); srv.close(); if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); } console.log('TODO OK (fútbol)');
