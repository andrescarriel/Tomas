// Taller de reacciones (La máquina loca, nivel 5): cada etapa tiene exactamente la solución del diseño y las demás opciones
// fallan por su razón; el dibujo no lanza errores en ningún segundo; recorrido tocando: sin elegir no arranca, fallar deja en
// pausa con Rebobinar, la solución gana, el avance se guarda, y los demás niveles siguen igual.
// node tests/taller.mjs [carpeta para capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2], fails = [], ok = (c, t) => { if (!c) fails.push(t); };
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, set: () => true });
const win = { WE: { art: { rr() {} } } }; new Function('window', readFileSync(new URL('../site/games/maquina/taller.js', import.meta.url), 'utf8'))(win);
const STAGES = win.WE.taller.STAGES;
/* diseño: solución y razón de cada error */
const WANT = {
  hilo: { sol: { rampa: 'der', mango: 'izq' }, why: p => p.rampa === 'izq' ? 'lado' : 'hojas' },
  rebote: { sol: { base: 4, lado: 'der' }, why: p => p.lado === 'izq' ? 'lado' : p.base === 2 ? 'muro' : 'vidrio' },
  aduana: { sol: { corte: 6 }, why: () => 'rampa' },
  corcho: { sol: { tubos: '12' }, why: () => 'desborde' },
  pastel: { sol: { corte: 'B' }, why: p => p.corte === 'tronco' ? 'tapa' : 'pastel' },
  luz: { sol: { A: '/', B: '/', C: '', D: '' }, why: null },
  telon: { sol: { dientes: 24, union: 'directo' }, why: p => p.union === 'correa' ? 'sentido' : p.dientes === 12 ? 'rompe' : 'corto' },
  llave: { sol: { tipo: 'rejilla', baja: 'der' }, why: p => p.baja === 'izq' ? 'lado' : 'mojado' },
  soplo: { sol: { gasta: 2, escape: 'no' }, why: p => (p.escape === 'si' ? 9 : 12) / p.gasta >= 8 ? 'techo' : 'corto' },
  esclusa: { sol: { mecha: 2, viento: 'der' }, why: p => p.mecha === 1 ? 'ola' : p.mecha === 4 ? 'trabada' : 'viento' },
  balde: { sol: { litros: 4 }, why: p => p.litros === 3 ? 'empate' : 'cable' },
  puerta: { sol: { bola: 'azul', vueltas: 3 }, why: p => p.bola === 'azul' && p.vueltas === 2 ? 'juntas' : 'antes' }
};
const combos = s => s.picks.reduce((a, g) => a.flatMap(p => g.opts.map(o => ({ ...p, [g.k]: o[2] }))), [{}]);
for (const s of STAGES) {
  const w = WANT[s.id]; ok(w, s.id + ': etapa sin solución esperada en la prueba'); if (!w) continue;
  for (const p of combos(s)) {
    const R = s.sim(p), isSol = Object.keys(w.sol).every(k => w.sol[k] === p[k]), tag = s.id + ' ' + JSON.stringify(p);
    ok(R.ok === isSol, tag + ': ' + (isSol ? 'la solución del diseño no funciona' : 'una opción equivocada funciona'));
    if (!isSol && !w.why) ok(['muro', 'alarma', 'fuera', 'sobran'].includes(R.why), tag + ': razón desconocida ' + R.why);
    if (!isSol && w.why) { ok(R.why === w.why(p), tag + `: falla por «${R.why}» y el diseño dice «${w.why(p)}»`); ok(R.hint && R.hint.length > 20, tag + ': falla sin pista'); }
    ok(R.at > 0 && R.at <= s.secs + 1, tag + ': momento final fuera de la regla (' + R.at + ')');
    try { for (let t = -1; t <= R.at + 2; t += .1) s.draw(noop, t, p, t < 0 ? null : R); s.draw(noop, -1, {}, null); } catch (e) { fails.push(tag + ': el dibujo lanza ' + e.message); }
  }
  ok(s.picks.every(g => g.opts.every(o => o[3])), s.id + ': opción sin nombre para lector de pantalla');
}
console.log('  ok  simulador: ' + STAGES.length + ' etapas, ' + STAGES.reduce((n, s) => n + combos(s).length, 0) + ' combinaciones');

const srv = await serve(8171), b = await chromium.launch();
const page = await (await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
await page.addInitScript(() => { window.WE_SPEED = 3; });
const T = async () => JSON.parse(await page.locator('#stage').getAttribute('data-t') || '{}');
const btn = n => page.locator('#controls').getByRole('button', { name: new RegExp(n) });
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 10) { await c.tap(); await page.waitForTimeout(150); } };
const until = async st => { for (let i = 0; i < 150 && (await T()).state !== st; i++) await page.waitForTimeout(100); return (await T()).state; };
const pick = async (s, p) => { if (s.spots) { const q = await page.locator('#stage canvas').boundingBox(); for (const k in s.spots) for (let n = 0; n < 4 && (await T()).p[k] !== p[k]; n++) { await page.touchscreen.tap(q.x + q.width * s.spots[k][0] / 1000, q.y + q.height * s.spots[k][1] / 600); await page.waitForTimeout(80); } return; } for (let g = 0; g < s.picks.length; g++) await page.locator('#controls .ctl').nth(g).locator('button').nth(s.picks[g].opts.findIndex(o => o[2] === p[s.picks[g].k])).tap(); };
await page.goto('http://127.0.0.1:8171/#maquina'); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(5).tap(); await page.waitForFunction(() => document.querySelector('#stage').dataset.t);
const box = await page.locator('#stage canvas').boundingBox(); ok(box.height > 330, 'la escena queda muy chica: ' + Math.round(box.height) + ' px de alto');
for (const bb of await page.locator('#controls button:visible').all()) { const q = await bb.boundingBox(); ok(q.width >= 55 && q.height >= 55, 'botón menor de 56 px: ' + await bb.getAttribute('aria-label')); }
for (let i = 0; i < STAGES.length; i++) {
  const s = STAGES[i], w = WANT[s.id], bad = combos(s).find(p => !s.sim(p).ok && !(s.limit && s.limit(p))), free = s.picks.some(g => !g.cycle);
  await close(); await btn('Etapas').tap(); await page.locator(`#stage [data-stage="${s.id}"]`).tap(); await page.waitForTimeout(200);
  ok((await T()).id === s.id && (await T()).state === 'edit', s.id + ': no cargó');
  if (out) await page.screenshot({ path: `${out}/${s.id}-0.png` });
  if (free) { await btn('Arrancar').tap(); ok((await T()).state === 'edit', s.id + ': arrancó sin elegir las piezas'); }
  await pick(s, bad); await btn('Arrancar').tap(); ok(await until('fail') === 'fail', s.id + ': la opción equivocada no quedó en pausa');
  ok((await T()).why === s.sim(bad).why, s.id + ': la falla en pantalla no es la del simulador'); ok(await btn('Rebobinar').isVisible(), s.id + ': falta Rebobinar');
  if (out) await page.screenshot({ path: `${out}/${s.id}-falla.png` });
  await btn('Rebobinar').tap(); ok((await T()).state === 'edit', s.id + ': no rebobinó');
  await pick(s, w.sol); await btn('Arrancar').tap(); ok(await until('won') === 'won', s.id + ': la solución no ganó');
  if (out) await page.screenshot({ path: `${out}/${s.id}-gana.png` });
  ok((await T()).done.includes(s.id), s.id + ': no quedó marcada'); await page.waitForTimeout(1800); await close();
  console.log('  ok  ' + s.name);
}
await page.reload(); await page.waitForFunction(() => document.querySelector('#stage').dataset.t); ok((await T()).done.length === STAGES.length, 'al recargar se pierde el avance del taller');
await page.locator('#levels button').nth(0).tap(); await page.waitForFunction(() => document.querySelector('#stage').dataset.m); ok(!(await page.locator('#stage').getAttribute('data-t')), 'al cambiar de nivel quedó el taller'); ok(await btn('Soltar').isVisible(), 'el nivel Rampas no carga después del taller');
await b.close(); srv.close();
if (fails.length) { console.error('FALLÓ\n- ' + fails.slice(0, 25).join('\n- ')); process.exit(1); }
console.log('TODO OK (taller)');
