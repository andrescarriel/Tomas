// Valida catálogo ↔ archivos y reglas básicas: node scripts/check.mjs
import { readFile, access } from 'node:fs/promises';
const root = new URL('../site/', import.meta.url), errs = [];
const cat = JSON.parse(await readFile(new URL('catalog/games.json', root), 'utf8'));
const ids = new Set();
for (const g of cat) {
  if (ids.has(g.id)) errs.push(`${g.id}: id duplicado`); ids.add(g.id);
  for (const k of ['id', 'title', 'category', 'question', 'discoveries', 'status', 'mission']) if (g[k] == null) errs.push(`${g.id}: falta "${k}"`);
  for (const f of ['game.js', 'thumb.svg']) await access(new URL(`games/${g.id}/${f}`, root)).catch(() => errs.push(`${g.id}: falta ${f}`));
  const src = await readFile(new URL(`games/${g.id}/game.js`, root), 'utf8').catch(() => '');
  if (!src.includes(`WE.register('${g.id}'`)) errs.push(`${g.id}: game.js no registra ese id`);
  try { new Function(src); } catch (e) { errs.push(`${g.id}: game.js no compila (${e.message})`); }
  // ids literales en api.discover('x') / disc('x'), más los declarados como datos: id: 'x', title: ...
  const found = new Set([...src.matchAll(/(?:api\.discover|disc)\('([^']+)'/g), ...src.matchAll(/\bid: '([^']+)', col:/g)].map(m => m[1])).size;
  if (g.status === 'live' && found !== g.discoveries) errs.push(`${g.id}: catálogo dice ${g.discoveries} descubrimientos, el código tiene ${found}`);
  if (g.status === 'live' && JSON.stringify(g).includes('PENDIENTE')) errs.push(`${g.id}: quedan campos PENDIENTE`);
  if (/https?:\/\//.test(src)) errs.push(`${g.id}: el juego no debe cargar nada externo`);
}
// historia: cada capítulo apunta a un juego vivo, a un descubrimiento que existe en su código y a un nivel válido
for (const [i, c] of JSON.parse(await readFile(new URL('catalog/story.json', root), 'utf8')).entries()) {
  const g = cat.find(g => g.id === c.game && g.status === 'live'); if (!g) { errs.push(`historia ${i + 1}: juego "${c.game}" no está en vivo`); continue; }
  if (!(await readFile(new URL(`games/${c.game}/game.js`, root), 'utf8')).includes(`('${c.disc}'`)) errs.push(`historia ${i + 1}: "${c.disc}" no es un descubrimiento de ${c.game}`);
  if (!(c.level >= 0 && c.level < (g.levels || [0, 0, 0]).length)) errs.push(`historia ${i + 1}: nivel inválido`);
}
// trivia: cada juego en vivo tiene 3 preguntas con respuesta válida
{ const quiz = JSON.parse(await readFile(new URL('catalog/quiz.json', root), 'utf8'));
  for (const g of cat.filter(g => g.status === 'live')) { const qs = quiz[g.id]; if (!qs || qs.length !== 3) errs.push(`trivia: ${g.id} debe tener 3 preguntas`); else qs.forEach((q, i) => { if (!(q.q && q.why && q.o.length >= 2 && q.o.length <= 3 && q.a >= 0 && q.a < q.o.length)) errs.push(`trivia: ${g.id} pregunta ${i + 1} inválida`); }); } }
// narración: cada entrada del manifiesto tiene su archivo
const man = JSON.parse(await readFile(new URL('audio/manifest.json', root), 'utf8').catch(() => '{}'));
const { stat } = await import('node:fs/promises');
for (const [t, [g, a, n]] of Object.entries(man)) { const st = await stat(new URL(`audio/${g}.mp3`, root)).catch(() => null); if (!st || a + n > st.size) errs.push(`audio: "${t}" no cabe en ${g}.mp3`); }
if (errs.length) { console.error('FALLÓ\n- ' + errs.join('\n- ')); process.exit(1); }
console.log(`OK: ${cat.length} juegos en el catálogo, archivos y descubrimientos coherentes; ${Object.keys(man).length} frases narradas.`);
