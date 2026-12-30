// La máquina loca en 3D: en cada nivel, fallar, rebobinar, resolver tocando la escena 3D y ganar; el imán y el ventilador; sin errores; la vista se libera al salir.
// node tests/maquina3d.mjs [carpeta para capturas]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/maquina/game.js', import.meta.url), 'utf8');
const { simulate, LEVELS } = new Function(src.slice(src.indexOf('const W = 12'), src.indexOf('WE.register')) + 'return { simulate, LEVELS };')();
const all = lv => Object.keys(lv.slots).reduce((a, k) => a.flatMap(p => ['', ...lv.slots[k]].map(c => ({ ...p, [k]: c }))), [{}]);
const out = process.argv[2], srv = await serve(8169), b = await chromium.launch(), fails = [];
const page = await (await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
await page.addInitScript(() => { window.WE_KEEPQ = 1; });
const M = async () => JSON.parse(await page.locator('#stage').getAttribute('data-m'));
const btn = n => page.locator('#controls').getByRole('button', { name: new RegExp(n + '$') });
const until = async (s, max = 400) => { for (let i = 0; i < max && (await M()).state !== s; i++) await page.waitForTimeout(100); await page.waitForTimeout(80); return (await M()).state; };
const shot = async n => { if (out) await page.screenshot({ path: `${out}/${n}.png` }); };
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 10) { await c.tap(); await page.waitForTimeout(150); } };
const hole = async (m, j) => { const [c, r] = m.s[j], q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * (20 + c * 80 + 40) / 1000, q.y + q.height * (20 + r * 80 + 40) / 600); await page.waitForTimeout(150); };
await page.goto('http://127.0.0.1:8169/'); await page.evaluate(() => localStorage.setItem('we.variant', '0'));
for (const [l, i] of [[0, 0], [1, 1], [2, 0], [3, 2]]) {
  await page.goto('http://127.0.0.1:8169/#maquina'); await page.reload(); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(l).tap(); await page.waitForTimeout(1200);
  for (let n = 0; n < 8 && (await M()).i !== i; n++) { await btn('Otra').tap(); await page.waitForTimeout(150); }
  const tag = `nivel ${l} reto ${i}`, lv = LEVELS[l][i], sol = all(lv).find(p => simulate(lv, p).won);
  if (!await page.evaluate(() => !!window.THREE && document.querySelector('#stage canvas').getContext('2d') === null)) fails.push(tag + ': no está en 3D');
  const q = await page.locator('#stage canvas').boundingBox(); if (Math.abs(q.width / q.height - 5 / 3) > .02) fails.push(tag + ': la escena no guarda la proporción');
  await shot(`n${l}-armar`);
  await btn('Soltar').tap(); if (await until('fail') !== 'fail') fails.push(tag + ': no quedó en pausa al fallar');
  await btn('Rebobinar').tap(); if (await until('edit') !== 'edit') fails.push(tag + ': no rebobinó');
  const m = await M();
  for (let j = 0; j < m.s.length; j++) { const [c, r] = m.s[j], ch = sol[lv.map[r][c]]; if (!ch) continue; await page.locator(`#controls .chips [data-p="${ch.replace('\\', '\\\\')}"]`).tap(); await hole(m, j); if ((await M()).p[lv.map[r][c]] !== ch) fails.push(tag + ': tocar la escena 3D no puso la pieza'); }
  await shot(`n${l}-piezas`);
  await btn('Soltar').tap(); await page.waitForTimeout(1100); await shot(`n${l}-corriendo`);
  if (await until('won') !== 'won') fails.push(tag + ': la solución no ganó'); await page.waitForTimeout(500); await shot(`n${l}-gana`);
  await page.waitForTimeout(2200); for (let n = 0; n < 4; n++) { await close(); await page.waitForTimeout(250); }
}
await page.goto('http://127.0.0.1:8169/'); await page.waitForTimeout(500);
if (await page.locator('#stage canvas').count()) fails.push('al salir quedó la escena');
await b.close(); srv.close();
if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('TODO OK (máquina en 3D)');
