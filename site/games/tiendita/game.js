/* La tiendita — atender un puesto: servir el pedido, cobrar con monedas y dar el vuelto.
   Modelo: cada producto vale una cantidad de monedas de 1; el precio total es la suma. Cobrar = juntar monedas hasta llenar la barra del precio.
   El vuelto = lo que falta desde el precio hasta lo que pagó el cliente (restar como «completar»). Monedas genéricas de 1, 2, 5 y 10; no es dinero real.
   Dinámico sin apuro: los clientes entran caminando con pedidos distintos y hacen fila, pero nunca se impacientan; no hay reloj ni puntos.
   Pasarse no castiga: la moneda rebota y da una pista. El día cierra tras 5 clientes (pausa natural).
   Camino de etapas (cada una una idea): atender · dos clientes a la vez (cada uno lo suyo) · cobrar con las menos monedas · presupuesto (llenar
   justo lo que el cliente tiene) · reponer (pedir justo lo que falta, en un solo viaje).
   Niveles: 0 cobrar hasta 5 · 1 sumar hasta 10 · 2 dar el vuelto de 10 o 20. */
WE.register('tiendita', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a', DAY = 5;
    const GOODS = [['🍎', 1], ['🍌', 2], ['🧀', 3], ['🥛', 4], ['🍉', 5]], COINS = [[1, 2], [1, 2, 5], [1, 2, 5, 10]][L];
    const CC = { 1: '#f4a261', 2: '#cfd8e6', 5: '#ffd60a', 10: '#ffb703', 20: '#7cc46a' }, SKIN = ['#b388eb', '#2ec4b6', '#ff8fb1', '#7cc46a', '#ffb703', '#3aa0e8'];
    const st = { n: 0, phase: 'walk', cx: -80, want: [], got: [], total: 0, paid: 0, coins: [], shake: 0, pop: 0, told: {}, who: 0, sun: 0 };
    const sx = i => 340 + i * 150, tx = (i, n) => 560 + (i - (n - 1) / 2) * 120;
    const sum = a => a.reduce((x, y) => x + y, 0), target = () => st.paid ? st.paid - st.total : st.total;
    const publish = () => { api.stage.dataset.s = JSON.stringify({ phase: st.phase, want: st.want.filter((w, i) => !st.got.includes(i)), total: st.total, paid: st.paid, need: st.phase === 'pay' || st.phase === 'change' ? target() - sum(st.coins) : 0, coins: coinsNow(), n: st.n, stage: at(), ex: st.ex }); };   // para las pruebas automáticas
    const once = (k, t) => api.tip(k, t);   // consejos: una sola vez en la vida del juego
    const rnd = n => Math.floor(Math.random() * n);
    const STAGES = [['🧺', 'Atender'], ['👫', 'Dos clientes'], ['🪙', 'Pocas monedas'], ['👛', 'Presupuesto'], ['📦', 'Reponer']];
    let path = null;
    const at = () => path ? path.at : 0, days = () => at() ? 3 : DAY;
    const coinsNow = () => at() === 2 ? (L === 0 ? [1, 2, 5] : [1, 2, 5, 10]) : COINS;
    const shelfN = L === 0 ? 3 : 5;

    function order() {
      for (;;) {
        const k = L === 0 ? 1 + rnd(st.n < 2 ? 2 : 3) : 2 + rnd(L === 1 ? 2 : 3), w = []; for (let i = 0; i < k; i++) w.push(rnd(L === 0 ? 3 : 5));
        const t = sum(w.map(i => GOODS[i][1]));
        if (L === 0 ? t <= 5 : L === 1 ? t <= 10 : t >= 3 && t <= 19 && t !== 10) return w.sort((a, b) => a - b);
      }
    }
    function arrive() {
      st.ex = null;
      if (at() === 1) return arriveTwo();
      if (at() === 3) return arriveBudget();
      if (at() === 4) return arriveStock();
      st.want = order(); st.got = []; st.total = sum(st.want.map(i => GOODS[i][1])); st.paid = 0; st.coins = []; st.cx = -80; st.phase = 'walk'; st.who = (st.who + 1) % SKIN.length; publish();
    }
    function ready() { st.phase = 'serve'; publish(); once('serve', 'Llegó un cliente. Mira lo que pide y tócalo en el estante.') || api.say('¿Qué pide este cliente?'); }
    /* ——— etapas ——— */
    function arriveTwo() {
      const one = () => { const w = []; const k = L === 0 ? 1 + rnd(2) : 2 + rnd(L); for (let i = 0; i < k; i++) w.push(rnd(shelfN)); return w.sort((a, b) => a - b); };
      let a, b; do { a = one(); b = one(); } while (a.join() === b.join() || (L === 0 && (sum(a.map(i => GOODS[i][1])) > 5 || sum(b.map(i => GOODS[i][1])) > 5)));
      st.ex = { kind: 'two', want: [a, b], got: [[], []], sel: -1, paying: -1 }; st.phase = 'two'; st.coins = []; st.paid = 0; publish();
      api.say('Hay dos clientes. Toca a uno y dale lo que pidió.');
    }
    function arriveBudget() {
      const min = L === 0 ? 2 : L === 1 ? 2 : 3, sets = [];
      for (let m = 1; m < 1 << shelfN; m++) { const pick = [...Array(shelfN).keys()].filter(i => m >> i & 1); if (pick.length >= min) sets.push(sum(pick.map(i => GOODS[i][1]))); }
      const budgets = [...new Set(sets)].filter(v => L === 0 ? v <= 6 : L === 1 ? v >= 6 && v <= 10 : v >= 10);
      st.ex = { kind: 'budget', budget: budgets[rnd(budgets.length)], basket: [], min }; st.phase = 'budget'; publish();
      api.say('Quiere cosas distintas y gastar justo lo que trae. Llena su monedero.');
    }
    function arriveStock() {
      const size = L === 0 ? 5 : 10; let have; do { have = 1 + rnd(size - 1); } while (st.last === have); st.last = have;
      st.ex = { kind: 'stock', size, have, good: rnd(5), sent: 0 }; st.phase = 'stock'; publish();
      api.say('Faltan cosas en la repisa. Pide justo las que faltan. El camión viene una sola vez.');
    }
    function sold(text, learn) {
      st.phase = 'bye'; api.sfx('good'); publish(); api.say(text);
      api.after(1500, () => learn(() => { st.n++; if (st.n >= days()) close(); else arrive(); }));
    }
    function stageDown(x, y) {
      const e = st.ex;
      if (e.kind === 'two' && st.phase === 'two') {
        if (y > 220 && y < 470) { const k = x < 500 ? 0 : 1; if (e.got[k].length === e.want[k].length) return; e.sel = k; api.sfx('tap'); return publish(); }
        if (y > 50 && y < 200) for (let i = 0; i < shelfN; i++) if (Math.abs(x - sx(i)) < 72) {
          if (e.sel < 0) return api.say('Primero toca al cliente que lo pidió.');
          const left = e.want[e.sel].slice(); e.got[e.sel].forEach(g => left.splice(left.indexOf(g), 1));
          if (!left.includes(i)) { st.shake = .4; api.sfx('drop'); return api.say('Ese cliente no pidió eso. Mira su globo.'); }
          e.got[e.sel].push(i); api.sfx('pop'); publish();
          if (e.got.every((g, k) => g.length === e.want[k].length)) charge(0); else if (e.got[e.sel].length === e.want[e.sel].length) e.sel = 1 - e.sel;
          return publish();
        }
      } else if (e.kind === 'two' && st.phase === 'pay') {
        if (y > 505) { COINS.forEach((v, i) => { if (Math.abs(x - tx(i, COINS.length)) < 58) coin(v); }); return; }
        if (y > 440) undo();
      } else if (e.kind === 'budget' && st.phase === 'budget') {
        if (y > 440 && e.basket.length) { e.basket.pop(); api.sfx('tap'); return publish(); }
        if (y > 50 && y < 200) for (let i = 0; i < shelfN; i++) if (Math.abs(x - sx(i)) < 72) {
          const left = e.budget - sum(e.basket.map(k => GOODS[k][1]));
          if (e.basket.includes(i)) return api.say('Ese ya lo lleva. Quiere cosas distintas.');
          if (GOODS[i][1] > left) { st.shake = .4; api.sfx('drop'); return api.say('No alcanza. Toca su monedero para sacar algo.'); }
          e.basket.push(i); api.sfx('coin'); publish();
          if (sum(e.basket.map(k => GOODS[k][1])) === e.budget && e.basket.length >= e.min) sold('¡Gastó justo lo que traía!', ok => api.discover('presupuesto', '👛', 'Que alcance', 'Con un dinero fijo se puede elegir de varias formas. Hay que sumar para que alcance.', ok));
          return;
        }
      } else if (e.kind === 'stock' && st.phase === 'stock' && y > 470) {
        const n = e.size - 1, w = Math.min(100, 940 / n), k = Math.floor((x - (500 - n * w / 2)) / w) + 1;
        if (k < 1 || k > n || e.sent) return;
        const need = e.size - e.have; e.sent = k; api.sfx('pop'); publish();
        if (k === need) return api.after(700, () => sold('¡La repisa quedó llena!', ok => api.discover('reponer', '📦', 'Cuánto falta', 'Para saber cuánto falta, se cuenta desde lo que hay hasta llenar.', ok)));
        api.after(900, () => { if (st.ex !== e) return; api.sfx('oops'); api.say(k < need ? 'Faltaron algunas. Cuenta los lugares vacíos.' : 'Sobraron algunas. Cuenta los lugares vacíos.'); e.sent = 0; publish(); });
      }
    }
    /* dos clientes: se cobra a uno y luego al otro */
    function charge(k) {
      const e = st.ex; e.paying = k; e.sel = k; st.phase = 'pay'; st.total = sum(e.want[k].map(i => GOODS[i][1])); st.coins = []; publish();
      api.say('Ahora cobra. Son ' + st.total + '.');
    }

    function serve(i) {
      const k = st.want.findIndex((w, j) => w === i && !st.got.includes(j));
      if (k < 0) { st.shake = .4; api.sfx('drop'); api.say('Eso no lo pidió. Mira su globo.'); return; }
      st.got.push(k); st.pop = .3; api.sfx('pop'); publish();
      if (st.got.length < st.want.length) return;
      api.discover('pedido', '🧺', 'Contar lo que piden', 'Para atender bien hay que contar: cuántas cosas pide y cuántas le das.', () => {
        if (L < 2) { st.phase = 'pay'; publish(); api.tip('pay', 'Son ' + st.total + '. ' + 'Toca las monedas hasta llenar la barra del precio.') || api.say('Son ' + st.total + '.'); }
        else { st.paid = st.total < 10 ? 10 : 20; st.phase = 'change'; api.sfx('tap'); publish(); api.tip('chg', 'Son ' + st.total + '. ' + 'Pagó con una moneda grande. Dale el vuelto: lo que falta para llenar la barra.') || api.say('Son ' + st.total + '. ' + 'Dale su vuelto.'); }
      });
    }
    function coin(v) {
      const need = target() - sum(st.coins);
      if (v > need) { st.shake = .4; api.sfx('drop'); api.say(st.phase === 'change' ? '¡Es mucho vuelto! Prueba con una moneda más chica.' : '¡Es demasiado! Prueba con una moneda más chica.'); return; }
      st.coins.push(v); st.pop = .3; api.sfx('coin'); publish();
      if (v < need) return;
      if (at() === 1) { api.sfx('good'); if (st.ex.paying === 0) return api.after(800, () => charge(1)); return sold('¡Los dos quedaron atendidos!', ok => api.discover('dos', '👫', 'Cada uno lo suyo', 'Con dos clientes a la vez hay que recordar qué pidió cada uno.', ok)); }
      if (at() === 2 && st.coins.length > greedy(target())) { const back = st.phase; st.phase = 'wait'; api.say('Está justo, pero se puede con menos monedas. Prueba otra vez.'); publish(); return api.after(2200, () => { if (st.phase !== 'wait') return; st.coins = []; st.phase = back; publish(); }); }
      const chg = st.phase === 'change', few = !chg && st.total >= 4 && st.coins.length === greedy(st.total), multi = new Set(st.want).size > 1 || st.want.length > 1;
      st.phase = 'bye'; api.sfx('good'); publish(); api.say(chg ? '¡Vuelto exacto! Gracias por tu compra.' : '¡Justo! Gracias por tu compra.');
      api.after(1500, () => {
        const end = () => { st.n++; if (st.n >= days()) close(); else st.leave = true; };
        if (at() === 2) return api.discover('pocas', '✨', 'Una moneda vale por varias', 'Una moneda de 5 vale lo mismo que cinco monedas de 1. Con monedas grandes se cobra más rápido.', end);
        const a = () => chg ? api.discover('vuelto', '🔁', 'El vuelto es lo que falta', 'Si pagan con una moneda grande, el vuelto es lo que falta para llegar del precio a esa moneda.', end) : api.discover('cobra', '🪙', 'Juntar hasta el precio', 'Cobrar es juntar monedas hasta llegar justo al precio. Ni más ni menos.', b);
        const b = () => multi ? api.discover('suma', '➕', 'El precio total es una suma', 'Cuando llevan varias cosas, se suman todos los precios para saber cuánto es.', c) : c();
        const c = () => few ? api.discover('pocas', '✨', 'Una moneda vale por varias', 'Una moneda de 5 vale lo mismo que cinco monedas de 1. Con monedas grandes se cobra más rápido.', end) : end();
        a();
      });
    }
    const greedy = t => { let n = 0; for (const v of coinsNow().slice().reverse()) { n += Math.floor(t / v); t %= v; } return n; };
    function close() {
      st.phase = 'closed'; st.leave = true; publish(); api.best(1);
      if (at() || !path.isDone(0)) path.done();
      onward.hidden = !path.more;
      if (at()) { again.hidden = done.hidden = false; return api.say('¡Lograste esta parada!'); }
      api.after(1200, () => api.discover('dia', '🌇', 'Tienda cerrada', 'Atendiste a todos tus clientes. Contaste, sumaste y diste el vuelto como en una tienda de verdad.', () => { again.hidden = false; done.hidden = false; api.say('Se acabó el día. ¡Atendiste a todos!'); }));
    }
    function undo() { if ((st.phase === 'pay' || st.phase === 'change') && st.coins.length) { st.coins.pop(); api.sfx('tap'); publish(); } }

    const again = api.button('☀️', 'Otro día', () => { api.sfx('tap'); again.hidden = true; done.hidden = true; onward.hidden = true; st.n = 0; st.leave = false; arrive(); }, 'go');
    const done = api.button('🏠', 'Terminar', () => api.home());
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    path = api.path(STAGES, () => { st.n = 0; st.leave = false; again.hidden = done.hidden = onward.hidden = true; st.cx = -80; arrive(); });
    again.hidden = true; done.hidden = true; onward.hidden = true; api.controls.append(path.button, again, onward, done);

    const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
    const emo = (ctx, e, x, y, s, a) => { ctx.globalAlpha = a == null ? 1 : a; ctx.font = s + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(e, x, y + s * .35); ctx.globalAlpha = 1; };
    const txt = (ctx, t, x, y, s, col) => { ctx.font = '800 ' + s + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y + s * .35); };
    function money(ctx, v, x, y, r) { line(ctx, Math.max(2, r * .12)); ctx.fillStyle = CC[v]; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); line(ctx, 2, 'rgba(22,38,74,.35)'); ctx.beginPath(); ctx.arc(x, y, r * .78, 0, 7); ctx.stroke(); txt(ctx, v, x, y, r * .95); }
    function critter(ctx, x, y, k, t, happy) {
      const bob = Math.sin(t * 6 + k) * 3; line(ctx); ctx.fillStyle = SKIN[k % SKIN.length];
      if (k % 3 === 0) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * 34, y - 62 + bob, 16, 0, 7); ctx.fill(); ctx.stroke(); } }
      else if (k % 3 === 1) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 12, y - 70 + bob); ctx.lineTo(x + s * 40, y - 96 + bob); ctx.lineTo(x + s * 42, y - 52 + bob); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
      else { ctx.beginPath(); ctx.moveTo(x, y - 80 + bob); ctx.lineTo(x, y - 104 + bob); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 108 + bob, 8, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(x, y + bob, 52, 78, 0, 0, 7); ctx.fill(); ctx.stroke();
      for (const s of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + s * 18, y - 28 + bob, 12, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + s * 18 + 3, y - 27 + bob, 5, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.arc(x, y + 2 + bob, happy ? 20 : 12, .1 * Math.PI, .9 * Math.PI); ctx.stroke();
    }

    const goods = (ctx, a) => { for (let i = 0; i < shelfN; i++) { const x = sx(i); emo(ctx, GOODS[i][0], x, 104, 64, a); ctx.fillStyle = '#fff'; A.rr(ctx, x - 36, 150, 72, 30, 9); ctx.fill(); line(ctx, 3); ctx.stroke(); money(ctx, 1, x - 18, 165, 10); txt(ctx, '×' + GOODS[i][1], x + 12, 165, 20); } };
    const bubble = (ctx, x, y, list, got) => { const w = 40 + list.length * 46, left = list.map(() => false); got.forEach(g => { const j = list.findIndex((v, i) => v === g && !left[i]); if (j >= 0) left[j] = true; }); ctx.fillStyle = '#fff'; line(ctx); A.rr(ctx, x - w / 2, y, w, 62, 20); ctx.fill(); ctx.stroke(); list.forEach((v, j) => { const bx = x - w / 2 + 43 + j * 46; emo(ctx, GOODS[v][0], bx, y + 31, 36, left[j] ? .3 : 1); if (left[j]) txt(ctx, '✓', bx, y + 33, 30, '#2fbf71'); }); };
    /* barra de casillas: cada casilla es una moneda de 1 */
    const bar = (ctx, len, parts) => { const u = Math.min(40, 700 / len), x0 = 500 - len * u / 2, y = 456; txt(ctx, len, x0 - 40, y + 18, 40); let k = 0; for (const [n, col, label] of parts) { ctx.fillStyle = col; A.rr(ctx, x0 + k * u + 1, y, n * u - 2, 36, 7); ctx.fill(); line(ctx, 3); ctx.stroke(); txt(ctx, label, x0 + (k + n / 2) * u, y + 18, 22); k += n; } ctx.setLineDash([6, 5]); for (; k < len; k++) { ctx.fillStyle = '#fff'; A.rr(ctx, x0 + k * u + 1, y, u - 2, 36, 6); ctx.fill(); line(ctx, 2.5, '#8d99ae'); ctx.stroke(); } ctx.setLineDash([]); };
    function stageDraw(ctx, t) {
      const e = st.ex, sh = st.shake > 0 ? Math.sin(t * 60) * 6 : 0;
      if (e.kind === 'two') {
        goods(ctx, 1);
        [0, 1].forEach(k => { const x = 250 + k * 500, on = e.sel === k; if (on) { ctx.fillStyle = 'rgba(255,214,10,.45)'; ctx.beginPath(); ctx.ellipse(x, 350, 110, 130, 0, 0, 7); ctx.fill(); } critter(ctx, x, 350, st.who + k * 2, t * (on ? 1 : .5), st.phase === 'bye'); bubble(ctx, x + (on ? sh : 0), 214, e.want[k], e.got[k]); });
        if (st.phase === 'two') e.got.forEach((g, k) => g.forEach((v, j) => emo(ctx, GOODS[v][0], 180 + k * 500 + j * 52, 480, 44)));
        else { bar(ctx, st.total, st.coins.map(v => [v, CC[v], v])); if (st.phase === 'pay') COINS.forEach((v, i) => money(ctx, v, tx(i, COINS.length), 552, 26 + Math.min(12, v * 1.6))); }
      } else if (e.kind === 'budget') {
        goods(ctx, 1); critter(ctx, 500, 330, st.who, t * .5, st.phase === 'bye');
        ctx.fillStyle = '#fff'; line(ctx); A.rr(ctx, 600 + sh, 250, 190, 70, 20); ctx.fill(); ctx.stroke(); emo(ctx, '👛', 645 + sh, 285, 44); txt(ctx, e.budget, 730 + sh, 285, 46);
        e.basket.forEach((v, j) => emo(ctx, GOODS[v][0], 320 + j * 62, 386, 46));
        bar(ctx, e.budget, e.basket.map(v => [GOODS[v][1], ['#f4a261', '#cfd8e6', '#ffd60a', '#ffb703', '#7cc46a'][v], GOODS[v][0]]));
      } else {
        const n = e.size, cols = 5, need = n - e.have, extra = Math.min(e.sent, need);
        ctx.fillStyle = '#f7e3bd'; line(ctx); A.rr(ctx, 270, 46, 710, 160, 14); ctx.fill(); ctx.stroke();
        txt(ctx, '📦', 180, 126, 90);
        emo(ctx, GOODS[e.good][0], 625, 126, 96);
        const rows = Math.ceil(n / cols), y0 = 240 + (rows === 1 ? 50 : 0);
        for (let i = 0; i < n; i++) { const x = 340 + (i % cols) * 110, y = y0 + Math.floor(i / cols) * 100; ctx.fillStyle = '#c98f52'; A.rr(ctx, x - 48, y + 26, 96, 14, 5); ctx.fill(); line(ctx, 3); ctx.stroke();
          if (i < e.have + extra) emo(ctx, GOODS[e.good][0], x, y - 8 - (i >= e.have ? Math.abs(Math.sin(t * 8 + i)) * 8 : 0), 58); else { ctx.setLineDash([7, 6]); line(ctx, 3, '#8d99ae'); A.rr(ctx, x - 36, y - 42, 72, 64, 12); ctx.stroke(); ctx.setLineDash([]); } }
        for (let i = need; i < e.sent; i++) emo(ctx, GOODS[e.good][0], 900, 250 + (i - need) * 40, 40, .6);
        txt(ctx, '¿Cuántas faltan?', 500, 448, 30);
        const m = n - 1, w = Math.min(100, 940 / m); for (let k = 1; k <= m; k++) { const x = 500 - m * w / 2 + (k - .5) * w; ctx.fillStyle = e.sent === k ? '#ffd60a' : '#fff'; line(ctx, 4); A.rr(ctx, x - w / 2 + 5, 488, w - 10, 92, 16); ctx.fill(); ctx.stroke(); txt(ctx, k, x, 534, 44); }
      }
      for (let i = 0; i < days(); i++) { ctx.fillStyle = i < st.n ? '#2fbf71' : '#fff'; line(ctx, 3); ctx.beginPath(); ctx.arc(30 + i * 30, 30, 10, 0, 7); ctx.fill(); ctx.stroke(); }
    }

    const scene = api.scene({
      label: 'Un puesto con productos y precios en el estante, un cliente con su pedido en un globo, una barra de precio y monedas abajo. Toca los productos que pide y luego las monedas',
      down(x, y) {
        if (st.ex) return stageDown(x, y);
        if (st.phase === 'serve' && y > 50 && y < 200) { for (let i = 0; i < (L === 0 ? 3 : 5); i++) if (Math.abs(x - sx(i)) < 72) return serve(i); return; }
        if (st.phase === 'pay' || st.phase === 'change') {
          const C = coinsNow(); if (y > 505) { for (let i = 0; i < C.length; i++) if (Math.abs(x - tx(i, C.length)) < 58) return coin(C[i]); return; }
          if (y > 440 && y <= 505) undo();
        }
      },
      draw(ctx, t, dt) {
        st.shake = Math.max(0, st.shake - dt); st.pop = Math.max(0, st.pop - dt);
        if (st.phase === 'walk') { st.cx = Math.min(150, st.cx + dt * 260); if (st.cx >= 150) ready(); }
        if (st.leave && !st.ex) { st.cx += dt * 320; if (st.cx > 1100) { st.leave = false; if (st.phase !== 'closed') arrive(); } }
        st.sun += ((st.phase === 'closed' ? 1 : st.n / DAY * .5) - st.sun) * Math.min(1, dt * 2);
        /* fondo: cielo que avanza hacia la tarde, toldo, estante, mostrador */
        const g = ctx.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, st.sun > .7 ? '#ffb38a' : '#bfe6ff'); g.addColorStop(1, '#fff3d6'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600);
        ctx.fillStyle = 'rgba(255,127,80,' + st.sun * .35 + ')'; ctx.fillRect(0, 0, 1000, 600);
        line(ctx); ctx.fillStyle = '#f7e3bd'; A.rr(ctx, 270, 46, 710, 160, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c98f52'; A.rr(ctx, 262, 182, 726, 22, 8); ctx.fill(); ctx.stroke();
        for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e63946'; ctx.beginPath(); ctx.moveTo(260 + i * 73, 0); ctx.lineTo(333 + i * 73, 0); ctx.lineTo(333 + i * 73, 30); ctx.arc(296.5 + i * 73, 30, 36.5, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        if (st.ex) return stageDraw(ctx, t);
        const serving = st.phase === 'serve';
        for (let i = 0; i < (L === 0 ? 3 : 5); i++) { const x = sx(i) + (serving ? 0 : 0); emo(ctx, GOODS[i][0], x, 104 + (serving ? Math.sin(t * 3 + i) * 3 : 0), 64, serving ? 1 : .55); ctx.fillStyle = '#fff'; A.rr(ctx, x - 36, 150, 72, 30, 9); ctx.fill(); line(ctx, 3); ctx.stroke(); money(ctx, 1, x - 18, 165, 10); txt(ctx, '×' + GOODS[i][1], x + 12, 165, 20); }
        /* fila: los que esperan atrás, tranquilos */
        for (let q = Math.min(2, days() - st.n - 1); q >= 1; q--) { ctx.save(); ctx.globalAlpha = .55; ctx.translate(-10 - q * 62 + 62, 20); ctx.scale(.8, .8); critter(ctx, 40 - q * 40, 400, st.who + q, t * .5, false); ctx.restore(); }
        /* cliente y su globo de pedido */
        const sh = st.shake > 0 ? Math.sin(t * 60) * 6 : 0;
        if (st.phase !== 'closed' || st.leave) {
          critter(ctx, st.cx, 330, st.who, st.phase === 'walk' || st.leave ? t * 2 : t * .5, st.phase === 'bye' || st.leave);
          if (st.phase !== 'walk' && !st.leave) { const n = st.want.length, w = 40 + n * 46, bx = Math.max(12, st.cx - w / 2) + sh; ctx.fillStyle = '#fff'; line(ctx); A.rr(ctx, bx, 152, w, 62, 20); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(bx + 40, 214); ctx.lineTo(bx + 52, 231); ctx.lineTo(bx + 66, 214); ctx.fill(); ctx.stroke();
            st.want.forEach((wi, j) => { const done = st.got.includes(j); emo(ctx, GOODS[wi][0], bx + 43 + j * 46, 183, 36, done ? .3 : 1); if (done) txt(ctx, '✓', bx + 43 + j * 46, 185, 30, '#2fbf71'); }); }
        }
        ctx.fillStyle = '#c98f52'; ctx.fillRect(250, 380, 750, 60); line(ctx); ctx.beginPath(); ctx.moveTo(250, 380); ctx.lineTo(1000, 380); ctx.moveTo(250, 440); ctx.lineTo(1000, 440); ctx.moveTo(250, 380); ctx.lineTo(250, 440); ctx.stroke(); ctx.fillStyle = '#eadfc4'; ctx.fillRect(0, 442, 1000, 158);
        st.got.forEach((j, k) => { if (st.leave || st.phase === 'closed') return; const s = k === st.got.length - 1 && st.pop > 0 ? 44 + st.pop * 60 : 44; emo(ctx, GOODS[st.want[j]][0], 320 + k * 62, 386, s); });
        if (st.paid && !st.leave && st.phase !== 'closed') { money(ctx, st.paid, 650, 400, 34); txt(ctx, '← pagó', 760, 402, 24, '#5a6785'); }
        /* barra del precio (o de lo que pagó): cada casilla es una moneda de 1 */
        if (st.phase === 'pay' || st.phase === 'change' || st.phase === 'bye' || st.phase === 'wait') {
          const chg = st.paid > 0, len = chg ? st.paid : st.total, u = Math.min(34, 620 / len), x0 = 560 - len * u / 2 + sh, y0 = 456;
          txt(ctx, chg ? st.paid : st.total, x0 - 44, y0 + 18, 40); 
          let k = 0; const cell = (col, v, first) => { const x = x0 + k * u; ctx.fillStyle = col; A.rr(ctx, x + 1, y0, v * u - 2, 36, 7); ctx.fill(); line(ctx, 3); ctx.stroke(); line(ctx, 2, 'rgba(22,38,74,.22)'); for (let i = 1; i < v; i++) { ctx.beginPath(); ctx.moveTo(x + i * u, y0 + 3); ctx.lineTo(x + i * u, y0 + 33); ctx.stroke(); } k += v; if (v > 1 || u > 24) txt(ctx, first, x + v * u / 2, y0 + 18, 20); };
          if (chg) cell('#b9c2d6', st.total, st.total);
          for (const v of st.coins) cell(CC[v], v, v);
          ctx.setLineDash([6, 5]); for (; k < len; k++) { ctx.fillStyle = '#fff'; A.rr(ctx, x0 + k * u + 1, y0, u - 2, 36, 6); ctx.fill(); line(ctx, 2.5, '#8d99ae'); ctx.stroke(); } ctx.setLineDash([]);
          if (st.phase !== 'bye') coinsNow().forEach((v, i, C) => money(ctx, v, tx(i, C.length), 552, 26 + Math.min(12, v * 1.6)));
        }
        if (st.phase === 'closed' && !st.leave) { ctx.fillStyle = '#fff'; line(ctx); A.rr(ctx, 400, 250, 300, 90, 18); ctx.fill(); ctx.stroke(); txt(ctx, 'CERRADO', 550, 295, 44, '#e63946'); }
        for (let i = 0; i < days(); i++) { ctx.fillStyle = i < st.n ? '#2fbf71' : '#fff'; line(ctx, 3); ctx.beginPath(); ctx.arc(30 + i * 30, 30, 10, 0, 7); ctx.fill(); ctx.stroke(); }
      }
    });
    arrive();
    return { destroy() { scene.destroy(); } };
  }
});
