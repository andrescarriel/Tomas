// Genera la narración grabada (una sola vez por frase) y el manifiesto que usa core.js.
//   node scripts/gen-voice.mjs --list   → solo muestra las frases detectadas
//   node scripts/gen-voice.mjs          → genera las que falten en site/audio/ (requiere acceso a api.elevenlabs.io; el proxy pone la clave)
// Las frases salen de los textos literales de los juegos y del catálogo. Si cambias un texto, vuelve a ejecutar.
import { readFile, writeFile, mkdir, readdir, rm, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const root = new URL('../', import.meta.url), out = new URL('site/audio/', root), cutDir = new URL('voice/cut/', root), rawDir = new URL('voice/raw/', root); // raw = voz original sin procesar (permite cambiar el tono sin gastar créditos)
const VOICE = '22VndfJPBU7AZORAZZTT', MODEL = 'eleven_multilingual_v2', PITCH = 1.12; // Valeria, ~2 semitonos más aguda
const VOICE_EN = 'cgSgspJ2msm6clMCkdW9', PITCH_EN = 1.06; // Pocket (inglés): voz prefabricada «Jessica», un poco más aguda
const en = new Set(); // frases que dice Pocket
const SETTINGS = { stability: 0.4, similarity_boost: 0.8, style: 0.5, use_speaker_boost: true };
const norm = s => s.replace(/\s+/g, ' ').trim();
export const hash = s => { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(s)) { h ^= c; h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };

// Literales que NO se narran (etiquetas de botones o del dibujo, trozos que se cubren con EXTRA)
const SKIP = new Set(['Pipo, una criatura redonda. Toca sus cejas, ojos o boca para cambiar su cara', 'Pipo junto a algo que le acaba de pasar', 'Pipo enojado y un globo que se infla al mantener el dedo', 'Toma aire…', 'Sopla despacio…', 'Mantén el dedo aquí', 'la bandera', 'entre la', 'y la', 'Solo tienes', 'pilares. Toca uno para quitarlo y ponerlo en otro lugar.', 'Río fuerte', 'Soltar más', 'Tiempo acelerado', 'agua lenta', 'Arena de',
  'De dónde viene la arena', 'Se rompe', 'Se desgasta', 'Tabla de pruebas', '¡Soltar!', '¡Cruzar!', '¡Probar!', 'Otra vez', 'Se rompe', 'Sigue igual', 'La piedra grande', 'El granito de arena', 'Sí, igual', 'No, diferente',
  'Sube al cielo', 'Se queda ahí', 'Más agua', 'La misma', '¡Saltar!', '¡Lanzar!', 'Gravedad encendida', 'Gravedad apagada (imaginario)', 'Dibujo sin escala', 'Imaginario: Júpiter no tiene suelo']);
const EXTRA = [...Array(10)].map((_, i) => 'la bandera ' + (i + 1)).concat([...Array(9)].map((_, i) => `entre la ${i + 1} y la ${i + 2}`),
  [2, 3].map(n => `Solo tienes ${n} pilares. Toca uno para quitarlo y ponerlo en otro lugar.`));

const cat = JSON.parse(await readFile(new URL('site/catalog/games.json', root), 'utf8'));
const phrases = new Set(), owner = {}; // owner: frase → juego en cuyo paquete de audio va
const add = (t, g) => { if (t && !phrases.has(t)) { phrases.add(t); owner[t] = g; } };
EXTRA.forEach(t => add(t, t.startsWith('Solo') ? 'puentes' : 'rampas'));
for (let n = 7; n <= 20; n++) add(`Hay ${n} diferencias.`, 'diferencias');
// torres: las sumas se dicen por trozos («2 y» + «3 hacen» + «5.»)
for (const v of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 50]) { add(v + ' y', 'torres'); add(v + ' hacen', 'torres'); }
for (let c = 2; c <= 10; c++) add(c + ' de', 'torres');
// tiendita: «Son 7.» + la instrucción
for (let n = 1; n <= 19; n++) add('Son ' + n + '.', 'tiendita');
for (const n of [3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 18, 20, 23, 26, 30, 32, 34, 35, 40, 45, 50, 60, 70, 90, 100]) add(n + '.', 'torres');
// torres en inglés (Pocket): «Two and» + «three make» + «five.»
{ const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const word = n => n === 100 ? 'one hundred' : n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''), E = t => { add(t, 'torres'); en.add(t); };
  for (const v of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 50]) { const w = word(v); E(w[0].toUpperCase() + w.slice(1) + ' and'); E(w + ' and'); E(w + ' make'); }
  for (const n of [3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 18, 20, 23, 26, 30, 32, 34, 35, 40, 45, 50, 60, 70, 90, 100]) E(word(n) + '.'); }
// silabas: cada sílaba («pa.») y cada palabra («pato.») es una grabación suelta; salen de las listas del juego
{ const src = await readFile(new URL('site/games/silabas/game.js', root), 'utf8');
  for (const m of src.matchAll(/\['[^a-z']+'((?:, '[a-zñ]+')+)\]/g)) { const syl = [...m[1].matchAll(/'([a-zñ]+)'/g)].map(x => x[1]); if (syl.length > 1) { syl.forEach(x => add(x + '.', 'silabas')); add(syl.join('') + '.', 'silabas'); } else add(syl[0] + '.', 'silabas'); } }
// silabas, etapas: cada palabra entre /*SONIDOS*/ y /*FIN*/ suena sola
{ const src = await readFile(new URL('site/games/silabas/game.js', root), 'utf8');
  for (const m of src.slice(src.indexOf('/*SONIDOS*/'), src.indexOf('/*FIN*/')).matchAll(/'([A-Za-zÁÉÍÓÚáéíóúñÑ ]+)'/g)) add(m[1] + '.', 'silabas'); }
// trivia (paquete "trivia"): pregunta, opciones y porqué
for (const qs of Object.values(JSON.parse(await readFile(new URL('site/catalog/quiz.json', root), 'utf8')))) for (const q of qs) [q.q, q.why, ...q.o.map(o => o[1])].forEach(t => add(norm(t), 'trivia'));
['Casi. Prueba otra respuesta.', '¡Todas a la primera otra vez!', '¡Todas a la primera! Ganaste dos chispas.', 'Esta vez ninguna salió a la primera. Juega otra vez y vuelve a probar.', 'Acertaste una a la primera. Juega otra vez y vuelve a probar.', 'Acertaste dos a la primera. Juega otra vez y vuelve a probar.', 'Primero juega un juego. Después te pregunto qué descubriste.'].forEach(t => add(t, 'trivia'));
// frases de Chispa y del portal (paquete "core")
['¡A ver, a ver! ¿Qué descubrimos hoy?', 'Soy Chispa. Me encanta saber cómo funcionan las cosas.', '¿Ya viste tu base? Ahí guardas lo que descubres.', '¡Qué buen rato! Tu misión en la vida real:',
  'Este todavía es un misterio. ¡Se descubre jugando!', 'Arma tu explorador como tú quieras.', '¡Superaste tu marca!', 'Este es tu garaje. Pinta tu carro y ponle calcomanías.', '¡Sorpresa! Probemos este juego.', 'Este carro llega con más descubrimientos.', 'Ahora toca tu carro para pegarla.', '¡Hay un carro nuevo en tu garaje!', 'Este es el taller de Chispa. Aquí canjeas tus chispas.', 'Ya es tuyo. Úsalo cuando quieras.', 'Todavía no alcanza. Cada descubrimiento trae una chispa.', '¿Lo quieres? Tócalo otra vez para canjearlo.', '¡Canjeado! Ya es tuyo.', 'Tienes chispas para canjear. ¿Vamos al taller?', 'Esta se canjea en el taller de Chispa.'].forEach(t => add(t, 'core'));
for (const c of JSON.parse(await readFile(new URL('site/catalog/story.json', root), 'utf8'))) [c.title, c.intro, c.outro].forEach(t => add(norm(t), 'core'));
{ const t = 'Hi! I am Pocket. Let us make a story!'; add(t, 'core'); en.add(t); }
for (const g of cat) {
  add(norm(g.mission.title), g.id); add(norm(g.mission.text), g.id);
  const src = await readFile(new URL(`site/games/${g.id}/game.js`, root), 'utf8');
  for (const blk of src.matchAll(/\/\*EN\*\/([\s\S]*?)\/\*NE\*\//g)) for (const m of blk[1].matchAll(/'([^'\n]*)'/g)) { const t = norm(m[1]); if (/[A-Za-z]{2}/.test(t) && !/^#|^[a-z]+$/.test(t)) { add(t, g.id); en.add(t); } }
  for (const m of src.matchAll(/(label: |ctx, (?:'\d?', )?)?'([^'\n]*)'/g)) {
    const t = norm(m[2]);
    if (m[1] || SKIP.has(t) || !/[a-záéíóúñ]/.test(t) || !(t.includes(' ') || /^[¡¿]/.test(t)) || /^Descubrimiento \d|^[a-z-]+$|^rgba?\(|^\d|^\+|px /.test(t)) continue;
    add(t, g.id);
  }
}
const list = [...phrases].filter(Boolean).sort();
if (process.argv.includes('--list')) { console.log(list.join('\n')); console.log(`\n${list.length} frases, ${list.join('').length} caracteres`); process.exit(0); }

await mkdir(out, { recursive: true }); await mkdir(rawDir, { recursive: true }); await mkdir(cutDir, { recursive: true });
const cut = {}, redo = process.argv.includes('--reprocess'); // --reprocess: vuelve a aplicar tono/volumen desde voice/raw sin llamar a la API
const exists = u => access(u).then(() => true, () => false);
let made = 0;
for (const text of list) {
  const h = hash(text), file = new URL(h + '.mp3', cutDir); cut[text] = h;
  const raw = new URL(h + '.mp3', rawDir).pathname;
  if (await exists(file) && !redo) continue;
  const say = text.replace(/^[\s.,;:]+/, '');
  const code = await exists(new URL(h + '.mp3', rawDir)) ? '200' : execFileSync('curl', ['-sS', '-m', '90', '-o', raw, '-w', '%{http_code}', '-X', 'POST', `https://api.elevenlabs.io/v1/text-to-speech/${en.has(text) ? VOICE_EN : VOICE}?output_format=mp3_44100_128`,
    '-H', 'Content-Type: application/json', '-d', JSON.stringify({ text: say, model_id: MODEL, voice_settings: SETTINGS })]).toString();
  if (code !== '200') { console.error(`FALLÓ (${code}): ${text}`); delete cut[text]; await rm(raw, { force: true }); continue; }
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', `${trim},asetrate=${Math.round(44100 * (en.has(text) ? PITCH_EN : PITCH))},aresample=44100,atempo=${(1 / (en.has(text) ? PITCH_EN : PITCH) * (en.has(text) ? .96 : 1.04)).toFixed(4)},loudnorm=I=-16:TP=-1.5`, '-ac', '1', '-b:a', '64k', file.pathname]);
  made++; process.stdout.write('.');
}
// borra audios de frases que ya no existen
const keep = new Set(Object.values(cut).map(h => h + '.mp3'));
for (const d of [cutDir, rawDir]) for (const f of await readdir(d)) if (f.endsWith('.mp3') && !keep.has(f)) await rm(new URL(f, d));
// un paquete por juego: los MP3 de sus frases concatenados; el manifiesto guarda [paquete, inicio, longitud] en bytes
const packs = {}, manifest = {};
for (const text of Object.keys(cut)) {
  const g = owner[text], data = await readFile(new URL(cut[text] + '.mp3', cutDir)), p = packs[g] || (packs[g] = { parts: [], size: 0 });
  manifest[text] = [g, p.size, data.length]; p.parts.push(data); p.size += data.length;
}
for (const f of await readdir(out)) if (f.endsWith('.mp3')) await rm(new URL(f, out));
for (const g in packs) await writeFile(new URL(g + '.mp3', out), Buffer.concat(packs[g].parts));
await writeFile(new URL('manifest.json', out), JSON.stringify(manifest) + '\n');
console.log(`\n${made} nuevas, ${Object.keys(manifest).length} frases en ${Object.keys(packs).length} paquetes.`);
