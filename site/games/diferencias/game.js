/* Busca las diferencias — dos imágenes casi iguales, dibujadas por el propio juego a partir de un número (semilla).
   39 imágenes fijas (13 por nivel) + imágenes sorpresa sin límite. Diferencias: nivel 0 → 7 a 10 · nivel 1 → 11 a 15 · nivel 2 → 16 a 20.
   Camino de etapas: buscar · de memoria (se mira una imagen, se tapa y se busca en la otra qué cambió) · mundos nuevos (nieve, desierto, bosque).
   Lo que se practica: comparar con método (zona por zona) y nombrar qué atributo cambió: color, tamaño, cantidad, giro, ausencia.
   Sin reloj, sin vidas: tocar donde no hay diferencia no resta nada. La pista señala una zona, no la respuesta exacta. */
WE.register('diferencias', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a', PER = 13, RANGE = [[7, 10], [11, 15], [16, 20]][L];
    const PAL = ['#e63946', '#3aa0e8', '#2fbf71', '#ffb703', '#b388eb', '#ff8fb1', '#ff7f50', '#f4f4f4'];
    const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const fs = ctx => { ctx.fill(); ctx.stroke(); }, circ = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fs(ctx); };
    const poly = (ctx, p) => { ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); fs(ctx); };
    /* objetos: cada uno se dibuja centrado en (0,0), de unos 60 px. n = cuántos detalles tiene (lo que puede cambiar en "cuántos hay") */
    const T = [
      { n: [1, 3], d(c, o) { c.fillStyle = o.col; circ(c, 0, 0, 27); c.fillStyle = o.c2; for (let i = 0; i < o.n; i++) circ(c, -12 + i * 12, -6 + (i % 2) * 12, 5); } },                                   // 0 pelota
      { n: [5, 7], d(c, o) { c.fillStyle = o.col; c.beginPath(); for (let i = 0; i < o.n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / o.n, r = i % 2 ? 13 : 29; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); fs(c); } }, // 1 estrella
      { n: [4, 7], d(c, o) { c.beginPath(); c.moveTo(0, 6); c.lineTo(0, 30); c.stroke(); c.fillStyle = o.col; for (let i = 0; i < o.n; i++) { const a = i * 2 * Math.PI / o.n; circ(c, Math.cos(a) * 15, -6 + Math.sin(a) * 15, 9); } c.fillStyle = o.c2; circ(c, 0, -6, 8); } }, // 2 flor
      { n: [0, 3], d(c, o) { c.fillStyle = '#8a6a48'; c.beginPath(); c.rect(-6, 4, 12, 26); fs(c); c.fillStyle = o.col; circ(c, 0, -8, 23); c.fillStyle = o.c2; for (let i = 0; i < o.n; i++) circ(c, -11 + i * 11, -12 + (i % 2) * 10, 5); } }, // 3 árbol
      { n: [1, 2], d(c, o) { c.fillStyle = o.col; c.beginPath(); c.rect(-24, -6, 48, 34); fs(c); c.fillStyle = o.c2; poly(c, [[-30, -6], [0, -30], [30, -6]]); c.fillStyle = '#d9f2ff'; for (let i = 0; i < o.n; i++) { c.beginPath(); c.rect(o.n === 1 ? -7 : -17 + i * 20, 4, 14, 14); fs(c); } } }, // 4 casa
      { n: [1, 3], flip: 1, d(c, o) { c.fillStyle = o.c2; poly(c, [[-18, 0], [-32, -14], [-32, 14]]); c.fillStyle = o.col; c.beginPath(); c.ellipse(0, 0, 24, 15, 0, 0, 7); fs(c); for (let i = 0; i < o.n; i++) { c.beginPath(); c.moveTo(-10 + i * 8, -11); c.lineTo(-10 + i * 8, 11); c.stroke(); } c.fillStyle = INK; c.beginPath(); c.arc(15, -4, 3, 0, 7); c.fill(); } }, // 5 pez
      { n: [0, 3], d(c, o) { c.fillStyle = o.col; c.beginPath(); c.arc(-14, 0, 13, 0, 7); c.arc(2, -8, 16, 0, 7); c.arc(17, 1, 12, 0, 7); c.rect(-14, 0, 31, 13); c.fill(); c.beginPath(); c.arc(-14, 0, 13, Math.PI * .5, Math.PI * 1.4); c.arc(2, -8, 16, Math.PI * 1.1, Math.PI * 1.9); c.arc(17, 1, 12, Math.PI * 1.6, Math.PI * .5); c.closePath(); c.stroke(); c.fillStyle = '#3aa0e8'; for (let i = 0; i < o.n; i++) circ(c, -12 + i * 12, 23, 4); } }, // 6 nube
      { d(c, o) { c.beginPath(); c.moveTo(0, 10); c.quadraticCurveTo(8, 20, 0, 31); c.stroke(); c.fillStyle = o.col; c.beginPath(); c.ellipse(0, -8, 19, 22, 0, 0, 7); fs(c); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(-7, -15, 5, 0, 7); c.fill(); } }, // 7 globo
      { n: [1, 3], flip: 1, d(c, o) { c.fillStyle = o.c2; poly(c, [[0, -30], [0, 4], [24, 4]]); c.beginPath(); c.moveTo(0, -30); c.lineTo(0, 8); c.stroke(); c.fillStyle = o.col; poly(c, [[-30, 8], [30, 8], [20, 26], [-20, 26]]); c.fillStyle = '#fff'; for (let i = 0; i < o.n; i++) circ(c, -12 + i * 12, 17, 4); } }, // 8 barco
      { n: [1, 4], d(c, o) { c.fillStyle = '#fff3d6'; c.beginPath(); c.rect(-9, 0, 18, 28); fs(c); c.fillStyle = o.col; c.beginPath(); c.arc(0, 2, 28, Math.PI, 0); c.closePath(); fs(c); c.fillStyle = '#fff'; for (let i = 0; i < o.n; i++) circ(c, -15 + i * 10, -8 - (i % 2) * 9, 4); } }, // 9 hongo
      { n: [1, 2], d(c, o) { c.fillStyle = o.col; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 15, -8, 14, 17, s * .4, 0, 7); fs(c); c.beginPath(); c.ellipse(s * 12, 14, 10, 11, -s * .4, 0, 7); fs(c); } c.fillStyle = o.c2; for (const s of [-1, 1]) for (let i = 0; i < o.n; i++) circ(c, s * 15, -12 + i * 10, 4); c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, 4, 20, 0, 0, 7); c.fill(); } }, // 10 mariposa
      { n: [2, 3], d(c, o) { c.fillStyle = o.col; poly(c, [[-24, -8], [-22, -30], [-6, -18]]); poly(c, [[24, -8], [22, -30], [6, -18]]); circ(c, 0, 2, 25); c.fillStyle = INK; c.beginPath(); c.arc(-9, -3, 3.5, 0, 7); c.arc(9, -3, 3.5, 0, 7); c.fill(); c.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < o.n; i++) { c.moveTo(s * 8, 8 + i * 4); c.lineTo(s * 30, 4 + i * 6); } c.stroke(); c.fillStyle = o.c2; circ(c, 0, 6, 4); } }, // 11 gato
      { n: [1, 2], flip: 1, d(c, o) { c.fillStyle = o.col; c.beginPath(); c.moveTo(-30, 14); c.lineTo(-30, -2); c.lineTo(-16, -2); c.lineTo(-8, -18); c.lineTo(12, -18); c.lineTo(20, -2); c.lineTo(30, 2); c.lineTo(30, 14); c.closePath(); fs(c); c.fillStyle = '#d9f2ff'; for (let i = 0; i < o.n; i++) { c.beginPath(); c.rect(o.n === 1 ? -4 : -9 + i * 12, -13, 10, 10); fs(c); } c.fillStyle = '#22283a'; circ(c, -16, 16, 9); circ(c, 16, 16, 9); } }, // 12 carro
      { n: [1, 3], d(c, o) { c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(-14, 22, 0, 32); c.stroke(); c.fillStyle = o.col; poly(c, [[0, -30], [20, -8], [0, 12], [-20, -8]]); c.beginPath(); c.moveTo(0, -30); c.lineTo(0, 12); c.moveTo(-20, -8); c.lineTo(20, -8); c.stroke(); c.fillStyle = o.c2; for (let i = 0; i < o.n; i++) circ(c, -5 + (i % 2) * 6, 17 + i * 6, 4); } }, // 13 cometa de papel
      { n: [1, 2], d(c, o) { c.fillStyle = o.c2; poly(c, [[-12, 8], [-24, 26], [-10, 20]]); poly(c, [[12, 8], [24, 26], [10, 20]]); c.fillStyle = o.col; c.beginPath(); c.moveTo(0, -32); c.quadraticCurveTo(18, -10, 12, 22); c.lineTo(-12, 22); c.quadraticCurveTo(-18, -10, 0, -32); fs(c); c.fillStyle = '#d9f2ff'; for (let i = 0; i < o.n; i++) circ(c, 0, -8 + i * 14, 5.5); } }, // 14 cohete
      { flip: 1, d(c, o) { c.fillStyle = o.col; c.beginPath(); c.arc(0, 0, 26, Math.PI * .5, Math.PI * 1.5); c.quadraticCurveTo(22, 0, 0, 26); c.closePath(); fs(c); } }, // 15 luna
      { d(c, o) { c.fillStyle = o.col; c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-40, -4, -18, -34, 0, -12); c.bezierCurveTo(18, -34, 40, -4, 0, 26); fs(c); } } // 16 corazón
    ];
    /* temas: fondo (cielo, suelo) y qué objetos van arriba (s) y abajo (g) */
    const THEMES = [
      { sky: ['#8fd3ff', '#d9f2ff'], gr: '#7cc46a', s: [6, 7, 13, 10, 1], g: [2, 3, 4, 9, 11, 0, 12] },
      { sky: ['#2f8fd6', '#1b5fa8'], gr: '#e8c98a', s: [5, 8, 0, 16, 5], g: [5, 1, 9, 0, 2] },
      { sky: ['#10143c', '#3b2f7a'], gr: '#565a8c', s: [1, 15, 14, 0, 16], g: [14, 0, 1, 12, 11] },
      { sky: ['#ffe9c2', '#ffd9a0'], gr: '#c98f4a', s: [0, 1, 16, 7, 13, 15], g: [12, 11, 14, 4, 8, 0] },
      { sky: ['#27306b', '#6b5bd6'], gr: '#eef3ff', s: [15, 1, 6, 7], g: [3, 4, 11, 9, 12] }
    ];
    const NEW = [
      { sky: ['#cfe8ff', '#eef7ff'], gr: '#ffffff', s: [6, 1, 7, 13, 15], g: [3, 4, 11, 12, 9] },
      { sky: ['#ffb36b', '#ffe3b0'], gr: '#e0b25f', s: [6, 16, 13, 10, 1], g: [4, 11, 12, 0, 2] },
      { sky: ['#a8dba8', '#d8f3dc'], gr: '#4f8a4a', s: [10, 7, 6, 13, 16], g: [3, 9, 2, 11, 3] }
    ];
    const STAGES = [['🔎', 'Buscar'], ['🧠', 'De memoria'], ['🏔️', 'Mundos nuevos']];
    let path = null;
    const at = () => path ? path.at : 0;
    const KSAY = ['¡Cambió el color!', '¡Cambió el tamaño!', '¡Aquí falta algo!', '¡Está girado!', '¡Cambió cuántos hay!', '¡Es otra cosa!'];
    const st = { idx: Math.min(api.mark(), PER - 1), rand: false, objs: [], diffs: [], theme: THEMES[0], found: 0, miss: 0, hint: null, hinted: false, done: false, fx: [], kinds: new Set(), num: 1, wins: 0, phase: 'find' };

    function gen(idx, seed) {
      const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], th = at() === 2 ? NEW[idx % 3] : st.rand ? pick(THEMES) : THEMES[idx % 5], mem = at() === 1;
      const nd = mem ? [3, 4, 5][L] : st.rand ? RANGE[0] + Math.floor(r() * (RANGE[1] - RANGE[0] + 1)) : RANGE[0] + Math.floor(idx * (RANGE[1] - RANGE[0] + 1) / PER);
      const cells = [...Array(36)].map((_, i) => i); for (let i = 35; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
      const mk = (t, o) => { const n = T[t].n; return Object.assign(o, { t, n: n ? n[0] + Math.floor(r() * (n[1] - n[0] + 1)) : 0, flip: T[t].flip ? r() < .5 : false }); };
      const kinds = L === 0 ? [0, 2, 5, 1] : [0, 2, 5, 1, 3, 4], off = Math.floor(r() * 6);
      st.objs = cells.slice(0, mem ? [12, 14, 18][L] : Math.min(36, Math.max(20, nd + 10))).map((c, i) => {
        const row = Math.floor(c / 6), zone = row < 3 ? th.s : th.g, ci = Math.floor(r() * 8);
        const o = mk(pick(zone), { x: (c % 6) * 80 + 40 + (r() - .5) * 12, y: row * 90 + 45 + (r() - .5) * 14, col: PAL[ci], c2: PAL[(ci + 1 + Math.floor(r() * 6)) % 8], k: .92 + r() * .2, rot: 0 });
        if (i >= nd) return o;
        let kind = kinds[(i + off) % kinds.length], b = Object.assign({}, o); if (kind === 4 && !T[o.t].n) kind = 0;
        if (kind === 0) b.col = PAL[(ci + 3 + Math.floor(r() * 3)) % 8];
        else if (kind === 1) b.k = o.k * .58;
        else if (kind === 2) b = null;
        else if (kind === 3) { if (T[o.t].flip) b.flip = !o.flip; else b.rot = r() < .5 ? .7 : -.7; }
        else if (kind === 4) { const n = T[o.t].n; b.n = o.n >= n[1] ? o.n - 1 : o.n + 1; }
        else { const others = zone.filter(t => t !== o.t); mk(pick(others), b); }
        o.alt = b; o.kind = kind; o.diff = true; return o;
      });
      Object.assign(st, { theme: th, diffs: st.objs.filter(o => o.diff), found: 0, miss: 0, bad: 0, hint: null, hinted: false, done: false, fx: [] });
      publish();
    }
    const publish = () => { api.stage.dataset.d = st.diffs.filter(o => !o.ok).map(o => Math.round(o.x + 10) + ',' + Math.round(o.y + 50)).join(' '); };   // para las pruebas automáticas
    function load(rand) {
      st.rand = !!rand; st.num = st.idx + 1 + L * PER; gen(st.idx, rand ? Math.floor(Math.random() * 1e9) : 1000 + (L * PER + st.idx) * 7919);
      next.hidden = true; done.hidden = true; onward.hidden = true; hintB.hidden = false; dice.hidden = !!at();
      st.phase = at() === 1 ? 'look' : 'find'; seen.hidden = at() !== 1; label(); api.stage.dataset.p = st.phase;
      if (at() === 1) return api.say('Mira bien esta imagen. Cuando la tengas, toca: ya la vi.');
      api.say('Hay ' + st.diffs.length + ' diferencias. ' + 'Toca cada cosa que cambió.');
    }
    function finish() {
      st.done = true; hintB.hidden = true; api.sfx('good');
      for (let i = 0; i < 70; i++) st.fx.push({ x: Math.random() * 1000, y: -20 - Math.random() * 200, vy: 180 + Math.random() * 220, col: PAL[i % 7], r: 6 + Math.random() * 6, life: 3 });
      if (!st.rand && !at()) api.best(st.idx + 1);
      seen.hidden = true; st.phase = 'find'; st.wins++;
      const through = at() ? st.wins >= 3 : api.mark() >= 3;
      if (through && (at() || !path.isDone(0))) path.done();
      api.say('¡Las encontraste todas! ¿Vamos con otra imagen?');
      api.after(900, () => {
        const end = () => { next.hidden = false; done.hidden = false; onward.hidden = !(through && path.more); }, n = st.diffs.length, hinted = st.hinted, all = st.kinds.size >= (L ? 6 : 4);
        if (at() === 1) return api.discover('memoria', '🧠', 'Guardar en la memoria', 'Para recordar una imagen ayuda mirarla por partes y decir en voz baja lo que hay.', end);
        if (at() === 2) return api.discover('mundos', '🏔️', 'En cualquier lugar', 'Comparar por partes sirve igual en la nieve, en el desierto o en el bosque.', end);
        api.discover('todas', '🔎', 'Ojo de explorador', 'Comparar es mirar lo mismo en los dos lados, pedacito por pedacito.', () => {
          const a = () => all ? api.discover('tipos', '🎨', 'Muchas formas de cambiar', 'Las cosas pueden cambiar de color, de tamaño o de cantidad. También pueden girar o desaparecer.', b) : b();
          const b = () => hinted ? api.discover('zonas', '🧭', 'Mirar por zonas', 'Cuando algo no aparece, sirve elegir una zona pequeña y compararla con calma.', c) : c();
          const c = () => n >= 10 ? api.discover('diez', '🔟', '¡Diez diferencias!', 'Encontraste diez o más diferencias en una sola imagen. ¡Qué buena atención!', d) : d();
          const d = () => n >= 20 ? api.discover('veinte', '🦅', 'Ojo de águila', 'Veinte diferencias en una imagen. Mirar con método funciona.', end) : end();
          a();
        });
      });
    }
    function tap(x, y) {
      if (st.done || y < 50 || (at() === 1 && (st.phase === 'look' || x < 500))) return;
      const px = x < 500 ? x - 10 : x - 510, py = y - 50; let best = null, bd = 56;
      for (const o of st.diffs) { const d = Math.hypot(o.x - px, o.y - py); if (!o.ok && d < bd) { bd = d; best = o; } }
      if (!best) {
        api.sfx('tap'); st.fx.push({ q: 1, x, y, life: .5 }); st.bad = (st.bad || 0) + 1; publish();
        if (st.bad >= 3) { api.sfx('crash'); st.bad = 0; st.found = 0; st.diffs.forEach(o => { o.ok = false; }); st.hint = null; publish(); api.say('Tres toques donde todo estaba igual. Perdiste esta ronda. Empieza de nuevo, mirando con calma.'); }
        else api.say(st.bad === 1 ? 'Ahí está igual. Te quedan dos intentos.' : 'Ahí también está igual. Te queda un intento.');
        return;
      }
      best.ok = true; st.found++; st.miss = 0; st.hint = null; st.kinds.add(best.kind); api.sfx('star'); publish();
      if (st.found === st.diffs.length) finish(); else api.tip('k' + best.kind, KSAY[best.kind]) || api.say(KSAY[best.kind], true);   // cada tipo de cambio se nombra en voz alta solo la primera vez
    }
    function hint() {
      const left = st.diffs.filter(o => !o.ok); if (!left.length) return; const o = left[Math.floor(Math.random() * left.length)];
      st.hint = { x: Math.max(70, Math.min(410, o.x + (Math.random() - .5) * 70)), y: Math.max(70, Math.min(470, o.y + (Math.random() - .5) * 70)), t: 3.5 }; st.hinted = true; api.sfx('pop');
      api.say('Mira por esta zona, con calma.');
    }

    function panel(ctx, ox, alt, t) {
      const th = st.theme; ctx.save(); ctx.translate(ox, 50); A.rr(ctx, 0, 0, 480, 540, 18); ctx.save(); ctx.clip();
      const g = ctx.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, 480, 540); ctx.fillStyle = th.gr; ctx.fillRect(0, 272, 480, 268);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 272); ctx.lineTo(480, 272); ctx.stroke();
      for (const o of st.objs) {
        const b = alt && o.diff ? o.alt : o; if (!b) continue;
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(b.rot); ctx.scale(b.k * (b.flip ? -1 : 1), b.k); ctx.strokeStyle = INK; ctx.lineWidth = 3 / b.k; T[b.t].d(ctx, b); ctx.restore();
      }
      if (st.hint) { ctx.fillStyle = 'rgba(255,214,10,' + (.28 + .12 * Math.sin(t * 6)) + ')'; ctx.beginPath(); ctx.arc(st.hint.x, st.hint.y, 105, 0, 7); ctx.fill(); }
      ctx.restore();
      for (const o of st.diffs) if (o.ok) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(o.x, o.y, 38, 0, 7); ctx.stroke(); ctx.strokeStyle = '#e63946'; ctx.lineWidth = 5; ctx.stroke(); }
      ctx.strokeStyle = INK; ctx.lineWidth = 5; A.rr(ctx, 0, 0, 480, 540, 18); ctx.stroke(); ctx.restore();
    }

    const label = () => { seen.lastChild.textContent = st.phase === 'look' ? 'Ya la vi' : 'Mirar otra vez'; };
    const seen = api.button('👀', 'Ya la vi', () => { st.phase = st.phase === 'look' ? 'find' : 'look'; api.stage.dataset.p = st.phase; api.sfx('whoosh'); label(); if (st.phase === 'find') api.say('¿Qué cambió? Tócalo.'); }, 'go');
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    const prev = api.button('◀', 'Antes', () => { api.sfx('tap'); st.idx = (st.idx + PER - 1) % PER; load(); });
    const fwd = api.button('▶', 'Otra', () => { api.sfx('tap'); st.idx = (st.idx + 1) % PER; load(); });
    const hintB = api.button('🔍', 'Pista', hint);
    const dice = api.button('🎲', 'Sorpresa', () => { api.sfx('pop'); load(true); });
    const next = api.button('▶', 'Siguiente', () => { api.sfx('tap'); if (!st.rand) st.idx = (st.idx + 1) % PER; load(st.rand); }, 'go');
    const done = api.button('🏠', 'Terminar', () => api.home());
    path = api.path(STAGES, () => { st.idx = at() ? 0 : Math.min(api.mark(), PER - 1); st.wins = 0; st.kinds = new Set(); load(); });
    api.controls.append(path.button, prev, fwd, dice, seen, hintB, next, onward, done);

    const scene = api.scene({
      label: 'Dos imágenes casi iguales, una al lado de la otra. Toca en cualquiera de las dos cada cosa que cambió',
      down: tap,
      draw(ctx, t, dt) {
        ctx.fillStyle = '#fffbe6'; ctx.fillRect(0, 0, 1000, 600);
        if (st.hint && (st.hint.t -= dt) <= 0) st.hint = null;
        panel(ctx, 10, false, t); panel(ctx, 510, true, t);
        if (at() === 1 && !st.done) { const cx = st.phase === 'look' ? 510 : 10; ctx.fillStyle = '#6b5bd6'; A.rr(ctx, cx, 50, 480, 540, 18); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '800 120px system-ui, sans-serif'; ctx.fillText('?', cx + 240, 360); }
        const n = st.diffs.length, w = Math.min(26, 620 / n); ctx.strokeStyle = INK; ctx.lineWidth = 3;
        for (let i = 0; i < n; i++) { ctx.fillStyle = i < st.found ? '#2fbf71' : '#fff'; ctx.beginPath(); ctx.arc(500 - (n - 1) * w / 2 + i * w, 25, Math.min(10, w / 2 - 2), 0, 7); ctx.fill(); ctx.stroke(); }
        ctx.font = '800 26px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.fillText(st.rand ? '🎲' : '🖼 ' + st.num, 16, 34);
        ctx.textAlign = 'right'; ctx.font = '22px system-ui, sans-serif'; for (let i = 0; i < 3; i++) { ctx.globalAlpha = i < (st.bad || 0) ? 1 : .22; ctx.fillText('❌', 984 - i * 30, 33); } ctx.globalAlpha = 1;
        for (const p of st.fx) {
          p.life -= dt;
          if (p.q) { ctx.strokeStyle = 'rgba(22,38,74,' + Math.max(0, p.life * 2) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 14 + (0.5 - p.life) * 50, 0, 7); ctx.stroke(); }
          else { p.y += p.vy * dt; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
        }
        st.fx = st.fx.filter(p => p.life > 0);
      }
    });
    st.idx = at() ? 0 : st.idx; load();
    return { destroy() { scene.destroy(); } };
  }
});
