// Crea el esqueleto de un juego: node scripts/new-game.mjs <id> "<Título>" <categoría> "<Pregunta>"
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
const [id, title, category, question] = process.argv.slice(2);
const CATS = ['ciencia', 'mundo', 'inventos', 'crear', 'logica', 'letras', 'emociones', 'convivir', 'pensar', 'vida', 'historias', 'misiones', 'jugar'];
if (!id || !title || !question || !CATS.includes(category) || !/^[a-z][a-z0-9-]*$/.test(id)) {
  console.error('Uso: node scripts/new-game.mjs <id-en-minusculas> "<Título>" <' + CATS.join('|') + '> "<Pregunta>"'); process.exit(1);
}
if (['settings', 'sidebar', 'customize', 'upgrade', 'downloads'].includes(id) || id.startsWith('comment-')) { console.error('Ese id está reservado como ruta.'); process.exit(1); }
const root = new URL('../', import.meta.url), dir = new URL(`site/games/${id}/`, root);
try { await access(dir); console.error('Ya existe site/games/' + id); process.exit(1); } catch {}
const catPath = new URL('site/catalog/games.json', root), cat = JSON.parse(await readFile(catPath, 'utf8'));
await mkdir(dir, { recursive: true });
const tpl = await readFile(new URL('templates/game.js', root), 'utf8');
await writeFile(new URL('game.js', dir), tpl.replaceAll('__ID__', id).replaceAll('__TITLE__', title).replaceAll('__QUESTION__', question));
await writeFile(new URL('thumb.svg', dir), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><rect width="320" height="200" fill="#8fd3ff"/><rect y="150" width="320" height="50" fill="#8a6a48"/><circle cx="160" cy="90" r="40" fill="#ffc93c" stroke="#16264a" stroke-width="5"/></svg>\n');
cat.push({ id, title, category, question, concept: 'PENDIENTE', ages: '5-8', discoveries: 1, status: 'draft', mission: { title: 'PENDIENTE', text: 'PENDIENTE' } });
await writeFile(catPath, JSON.stringify(cat, null, 2) + '\n');
console.log(`Creado site/games/${id}/ (status "draft"). Para verlo en el portal cambia status a "live" en site/catalog/games.json.`);
