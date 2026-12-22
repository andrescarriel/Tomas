// El estadio (nivel 5 de La máquina loca), tocando como en iPad. node tests/estadio.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { serve } from '../scripts/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2], srv = await serve(8158), b = await chromium.launch(), fails = [];
const ctx = await b.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.on('pageerror', e => fails.push('error JS: ' + e.message));
const expect = (c, m) => { if (!c) fails.push(m); };
const M = async () => JSON.parse(await page.locator('#stage').getAttribute('data-m'));
const bubble = () => page.locator('#bubble-t').textContent();
const btn = n => page.locator('#controls').getByRole('button', { name: n });
const hole = async i => { const [c, r] = (await M()).s[i], q = await page.locator('#stage canvas').boundingBox(); await page.touchscreen.tap(q.x + q.width * (20 + c * 80 + 40) / 1000, q.y + q.height * (20 + r * 80 + 40) / 600); await page.waitForTimeout(150); };
const until = async s => { for (let i = 0; i < 100 && (await M()).state !== s; i++) await page.waitForTimeout(100); await page.waitForTimeout(150); return (await M()).state; };
const cards = [], close = async () => { await page.waitForTimeout(3000); const c = page.locator('#card:not([hidden]) #card-b'); let n = 0; while (await c.count() && n++ < 8) { cards.push(await page.locator('#card-h').textContent()); await c.tap(); await page.waitForTimeout(300); } };
const shot = async n => { if (shots) await page.screenshot({ path: shots + '/' + n + '.png' }); };

await page.goto('http://127.0.0.1:8158/#maquina'); await page.waitForSelector('#stage canvas'); await page.locator('#levels button').nth(4).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(500);
expect(await btn('Tope').isVisible() && !(await btn('Rebobinar').isVisible()), 'al empezar: tope visible, rebobinar escondido');
await shot('1-inicio');
await hole(0); expect(/Primero toca el tope/.test(await bubble()), 'hueco sin pieza: debía pedir el tope → ' + await bubble());
await btn('Tope').tap(); await hole(0); await btn('Soltar').tap();
expect(await until('fail') === 'fail' && /antes del botón/.test(await bubble()), 'tope antes del botón: debía frenar → ' + await bubble());
await page.waitForTimeout(2500); expect((await M()).state === 'fail', 'la falla debe quedarse en pausa'); await shot('2-falla');
await btn('Rebobinar').tap(); expect(await until('edit') === 'edit' && (await M()).t0 > 3, 'rebobinar: debía volver a un momento intermedio → ' + JSON.stringify(await M())); await shot('3-rebobinado');
await btn('Tope').tap(); await hole(1); await btn('Soltar').tap();
expect(await until('won') === 'won', 'tope después del botón: el camión debía llegar → ' + await bubble()); await shot('4-llega'); await close();
expect(cards.includes('Volver y cambiar una cosa'), 'faltó el descubrimiento de rebobinar → ' + cards.join(', '));
expect(await btn('Rebobinar').isVisible(), 'tras ganar se puede rebobinar para probar «¿qué pasa si…?»');
await btn('Rebobinar').tap(); await until('edit'); await btn('Tope').tap(); await hole(2); await btn('Soltar').tap();
expect(await until('fail') === 'fail' && /pasó el botón/.test(await bubble()), 'qué pasa si: tope lejos → ' + await bubble());
await btn('Rebobinar').tap(); await until('edit'); await hole(2); await btn('Soltar').tap();   // quitar el tope: la pelota se va de largo
expect(await until('fail') === 'fail' && /de largo/.test(await bubble()), 'sin tope → ' + await bubble());
await page.locator('#b-reset').tap(); await page.waitForTimeout(500); expect((await M()).t0 === 0 && (await M()).state === 'edit' && !(await btn('Rebobinar').isVisible()), '↺ debía empezar de cero → ' + JSON.stringify(await M()));
/* los otros niveles no muestran piezas del estadio y siguen con Antes/Otra */
await page.locator('#levels button').nth(0).tap(); await page.waitForSelector('#stage canvas'); await page.waitForTimeout(400);
expect(!(await btn('Tope').isVisible()) && !(await btn('Rebobinar').isVisible()) && await btn('Antes').isVisible(), 'rampas: no debía mostrar tope ni rebobinar');
await b.close(); srv.close();
if (fails.length) { console.error('FALLÓ\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('TODO OK (estadio)');
