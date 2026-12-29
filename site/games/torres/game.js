/* Torres de bloques — componer y descomponer números. Cada número es una criatura de bloques con su color; los pares tienen dos ojos y los impares uno.
   Modelo: un número es una cantidad de bloques iguales. Armar N con piezas = sumar; hay varias formas de armar el mismo N (descomposición).
   Diez unos forman un diez (se funden) y un diez se puede partir en diez unos: es la base del sistema decimal.
   La torre tiene el tamaño exacto: si una pieza se pasa, rebota y no entra (el error es una pista). Sin reloj ni puntos.
   Niveles: 0 hasta 5 · 1 hasta 10 · 2 hasta 20 · 3 decenas hasta 100. Centenas: pendiente.
   Camino de etapas (cada una una idea): armar · quitar (restar) · dobles · repartir entre dos (pares e impares) · inventar un reto para otra persona. */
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
    const publish = () => { api.stage.dataset.t = JSON.stringify({ n: st.ch.n, total: total(), tray: tray(), found: st.found.length, w: st.ch.w, ord: st.found.reduce((a, f) => a + f.ord.length, 0), en: st.en || 0 }); };   // para las pruebas automáticas
    const once = (k, t) => api.tip(k, t);   // consejos: una sola vez en la vida del juego

    /* ---------- etapas nuevas: cada una trae una idea ---------- */
    const STAGES = [['🧱', 'Armar'], ['➖', 'Quitar'], ['👯', 'Dobles'], ['⚖️', 'Repartir'], ['✏️', 'Inventar']];
    const QUITAR = [
      [{ n: 5, m: 3, p: [1] }, { n: 4, m: 1, p: [1, 2] }, { n: 5, m: 2, p: [2, 1] }],
      [{ n: 10, m: 7, p: [1, 2] }, { n: 9, m: 4, p: [2, 3] }, { n: 10, m: 4, p: [3, 2] }],
      [{ n: 15, m: 10, p: [5, 1] }, { n: 20, m: 12, p: [5, 2, 1] }, { n: 18, m: 9, p: [3, 5] }],
      [{ n: 50, m: 30, p: [10] }, { n: 70, m: 40, p: [10, 20] }, { n: 100, m: 50, p: [20, 10] }]
    ][L];
    const DOBLES = [
      [{ k: 1, p: [1] }, { k: 2, p: [1, 2] }, { k: 3, p: [1, 2] }],
      [{ k: 3, p: [1, 2, 3] }, { k: 4, p: [2] }, { k: 5, p: [1, 5] }],
      [{ k: 6, p: [2, 3] }, { k: 8, p: [2, 5, 1] }, { k: 10, p: [5, 10] }],
      [{ k: 20, p: [10] }, { k: 30, p: [10, 20] }, { k: 50, p: [10, 50] }]
    ][L];
    /* u = de cuánto en cuánto se reparte; el tercero es impar: sobra uno */
    const REPARTIR = [[{ n: 4, u: 1 }, { n: 2, u: 1 }, { n: 5, u: 1 }], [{ n: 6, u: 1 }, { n: 8, u: 1 }, { n: 9, u: 1 }], [{ n: 14, u: 1 }, { n: 16, u: 1 }, { n: 15, u: 1 }], [{ n: 40, u: 10 }, { n: 60, u: 10 }, { n: 50, u: 10 }]][L];
    const INVENTAR = [{ p: [1, 2], max: 5, min: 2 }, { p: [1, 2, 3, 5], max: 10, min: 3 }, { p: [1, 2, 5, 10], max: 20, min: 6 }, { p: [10, 20, 50], max: 100, min: 20 }][L];
    let path = null; const ex = { i: 0, ch: null, cut: 0, got: [], a: 0, b: 0, mine: null, wait: false };
    const sum = a => a.reduce((x, y) => x + y, 0);
    function publishEx() {
      const c = ex.ch, at = path.at;
      api.stage.dataset.t = JSON.stringify(at === 1 ? { stage: at, i: ex.i, n: c.n - sum(ex.got), m: c.m, tray: c.p } : at === 2 ? { stage: at, i: ex.i, n: 2 * c.k, total: sum(ex.got), tray: c.p }
        : at === 3 ? { stage: at, i: ex.i, pile: c.n - ex.a - ex.b, a: ex.a, b: ex.b, u: c.u } : { stage: at, mine: ex.mine ? sum(ex.mine) : 0, total: sum(ex.got), tray: INVENTAR.p });
    }
    function loadStage() {
      const at = path.at;
      ex.got = []; ex.a = ex.b = 0; ex.mine = null; ex.wait = false; st.win = 0; st.shake = 0; st.en = 0;
      ex.ch = at === 1 ? QUITAR[ex.i] : at === 2 ? DOBLES[ex.i] : at === 3 ? REPARTIR[ex.i] : INVENTAR;
      for (const b of [prev, fwd, next, done, hammer, eng]) if (b) b.hidden = true;
      ready.hidden = at !== 4; spare.hidden = at !== 3; onward.hidden = true;
      publishEx();
      api.intro(at === 1 ? 'Quita bloques hasta que queden los del número.' : at === 2 ? 'Arma dos torres iguales a la pequeña.' : at === 3 ? 'Reparte los bloques. Los dos deben quedar iguales.' : 'Arma la torre que quieras y toca listo.');
    }
    function goStage() { ex.i = 0; if (path.at === 0) { for (const b of [prev, fwd]) b.hidden = false; ready.hidden = spare.hidden = onward.hidden = true; load(); } else loadStage(); }
    /* un reto de etapa logrado: festejar y pasar al siguiente; al tercero, se abre la parada que sigue */
    function solvedEx(say, disc) {
      ex.wait = true; st.win = 2.4; api.sfx('good'); publishEx(); api.say(say);
      const go = () => {
        if (path.at === 4) { api.after(1400, loadStage); return; }
        if (ex.i < 2) { api.after(1400, () => { ex.i++; loadStage(); }); return; }
        path.done(); ready.hidden = spare.hidden = true; onward.hidden = !path.more; done.hidden = false; api.say('¡Lograste esta parada! Se abrió la que sigue.');
      };
      api.after(1500, () => disc(go));
    }
    function addEx(v) {
      if (ex.wait || st.win > 0) return;
      const at = path.at, c = ex.ch, t = sum(ex.got);
      if (at === 1) {
        if (c.n - t - v < c.m) { st.shake = .4; api.sfx('drop'); api.say('Así quitas de más. Prueba con una pieza más chica.'); return; }
        ex.got.push(v); api.sfx('pop'); publishEx();
        if (c.n - sum(ex.got) === c.m) solvedEx('¡Justo! Quitaste lo que sobraba.', go => api.discover('quita', '➖', 'Quitar es restar', 'Si quitas bloques quedan menos. Lo que queda más lo que quitaste es lo que había.', go));
        return;
      }
      const goal = at === 2 ? 2 * c.k : at === 4 && ex.mine ? sum(ex.mine) : c.max;
      if (t + v > goal) { st.shake = .4; api.sfx('drop'); api.say('¡Se pasa! Sobran bloques. Prueba con una pieza más chica.'); return; }
      ex.got.push(v); api.sfx('pop'); publishEx();
      if (at === 2 && sum(ex.got) === goal) solvedEx('¡Dos torres iguales! Eso es el doble.', go => api.discover('doble', '👯', 'El doble', 'El doble es dos veces lo mismo. Dos manos tienen el doble de dedos que una.', go));
      if (at === 4 && ex.mine && sum(ex.got) === goal) {
        const key = a => a.slice().sort((x, y) => x - y).join('+');
        if (key(ex.got) === key(ex.mine)) { api.say('Esas son las mismas piezas. Busca otra manera.'); ex.got = []; publishEx(); return; }
        solvedEx('¡Mismo número con otras piezas! Ahora inventa tú.', go => api.discover('autor', '✏️', 'Invento retos', 'Inventaste un reto para otra persona, y lo resolvió de otra manera.', go));
      }
    }
    function give(side) {
      if (ex.wait || st.win > 0) return; const c = ex.ch;
      if (c.n - ex.a - ex.b < c.u) return; ex[side] += c.u; api.sfx('pop'); publishEx(); check();
    }
    function check() {
      const c = ex.ch, pile = c.n - ex.a - ex.b;
      if (pile === 0 && ex.a === ex.b) solvedEx('¡Iguales! A cada uno le tocó lo mismo.', go => api.discover('reparte', '⚖️', 'Repartir en partes iguales', 'Repartir es dar de a uno hasta que no quede nada y todos tengan lo mismo.', go));
      else if (pile === 0) api.say('Uno tiene más. Toca su torre para quitarle y dáselo al otro.');
      else if (pile === c.u && ex.a === ex.b && (c.n / c.u) % 2) api.say('Queda uno solo. Si no se puede repartir, toca sobra uno.');
    }
    function tapStage(x, y) {
      if (path.at === 3) { const side = x < 500 ? 'a' : 'b'; if (y > 440) give(side); else if (!ex.wait && ex[side]) { ex[side] -= ex.ch.u; api.sfx('tap'); publishEx(); } return; }
      const tr = ex.ch.p; if (y > 470) { for (let i = 0; i < tr.length; i++) if (Math.abs(x - tx(i, tr.length)) < Math.min(72, 440 / tr.length)) return addEx(tr[i]); return; }
      if (x > 200 && x < 820 && !ex.wait && ex.got.length) { ex.got.pop(); api.sfx('tap'); publishEx(); }
    }
    function cube(ctx, x, y, cs, col, ghost) { A.rr(ctx, x + 1, y + 1, cs - 2, cs - 2, cs * .22); if (ghost) { ctx.setLineDash([6, 5]); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#8d99ae'; ctx.stroke(); ctx.setLineDash([]); } else { ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = Math.max(2, cs * .08); ctx.strokeStyle = INK; ctx.stroke(); } }
    /* columnas de 10, de abajo hacia arriba, centradas en cx */
    const column = (cx, count, cs) => { const x0 = cx - Math.max(1, Math.ceil(count / 10)) * (cs + 4) / 2; return k => [x0 + Math.floor(k / 10) * (cs + 4), 440 - (k % 10 + 1) * cs]; };
    const card = (ctx, x, y, w, h) => { ctx.fillStyle = '#fff'; A.rr(ctx, x, y, w, h, 24); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); };
    function drawStage(ctx, t) {
      const at = path.at, c = ex.ch, sh = st.shake > 0 ? Math.sin(t * 60) * 6 : 0, up = st.win > 0 ? -Math.abs(Math.sin(t * 7)) * 12 : 0, size = n => n <= 10 ? 38 : n <= 20 ? 36 : 28;
      if (at !== 4) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(440 + i * 60, 30, 14, 0, 7); ctx.fillStyle = i < ex.i || (i === ex.i && ex.wait) ? '#2fbf71' : i === ex.i ? '#ffd60a' : '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.save(); ctx.translate(sh, up);
      if (at === 1) {
        const left = c.n - sum(ex.got), cs = size(c.n), cell = column(470, c.n, cs);
        for (let k = 0; k < c.n; k++) { const [x, y] = cell(k); cube(ctx, x, y, cs, '#3aa0e8', k >= left); if (k >= left) { ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + cs * .3, y + cs * .3); ctx.lineTo(x + cs * .7, y + cs * .7); ctx.moveTo(x + cs * .7, y + cs * .3); ctx.lineTo(x + cs * .3, y + cs * .7); ctx.stroke(); } }
        if (left) { const [x, y] = cell(left - 1); face(ctx, x + cs / 2, y + cs / 2, cs, left); }
        card(ctx, 70, 150, 170, 200); txt(ctx, 'Que queden', 155, 190, 24); txt(ctx, c.m, 155, 300, 90);
        card(ctx, 700, 190, 200, 120); txt(ctx, 'Hay ' + left, 800, 265, 46);
      } else if (at === 2) {
        const n = 2 * c.k, cs = size(c.k), L2 = column(400, c.k, cs), R2 = column(640, c.k, cs), cell = k => k < c.k ? L2(k) : R2(k - c.k);
        for (let k = 0; k < n; k++) { const [x, y] = cell(k); cube(ctx, x, y, cs, '#fff', true); }
        let k = 0; for (const v of ex.got) { for (let i = 0; i < v; i++, k++) { const [x, y] = cell(k); cube(ctx, x, y, cs, COL[v] || '#3aa0e8'); } const [x, y] = cell(k - 1); face(ctx, x + cs / 2, y + cs / 2, cs, v); }
        card(ctx, 40, 90, 200, 370); txt(ctx, c.k, 140, 150, 56); const ms = c.k <= 10 ? 24 : 20, m = column(140, c.k, ms); for (let i = 0; i < c.k; i++) { const [x, y] = m(i); cube(ctx, x, y, ms, '#ffb703'); }
        txt(ctx, sum(ex.got) + ' / ' + (st.win > 0 ? n : '?'), 860, 260, 40, '#5a6785');
      } else if (at === 3) {
        const pile = c.n - ex.a - ex.b, units = c.n / c.u, cs = units <= 10 ? 36 : 30;
        for (let i = 0; i < units; i++) { const row = units > 10 ? Math.floor(i / 8) : 0, per = units > 10 ? 8 : units, x = 500 - per * (cs + 5) / 2 + (i % per) * (cs + 5), y = 70 + row * (cs + 5); cube(ctx, x, y, cs, '#b388eb', i >= pile / c.u); }
        for (const [side, cx, col] of [['a', 250, '#3aa0e8'], ['b', 750, '#ff7f50']]) { const have = ex[side] / c.u, cell = column(cx, Math.max(have, 1), cs); for (let k = 0; k < have; k++) { const [x, y] = cell(k); cube(ctx, x, y, cs, col); } if (have) { const [x, y] = cell(have - 1); face(ctx, x + cs / 2, y + cs / 2, cs, have); } txt(ctx, ex[side], cx + 130, 420, 44);
          card(ctx, cx - 140, 462, 280, 122); A.rr(ctx, cx - 120, 478, 90, 90, 22); ctx.fillStyle = col; ctx.fill(); ctx.stroke(); face(ctx, cx - 75, 522, 80, 2); txt(ctx, '+' + c.u, cx + 56, 538, 52); }
      } else {
        const mine = ex.mine, goal = mine ? sum(mine) : c.max, cs = size(goal), cell = column(500, goal, cs);
        for (let k = 0; k < goal; k++) { const [x, y] = cell(k); cube(ctx, x, y, cs, '#fff', true); }
        tower(ctx, ex.got, cell, cs, t, st.win > 0);
        card(ctx, 50, 150, 170, 200); txt(ctx, mine ? 'Arma el' : 'Mi torre', 135, 190, 26); txt(ctx, mine ? sum(mine) : sum(ex.got), 135, 300, 80);
        if (mine) { card(ctx, 760, 70, 180, 380); txt(ctx, 'La mía', 850, 108, 26); const ms = goal <= 20 ? 14 : 11, m = k => [850 - Math.ceil(goal / 10) * (ms + 2) / 2 + Math.floor(k / 10) * (ms + 2), 420 - (k % 10 + 1) * ms]; tower(ctx, mine, m, ms, t, false); }
      }
      ctx.restore();
      if (at !== 3) { const tr = c.p, w = Math.min(120, 800 / tr.length); tr.forEach((v, i) => { const x = tx(i, tr.length); ctx.fillStyle = COL[v]; A.rr(ctx, x - w / 2 + 6, 480, w - 12, 104, 20); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); face(ctx, x, 512, 50, v); txt(ctx, (at === 1 ? '−' : '') + v, x, 574, 34); }); }
    }
    function load() {
      st.ch = (api.bag('t' + st.idx, 2) ? ALT : SETS)[st.idx]; st.got = []; st.found = []; st.units = 0; st.win = 0; st.done = false; st.en = 0; st.eq = null; eng.hidden = true; next.hidden = true; done.hidden = true; hammer.hidden = !st.ch.brk; publish();
      api.intro(st.ch.max ? 'Arma este número con solo dos piezas.' : 'Arma este número con las piezas de abajo.');
    }
    function add(v) {
      if (st.win > 0 || st.en) return;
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
      const g = st.got.slice(), same = g.length > 1 && g.every(x => x === g[0]), ord = g.join('+'), old = st.found.find(f => f.key === key);
      st.eq = g; eng.hidden = g.length < 2 || g.length > 4;
      if (old) {
        /* mismas piezas: si el orden es nuevo también es un hallazgo (el orden no cambia la suma); si no, se invita a buscar otra */
        if (old.ord.includes(ord)) { api.sfx('tap'); api.say(st.done ? 'Ese orden ya lo hiciste. Prueba otro orden.' : 'Esa forma ya la encontraste. Busca otra distinta.'); api.after(1800, () => { st.got = []; publish(); }); return; }
        old.ord.push(ord); old.g = g; st.win = 2.3; api.sfx('good'); publish();
        api.say('¡Mismas piezas en otro orden! Sigue valiendo lo mismo.');
        const cnt = {}; g.forEach(v => cnt[v] = (cnt[v] || 0) + 1); const fact = n => n < 2 ? 1 : n * fact(n - 1), all = Object.values(cnt).reduce((a, c) => a / fact(c), fact(g.length));
        api.after(2400, () => api.discover('orden', '🔃', 'El orden no cambia la suma', 'Puedes poner las mismas piezas en otro orden y el número sigue siendo el mismo.', () => {
          const fin = () => { st.got = []; publish(); };
          all >= 3 && old.ord.length >= all ? api.discover('ordenes', '🧩', 'Todos los órdenes', 'Encontraste todas las maneras de ordenar las mismas piezas. Ninguna cambia el total.', fin) : fin();
        }));
        return;
      }
      st.found.push({ key, g, ord: [ord] }); st.win = 2.6; api.sfx('good'); publish();
      /* se dice como suma; si hay muchas piezas, las repetidas seguidas se agrupan («3 de 10 y 4 de 1 hacen 34») */
      const runs = []; for (const v of g) { const r = runs[runs.length - 1]; if (r && r[0] === v) r[1]++; else runs.push([v, 1]); }
      api.say(g.length === 1 ? '¡Así también se arma!' : (same || g.length > 4 ? runs.map(r => r[1] > 1 ? r[1] + ' de ' + r[0] : r[0]) : g).join(' y ') + ' hacen ' + ch.n + '.');
      api.after(2800, () => {
        const more = () => {
          if (st.done) { st.got = []; publish(); return; }
          if (st.found.length < ch.w) { st.got = []; publish(); api.say('¿Hay otra forma? Arma el mismo número de manera distinta.'); return; }
          st.done = true; st.got = []; publish(); api.best(st.idx + 1); if (api.mark() >= 2) path.done(); next.hidden = false; done.hidden = false; api.say('¡Lo armaste de todas las formas que buscábamos! ¿Vamos con otro número?');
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
    function undo() { if (st.win > 0 || st.en || !st.got.length) return; const v = st.got.pop(); if (v === 1 && !st.ch.p.includes(1)) st.units++; api.sfx('tap'); publish(); }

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

    /* decirlo en inglés: Pocket dice la suma y le da el turno al niño para repetirla en voz alta. No se usa micrófono: nadie escucha ni evalúa. */
    const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const word = n => n === 100 ? 'one hundred' : n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
    const pocket = new Image(); pocket.src = 'data:image/svg+xml,' + encodeURIComponent(WE.pocketSVG || '');
    function english() {
      if (st.en || st.win > 0 || !st.eq) return;
      const g = st.eq, w = g.map((v, i) => { const t = word(v); return (i ? t : t[0].toUpperCase() + t.slice(1)) + (i < g.length - 1 ? ' and' : ' make'); }).join(' ') + ' ' + word(g.reduce((a, b) => a + b, 0)) + '.';
      st.en = 1; st.enText = w; api.sfx('pop'); publish(); api.say(w);
      /*EN*/ st.turn = 'Your turn!';
      api.after(2600 + g.length * 700, () => { if (st.en !== 1) return; st.en = 2; publish(); api.say('Your turn! Say it out loud.'); });
      api.after(8200 + g.length * 1400, () => { if (st.en !== 2) return; api.sfx('good'); api.say('Great job!');
        api.after(1500, () => api.discover('ingles', '🗣️', 'Lo dije en inglés', 'Dijiste una suma en inglés con tu propia voz. Cada vez que la dices, te sale más fácil.', () => { st.en = 0; publish(); })); });
      /*NE*/
    }
    /*EN*/ const eng = api.button('🗣️', 'In English', english); /*NE*/
    const hammer = api.button('🔨', 'Partir un diez', () => { if (st.done || st.win > 0 || st.units > 0) return; st.units = 10; st.broke = true; api.sfx('drop'); publish(); api.say('¡Un diez se parte en diez unos!'); });
    const prev = api.button('◀', 'Antes', () => { api.sfx('tap'); st.idx = (st.idx + SETS.length - 1) % SETS.length; load(); });
    const fwd = api.button('▶', 'Otro', () => { api.sfx('tap'); st.idx = (st.idx + 1) % SETS.length; load(); });
    const next = api.button('▶', 'Siguiente', () => { api.sfx('tap'); st.idx = (st.idx + 1) % SETS.length; load(); }, 'go');
    const done = api.button('🏠', 'Terminar', () => api.home());
    const ready = api.button('✅', '¡Listo!', () => {
      if (path.at !== 4 || ex.mine || ex.wait) return;
      if (sum(ex.got) < INVENTAR.min) { api.sfx('oops'); api.say('Hazla un poco más alta.'); return; }
      ex.mine = ex.got; ex.got = []; ready.hidden = true; api.sfx('go'); publishEx(); api.say('Pásale el iPad a otra persona. Debe armar tu número con otras piezas.');
    }, 'go');
    const spare = api.button('☝️', 'Sobra uno', () => {
      if (path.at !== 3 || ex.wait) return; const c = ex.ch;
      if (c.n - ex.a - ex.b === c.u && ex.a === ex.b) solvedEx('¡Sí! Con un número impar siempre sobra uno.', go => api.discover('sobra', '☝️', 'Pares e impares', 'Los números pares se reparten justo entre dos. En los impares siempre sobra uno.', go));
      else { api.sfx('oops'); api.say('Todavía se puede repartir más. Da de a uno a cada lado.'); }
    });
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    path = api.path(STAGES, goStage); if (api.mark() >= 2 && !path.isDone(0)) path.done();
    api.controls.append(path.button, prev, fwd, hammer, ready, spare, eng, next, onward, done);

    const scene = api.scene({
      label: 'Una torre vacía con la forma de un número y piezas de bloques abajo. Toca una pieza para subirla a la torre; toca la torre para quitar la última',
      down(x, y) {
        if (path.at) return tapStage(x, y);
        const tr = tray(); if (y > 470) { for (let i = 0; i < tr.length; i++) if (Math.abs(x - tx(i, tr.length)) < Math.min(72, 440 / tr.length)) return add(tr[i]); return; }
        if (x > 200 && x < 620 && y < 460) undo();
      },
      draw(ctx, t, dt) {
        st.win = Math.max(0, st.win - dt); st.shake = Math.max(0, st.shake - dt); st.fuse = Math.max(0, st.fuse - dt);
        ctx.fillStyle = '#eef3ff'; ctx.fillRect(0, 0, 1000, 600); ctx.fillStyle = '#d5def5'; ctx.fillRect(0, 446, 1000, 154); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 446); ctx.lineTo(1000, 446); ctx.stroke();
        if (path.at) return drawStage(ctx, t);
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
          if (f.ord.length > 1) { ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(bx + 124, by + 26, 17, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); txt(ctx, '×' + f.ord.length, bx + 124, by + 33, 18); }
        }
        if (st.en) {   /* momento en inglés: Pocket, la frase grande y, en el turno del niño, ondas de voz */
          ctx.fillStyle = '#fff'; A.rr(ctx, 20, 462, 960, 128, 24); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
          if (pocket.complete && pocket.naturalWidth) ctx.drawImage(pocket, 36, 474 + Math.sin(t * 5) * 3, 104, 104);
          const big = st.enText.length > 34 ? 30 : 40; txt(ctx, st.enText, 560, 520, big); txt(ctx, st.en === 2 ? '🗣️  ' + st.turn : '👂', 560, 572, 26, '#5a6785');
          if (st.en === 2) { ctx.strokeStyle = '#ff7f50'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const r = 20 + i * 16 + (t * 30 % 16); ctx.globalAlpha = 1 - (r - 20) / 60; ctx.beginPath(); ctx.arc(905, 526, r, -.9, .9); ctx.stroke(); } ctx.globalAlpha = 1; }
          return;
        }
        /* bandeja de piezas */
        const tr = tray(), w = Math.min(120, 800 / tr.length);
        tr.forEach((v, i) => {
          const x = tx(i, tr.length); ctx.fillStyle = COL[v]; A.rr(ctx, x - w / 2 + 6, 480, w - 12, 104, 20); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
          face(ctx, x, 512, 50, v); txt(ctx, v, x, 574, 34); if (v === 1 && !ch.p.includes(1)) txt(ctx, '×' + st.units, x + w / 2 - 14, 498, 20);
        });
      }
    });
    goStage();
    return { destroy() { scene.destroy(); } };
  }
});
