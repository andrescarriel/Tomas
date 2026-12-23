// «El hotel de las criaturas que no duermen»: toque y clic. node tests/hotel.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/hotel/game.js', import.meta.url), 'utf8');
const H0 = new Function(src.slice(src.indexOf('/*SIM*/'), src.indexOf('/*MIS*/')) + 'return HOTEL;')();
/* todos los arreglos en que la noche entera duerme */
const solve = night => { const t = Object.keys(night.start), out = [], p = {}, used = new Set(); const rec = j => { if (j === t.length) { if (H0.look(night, p).sleep) out.push({ ...p }); return; } for (let i = 0; i < 6; i++) if (!used.has(i)) { used.add(i); p[t[j]] = i; rec(j + 1); used.delete(i); delete p[t[j]]; } }; rec(0); return out; };
const srv = await serve(8154), b = await chromium.launch(), shots = process.argv[2]; let bad = 0;
const ok = (c, m) => { console.log((c ? '  ok  ' : '  FALLA ') + m); if (!c) bad++; };
for (const mode of ['toque', 'clic']) {
  const ctx = await b.newContext(mode === 'toque' ? { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage(); page.on('pageerror', e => { console.log('ERR', e.message); bad++; });
  const H = async () => JSON.parse(await page.locator('#stage').getAttribute('data-h'));
  const hole = async i => { const r = await page.locator('#stage canvas').boundingBox(), x = r.x + r.width * (125 + i * 150) / 1000, y = r.y + r.height * 400 / 600; mode === 'toque' ? await page.touchscreen.tap(x, y) : await page.mouse.click(x, y); await page.waitForTimeout(120); };
  const cards = async () => { await page.waitForTimeout(1900); const c = page.locator('#card:not([hidden]) #card-b'); let n = 0, out = []; while (await c.count() && n++ < 6) { out.push(await page.locator('#card-h').textContent()); mode === 'toque' ? await c.tap() : await c.click(); await page.waitForTimeout(300); } return out; };
  const move = async (from, to) => { await hole(from); await hole(to); };
  const shot = async n => { if (shots && mode === 'toque') { await page.waitForTimeout(900); await page.screenshot({ path: `${shots}/ht-${n}.png` }); } };
  const open = async () => { await page.goto('http://127.0.0.1:8154/?borrador=hotel#hotel'); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(700); };
  console.log('== ' + mode);
  await open(); let h = await H();
  ok(h.pos.dragon === 0 && h.pos.lamp === 1 && h.pos.bat === 2 && h.pos.screen === 4, 'empieza con la lámpara entre las dos camas');
  ok(h.lit.dragon && h.lit.bat && !h.sleep && h.ok.dragon && !h.ok.bat, 'al inicio la luz le llega a los dos: el dragón duerme, el murciélago no'); await shot('inicio');
  await hole(1); ok((await H()).sel === 'lamp', 'tocar la lámpara la selecciona (sin arrastrar)');
  await hole(0); h = await H(); ok(h.pos.lamp === 0 && h.pos.dragon === 1 && h.sel === null, 'tocar un hueco ocupado cambia las dos cosas de lugar');
  await move(4, 5); h = await H(); ok(h.pos.screen === 5 && !h.sleep, 'tocar un hueco libre mueve la cosa; nadie duerme todavía');
  // guardado: habitación a medias, nadie duerme → recargar
  await open(); let h2 = await H(); ok(JSON.stringify(h2.pos) === JSON.stringify(h.pos) && !h2.sleep, 'al recargar, la habitación sigue como quedó aunque nadie duerma');
  // arreglo con biombo: lámpara 0, dragón 1, biombo 2, murciélago 3
  await move(5, 3); await move(2, 3); h = await H();
  ok(h.pos.lamp === 0 && h.pos.dragon === 1 && h.pos.screen === 2 && h.pos.bat === 3, 'lámpara, dragón, biombo, murciélago en fila');
  ok(h.sleep && h.lit.dragon && !h.lit.bat, 'con el biombo tapando la luz se duermen los dos'); await shot('biombo');
  ok(await page.locator('#controls').getByRole('button', { name: 'Otra noche' }).isVisible(), 'al dormirse aparece «Otra noche»');
  let cs = await cards(); ok(cs.includes('La luz llega hasta ahí') && cs.includes('Lo que tapa hace sombra'), 'descubrimientos de luz y de sombra → ' + cs.join(' | '));
  await move(2, 5); h = await H(); ok(!h.sleep && h.lit.bat && !h.ok.bat && h.ok.dragon, 'quitar el biombo despierta al murciélago (le llega la luz); el juego sigue'); await shot('despierto');
  // arreglo sin biombo: murciélago fuera del círculo → lámpara 0, dragón 3, murciélago 4
  await move(1, 2); await move(3, 4); await move(2, 3); h = await H();
  ok(h.pos.lamp === 0 && h.pos.dragon === 3 && h.pos.bat === 4 && h.pos.screen === 5 && h.sleep, 'otro arreglo distinto: el murciélago queda fuera del círculo de luz y se duermen'); await shot('lejos');
  cs = await cards(); ok(cs.includes('Dos arreglos distintos'), 'al lograr las dos formas: descubrimiento de dos arreglos → ' + cs.join(' | '));
  await move(0, 1); h = await H(); ok(!h.sleep && h.lit.bat, 'acercar la lámpara un hueco alcanza al murciélago y lo despierta');
  await move(4, 2); await move(3, 5); h = await H(); ok(!h.near && !h.sleep, 'si las camas quedan lejos, no están juntos y no duermen'); await shot('lejos-camas');
  await open(); h2 = await H(); ok(JSON.stringify(h2.pos) === JSON.stringify(h.pos), 'la habitación hecha un desastre también se guarda');
  // noche 2: luz de luna sobre los huecos 5 y 6
  const press = async name => { const x = page.locator('#controls').getByRole('button', { name }); mode === 'toque' ? await x.tap() : await x.click(); await page.waitForTimeout(700); };
  const floor = async i => { const x = page.locator('#levels button').nth(i); mode === 'toque' ? await x.tap() : await x.click(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(600); };
  await press('Otra noche'); h = await H(); ok(h.night === 1 && h.lit.bat && !h.sleep && h.ok.dragon, 'noche 2: la luna alumbra al murciélago; el dragón ya duerme');
  await move(2, 1); await move(5, 2); h = await H(); ok(h.sleep && !h.lit.bat && h.lit.dragon, 'noche 2: murciélago tras el biombo y dragón bajo la luna → duermen'); await shot('noche2');
  cs = await cards(); ok(cs.includes('Dos luces a la vez'), 'noche 2: descubrimiento de las dos luces → ' + cs.join(' | '));
  await press('Otra noche');
  h = await H(); ok(h.night === 2 && h.pos.liz === 2 && !h.quiet && !h.sleep, 'noche 3: llega la lagartija, demasiado cerca del dragón');
  await move(0, 1); await move(2, 0); await move(2, 3); await move(5, 4); h = await H(); ok(!h.sleep && h.ok.liz && h.ok.dragon && !h.ok.bat, 'noche 3: lagartija y dragón duermen, falta el murciélago'); await shot('noche3-falta');
  await move(2, 5); h = await H(); ok(h.sleep, 'noche 3: se duermen los tres'); await shot('noche3');
  cs = await cards(); ok(cs.includes('Una luz para dos'), 'noche 3: descubrimiento → ' + cs.join(' | '));
  await move(4, 2); h = await H(); ok(!h.sleep && !h.ok.dragon && h.ok.liz, 'noche 3: poner el biombo delante del dragón lo deja a oscuras y lo despierta; la lagartija sigue dormida');
  ok(/dragón se despertó/.test(await page.locator('#bubble-t').textContent()), 'al despertar a alguien el juego lo dice → ' + await page.locator('#bubble-t').textContent());
  // las nueve noches: desde donde esté, llevar cada cosa a un arreglo válido
  const got = [];
  for (let n = 0; n < 9; n++) {
    const night = H0.NIGHTS[n], sols = solve(night), tag = `noche ${n + 1}`;
    ok(sols.length >= 2 && !H0.look(night, night.start).sleep, `${tag}: ${sols.length} arreglos válidos y no empieza resuelta`);
    await page.evaluate(n => { const all = JSON.parse(localStorage.getItem('we.keep.hotel') || '{}'); delete all[n]; all['at' + Math.floor(n / 3)] = n % 3; localStorage.setItem('we.keep.hotel', JSON.stringify(all)); }, n);
    await floor(Math.floor(n / 3)); h = await H(); ok(h.night === n && !h.sleep, `${tag}: se abre desordenada`);
    if (shots && mode === 'toque') { await cards(); await page.screenshot({ path: `${shots}/ht-n${n + 1}.png` }); }
    for (const [k, to] of Object.entries(sols[sols.length - 1])) { h = await H(); if (h.pos[k] !== to) await move(h.pos[k], to); }
    h = await H(); ok(h.sleep, `${tag}: todos duermen`); got.push(...await cards()); if (shots && mode === 'toque') await page.screenshot({ path: `${shots}/ht-n${n + 1}-zzz.png` });
  }
  for (const t of ['Luz grande y luz chiquita', 'El calor está cerquita', 'Luz sin calor', 'El biombo no tapa la luna']) ok(got.includes(t), 'descubrimiento: ' + t);
  await page.evaluate(() => localStorage.setItem('we.keep.hotel', JSON.stringify({ at0: 2 }))); await floor(0); await press('Otra noche'); h = await H(); ok(h.night === 3, 'después de la noche 3 se pasa al piso 2');
  await ctx.close();
}
await b.close(); srv.close(); if (bad) { console.error('FALLAS: ' + bad); process.exit(1); } console.log('TODO OK');
