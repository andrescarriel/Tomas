/* El robot confundido — ¿Cómo se le dan instrucciones a un robot?
   Modelo: un programa es una lista ordenada de pasos; el robot los ejecuta uno por uno, literalmente, sin adivinar.
   Depurar = encontrar el paso que falla y cambiarlo. Repetir (×n) = un bucle.
   Camino de etapas (cada una una idea): llevarlo · adivinar dónde acaba (leer el programa) · repetir todo el programa · avanzar hasta la pared
   (seguir mientras no haya pared) · inventar un mapa para otra persona. Ver docs/scientific-sources.md */
WE.register('robot', {
  mount(api) {
    const L = api.level, INK = '#16264a';   // 0 Explorador · 1 Inventor · 2 Científico
    const MAPS = [
      [['......', '......', 'R..*..', '......'], ['......', '...*..', '......', 'R.....'], ['......', '.#....', 'R#.*..', '......'], ['...#..', 'R..#.*', '......', '......'], ['....*.', '.##...', 'R.....', '......']],
      [['...*..', '.##...', 'R....*', '......'], ['*.#...', '..#.*.', 'R.#...', '......'], ['*....*', '......', 'R.....', '......'], ['..*...', '.#.#..', 'R...*.', '......'], ['.....*', '.###..', 'R..*..', '......']],
      [['......', '......', 'R....*', '......'], ['.....*', '......', '......', 'R.....'], ['..*...', '.##...', 'R##..*', '......'], ['......', '.....*', '......', 'R.....'], ['*.....', '......', '......', 'R....*']]
    ][L];
    const C = 100, GX = 200, GY = 30, W = 6, H = 4, SY = 455;
    let MAX = [10, 12, 4][L], REP = L === 2, SW = 76, SX = 0;
    const size = () => { SW = Math.min(76, 900 / MAX); SX = 500 - MAX * SW / 2; };
    const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    /*ETAPAS*/
    /* programa escrito: U arriba · R derecha · D abajo · L izquierda; número = veces; w = hasta la pared */
    const parse = text => text.split(' ').map(t => ({ d: 'URDL'.indexOf(t[0]), n: parseInt(t.slice(1), 10) || 1, wall: t.endsWith('w') }));
    /* corre un programa sobre un mapa (filas de texto); devuelve dónde acaba, si chocó y si juntó todas las estrellas */
    function run(rows, prog, times) {
      let x = 0, y = 0; const stars = [];
      rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'R') { x = i; y = j; } if (c === '*') stars.push(i + ',' + j); }));
      const free = (i, j) => i >= 0 && j >= 0 && i < 6 && j < 4 && rows[j][i] !== '#', got = new Set([x + ',' + y]);
      for (let k = 0; k < (times || 1); k++) for (const p of prog) {
        const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][p.d];
        for (let m = 0; p.wall ? free(x + dx, y + dy) : m < p.n; m++) { if (!free(x + dx, y + dy)) return { x, y, crash: true, ok: false }; x += dx; y += dy; got.add(x + ',' + y); }
      }
      return { x, y, crash: false, ok: stars.every(s => got.has(s)) };
    }
    /* ¿se puede llegar a todas las estrellas? (para los mapas que inventa el niño) */
    function reachable(rows) {
      let start; const stars = [];
      rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'R') start = [i, j]; if (c === '*') stars.push(i + ',' + j); }));
      const seen = new Set([String(start)]), q = [start];
      for (let h = 0; h < q.length; h++) for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const i = q[h][0] + dx, j = q[h][1] + dy; if (i >= 0 && j >= 0 && i < 6 && j < 4 && rows[j][i] !== '#' && !seen.has(i + ',' + j)) { seen.add(i + ',' + j); q.push([i, j]); } }
      return stars.length > 0 && stars.every(s => seen.has(s));
    }
    /* adivina: r = mapa, p = programa que hay que leer */
    const ADIVINA = [
      [{ r: ['......', '......', 'R.....', '......'], p: 'R R' }, { r: ['......', '......', '......', 'R.....'], p: 'U R R' }, { r: ['.R....', '......', '......', '......'], p: 'D D R' }],
      [{ r: ['......', '......', '......', 'R.....'], p: 'U R R U' }, { r: ['R.....', '......', '......', '......'], p: 'D R D R D' }, { r: ['......', '......', '......', '....R.'], p: 'L L U R' }],
      [{ r: ['R.....', '......', '......', '......'], p: 'R3 D2' }, { r: ['......', '......', '......', 'R.....'], p: 'U2 R4 D' }, { r: ['.....R', '......', '......', '......'], p: 'L2 D3 L2 U' }]
    ];
    /* repetir todo: cada casilla del programa es un solo paso; x = veces que se repite el programa entero */
    const REPETIR = [
      [{ r: ['...*..', '......', '......', 'R.....'], max: 2, p: 'R U', x: 3 }, { r: ['R.....', '......', '......', '...*..'], max: 2, p: 'R D', x: 3 }, { r: ['...*..', '..*...', '......', 'R.....'], max: 2, p: 'R U', x: 3 }],
      [{ r: ['......', '....*.', '..*...', 'R.....'], max: 3, p: 'R R U', x: 2 }, { r: ['R.#...', '..*.#.', '....*.', '......'], max: 3, p: 'R D R', x: 2 }, { r: ['....*.', '..*...', 'R.....', '......'], max: 3, p: 'U R R', x: 2 }],
      [{ r: ['......', '....*.', '..*...', 'R.....'], max: 3, p: 'R U R', x: 2 }, { r: ['R*.*..', '..*...', '......', '......'], max: 3, p: 'D R U', x: 3 }, { r: ['..*...', '......', '....*.', '.....R'], max: 2, p: 'L U', x: 3 }]
    ];
    /* hasta la pared: con pocos lugares, los pasos sueltos no alcanzan */
    const PARED = [
      [{ r: ['......', '......', 'R....*', '......'], max: 2, p: 'Rw' }, { r: ['.....*', '......', '......', 'R.....'], max: 2, p: 'Rw Uw' }, { r: ['R...#.', '......', '......', '...*..'], max: 2, p: 'Rw Dw' }],
      [{ r: ['*....*', '......', '......', 'R....*'], max: 3, p: 'Uw Rw Dw' }, { r: ['R...#.', '......', '*..*..', '...#..'], max: 3, p: 'Rw Dw Lw' }, { r: ['.*...*', '......', '......', '#....R'], max: 3, p: 'Lw Uw Rw' }],
      [{ r: ['R.....', '......', '...*..', '....#.'], max: 3, p: 'Dw Rw U' }, { r: ['..*..*', '......', '......', 'R..#..'], max: 3, p: 'Rw Uw Rw' }, { r: ['*....*', '..R...', '......', '......'], max: 3, p: 'Lw U Rw' }]
    ];
    /*SAPATE*/
    const st = { m: 0, free: false, rock: new Set(), star: new Set(), got: new Set(), start: [0, 0], x: 0, y: 0, prog: [], run: null, bad: -1, cur: -1, face: 0, wob: 0, times: 1, wall: false, guess: null, author: false };
    const STAGES = [['🤖', 'Llevarlo'], ['🔮', 'Adivina'], ['🔁', 'Repetir todo'], ['🧱', 'Hasta la pared'], ['✏️', 'Inventar']];
    let path = null, ex = 0;
    const DATA = () => [null, ADIVINA, REPETIR, PARED][path.at][L][ex];
    const rows = () => Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => x === st.start[0] && y === st.start[1] ? 'R' : st.rock.has(key(x, y)) ? '#' : st.star.has(key(x, y)) ? '*' : '.').join(''));
    const publish = () => { api.stage.dataset.r = JSON.stringify({ stage: path.at, i: ex, slots: st.prog.length, times: st.times, wall: st.wall, author: st.author, x: st.x, y: st.y, busy: !!st.run }); };   // para las pruebas automáticas
    function read(map) { st.rock.clear(); st.star.clear(); map.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') st.rock.add(key(x, y)); if (c === '*') st.star.add(key(x, y)); if (c === 'R') st.start = [x, y]; })); }
    function loadEx() {
      const at = path.at; st.prog = []; st.bad = -1; st.free = false; st.times = 1; st.wall = false; st.guess = null; st.author = false; REP = false;
      if (at === 1) { const d = DATA(); read(d.r); st.prog = parse(d.p); MAX = st.prog.length; }
      else if (at === 4) { read(['......', '......', 'R.....', '......']); st.free = true; MAX = 14; REP = true; }
      else { const d = DATA(); read(d.r); MAX = d.max; }
      size(); home(); sync();
      api.intro(at === 1 ? 'Lee el programa. Toca la casilla donde va a terminar el robot.' : at === 2 ? 'Caben pocas flechas. Haz que el robot repita todo el programa.' : at === 3 ? 'Toca la pared y luego una flecha: el robot avanza hasta chocar con algo.' : 'Pon rocas y estrellas. Después toca listo y pásalo a otra persona.');
    }
    function goStage() {
      ex = 0;
      if (path.at === 0) { MAX = [10, 12, 4][L]; REP = L === 2; size(); st.times = 1; st.wall = false; st.author = false; st.free = false; st.prog = []; load(0); sync(); }
      else loadEx();
    }
    function sync() {
      const at = path.at;
      for (const b of arrows) b.hidden = at === 1 || (at === 4 && !st.author);
      bwall.hidden = at !== 3; bwall.setAttribute('aria-pressed', String(st.wall));
      btimes.hidden = at !== 2; btimes.lastChild.textContent = 'Todo ×' + st.times;
      ready.hidden = !(at === 4 && !st.author); bdel.hidden = go.hidden = at === 1 || (at === 4 && !st.author); onward.hidden = true;
      publish();
    }
    /* un reto de etapa logrado; al tercero se abre la parada que sigue */
    function win(say, disc) {
      st.face = 2; st.cur = -1; api.sfx('good'); publish(); api.say(say);
      const after = () => api.after(1500, () => {
        if (path.at === 4) { loadEx(); return; }
        if (ex < 2) { ex++; loadEx(); return; }
        path.done(); onward.hidden = !path.more; publish(); api.say('¡Lograste esta parada! Se abrió la que sigue.');
      });
      api.after(1500, () => disc(after));
    }
    const key = (x, y) => x + ',' + y, blocked = (x, y) => x < 0 || y < 0 || x >= W || y >= H || st.rock.has(key(x, y));

    function load(i) {
      st.m = i; st.rock.clear(); st.star.clear(); st.prog = []; st.bad = -1;
      const v = api.bag('m' + i, 3), rows = v === 1 ? MAPS[i].slice().reverse() : v === 2 ? MAPS[i].map(r => [...r].reverse().join('')) : MAPS[i];   // variante: mismo mapa volteado o en espejo
      rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') st.rock.add(key(x, y)); if (c === '*') st.star.add(key(x, y)); if (c === 'R') st.start = [x, y]; }));
      home();
    }
    function home() { st.x = st.start[0]; st.y = st.start[1]; st.got.clear(); st.run = null; st.cur = -1; st.face = 0; go.disabled = false; }
    const steps = () => Array(st.times).fill().flatMap(() => st.prog.flatMap((p, slot) => Array(p.n).fill({ d: p.d, slot, wall: p.wall })));

    function add(d) {
      if (st.run) return; st.bad = -1;
      const last = st.prog[st.prog.length - 1];
      const wall = st.wall; st.wall = false;
      if (REP && !wall && last && !last.wall && last.d === d && last.n < 5) last.n++;
      else if (st.prog.length < MAX) st.prog.push({ d, n: 1, wall });
      else { api.sfx('oops'); api.say(REP && path.at === 0 ? 'Solo caben cuatro instrucciones. Toca la misma flecha varias veces para repetirla.' : 'No caben más instrucciones. Borra una para cambiarla.'); return; }
      api.sfx('tap'); sync();
    }
    function del() { if (st.run || !st.prog.length) return; const p = st.prog[st.prog.length - 1]; if (p.n > 1) p.n--; else st.prog.pop(); st.bad = -1; api.sfx('tap'); publish(); }

    function start() {
      if (st.run) return;
      if (!st.prog.length) { api.say('Primero dale instrucciones al robot con las flechas.'); return; }
      if (!st.star.size) { api.say('Pon al menos una estrella en el mapa.'); return; }
      home(); st.bad = -1; go.disabled = true; api.sfx('go'); st.run = { s: steps(), k: 0, t: 0, to: null }; publish(); next();
    }
    function next() {
      const r = st.run; if (r.k >= r.s.length) return end();
      const d = DIR[r.s[r.k].d], tx = st.x + d[0], ty = st.y + d[1]; st.cur = r.s[r.k].slot;
      if (blocked(tx, ty)) { if (r.s[r.k].wall) { r.k++; return next(); } return crash(r.s[r.k].slot); }
      r.to = [tx, ty]; r.from = [st.x, st.y]; r.t = 0;
    }
    function retry(text, slot) {
      st.run.to = null; st.run.wait = true; st.bad = slot; st.face = 1; st.wob = 1; api.sfx('oops'); api.say(text);
      api.discover('error', '🐞', 'Cazar el error', 'Cuando un programa falla, los programadores buscan el paso equivocado y lo cambian. Eso se llama depurar.');
      api.after(1700, () => { home(); publish(); });
    }
    const crash = slot => retry('El robot chocó en este paso. Cambia esa instrucción y prueba otra vez.', slot);
    function end() {
      if (path.at === 1) return guessed();
      if (st.got.size < st.star.size) return retry('El robot hizo justo lo que le dijiste, pero no llegó a todas las estrellas. ¿Qué paso falta?', -1);
      st.run.to = null; st.run.wait = true;
      if (path.at === 2) return win('¡Eso! Repetiste todo el programa y alcanzó.', done => api.discover('bloque', '🔂', 'Repetir todo', 'Cuando un dibujo se repite, se escribe una vez y se le dice al robot cuántas veces hacerlo.', done));
      if (path.at === 3) return win('¡Llegó! Avanzó hasta que encontró algo.', done => api.discover('pared', '🧱', 'Hasta que haya pared', 'Un robot puede seguir una orden hasta que pasa algo, como chocar con una pared. No hace falta contar los pasos.', done));
      if (path.at === 4) return win('¡Resolvieron tu mapa! Inventa otro.', done => api.discover('autor', '✏️', 'Invento mapas', 'Inventaste un problema y otra persona escribió el programa para resolverlo.', done));
      st.face = 2; st.cur = -1; api.sfx('good'); path.done();   // con llevarlo una vez, se abre la parada siguiente
      const cont = () => api.after(1600, () => {
        if (path.at !== 0) return;
        if (st.free || st.m + 1 >= MAPS.length) { st.free = true; home(); st.prog = []; api.say('¡Completaste los mapas! Ahora inventa el tuyo: toca las casillas para poner rocas y estrellas.'); }
        else { load(st.m + 1); api.say('Mapa nuevo. ¿Qué camino tomará el robot?'); }
      });
      if (!api.has('orden')) api.discover('orden', '🤖', 'Paso a paso', 'Un programa es una lista de pasos en orden. El robot los sigue uno por uno, sin adivinar lo que querías.', cont);
      else if (L === 1 && !api.has('camino')) api.discover('camino', '🧭', 'Hay más de un camino', 'Tu camino funciona, y hay otros que también. Los programadores comparan caminos para elegir el más corto.', cont);
      else if (REP && st.prog.some(p => p.n > 1) && !api.has('repetir')) api.discover('repetir', '🔁', 'Repetir ahorra pasos', 'En vez de escribir la misma flecha muchas veces, le dices al robot cuántas veces repetirla. Eso es un bucle.', cont);
      else { api.say('¡Llegó! Tu programa funciona.'); cont(); }
    }

    /* adivina: el robot corre el programa y se ve si la casilla elegida era */
    function guessed() {
      st.run.to = null; st.run.wait = true;
      if (st.guess[0] === st.x && st.guess[1] === st.y) return win('¡Adivinaste! Leíste el programa paso a paso.', done => api.discover('adivina', '🔮', 'Leer un programa', 'Si sigues las instrucciones con el dedo, sabes qué hará el robot antes de probarlo.', done));
      api.sfx('oops'); st.face = 1; st.wob = 1; api.say('Mira dónde terminó. Sigue las flechas una por una y elige otra vez.');
      api.after(2200, () => { home(); st.guess = null; publish(); });
    }
    function tap(x, y) {
      if (st.run) return;
      if (path.at === 1) {
        const i = Math.floor((x - GX) / C), j = Math.floor((y - GY) / C); if (i < 0 || j < 0 || i >= W || j >= H) return;
        api.sfx('pop'); home(); st.guess = [i, j]; st.run = { s: steps(), k: 0, t: 0, to: null }; publish(); next(); return;
      }
      if (y >= SY && y <= SY + SW && x >= SX) { const i = Math.floor((x - SX) / SW); if (i < st.prog.length) { st.prog.splice(i, 1); st.bad = -1; api.sfx('tap'); publish(); } return; }
      if (!st.free) return;
      const cx = Math.floor((x - GX) / C), cy = Math.floor((y - GY) / C), k = key(cx, cy);
      if (cx < 0 || cy < 0 || cx >= W || cy >= H || (cx === st.start[0] && cy === st.start[1])) return;
      if (st.rock.has(k)) { st.rock.delete(k); st.star.add(k); } else if (st.star.has(k)) st.star.delete(k); else st.rock.add(k);
      api.sfx('pop');
    }

    /* ---------- dibujo ---------- */
    function arrow(ctx, x, y, d, s, col) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(d * Math.PI / 2); ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .8, -s * .1); ctx.lineTo(s * .32, -s * .1); ctx.lineTo(s * .32, s); ctx.lineTo(-s * .32, s); ctx.lineTo(-s * .32, -s * .1); ctx.lineTo(-s * .8, -s * .1); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    function starShape(ctx, x, y, r, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2) * .15); ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    function bot(ctx, x, y, t) {
      ctx.save(); ctx.translate(x + Math.sin(t * 50) * 5 * st.wob, y); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.fillStyle = INK; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 22, 32, 9, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -44); ctx.stroke(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(0, -46, 6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3aa0e8'; WE.art.rr(ctx, -32, -30, 64, 60, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#eaf6ff'; WE.art.rr(ctx, -24, -22, 48, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      if (st.face === 2) { ctx.lineWidth = 3; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 11, -5, 6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
      else for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 11, -8, st.face === 1 ? 6 : 4.5, 0, 7); ctx.fill(); }
      if (st.face === 1) { ctx.font = '700 34px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e63946'; ctx.fillText('?', 34, -40); }
      ctx.fillStyle = '#ffc93c'; WE.art.rr(ctx, -12, 14, 24, 8, 3); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    const cx = x => GX + x * C + C / 2, cy = y => GY + y * C + C / 2;

    const mk = (d, name) => { const b = api.button(['⬆️', '➡️', '⬇️', '⬅️'][d], '', () => add(d)); b.setAttribute('aria-label', name); return b; };
    const go = api.button('▶️', 'Probar', start, 'go'), bdel = api.button('⌫', 'Borrar', del);
    const arrows = [mk(3, 'Izquierda'), mk(0, 'Arriba'), mk(2, 'Abajo'), mk(1, 'Derecha')];
    const bwall = api.button('🧱', 'Hasta la pared', () => { st.wall = !st.wall; api.sfx('tap'); sync(); });
    const btimes = api.button('🔂', 'Todo ×1', () => { if (st.run) return; st.times = st.times % 4 + 1; st.bad = -1; api.sfx('tap'); sync(); });
    const ready = api.button('✅', '¡Listo!', () => {
      if (path.at !== 4 || st.author) return;
      if (!reachable(rows())) { api.sfx('oops'); api.say(st.star.size ? 'No hay camino hasta esa estrella. Quita una roca.' : 'Pon al menos una estrella en el mapa.'); return; }
      st.author = true; st.free = false; api.sfx('go'); sync(); api.say('Pásale el iPad a otra persona. Debe llevar el robot a tus estrellas.');
    }, 'go');
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    path = api.path(STAGES, goStage); if (api.has('orden') && !path.isDone(0)) path.done();
    api.controls.append(path.button, ...arrows, bwall, btimes, bdel, ready, go, onward);

    const scene = api.scene({
      label: 'Cuadrícula con un robot, rocas y estrellas. Abajo, la lista de instrucciones',
      down: tap,
      draw(ctx, t, dt) {
        const r = st.run; st.wob = Math.max(0, st.wob - dt * 1.5);
        if (r && r.to) {
          r.t += dt / .36;
          if (r.t >= 1) {
            st.x = r.to[0]; st.y = r.to[1]; r.to = null; const k = key(st.x, st.y);
            if (st.star.has(k) && !st.got.has(k)) { st.got.add(k); api.sfx('star'); }
            const s = r.s[r.k]; if (!s.wall || blocked(st.x + DIR[s.d][0], st.y + DIR[s.d][1])) r.k++;
            next(); publish();
          }
        }
        ctx.fillStyle = '#dff3e4'; ctx.fillRect(0, 0, 1000, 600);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          ctx.fillStyle = (x + y) % 2 ? '#c9ecd2' : '#b5e3c1'; WE.art.rr(ctx, GX + x * C + 3, GY + y * C + 3, C - 6, C - 6, 12); ctx.fill();
          const k = key(x, y);
          if (st.rock.has(k)) { ctx.fillStyle = '#8d99ae'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx(x), cy(y) + 6, 36, 28, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#aab4c5'; ctx.beginPath(); ctx.ellipse(cx(x) - 10, cy(y) - 4, 12, 7, -.4, 0, 7); ctx.fill(); }
          if (st.star.has(k) && !st.got.has(k)) starShape(ctx, cx(x), cy(y), 28, t + x);
        }
        if (path.at === 1 && st.guess) { ctx.strokeStyle = '#e63946'; ctx.lineWidth = 7; ctx.setLineDash([10, 8]); WE.art.rr(ctx, GX + st.guess[0] * C + 8, GY + st.guess[1] * C + 8, C - 16, C - 16, 14); ctx.stroke(); ctx.setLineDash([]); }
        if (L === 0 && path.at === 0 && !r && st.prog.length) { // vista previa del camino (solo Explorador)
          let px = st.start[0], py = st.start[1]; ctx.strokeStyle = 'rgba(22,38,74,.45)'; ctx.lineWidth = 6; ctx.setLineDash([4, 14]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx(px), cy(py));
          for (const s of steps()) { const d = DIR[s.d]; if (blocked(px + d[0], py + d[1])) break; px += d[0]; py += d[1]; ctx.lineTo(cx(px), cy(py)); }
          ctx.stroke(); ctx.setLineDash([]);
        }
        let bx = cx(st.x), by = cy(st.y);
        if (r && r.to) { const e = r.t * r.t * (3 - 2 * r.t); bx = cx(r.from[0] + (r.to[0] - r.from[0]) * e); by = cy(r.from[1] + (r.to[1] - r.from[1]) * e); }
        bot(ctx, bx, by, t);
        /* tira del programa */
        for (let i = 0; i < MAX; i++) {
          const x = SX + i * SW, p = st.prog[i], s = SW - 8;
          ctx.lineWidth = 4; ctx.strokeStyle = i === st.bad ? '#e63946' : INK; ctx.fillStyle = !p ? 'rgba(255,255,255,.55)' : i === st.bad ? '#ffd0d0' : i === st.cur ? '#fff3b0' : '#fff';
          if (!p) ctx.setLineDash([6, 8]); WE.art.rr(ctx, x + 4, SY + (i === st.bad ? Math.sin(t * 12) * 3 : 0), s, s, 12); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
          if (!p) continue;
          arrow(ctx, x + SW / 2, SY + s / 2 - (p.n > 1 || p.wall ? 8 : 0), p.d, s * (p.n > 1 || p.wall ? .26 : .32), '#3aa0e8');
          if (p.wall) { ctx.fillStyle = '#c0603c'; ctx.lineWidth = 3; ctx.strokeStyle = INK; WE.art.rr(ctx, x + 14, SY + s - 20, SW - 28, 14, 3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + SW / 2, SY + s - 20); ctx.lineTo(x + SW / 2, SY + s - 6); ctx.stroke(); }
          if (p.n > 1) { ctx.fillStyle = INK; ctx.font = '800 22px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('×' + p.n, x + SW / 2, SY + s - 6); }
        }
        if (path.at === 2 && st.times > 1) { ctx.strokeStyle = '#7b5cff'; ctx.lineWidth = 5; WE.art.rr(ctx, SX - 6, SY - 10, MAX * SW + 12, SW + 12, 16); ctx.stroke(); ctx.fillStyle = '#7b5cff'; ctx.font = '800 40px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('×' + st.times, SX + MAX * SW + 18, SY + SW / 2); }
      }
    });

    goStage();
    if (path.at === 0) api.say(L === 0 ? 'El robot solo hace lo que tú le dices. Usa las flechas para llevarlo a la estrella y toca probar.'
      : L === 1 ? 'Ahora hay rocas y dos estrellas. Piensa el camino completo antes de tocar probar.'
        : 'Solo caben cuatro instrucciones. Toca la misma flecha varias veces para repetirla.');
    return { destroy() { scene.destroy(); } };
  }
});
