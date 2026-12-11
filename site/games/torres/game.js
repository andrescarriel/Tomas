/* Torres de bloques — componer y descomponer números. Cada número es una criatura de bloques con su color; los pares tienen dos ojos y los impares uno.
   Modelo: un número es una cantidad de bloques iguales. Armar N con piezas = sumar; hay varias formas de armar el mismo N (descomposición).
   Diez unos forman un diez (se funden) y un diez se puede partir en diez unos: es la base del sistema decimal.
   La torre tiene el tamaño exacto: si una pieza se pasa, rebota y no entra (el error es una pista). Sin reloj ni puntos.
   Niveles: 0 hasta 5 · 1 hasta 10 · 2 hasta 20 · 3 decenas hasta 100. Centenas: pendiente. */
WE.register('torres', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';
    const COL = { 1: '#3aa0e8', 2: '#2fbf71', 3: '#ffb703', 4: '#b388eb', 5: '#ff7f50', 6: '#2ec4b6', 7: '#ff8fb1', 8: '#8d99ae', 9: '#e63946', 10: '#ffd60a', 20: '#7cc46a', 50: '#d6336c' };
    /* retos: n = número a armar · p = piezas disponibles · w = formas distintas que se piden · max = tope de piezas · brk = hay martillo */
    const SETS = [
      [{ n: 3, p: [1, 2], w: 2 }, { n: 4, p: [1, 2], w: 2 }, { n: 4, p: [1, 2, 3], w: 2 }, { n: 5, p: [2, 3], w: 1 }, { n: 5, p: [1, 2, 3], w: 3 }, { n: 5, p: [1, 2, 4], w: 3 }],
      [{ n: 6, p: [2, 3], w: 2 }, { n: 7, p: [2, 3, 5], w: 2 }, { n: 8, p: [2, 4], w: 3 }, { n: 9, p: [3, 2], w: 2 }, { n: 10, p: [5, 2], w: 2 }, { n: 10, p: [1, 2, 3, 4, 5, 6, 7, 8, 9], w: 4, max: 2 }],
      [{ n: 12, p: [2, 3, 5], w: 3 }, { n: 15, p: [5, 10], w: 2 }, { n: 14, p: [2, 5, 10], w: 3 }, { n: 16, p: [2, 3, 10], w: 3 }, { n: 18, p: [3, 5, 10], w: 3 }, { n: 20, p: [2, 3, 5, 10], w: 4 }],
      [{ n: 10, p: [1], w: 1 }, { n: 20, p: [10], w: 1 }, { n: 30, p: [10], w: 1 }, { n: 23, p: [10, 1], w: 1 }, { n: 35, p: [10, 5], w: 2 }, { n: 34, p: [10], w: 1, brk: true }, { n: 40, p: [10, 20], w: 3 }, { n: 60, p: [10, 20], w: 3 }, { n: 50, p: [5, 10], w: 2 }, { n: 100, p: [10, 20, 50], w: 3 }]
    ][L];
    /* variantes: otro número del mismo rango para cada reto (misma dificultad, distinto desafío) */
    const ALT = [
      [{ n: 3, p: [1, 2], w: 2 }, { n: 4, p: [1, 3], w: 2 }, { n: 5, p: [1, 4], w: 2 }, { n: 5, p: [1, 3], w: 2 }, { n: 4, p: [1, 2, 3], w: 3 }, { n: 5, p: [1, 2], w: 3 }],
      [{ n: 6, p: [2, 4], w: 2 }, { n: 7, p: [1, 2, 5], w: 3 }, { n: 8, p: [2, 3, 5], w: 3 }, { n: 9, p: [3, 6], w: 2 }, { n: 10, p: [2, 4], w: 3 }, { n: 10, p: [1, 2, 3, 4, 5, 6, 7, 8, 9], w: 4, max: 2 }],
      [{ n: 12, p: [2, 4, 6], w: 3 }, { n: 15, p: [3, 5], w: 2 }, { n: 13, p: [3, 5, 10], w: 2 }, { n: 16, p: [2, 4, 10], w: 3 }, { n: 18, p: [2, 6, 10], w: 3 }, { n: 20, p: [4, 5, 10], w: 4 }],
      [{ n: 10, p: [1], w: 1 }, { n: 30, p: [10], w: 1 }, { n: 40, p: [10], w: 1 }, { n: 32, p: [10, 1], w: 1 }, { n: 45, p: [10, 5], w: 2 }, { n: 26, p: [10], w: 1, brk: true }, { n: 50, p: [10, 20], w: 3 }, { n: 70, p: [10, 20], w: 3 }, { n: 60, p: [5, 10], w: 2 }, { n: 90, p: [10, 20, 50], w: 3 }]
    ][L];
    const st = { idx: Math.min(api.mark(), SETS.length - 1), ch: null, got: [], found: [], units: 0, win: 0, shake: 0, fuse: 0, told: {}, done: false };
    const total = () => st.got.reduce((a, b) => a + b, 0), tray = () => st.ch.p.concat(st.units > 0 && !st.ch.p.includes(1) ? [1] : []);
    const publish = () => { api.stage.dataset.t = JSON.stringify({ n: st.ch.n, total: total(), tray: tray(), found: st.found.length, w: st.ch.w }); };   // para las pruebas automáticas
    const once = (k, t) => { if (!st.told[k]) { st.told[k] = 1; api.say(t); return true; } };

    function load() {
      st.ch = (api.bag('t' + st.idx, 2) ? ALT : SETS)[st.idx]; st.got = []; st.found = []; st.units = 0; st.win = 0; st.done = false; next.hidden = true; done.hidden = true; hammer.hidden = !st.ch.brk; publish();
      api.say(st.ch.max ? 'Arma este número con solo dos piezas.' : 'Arma este número con las piezas de abajo.');
    }
    function add(v) {
      if (st.win > 0 || st.done) return;
      const ch = st.ch, t = total();
      if (t + v > ch.n) { st.shake = .4; api.sfx('drop'); api.say('¡Se pasa! Sobran bloques. Prueba con una pieza más chica.'); return; }
      if (ch.max && st.got.length >= ch.max - 1 && t + v !== ch.n) { st.shake = .4; api.sfx('drop'); api.say('Aquí solo valen dos piezas. Mira el hueco que queda.'); return; }
      if (v === 1 && st.units > 0 && !ch.p.includes(1)) st.units--;
      st.got.push(v); api.sfx('pop');
      /* diez unos seguidos que llenan una columna se funden en un diez */
      const k = st.got.length; if (L === 3 && v === 1 && k >= 10 && st.got.slice(k - 10).every(x => x === 1) && total() % 10 === 0) { st.got.splice(k - 10, 10, 10); st.fuse = .8; api.sfx('good'); st.fused = true; api.say('¡Diez unos se juntan y hacen un diez!'); }
      publish(); if (total() === ch.n) solved();
      else if (ch.brk && ch.n - total() < 10 && !tray().includes(1)) once('brk', 'No hay piezas chicas. Usa el martillo para partir un diez.');
    }
    function solved() {
      const ch = st.ch, key = st.got.slice().sort((a, b) => a - b).join('+');
      if (st.found.some(f => f.key === key)) { api.sfx('tap'); api.say('Esa forma ya la encontraste. Busca otra distinta.'); api.after(1800, () => { st.got = []; publish(); }); return; }
      const g = st.got.slice(), same = g.length > 1 && g.every(x => x === g[0]);
      st.found.push({ key, g }); st.win = 2.6; api.sfx('good'); publish();
      /* se dice como suma; si hay muchas piezas, las repetidas seguidas se agrupan («3 de 10 y 4 de 1 hacen 34») */
      const runs = []; for (const v of g) { const r = runs[runs.length - 1]; if (r && r[0] === v) r[1]++; else runs.push([v, 1]); }
      api.say(g.length === 1 ? '¡Así también se arma!' : (same || g.length > 4 ? runs.map(r => r[1] > 1 ? r[1] + ' de ' + r[0] : r[0]) : g).join(' y ') + ' hacen ' + ch.n + '.');
      api.after(2800, () => {
        const more = () => {
          if (st.found.length < ch.w) { st.got = []; publish(); api.say('¿Hay otra forma? Arma el mismo número de manera distinta.'); return; }
          st.done = true; api.best(st.idx + 1); next.hidden = false; done.hidden = false; api.say('¡Lo armaste de todas las formas que buscábamos! ¿Vamos con otro número?');
        };
        api.discover('arma', '🧱', 'Los números se arman', 'Un número grande está hecho de números más chicos. Juntarlos es sumar.', () => {
          const a = () => st.found.length >= 2 ? api.discover('formas', '🔀', 'Hay muchas formas', 'El mismo número se puede armar de varias maneras. Todas valen lo mismo.', b) : b();
          const b = () => same ? api.discover('veces', '✖️', 'Muchas veces lo mismo', 'Un número también se arma repitiendo la misma pieza varias veces. Eso es multiplicar.', c) : c();
          const c = () => ch.max ? api.discover('diez', '🔟', 'Amigos del diez', 'Hay parejas de números que juntas hacen diez. Saberlas ayuda a sumar rápido.', d) : d();
          const d = () => st.fused ? api.discover('funde', '✨', 'Diez unos son un diez', 'Cuando juntas diez unos, se vuelven una barra de diez. Así se cuenta en grande.', e) : e();
          const e = () => st.broke ? api.discover('parte', '🔨', 'Un diez se puede partir', 'Si faltan piezas chicas, un diez se parte en diez unos. Sigue valiendo lo mismo.', more) : more();
          a();
        });
      });
    }
    function undo() { if (st.win > 0 || st.done || !st.got.length) return; const v = st.got.pop(); if (v === 1 && !st.ch.p.includes(1)) st.units++; api.sfx('tap'); publish(); }

    /* geometría de la torre: columnas de 10, de abajo hacia arriba */
    const geo = () => { const n = st.ch.n, cs = n <= 10 ? 40 : n <= 20 ? 38 : 30, cols = Math.ceil(n / 10), x0 = 400 - cols * (cs + 4) / 2; return { cs, cols, x0, cell: k => [x0 + Math.floor(k / 10) * (cs + 4), 446 - (k % 10 + 1) * cs] }; };
    const tx = (i, n) => 500 + (i - (n - 1) / 2) * Math.min(150, 880 / n);
    /* ojos de robot: par → dos, impar → uno */
    function face(ctx, x, y, s, v) {
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, s * .07); const r = s * (v % 2 ? .22 : .17);
      for (const dx of v % 2 ? [0] : [-s * .22, s * .22]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + dx, y - s * .08, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + dx, y - s * .08, r * .45, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.arc(x, y + s * .16, s * .16, .15 * Math.PI, .85 * Math.PI); ctx.stroke();
    }
    const txt = (ctx, t, x, y, size, col) => { ctx.font = '800 ' + size + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y); };
    function tower(ctx, pieces, cell, cs, t, live) {
      let k = 0;
      for (const v of pieces) {
        for (let i = 0; i < v; i++, k++) { const [x, y] = cell(k); ctx.fillStyle = COL[v]; A.rr(ctx, x + 1, y + 1, cs - 2, cs - 2, cs * .22); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, cs * .08); ctx.stroke(); }
        const [x, y] = cell(k - 1); face(ctx, x + cs / 2, y + cs / 2 + (live ? Math.sin(t * 9 + k) * 2 : 0), cs, v);
      }
    }

    const hammer = api.button('🔨', 'Partir un diez', () => { if (st.done || st.win > 0 || st.units > 0) return; st.units = 10; st.broke = true; api.sfx('drop'); publish(); api.say('¡Un diez se parte en diez unos!'); });
    const prev = api.button('◀', 'Antes', () => { api.sfx('tap'); st.idx = (st.idx + SETS.length - 1) % SETS.length; load(); });
    const fwd = api.button('▶', 'Otro', () => { api.sfx('tap'); st.idx = (st.idx + 1) % SETS.length; load(); });
    const next = api.button('▶', 'Siguiente', () => { api.sfx('tap'); st.idx = (st.idx + 1) % SETS.length; load(); }, 'go');
    const done = api.button('🏠', 'Terminar', () => api.home());
    api.controls.append(prev, fwd, hammer, next, done);

    const scene = api.scene({
      label: 'Una torre vacía con la forma de un número y piezas de bloques abajo. Toca una pieza para subirla a la torre; toca la torre para quitar la última',
      down(x, y) {
        const tr = tray(); if (y > 470) { for (let i = 0; i < tr.length; i++) if (Math.abs(x - tx(i, tr.length)) < Math.min(72, 440 / tr.length)) return add(tr[i]); return; }
        if (x > 200 && x < 620 && y < 460) undo();
      },
      draw(ctx, t, dt) {
        st.win = Math.max(0, st.win - dt); st.shake = Math.max(0, st.shake - dt); st.fuse = Math.max(0, st.fuse - dt);
        ctx.fillStyle = '#eef3ff'; ctx.fillRect(0, 0, 1000, 600); ctx.fillStyle = '#d5def5'; ctx.fillRect(0, 446, 1000, 154); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 446); ctx.lineTo(1000, 446); ctx.stroke();
        const ch = st.ch, G = geo(), sh = st.shake > 0 ? Math.sin(t * 60) * 6 : 0, up = st.win > 0 ? -Math.abs(Math.sin(t * 7)) * 14 : 0;
        ctx.save(); ctx.translate(sh, up);
        ctx.setLineDash([7, 6]); ctx.strokeStyle = '#8d99ae'; ctx.lineWidth = 3; for (let k = 0; k < ch.n; k++) { const [x, y] = G.cell(k); A.rr(ctx, x + 2, y + 2, G.cs - 4, G.cs - 4, G.cs * .22); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); } ctx.setLineDash([]);
        tower(ctx, st.got, G.cell, G.cs, t, st.win > 0);
        if (st.fuse > 0) { ctx.fillStyle = 'rgba(255,255,255,' + st.fuse + ')'; ctx.fillRect(G.x0 - 10, 100, G.cols * (G.cs + 4) + 20, 350); }
        ctx.restore();
        /* el número a armar, con su cara: par dos ojos, impar uno */
        ctx.fillStyle = '#fff'; A.rr(ctx, 40, 150, 150, 190, 26); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); face(ctx, 115, 205, 90, ch.n); txt(ctx, ch.n, 115, 318, ch.n > 99 ? 58 : 76);
        txt(ctx, total() + ' / ' + ch.n, 115, 385, 30, '#5a6785');
        /* cuaderno: formas ya encontradas */
        for (let i = 0; i < ch.w; i++) {
          const bx = 660 + (i % 2) * 165, by = 30 + Math.floor(i / 2) * 210; ctx.fillStyle = '#fff'; A.rr(ctx, bx, by, 150, 195, 18); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
          const f = st.found[i]; if (!f) { txt(ctx, '?', bx + 75, by + 118, 60, '#c3cbe0'); continue; }
          const cs = ch.n <= 10 ? 15 : ch.n <= 20 ? 14 : 11, cols = Math.ceil(ch.n / 10), x0 = bx + 75 - cols * (cs + 2) / 2; tower(ctx, f.g, k => [x0 + Math.floor(k / 10) * (cs + 2), by + 180 - (k % 10 + 1) * cs], cs, t, false);
        }
        /* bandeja de piezas */
        const tr = tray(), w = Math.min(120, 800 / tr.length);
        tr.forEach((v, i) => {
          const x = tx(i, tr.length); ctx.fillStyle = COL[v]; A.rr(ctx, x - w / 2 + 6, 480, w - 12, 104, 20); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
          face(ctx, x, 512, 50, v); txt(ctx, v, x, 574, 34); if (v === 1 && !ch.p.includes(1)) txt(ctx, '×' + st.units, x + w / 2 - 14, 498, 20);
        });
      }
    });
    load();
    return { destroy() { scene.destroy(); } };
  }
});
