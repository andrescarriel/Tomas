// La máquina loca, los 20 retos: fallar a propósito → pausa → rebobinar → poner la solución tocando pieza y hueco → desde ahí se gana. node tests/maquina.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const src = readFileSync(new URL('../site/games/maquina/game.js', import.meta.url), 'utf8');
const { simulate, LEVELS } = new Function(src.slice(src.indexOf('const W = 12'), src.indexOf('WE.register')) + 'return { simulate, LEVELS };')();
const all = lv => Object.keys(lv.slots).reduce((a, k) => a.flatMap(p => ['', ...lv.slots[k]].map(c => ({ ...p, [k]: c }))), [{}]);
const srv = await serve(8159), b = await chromium.launch(), fails = [], times = [];
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
const M = async () => JSON.parse(await page.locator('#stage').getAttribute('data-m'));
const btn = n => page.locator('#controls').getByRole('button', { name: new RegExp(n + '$') });
const until = async (s, max = 140) => { for (let i = 0; i < max && (await M()).state !== s; i++) await page.waitForTimeout(100); await page.waitForTimeout(80); return (await M()).state; };
const close = async () => { const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 10) { await c.tap(); await page.waitForTimeout(150); } };
const hole = async (m, j) => { const [c, r] = m.s[j], q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * (20 + c * 80 + 40) / 1000, q.y + q.height * (20 + r * 80 + 40) / 600); await page.waitForTimeout(100); };
const NAME = { '#': 'Piso', '\\': 'Rampa', '/': 'Rampa', S: 'Resorte', '>': 'Aire ➡', '<': '⬅ Aire' };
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
await b.close(); srv.close();
if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('TODO OK (20 retos) · fotograma al que rebobina:', times.join(' '));
