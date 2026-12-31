/* La ruta de los carritos — ¿Qué pasa cuando junto, quito, repito o reparto?
   RPG de recados con un carro: cada pedido se resuelve moviendo cosas entre montones y remolques; la operación es la mecánica
   y el número sale de contar lo que se ve. Cuatro lugares (sumar, restar, multiplicar, dividir), 12 pedidos cada uno (14 en Explorador).
   Con las monedas ganadas se compran grúas, carros y colores. Modelo: docs/scientific-sources.md · diseño: docs/rpg-carritos.md */
(() => {
  /*SIM*/
  const PLACES = [['🏡', 'El pueblo'], ['🌵', 'El desierto'], ['⚓', 'El puerto'], ['🏔️', 'La montaña']];
  const TOTALS = [14, 12, 12], MAXN = [10, 20, 40];
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const int = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  /* pedido i del lugar p en el nivel l: siempre el mismo, para poder volver a él */
  function mission(p, l, i) {
    const R = rng(97 + p * 1009 + l * 131 + i * 7919); R(); R();
    const N = MAXN[l], grow = Math.min(1, (i + 1) / 8), hi = Math.max(4, Math.round(3 + (N - 3) * grow)), lo = Math.max(3, Math.round(hi * .6));
    const n = int(R, lo, hi);
    let t = i % 3 === 0 ? 'juntar' : i % 3 === 1 ? 'completar' : 'bolsas';
    if (p === 1) t = ['peaje', 'entrega', 'dejar'][i % 3];
    if (p === 2) t = ['igual', 'cuantos', 'copiar'][i % 3];
    if (p === 3) t = ['repartir', 'grupos', 'repartir', 'grupos', 'repartir', 'grupos', 'repartir', 'juntar', 'peaje', 'igual', 'grupos', 'repartir'][i % 12];
    if (t === 'juntar') { const a = int(R, 1, n - 1); return { t, mode: 'load', kind: 'box', carts: [0], piles: [a, n - a], a, b: n - a, n }; }
    if (t === 'completar') { const a = int(R, 1, n - 2); return { t, mode: 'load', kind: 'box', carts: [a], piles: [n - a + int(R, 2, 4)], a, n }; }
    if (t === 'bolsas') { const a = int(R, 1, Math.max(1, Math.ceil(n / 2) - 1)), b = n - a; let c = int(R, 1, n - 1); while (c === a || c === b || c + a === n || c + b === n) c = c % (n + 2) + 1;
      const piles = [a, b, c].map((v, k) => [v, R(), k]).sort((x, y) => x[1] - y[1]).map(x => x[0]); return { t, mode: 'bags', kind: 'box', carts: [0], piles, n }; }
    if (t === 'peaje' || t === 'entrega' || t === 'dejar') { const k = int(R, 1, n - 1); return { t, mode: 'take', kind: t === 'peaje' ? 'coin' : t === 'dejar' ? 'can' : 'box', carts: [n], piles: [0], n, k }; }
    /* grupos iguales: nc remolques de k */
    const nc = l === 0 ? int(R, 2, 3) : l === 1 ? int(R, 2, 4) : int(R, 3, 5), k = int(R, 2, l === 0 ? 3 : l === 1 ? 5 : 8);
    if (t === 'igual') return { t, mode: 'deal', kind: 'box', carts: Array(nc).fill(0), piles: [nc * k + int(R, 2, 4)], nc, k, n: nc * k };
    if (t === 'cuantos') { const m = int(R, 2, l === 0 ? 3 : l === 1 ? 4 : 5); return { t, mode: 'deal', kind: 'box', carts: Array(Math.min(5, m + 1)).fill(0), piles: [m * k + int(R, 1, k)], nc: m, k, n: m * k }; }
    if (t === 'copiar') return { t, mode: 'deal', kind: 'coin', carts: [k].concat(Array(nc - 1).fill(0)), piles: [(nc - 1) * k + int(R, 2, 4)], nc, k, n: nc * k };
    if (t === 'repartir') { const q = l === 0 ? int(R, 1, Math.floor(10 / nc)) : int(R, 2, Math.floor(N / nc)), r = l === 2 ? int(R, 0, nc - 1) : 0; return { t, mode: 'deal', kind: 'box', carts: Array(nc).fill(0), piles: [nc * q + r], nc, k: q, r, n: nc * q + r }; }
    const g = int(R, 2, l === 0 ? 3 : l === 1 ? 4 : 5), r = l === 2 ? int(R, 0, k - 1) : 0;
    return { t: 'grupos', mode: 'deal', kind: 'can', carts: Array(5).fill(0), piles: [g * k + r], nc: g, k, r, n: g * k + r };
  }
  /* ¿está cumplido? devuelve null o la pista (qué sobra o falta) */
  function check(m, carts, piles) {
    const many = v => v + (v === 1 ? ' cosa' : ' cosas');
    if (m.mode === 'load' || m.mode === 'bags') { const d = m.n - carts[0]; return d ? 'El pedido es de ' + m.n + ' y en el remolque hay ' + carts[0] + '. ' + (d > 0 ? 'Faltan ' + d + '.' : 'Sobran ' + -d + '.') : null; }
    if (m.t === 'dejar') { const d = carts[0] - m.k; return d ? 'Tienen que quedar ' + m.k + ' y quedan ' + carts[0] + '. ' + (d > 0 ? 'Saca ' + d + ' más.' : 'Devuelve ' + -d + '.') : null; }
    if (m.mode === 'take') { const d = m.k - piles[0]; return d ? 'Había que dar ' + m.k + ' y diste ' + piles[0] + '. ' + (d > 0 ? 'Faltan ' + d + '.' : 'Diste ' + -d + ' de más: tócalas abajo para recuperarlas.') : null; }
    const used = carts.filter(v => v > 0);
    if (m.t === 'igual' || m.t === 'copiar') { const i = carts.findIndex(v => v !== m.k); return i < 0 ? null : 'El remolque ' + (i + 1) + ' lleva ' + carts[i] + ' y cada uno debe llevar ' + m.k + '.'; }
    if (m.t === 'repartir') { if (carts.some(v => v !== carts[0])) return 'Todavía no es justo: un remolque tiene ' + many(Math.max(...carts)) + ' y otro ' + Math.min(...carts) + '.'; return carts[0] === m.k ? null : 'Todos tienen igual, pero abajo quedan ' + piles[0] + '. Todavía alcanza para repartir más.'; }
    const bad = carts.findIndex(v => v && v !== m.k); if (bad >= 0) return 'Cada remolque lleva ' + m.k + '. El ' + (bad + 1) + ' lleva ' + carts[bad] + '.';
    if (used.length < m.nc) return m.t === 'grupos' ? 'Abajo quedan ' + piles[0] + ': todavía sale otro grupo de ' + m.k + '.' : 'Llevas ' + used.length * m.k + ' y el pedido es de ' + m.n + '.';
    return used.length > m.nc ? 'Son demasiados remolques: llevas ' + used.length * m.k + ' y el pedido es de ' + m.n + '.' : null;
  }
  /* la orden y la frase de éxito (con la cuenta escrita al final) */
  function words(m) {
    const sum = a => a.join(' + ');
    if (m.t === 'juntar') return { order: '📦 Junta los dos montones', say: 'La panadera tiene dos montones de cajas. Súbelas todas al remolque.', done: 'Juntaste ' + m.a + ' y ' + m.b + ': son ' + m.n + '. ' + m.a + ' + ' + m.b + ' = ' + m.n };
    if (m.t === 'completar') return { order: '📦 Quiere ' + m.n, say: 'El remolque ya trae cajas, pero el pedido es de ' + m.n + '. Completa lo que falta.', done: 'Tenías ' + m.a + ' y pusiste ' + (m.n - m.a) + '. ' + m.a + ' + ' + (m.n - m.a) + ' = ' + m.n };
    if (m.t === 'bolsas') return { order: '📦 Quiere ' + m.n, say: 'Cada montón se sube entero. ¿Cuáles juntas para llevar justo ' + m.n + '?', done: '¡Justo ' + m.n + '! Juntar montones es sumar.' };
    if (m.t === 'peaje') return { order: '🪙 Peaje: ' + m.k, say: 'Llevas ' + m.n + ' monedas y el peaje cuesta ' + m.k + '. Toca el remolque para pagar.', done: 'Tenías ' + m.n + ', pagaste ' + m.k + ' y quedan ' + (m.n - m.k) + '. ' + m.n + ' − ' + m.k + ' = ' + (m.n - m.k) };
    if (m.t === 'entrega') return { order: '📦 Deja ' + m.k, say: 'En este pueblo se quedan ' + m.k + ' cajas. Toca el remolque para bajarlas.', done: 'Llevabas ' + m.n + ', dejaste ' + m.k + ' y sigues con ' + (m.n - m.k) + '. ' + m.n + ' − ' + m.k + ' = ' + (m.n - m.k) };
    if (m.t === 'dejar') return { order: '⛽ Que queden ' + m.k, say: 'El camino gasta gasolina. Saca bidones hasta que queden ' + m.k + '.', done: 'De ' + m.n + ' quedan ' + m.k + ': gastaste ' + (m.n - m.k) + '. ' + m.n + ' − ' + (m.n - m.k) + ' = ' + m.k };
    if (m.t === 'igual') return { order: '🚚 ' + m.nc + ' remolques de ' + m.k, say: 'Son ' + m.nc + ' remolques y cada uno lleva ' + m.k + ' cajas. Toca un remolque para cargarlo.', done: m.nc + ' veces ' + m.k + ' son ' + m.n + '. ' + sum(Array(m.nc).fill(m.k)) + ' = ' + m.n + ', o sea ' + m.nc + ' × ' + m.k + ' = ' + m.n };
    if (m.t === 'cuantos') return { order: '📦 ' + m.n + ', de ' + m.k + ' en ' + m.k, say: 'El barco pide ' + m.n + ' cajas en remolques de ' + m.k + '. Llena solo los que hagan falta.', done: 'Usaste ' + m.nc + ' remolques de ' + m.k + '. ' + m.nc + ' × ' + m.k + ' = ' + m.n };
    if (m.t === 'copiar') return { order: '🪙 Todos como el primero', say: 'El primer remolque lleva ' + m.k + ' monedas. Deja los demás igual que ese.', done: m.nc + ' remolques con ' + m.k + ' monedas: ' + m.nc + ' × ' + m.k + ' = ' + m.n };
    if (m.t === 'repartir') return { order: '🤝 Reparte ' + m.n + ' entre ' + m.nc, say: 'Reparte las cajas entre los ' + m.nc + ' remolques. Todos deben llevar lo mismo.', done: 'Cada uno lleva ' + m.k + (m.r ? ' y sobran ' + m.r : '') + '. ' + m.n + ' ÷ ' + m.nc + ' = ' + m.k + (m.r ? ' y sobran ' + m.r : '') };
    return { order: '🛢️ Grupos de ' + m.k, say: 'Hay ' + m.n + ' bidones. Pon ' + m.k + ' en cada remolque, hasta que no salga otro grupo.', done: 'Salieron ' + m.nc + ' grupos de ' + m.k + (m.r ? ' y sobran ' + m.r : '') + '. ' + m.n + ' ÷ ' + m.k + ' = ' + m.nc + (m.r ? ' y sobran ' + m.r : '') };
  }
  /* lo que se puede predecir antes de tocar */
  const predict = m => m.t === 'juntar' || m.t === 'igual' ? ['¿Cuántas cajas habrá en total?', m.n] : m.t === 'peaje' || m.t === 'entrega' ? ['¿Cuántas te van a quedar?', m.n - m.k] : m.t === 'repartir' ? ['¿Cuántas le tocan a cada remolque?', m.k] : null;
  /*FIN*/

  const INK = '#16264a', EMOJI = { box: '📦', coin: '🪙', can: '🛢️' };
  /* tienda: id, icono, nombre, precio */
  const TOOLS = [['g2', '🦾', 'Pinza de 2', 6], ['g5', '🏗️', 'Grúa de 5', 16]];
  const COLORS = [['#2ec4b6', 'Turquesa'], ['#ffd700', 'Dorado'], ['#16264a', 'Azul noche'], ['#e63946', 'Rojo']];
  const CARPRICE = 10, COLPRICE = 4;

  /* vista sin 3D: los mismos montones y remolques como botones grandes */
  function flatView(host, o) {
    const root = document.createElement('div'); root.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-around;background:#d9efff;padding:8px';
    const rows = [0, 1].map(() => { const d = document.createElement('div'); d.style.cssText = 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap'; root.append(d); return d; });
    host.append(root);
    let kind = 'box', carts = [], piles = [];
    const all = () => carts.concat(piles), find = id => all().find(h => h.id === id);
    const paint = () => all().forEach(h => { h.b.textContent = (h.id[0] === 'c' ? '🛒 ' : '⬇️ ') + (h.n > 12 ? EMOJI[kind] + ' × ' + h.n : EMOJI[kind].repeat(h.n)) + ' (' + h.n + ')'; });
    const make = (id, n, row) => { const b = document.createElement('button'); b.className = 'btn'; b.style.cssText = 'min-width:120px;min-height:80px;max-width:260px;white-space:normal'; b.setAttribute('aria-label', (id[0] === 'c' ? 'Remolque ' : 'Montón ') + (+id.slice(1) + 1)); b.dataset.id = id; b.onclick = () => o.tap(id); rows[row].append(b); return { id, n, b }; };
    return {
      world() {}, car() {},
      setup(c) { kind = c.kind; rows.forEach(r => { r.textContent = ''; }); carts = c.carts.map((n, i) => make('c' + i, n, 0)); piles = c.piles.map((n, i) => make('p' + i, n, 1)); paint(); },
      move(a, b, n) { const x = find(a), y = find(b), k = Math.min(n || 1, x.n); x.n -= k; y.n += k; paint(); return k; },
      go(done) { setTimeout(done, 700); }, label() {}, busy: () => false, at: () => null, stats: () => null, destroy() { root.remove(); }
    };
  }

  WE.register('ruta', {
    mount(api) {
      const L = api.level, TOTAL = TOTALS[L];
      const S = Object.assign({ coins: 0, own: [], car: null, col: null, step: 1, at: {} }, api.keep() || {});
      const save = () => api.keep(S);
      let V = null, gone = false, m = null, i = 0, carts = [], piles = [], hist = [], phase = 'carga', taking = false, guess = null;

      const path = api.path(PLACES, () => api.setLevel(api.level));
      const p = path.at, key = p + '-' + L;
      const hud = api.el('div', { style: 'position:absolute;left:10px;top:10px;right:10px;display:flex;justify-content:space-between;gap:8px;z-index:3;pointer-events:none' });
      const chip = () => api.el('b', { style: 'background:#fff;border:3px solid ' + INK + ';border-radius:999px;padding:4px 14px;font-size:clamp(15px,2.2vw,22px);color:' + INK });
      const order = chip(), purse = chip(); hud.append(order, purse);

      const mode = api.button('➕', 'Poner', () => { taking = !taking; api.sfx('tap'); paintMode(); });
      const step = api.button('✋', 'De 1', () => { const has = [1].concat(S.own.includes('g2') ? [2] : [], S.own.includes('g5') ? [5] : []); S.step = has[(has.indexOf(S.step) + 1) % has.length]; save(); api.sfx('pop'); paintStep(); });
      const shop = api.button('🛒', 'Taller', () => { api.sfx('tap'); openShop(); });
      const ready = api.button('✅', '¡Listo!', () => tryIt(), 'go');
      api.controls.append(path.button, mode, step, shop, ready);
      const paintMode = () => { mode.children[0].textContent = taking ? '➖' : '➕'; mode.childNodes[1].textContent = taking ? 'Sacar' : 'Poner'; mode.setAttribute('aria-pressed', String(taking)); };
      const paintStep = () => { if (S.step > 1 && !S.own.includes('g' + S.step)) S.step = 1; step.childNodes[1].textContent = 'De ' + S.step; step.children[0].textContent = S.step === 5 ? '🏗️' : S.step === 2 ? '🦾' : '✋'; step.hidden = !S.own.some(k => k === 'g2' || k === 'g5'); };

      const carSpec = () => { const idx = S.car != null && (WE.garage.open(S.car) || S.own.includes('car' + S.car)) ? S.car : WE.garage.sel(), spec = Object.assign({}, WE.garage.get(idx)); if (S.col) spec.col = S.col; return spec; };
      const publish = () => { api.stage.dataset.r = JSON.stringify({ p, i, phase, coins: S.coins, m, carts, piles, taking, step: S.step }); };
      function paint() {
        carts.forEach((n, k) => V.label('c' + k, String(n)));
        piles.forEach((n, k) => V.label('p' + k, String(n)));
        purse.textContent = '🪙 ' + S.coins + ' · Pedido ' + Math.min(TOTAL, i + 1) + ' de ' + TOTAL;
        publish();
      }

      function load() {
        i = Math.min(TOTAL, S.at[key] | 0);
        if (i >= TOTAL) return finished();
        m = mission(p, L, i); carts = m.carts.slice(); piles = m.piles.slice(); hist = []; taking = false; guess = null; phase = 'juego';
        V.setup({ kind: m.kind, carts, piles });
        const w = words(m); order.textContent = w.order; paintMode(); paintStep();
        mode.hidden = m.mode !== 'deal'; ready.hidden = false;
        paint();
        const q = L > 0 && predict(m);
        if (q) {
          phase = 'piensa'; publish();
          const good = q[1], opts = [...new Set([good, good + (i % 2 ? 2 : 1), Math.max(0, good - (i % 2 ? 1 : 2)), good + 3])].slice(0, 3).sort((a, b) => a - b);
          api.ask(w.say + ' ' + q[0], opts.map(v => ({ icon: '🤔', label: String(v), value: v }))).then(v => { if (gone) return; guess = v; phase = 'juego'; api.say('Dijiste ' + v + '. ¡A comprobarlo!'); publish(); });
        } else api.say(w.say);
      }

      /* mueve y lleva la cuenta */
      function shift(from, to, n) {
        const a = from[0] === 'c' ? carts : piles, b = to[0] === 'c' ? carts : piles, x = +from.slice(1), y = +to.slice(1), k = Math.min(n, a[x]);
        if (!k) return 0;
        V.move(from, to, k); a[x] -= k; b[y] += k; api.sfx('pop'); paint(); return k;
      }
      function tap(id) {
        if (phase !== 'juego') return;
        const cart = id[0] === 'c', k = +id.slice(1);
        if (m.mode === 'load') { if (!cart) { const got = shift(id, 'c0', S.step); if (got) hist.push([id, got]); } else { const last = hist[hist.length - 1]; if (last) { shift('c0', last[0], 1); if (!--last[1]) hist.pop(); } else api.say('Eso ya venía en el remolque.'); } }
        else if (m.mode === 'bags') { if (!cart) { const got = shift(id, 'c0', piles[k]); if (got) hist.push([id, got]); } else { const last = hist.pop(); if (last) shift('c0', last[0], last[1]); } }
        else if (m.mode === 'take') { if (cart) shift('c0', 'p0', S.step); else shift('p0', 'c0', 1); }
        else if (!cart) api.say('Toca un remolque para ' + (taking ? 'sacarle una.' : 'ponerle una.'));
        else if (taking) shift(id, 'p0', S.step);
        else if (!shift('p0', id, S.step)) api.say('Ya no queda nada abajo. Si hace falta, saca de otro remolque.');
      }

      function tryIt() {
        if (phase !== 'juego' || V.busy()) return;
        const why = check(m, carts, piles);
        if (why) { api.sfx('oops'); api.say(why); return; }
        phase = 'viaje'; ready.hidden = true; api.sfx('good');
        const w = words(m), t = m.t;
        S.coins += 2; S.at[key] = i + 1; save();
        api.say((guess == null ? '¡Eso es! ' : guess === predict(m)[1] ? '¡Acertaste! ' : 'Dijiste ' + guess + '. Mira: ') + w.done);
        paint(); api.sfx('go');
        V.go(() => {
          if (gone || !api.alive()) return;
          const next = () => api.after(900, load);
          const id = ['juntar', 'quitar', 'repetir', 'repartir'][p];
          const own = p === 0 ? ['juntar', 'completar', 'bolsas'] : p === 1 ? ['peaje', 'entrega', 'dejar'] : p === 2 ? ['igual', 'cuantos', 'copiar'] : ['repartir', 'grupos'];
          if (own.includes(t) && !api.has(id)) {
            if (p === 0) api.discover('juntar', '➕', 'Sumar es juntar', 'Cuando juntas dos montones, cuentas todo junto. Eso es sumar.', next);
            else if (p === 1) api.discover('quitar', '➖', 'Restar es quitar', 'Cuando das o gastas cosas, quedan menos. Eso es restar.', next);
            else if (p === 2) api.discover('repetir', '✖️', 'Multiplicar es repetir', 'Varios grupos iguales: en vez de sumar uno por uno, dices cuántas veces.', next);
            else api.discover('repartir', '➗', 'Dividir es repartir igual', 'Repartir es que a todos les toque lo mismo. A veces sobra algo.', next);
          } else next();
        });
      }

      function finished() {
        phase = 'fin'; m = null; V.setup({ kind: 'coin', carts: [], piles: [] }); ready.hidden = true; mode.hidden = true; step.hidden = true;
        order.textContent = '🏁 ' + PLACES[p][1]; purse.textContent = '🪙 ' + S.coins;
        if (!path.isDone(p)) path.done();
        publish();
        api.say(p < 3 ? '¡Entregaste todos los pedidos de este lugar! En el Camino se abrió el siguiente.' : '¡Recorriste toda la ruta! Juntaste, quitaste, repetiste y repartiste.');
        const again = api.button('🔁', 'Otra vuelta', () => { again.remove(); more.remove(); S.at[key] = 0; save(); load(); });
        const more = api.button('▶', p < 3 ? 'Siguiente lugar' : 'Ver el camino', () => { if (p < 3) path.next(); else path.show(); }, 'go');
        api.controls.append(again, more);
        if (p === 3) api.discover('mezcla', '🧭', 'Cuatro maneras de cambiar', 'Juntar, quitar, repetir y repartir: cada una cambia las cantidades a su manera.');
      }

      /* taller: con las monedas se compran grúas (cambian cómo se carga), carros y colores */
      function openShop() {
        api.stage.querySelectorAll('.path').forEach(n => n.remove());
        const panel = api.el('div', { cls: 'path', role: 'dialog', 'aria-label': 'Taller de la ruta', style: 'overflow:auto;align-content:flex-start' });
        let pick = null;
        const items = TOOLS.map(([id, icon, name, price]) => ({ id, icon, name, price, has: () => S.own.includes(id), use() { S.step = +id[1]; } }))
          .concat(Array.from({ length: WE.garage.count }, (_, c) => ({ id: 'car' + c, icon: '🚗', name: WE.garage.get(c).name, price: CARPRICE, has: () => WE.garage.open(c) || S.own.includes('car' + c), use() { S.car = c; S.col = null; }, on: () => carSpec().shape === c })))
          .concat(COLORS.map(([col, name]) => ({ id: col, icon: '🎨', name, price: COLPRICE, has: () => S.own.includes(col), use() { S.col = col; }, on: () => S.col === col })));
        const draw = () => {
          panel.textContent = '';
          panel.append(api.el('b', { style: 'width:100%;text-align:center;font-size:22px' }, '🪙 ' + S.coins));
          for (const it of items) {
            const has = it.has(), on = it.on && it.on();
            panel.append(api.el('button', { cls: 'stop' + (on ? ' here' : '') + (has ? ' done' : ''), 'data-item': it.id, 'aria-label': it.name + (has ? '' : ', cuesta ' + it.price + ' monedas'), on: { click() {
              if (!api.alive()) return;
              if (has) { it.use(); save(); api.sfx('pop'); V.car(carSpec()); paintStep(); publish(); }
              else if (S.coins < it.price) { api.sfx('oops'); api.say('Todavía no alcanza: faltan ' + (it.price - S.coins) + ' monedas.'); return; }
              else if (pick !== it.id) { pick = it.id; api.sfx('tap'); api.say(it.name + ' cuesta ' + it.price + '. Tienes ' + S.coins + '. Tócalo otra vez para comprarlo.'); return; }
              else { S.coins -= it.price; S.own.push(it.id); it.use(); save(); api.sfx('star'); api.say('¡Comprado! Te quedan ' + S.coins + ' monedas.'); V.car(carSpec()); paintStep(); if (m) paint(); else publish(); }
              pick = null; draw();
            } } }, api.el('i', null, it.icon), api.el('b', null, it.name), api.el('em', null, has ? (on ? '✓' : '') : '🪙 ' + it.price)));
          }
          panel.append(api.el('button', { cls: 'btn', on: { click() { api.sfx('tap'); panel.remove(); } } }, 'Volver'));
        };
        draw(); api.stage.append(panel);
      }

      function begin(view) {
        V = view; api.stage.append(hud); V.world(p); V.car(carSpec()); load();
        api.stage.ruta = { at: id => V.at(id), tap, stats: () => V.stats() };
      }
      const flat2d = () => { if (!gone && api.alive() && !V) begin(flatView(api.stage, { tap })); };
      const can3d = !window.WE_NO3D;
      order.textContent = '…';
      if (can3d) WE.need('vendor/three.min.js', 'shared/tres.js', 'games/ruta/vista3d.js').then(() => { if (gone || !api.alive()) return; if (!WE.tres.supported()) return flat2d(); begin(WE.ruta3d(api.stage, { label: 'Un carro con remolques y montones de cosas. Toca un montón o un remolque para pasarlas de un lado a otro', tap })); }).catch(flat2d);
      else flat2d();

      return { destroy() { gone = true; delete api.stage.ruta; delete api.stage.dataset.r; if (V) V.destroy(); hud.remove(); } };
    }
  });
  WE.ruta = { mission, check, predict, words };
})();
