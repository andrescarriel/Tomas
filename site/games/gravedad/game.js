/* El mundo de la gravedad — ¿Por qué caen las cosas?
   4 etapas: 0 caer (pesado, liviano, pluma; Tierra o Luna) · 1 saltar en otros mundos · 2 apagar la gravedad (imaginario) · 3 órbita (cañón de Newton).
   Camino de etapas: la gravedad (las 4 de siempre, según el nivel) · mareas (la Luna jala el agua) · satélite (cada altura, su velocidad).
   Modelos simplificados y sin escala. Ver docs/scientific-sources.md */
WE.register('gravedad', {
  mount(api) {
    const A = api.art, INK = '#16264a';
    const STAGES = [['🍎', 'La gravedad'], ['🌊', 'Mareas'], ['🛰️', 'Satélite']], path = api.path(STAGES, () => api.setLevel(api.level));
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go'); onward.hidden = true;
    function pass() { if (path.at || !path.isDone(0)) path.done(); onward.hidden = !path.more; }
    const done = {}; const disc = (id, ...rest) => { if (!done[id]) { done[id] = true; api.discover(id, ...rest); if (!path.at) pass(); } };
    function stars(ctx, n) { ctx.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const x = (i * 197.3) % 1000, y = (i * 113.7) % 600; ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * 0.7, 0, 7); ctx.fill(); } }
    function note(ctx, txt, x, y) { ctx.fillStyle = 'rgba(255,255,255,.9)'; const w = 30 + txt.length * 11; A.rr(ctx, x - w / 2, y - 18, w, 36, 14); ctx.fill(); A.text(ctx, txt, x, y + 1, 20); }

    /* ================= ETAPA 0 · Caer ================= */
    function caer() {
      const G = 500, Y0 = 130, XS = [360, 640];
      const KIND = [
        { icon: '🎳', label: 'Pesada', r: 34, win: 'Llegó primero la bola pesada.' },
        { icon: '⚽', label: 'Pelota', r: 28, win: 'Llegó primero la pelota liviana.' },
        { icon: '🪶', label: 'Pluma', r: 22, win: 'Llegó primero la pluma.', feather: true }
      ];
      const st = { k: [0, 1], moon: false, phase: 'ready', y: [0, 0], v: [0, 0], land: [0, 0], t: 0, guess: null };
      const rest = i => G - KIND[st.k[i]].r;
      function reset() { st.phase = 'ready'; st.y = [Y0, Y0]; st.v = [0, 0]; st.land = [0, 0]; st.t = 0; }
      const pick = i => api.choice(i ? 'Derecha' : 'Izquierda', KIND, st.k[i], j => { st.k[i] = j; reset(); });
      const moonB = api.toggle('🌙', 'Luna', on => { st.moon = on; reset(); api.say(on ? 'Estamos en la Luna. Aquí no hay aire. ¿Qué caerá primero?' : 'De vuelta en la Tierra.', true); });
      const go = api.button('▶', '¡Soltar!', () => {
        if (st.phase === 'fall') return;
        if (st.phase === 'done') reset();
        api.ask('¿Cuál llega primero al suelo?', [{ icon: KIND[st.k[0]].icon, label: 'Izquierda', value: 0 }, { icon: '🤝', label: 'Juntas', value: 2 }, { icon: KIND[st.k[1]].icon, label: 'Derecha', value: 1 }])
          .then(v => { st.guess = v; st.phase = 'fall'; st.t = 0; api.sfx('go'); });
      }, 'go');
      const pickers = [pick(0), pick(1)];
      api.controls.append(pickers[0].el, pickers[1].el, moonB, go);
      function result() {
        st.phase = 'done';
        const d = st.land[0] - st.land[1], r = Math.abs(d) < 0.09 ? 2 : (d < 0 ? 0 : 1), a = KIND[st.k[0]], b = KIND[st.k[1]];
        api.sfx(r === st.guess ? 'good' : 'pop');
        api.say((r === st.guess ? '¡Como pensaste! ' : '¡Sorpresa! ') + (r === 2 ? 'Llegaron al mismo tiempo.' : KIND[st.k[r]].win));
        api.after(1100, () => {
          disc('cae', '🍎', 'Todo cae hacia abajo', 'La Tierra atrae todas las cosas hacia ella. Esa fuerza invisible se llama gravedad.', () => api.say('Cambia los objetos y prueba otra vez. ¿Y con la pluma?'));
          if (!st.moon && !a.feather && !b.feather && st.k[0] !== st.k[1]) disc('igual', '🤝', 'Pesado y liviano caen juntos', 'La bola pesada y la pelota liviana llegan al mismo tiempo. ¡Casi todo el mundo cree que no!');
          if (!st.moon && a.feather !== b.feather) disc('aire', '🪶', 'El aire frena la pluma', 'La pluma no cae lento por ser liviana. Cae lento porque el aire la sostiene un poquito.', () => api.say('¿Y si no hubiera aire? Toca Luna y prueba.'));
          if (st.moon && a.feather !== b.feather) disc('luna', '🌙', 'En la Luna caen juntas', 'Sin aire, la pluma cae igual que una bola. Un astronauta lo probó de verdad en la Luna con un martillo y una pluma.');
        });
      }
      function obj(ctx, k, x, y, t, falling) {
        const K = KIND[k];
        if (K.feather) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(falling && !st.moon ? Math.sin(t * 3) * 0.6 : 0.3);
          ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 13, 34, 0, 0, 7); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 46); for (let i = -24; i <= 20; i += 11) { ctx.moveTo(0, i + 8); ctx.lineTo(-11, i); ctx.moveTo(0, i + 8); ctx.lineTo(11, i); } ctx.stroke(); ctx.restore(); return;
        }
        ctx.fillStyle = k === 0 ? '#2b2f4a' : '#ff6b3d'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, K.r, 0, 7); ctx.fill(); ctx.stroke();
        if (k === 0) { ctx.fillStyle = '#0d1020'; for (const [a, b] of [[-8, -12], [6, -14], [0, -2]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 4, 0, 7); ctx.fill(); } }
        else { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, K.r - 9, 0.4, 2.4); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, K.r - 9, 3.6, 5.6); ctx.stroke(); }
      }
      reset(); api.say('Elige dos objetos y suéltalos desde lo alto.');
      return api.scene({
        label: 'Dos objetos listos para caer desde lo alto',
        down(x, y) { if (st.phase !== 'fall' && y < 260) { const i = x < 500 ? 0 : 1; st.k[i] = (st.k[i] + 1) % 3; api.sfx('tap'); reset(); pickers[i].set(st.k[i]); } },
        draw(ctx, t, dt) {
          if (st.phase === 'fall') {
            st.t += dt; const g = st.moon ? 110 : 560;
            for (const i of [0, 1]) {
              if (st.land[i]) continue;
              const K = KIND[st.k[i]];
              st.v[i] += (K.feather && !st.moon ? g * (1 - st.v[i] / 85) : g) * dt; st.y[i] += st.v[i] * dt;
              if (st.y[i] >= rest(i)) { st.y[i] = rest(i); st.land[i] = st.t; api.sfx(K.feather ? 'tap' : 'pop'); }
            }
            if (st.land[0] && st.land[1]) result();
          }
          if (st.moon) { ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, 1000, 600); stars(ctx, 60); ctx.fillStyle = '#4aa3ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(860, 110, 44, 0, 7); ctx.fill(); ctx.fillStyle = '#69c24c'; ctx.beginPath(); ctx.arc(848, 100, 16, 0, 7); ctx.arc(876, 124, 11, 0, 7); ctx.fill(); }
          else { const g = ctx.createLinearGradient(0, 0, 0, 500); g.addColorStop(0, '#8fd3ff'); g.addColorStop(1, '#e6f7ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600); A.cloud(ctx, 150, 90, 0.8, '#fff'); A.hills(ctx, 1000, G, '#b9e4a0'); }
          ctx.fillStyle = st.moon ? '#b9bcc4' : '#69c24c'; ctx.fillRect(0, G, 1000, 100); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, G); ctx.lineTo(1000, G); ctx.stroke();
          if (st.moon) { ctx.fillStyle = '#9a9da6'; for (const [x, w] of [[140, 60], [520, 90], [820, 50]]) { ctx.beginPath(); ctx.ellipse(x, G + 40, w, 14, 0, 0, 7); ctx.fill(); } }
          /* torre con dos brazos */
          ctx.fillStyle = '#e9a04b'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.fillRect(480, 150, 40, 350); ctx.strokeRect(480, 150, 40, 350);
          ctx.fillRect(300, 172, 400, 22); ctx.strokeRect(300, 172, 400, 22);
          for (const i of [0, 1]) {
            const K = KIND[st.k[i]], y = st.phase === 'ready' ? 172 - K.r : st.y[i] + (172 - K.r - Y0);
            obj(ctx, st.k[i], XS[i], Math.min(y, rest(i)), t, st.phase === 'fall' && !st.land[i]);
            if (st.phase === 'ready') { const b = 4 * Math.sin(t * 3); ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(XS[i] + (i ? 70 : -70), 120 + b, 17, 0, 7); ctx.fill(); ctx.stroke(); A.text(ctx, '↻', XS[i] + (i ? 70 : -70), 121 + b, 24); }
          }
        }
      });
    }

    /* ================= ETAPA 1 · Saltar en otros mundos ================= */
    function saltar() {
      const G = 500, UNIT = 58;
      const W = [
        { icon: '🌍', label: 'Tierra', g: 1, sky: '#8fd3ff', ground: '#69c24c', size: 20, say: 'Así salta en la Tierra.' },
        { icon: '🌙', label: 'Luna', g: 0.165, sky: '#0b1026', ground: '#b9bcc4', size: 9, say: '¡En la Luna saltó seis veces más alto!' },
        { icon: '🔴', label: 'Marte', g: 0.38, sky: '#e8b98a', ground: '#b5532f', size: 13, say: 'En Marte saltó más del doble que en la Tierra.' },
        { icon: '🟠', label: 'Júpiter', g: 2.5, sky: '#d9a066', ground: '#c98b4f', size: 46, say: 'En Júpiter casi no despega. ¡Ahí todo pesa muchísimo!' }
      ];
      const st = { w: 0, y: 0, v: 0, air: false, best: [0, 0, 0, 0], guess: null, squat: 0 };
      const world = api.choice('Mundo', W, 0, i => { if (!st.air) st.w = i; else world.set(st.w); });
      api.controls.append(world.el, api.button('🦘', '¡Saltar!', () => { if (st.air) return; st.air = true; st.v = Math.sqrt(2 * 750 * UNIT); st.y = 0; api.sfx('go'); }, 'go'));
      api.ask('¿Dónde saltará más alto nuestro explorador?', [{ icon: '🌍', label: 'En la Tierra', value: 0 }, { icon: '🌙', label: 'En la Luna', value: 1 }])
        .then(v => { st.guess = v; api.say('¡Vamos a probar! Elige un mundo y toca Saltar.'); });
      function landed() {
        const w = W[st.w]; api.sfx('pop'); api.say(w.say);
        api.after(900, () => {
          if (st.best[0] && st.best[1]) disc('saltoluna', '🌙', 'En la Luna pesas menos', (st.guess === 0 ? '¡Sorpresa! ' : '') + 'La Luna es más pequeña que la Tierra y atrae con menos fuerza. Por eso allá saltas altísimo.');
          if (st.w === 3) disc('gigante', '🟠', 'Planeta gigante, mucha gravedad', 'Júpiter tiene muchísima más materia que la Tierra y atrae más fuerte. En realidad no tiene suelo: lo imaginamos para probar.');
        });
      }
      return api.scene({
        label: 'Un explorador que salta en distintos mundos, con una regla de alturas',
        draw(ctx, t, dt) {
          const w = W[st.w];
          if (st.air) { st.v -= 750 * w.g * dt; st.y += st.v * dt; st.best[st.w] = Math.max(st.best[st.w], st.y); if (st.y <= 0) { st.y = 0; st.air = false; st.squat = 0.25; landed(); } }
          st.squat = Math.max(0, st.squat - dt);
          ctx.fillStyle = w.sky; ctx.fillRect(0, 0, 1000, 600);
          if (st.w === 1) stars(ctx, 70);
          if (st.w === 3) { ctx.fillStyle = 'rgba(255,255,255,.25)'; for (let y = 60; y < G; y += 90) ctx.fillRect(0, y + 10 * Math.sin(t + y), 1000, 30); }
          if (st.w === 0) { A.cloud(ctx, 760, 90, 0.8, '#fff'); A.hills(ctx, 1000, G, '#b9e4a0'); }
          ctx.fillStyle = w.ground; ctx.fillRect(0, G, 1000, 100); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, G); ctx.lineTo(1000, G); ctx.stroke();
          if (st.w === 3) note(ctx, 'Imaginario: Júpiter no tiene suelo', 500, 560);
          /* regla: 1 = un salto en la Tierra */
          ctx.fillStyle = '#fffbe6'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.fillRect(150, G - UNIT * 6.6, 56, UNIT * 6.6); ctx.strokeRect(150, G - UNIT * 6.6, 56, UNIT * 6.6);
          for (let n = 1; n <= 6; n++) { const y = G - n * UNIT; ctx.beginPath(); ctx.moveTo(150, y); ctx.lineTo(176, y); ctx.stroke(); A.text(ctx, String(n), 190, y, 22); }
          /* marcas de los saltos ya hechos */
          W.forEach((q, i) => { if (!st.best[i]) return; const y = G - st.best[i]; ctx.setLineDash([10, 8]); ctx.strokeStyle = st.w === 1 ? '#fff' : INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(210, y); ctx.lineTo(820, y); ctx.stroke(); ctx.setLineDash([]); note(ctx, q.label, 880, y); });
          /* tamaño del mundo */
          ctx.fillStyle = w.ground; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(70, 80, w.size, 0, 7); ctx.fill(); ctx.stroke();
          /* explorador */
          const x = 500, y = G - st.y, sq = st.squat * 40; ctx.save(); ctx.translate(x, y); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
          ctx.fillStyle = '#ff6b3d'; ctx.fillRect(-20, -22 + sq * 0.3, 14, 22 - sq * 0.3); ctx.strokeRect(-20, -22 + sq * 0.3, 14, 22 - sq * 0.3); ctx.fillRect(6, -22 + sq * 0.3, 14, 22 - sq * 0.3); ctx.strokeRect(6, -22 + sq * 0.3, 14, 22 - sq * 0.3);
          A.rr(ctx, -26, -68 + sq, 52, 50, 14); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -90 + sq, 28, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#16264a'; A.rr(ctx, -18, -102 + sq, 36, 22, 9); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-7, -92 + sq, 3, 0, 7); ctx.arc(7, -92 + sq, 3, 0, 7); ctx.fill(); ctx.restore();
        }
      });
    }

    /* ================= ETAPA 2 · ¿Y si no hubiera gravedad? (imaginario) ================= */
    function flotar() {
      const L = 50, R = 950, T = 70, F = 510, COL = ['#e63946', '#ffc93c', '#3aa0e8', '#2fbf71', '#ff8fa3'];
      const st = { on: true, os: [], held: null, hx: 0, hy: 0, hvx: 0, hvy: 0, offT: 0, wasOff: false };
      for (let i = 0; i < 5; i++) st.os.push({ x: 180 + i * 160, y: F - 30, vx: 0, vy: 0, r: 30, k: i, rot: 0 });
      const gb = api.toggle('🌍', 'Gravedad', on => {
        st.on = on; st.offT = 0;
        if (!on) { st.wasOff = true; st.os.forEach(o => { o.vy -= 40 + Math.random() * 40; o.vx += (Math.random() - 0.5) * 60; }); api.say('¡Gravedad apagada! Empuja las cosas con el dedo.'); }
        else { api.say('La gravedad vuelve a jalar todo hacia el suelo.'); if (st.wasOff && st.os.some(o => o.y < F - 120)) disc('vuelve', '⬇️', 'La gravedad nunca descansa', 'Jala todo hacia el suelo todo el tiempo, aunque no lo esté tocando. Por eso lo que lanzas siempre regresa.'); }
      });
      gb.setAttribute('aria-pressed', 'true');
      api.controls.append(gb);
      api.say('Lanza las cosas con el dedo. Después apaga la gravedad y mira qué cambia.');
      return api.scene({
        label: 'Cabina con objetos que se pueden lanzar, con la gravedad encendida o apagada',
        down(x, y) { const o = st.os.find(o => Math.hypot(o.x - x, o.y - y) < o.r + 34); if (o) { st.held = o; st.hx = x; st.hy = y; st.hvx = st.hvy = 0; st.sx = x; st.sy = y; api.sfx('tap'); } },
        move(x, y) { if (st.held) { st.hvx = st.hvx * 0.6 + (x - st.hx) * 24; st.hvy = st.hvy * 0.6 + (y - st.hy) * 24; st.hx = x; st.hy = y; st.held.x = Math.max(L + 30, Math.min(R - 30, x)); st.held.y = Math.max(T + 30, Math.min(F - 30, y)); } },
        up(x, y) {
          const o = st.held; if (!o) return; st.held = null;
          if (Math.hypot(x - st.sx, y - st.sy) < 14) { o.vx = (Math.random() - 0.5) * 300; o.vy = -420; } // toque simple = empujón hacia arriba
          else { const m = Math.hypot(st.hvx, st.hvy), k = m > 900 ? 900 / m : 1; o.vx = st.hvx * k; o.vy = st.hvy * k; }
          api.sfx('go');
        },
        draw(ctx, t, dt) {
          if (!st.on) { st.offT += dt; if (st.offT > 1.6) disc('flota', '🎈', 'Sin gravedad, nada cae', 'Las cosas flotan y ya no hay arriba ni abajo. Esto es imaginación: la gravedad de verdad no se puede apagar.'); }
          for (const o of st.os) {
            if (o === st.held) continue;
            if (st.on) o.vy += 1100 * dt;
            o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vx * dt / 30;
            const sp = Math.hypot(o.vx, o.vy), e = st.on ? 0.45 : 0.9; let hit = false;
            if (o.x < L + o.r) { o.x = L + o.r; o.vx = Math.abs(o.vx) * e; hit = true; } if (o.x > R - o.r) { o.x = R - o.r; o.vx = -Math.abs(o.vx) * e; hit = true; }
            if (o.y < T + o.r) { o.y = T + o.r; o.vy = Math.abs(o.vy) * e; hit = true; }
            if (o.y > F - o.r) { o.y = F - o.r; o.vy = -Math.abs(o.vy) * e; if (st.on) { o.vx *= 0.9; if (Math.abs(o.vy) < 60) o.vy = 0; } hit = sp > 120; }
            if (hit && sp > 160) { api.sfx('tap'); if (!st.on) disc('derecho', '➡️', 'Sigue y sigue derecho', 'Sin gravedad ni nada que lo frene, lo que empujas sigue derecho hasta chocar con algo.'); }
          }
          ctx.fillStyle = '#dfe9f5'; ctx.fillRect(0, 0, 1000, 600); ctx.fillStyle = '#b8c7dc'; ctx.fillRect(0, F, 1000, 90);
          ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(L - 6, T - 6, R - L + 12, F - T + 12);
          ctx.fillStyle = '#0b1026'; ctx.beginPath(); ctx.arc(500, 210, 90, 0, 7); ctx.fill(); ctx.stroke(); ctx.save(); ctx.beginPath(); ctx.arc(500, 210, 86, 0, 7); ctx.clip(); stars(ctx, 90); ctx.restore();
          note(ctx, st.on ? 'Gravedad encendida' : 'Gravedad apagada (imaginario)', 500, 40);
          for (const o of st.os) {
            if (o.k === 4) { A.truck(ctx, o.x, o.y + 26, 0.55, '#e63946', o.rot, st.on ? 0 : o.rot * 0.3); continue; }
            ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.fillStyle = COL[o.k]; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
            if (o.k === 1) { ctx.fillRect(-26, -26, 52, 52); ctx.strokeRect(-26, -26, 52, 52); }
            else if (o.k === 3) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 14 : 32; ctx.lineTo(q * Math.cos(a), q * Math.sin(a)); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
            else { ctx.beginPath(); ctx.arc(0, 0, o.r, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, o.r - 10, 0.5, 2); ctx.stroke(); }
            ctx.restore();
          }
        }
      });
    }

    /* ================= ETAPA 3 · Órbita (el cañón en la montaña) ================= */
    function orbita() {
      const CX = 500, CY = 330, PR = 110, R0 = 142, VC = 200, GM = R0 * VC * VC;
      const SP = [{ icon: '🙂', label: 'Suave', f: 0.55 }, { icon: '💪', label: 'Medio', f: 0.8 }, { icon: '🚀', label: 'Fuerte', f: 1 }, { icon: '☄️', label: 'Fortísimo', f: 1.5 }];
      const st = { s: 0, b: null, marks: [], landed: new Set(), guess: null };
      const sp = api.choice('Fuerza', SP, 0, i => { st.s = i; });
      api.controls.append(sp.el, api.button('💥', '¡Lanzar!', () => { st.b = { x: CX, y: CY - R0, vx: VC * SP[st.s].f, vy: 0, trail: [], ang: 0, pa: -Math.PI / 2, s: st.s, state: 'fly' }; api.sfx('go'); }, 'go'));
      api.ask('Si lanzo la bola cada vez más fuerte, ¿qué pasará?', [{ icon: '⬇️', label: 'Siempre cae', value: 0 }, { icon: '🔄', label: 'Da la vuelta', value: 1 }])
        .then(v => { st.guess = v; api.say('¡Prueba! Elige la fuerza y toca Lanzar.'); });
      return api.scene({
        label: 'Un planeta pequeño con un cañón en la cima de una montaña',
        draw(ctx, t, dt) {
          const b = st.b;
          if (b && (b.state === 'fly' || b.state === 'orbit')) {
            for (let i = 0; i < 8; i++) {
              const h = dt / 8, dx = b.x - CX, dy = b.y - CY, r = Math.hypot(dx, dy), a = -GM / (r * r * r);
              b.vx += a * dx * h; b.vy += a * dy * h; b.x += b.vx * h; b.y += b.vy * h;
              const an = Math.atan2(b.y - CY, b.x - CX); let d = an - b.pa; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; b.ang += d; b.pa = an;
              if (Math.hypot(b.x - CX, b.y - CY) <= PR + 6) {
                b.state = 'land'; st.marks.push([b.x, b.y]); st.landed.add(b.s); api.sfx('pop');
                api.say(b.s === 0 ? 'Cayó cerca de la montaña.' : 'Cayó mucho más lejos. ¿Y con más fuerza?');
                if (st.landed.size >= 2) api.after(700, () => disc('lejos', '💪', 'Más fuerza, más lejos', 'La gravedad siempre curva el camino de la bola hacia el planeta. Con más fuerza, cae más lejos.'));
                break;
              }
              if (b.state === 'fly' && Math.abs(b.ang) > 6.2) { b.state = 'orbit'; api.sfx('star'); api.say((st.guess === 1 ? '¡Como pensaste! ' : '¡Sorpresa! ') + '¡Dio la vuelta entera!'); api.after(800, () => disc('orbita', '🔄', '¡Está en órbita!', 'Va tan rápido que cae y cae alrededor del planeta sin tocar nunca el suelo. Así viajan la Luna y los satélites.')); }
              if (Math.hypot(b.x - CX, b.y - CY) > 900) { b.state = 'gone'; api.say('¡Se fue al espacio y no vuelve!'); disc('escapa', '☄️', 'Demasiado rápido', 'Si va rapidísimo, la gravedad ya no alcanza a traerla de vuelta. Así salen las naves hacia otros planetas.'); break; }
            }
            b.trail.push([b.x, b.y]); if (b.trail.length > 400) b.trail.shift();
          }
          ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, 1000, 600); stars(ctx, 110);
          /* planeta, montaña y cañón */
          ctx.fillStyle = '#3aa0e8'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(CX, CY, PR, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#69c24c'; for (const [dx, dy, r] of [[-40, -20, 38], [46, 40, 28], [30, -60, 18]]) { ctx.beginPath(); ctx.arc(CX + dx, CY + dy, r, 0, 7); ctx.fill(); }
          ctx.fillStyle = '#9a8f86'; ctx.beginPath(); ctx.moveTo(CX - 30, CY - PR + 6); ctx.lineTo(CX, CY - R0 + 8); ctx.lineTo(CX + 30, CY - PR + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; A.rr(ctx, CX - 14, CY - R0 - 10, 36, 16, 6); ctx.fill(); ctx.stroke();
          for (const m of st.marks) { ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(m[0], m[1], 7, 0, 7); ctx.fill(); }
          if (b) {
            ctx.strokeStyle = 'rgba(255,201,60,.8)'; ctx.lineWidth = 4; ctx.setLineDash([4, 8]); ctx.beginPath(); b.trail.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); ctx.setLineDash([]);
            if (b.state !== 'gone') { ctx.fillStyle = '#ff6b3d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, 7); ctx.fill(); ctx.stroke(); }
          }
          note(ctx, 'Dibujo sin escala', 880, 40);
        }
      });
    }

    /* ================= ETAPA · Mareas ================= */
    function mareas() {
      const CX = 500, CY = 300, ER = 105, MR = 235;
      const GOALS = [
        { want: 1, say: 'El barco está en la arena. Arrastra la Luna para que el agua suba y flote.' },
        { want: -1, say: '¡Flota! Ahora haz bajar el agua para descubrir el cofre.' },
        { want: 1, left: true, say: 'Haz subir el agua otra vez, pero con la Luna del otro lado, lejos del barco.' }
      ];
      const st = { a: -Math.PI / 2, shown: -1, i: 0, held: false, ok: 0, over: false };
      /* el agua junto al barco (a la derecha del planeta): 1 alta, -1 baja; sube hacia la Luna y también del lado contrario */
      const level = () => Math.cos(2 * st.a);
      const again = api.button('🔁', 'Otra vez', () => { st.i = 0; st.over = false; st.ok = 0; again.hidden = true; onward.hidden = true; api.say(GOALS[0].say); }, 'go'); again.hidden = true;
      api.controls.append(again);
      api.say(GOALS[0].say);
      function solve() {
        api.sfx('star'); const i = st.i++; st.ok = 0;
        if (i === 0) disc('mareas', '🌊', 'La Luna mueve el mar', 'La Luna atrae el agua de la Tierra. Por eso el mar sube y baja: son las mareas.');
        if (i === 2) disc('dosmareas', '🌗', 'Sube en los dos lados', 'El agua se levanta del lado de la Luna y también del lado contrario. Por eso casi todas las playas tienen dos mareas altas al día.');
        if (st.i === GOALS.length) { st.over = true; st.held = false; again.hidden = false; pass(); api.say('¡Manejaste las mareas con la Luna!'); }
        else api.say(GOALS[st.i].say);
      }
      const move = (x, y) => { if (st.held) st.a = Math.atan2(y - CY, x - CX); };
      return api.scene({
        label: 'La Tierra rodeada de mar y la Luna, que se puede arrastrar alrededor. El agua se levanta hacia la Luna',
        down(x, y) { if (!st.over) { st.held = true; move(x, y); api.sfx('tap'); } }, move, up() { st.held = false; },
        draw(ctx, t, dt) {
          const g = GOALS[st.i] || GOALS[2], good = !st.over && level() * g.want > .9 && (!g.left || Math.cos(st.a) < 0);
          st.ok = good && !st.held ? st.ok + dt : 0; if (st.ok > .5) solve();
          let d = st.a - st.shown; d = Math.atan2(Math.sin(2 * d), Math.cos(2 * d)) / 2; st.shown += d * Math.min(1, dt * 5);
          ctx.fillStyle = '#0b1026'; ctx.fillRect(-600, -300, 2200, 1200); stars(ctx, 90);
          ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 3; ctx.setLineDash([6, 12]); ctx.beginPath(); ctx.arc(CX, CY, MR, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          /* mar abultado */
          ctx.fillStyle = '#3aa0e8'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); for (let k = 0; k <= 72; k++) { const a = k / 72 * Math.PI * 2, r = ER + 26 + 22 * Math.cos(2 * (a - st.shown)); ctx.lineTo(CX + r * Math.cos(a), CY + r * Math.sin(a)); } ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#69c24c'; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(CX, CY, ER, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#4f9a38'; for (const [dx, dy, r] of [[-40, -30, 30], [20, 45, 34], [-55, 40, 16]]) { ctx.beginPath(); ctx.arc(CX + dx, CY + dy, r, 0, 7); ctx.fill(); }
          /* playa: un muelle que sale del planeta, con el cofre y el barco que sube y baja */
          const sea = ER + 26 + 22 * Math.cos(-2 * st.shown), boat = Math.max(ER + 18, sea + 6);
          ctx.fillStyle = '#ffd98e'; A.rr(ctx, CX + ER - 8, CY - 26, 22, 52, 8); ctx.fill(); ctx.stroke();
          if (sea < ER + 14) { ctx.font = '34px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💰', CX + ER + 24, CY + 44); }
          ctx.save(); ctx.translate(CX + boat, CY - 4); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, -18); ctx.lineTo(22, 22); ctx.lineTo(0, 30); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(22, -16); ctx.lineTo(52, 0); ctx.lineTo(22, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
          const mx = CX + MR * Math.cos(st.a), my = CY + MR * Math.sin(st.a);
          ctx.fillStyle = '#e8e8ef'; ctx.strokeStyle = st.held ? '#ffd60a' : '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(mx, my, 40, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#b9bcc4'; for (const [dx, dy, r] of [[-12, -10, 9], [14, 8, 7], [-6, 18, 5]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill(); }
          note(ctx, st.over ? '¡Listo!' : g.want > 0 ? 'Meta: agua alta' : 'Meta: agua baja', 150, 40);
          if (g.left && !st.over) note(ctx, 'Luna de este lado ⬅', 150, 84);
          note(ctx, 'Dibujo sin escala', 880, 40);
          api.stage.dataset.m = JSON.stringify({ i: st.i, level: +level().toFixed(2), over: st.over });
        }
      });
    }

    /* ================= ETAPA · Poner un satélite ================= */
    function satelite() {
      const CX = 500, CY = 320, PR = 105, VC = 200, R0 = 142, GM = R0 * VC * VC;
      const ORB = [{ r: 142, name: 'baja' }, { r: 225, name: 'alta' }];
      const SP = [{ icon: '🐢', label: 'Lenta', v: 120 }, { icon: '🙂', label: 'Media', v: 159 }, { icon: '🚀', label: 'Rápida', v: 200 }, { icon: '☄️', label: 'Rapidísima', v: 320 }];
      const st = { i: 0, s: 0, b: null, over: false };
      const sp = api.choice('Velocidad', SP, 0, i => { st.s = i; });
      const go = api.button('🛰️', '¡Soltar!', () => { if (st.over || (st.b && st.b.state === 'fly')) return; const r = ORB[st.i].r; st.b = { x: CX, y: CY - r, vx: SP[st.s].v, vy: 0, ang: 0, pa: -Math.PI / 2, state: 'fly', trail: [] }; api.sfx('go'); }, 'go');
      const again = api.button('🔁', 'Otra vez', () => { st.i = 0; st.b = null; st.over = false; again.hidden = true; onward.hidden = true; go.hidden = false; api.say('Pon el satélite en la órbita baja. ¿Qué velocidad necesita?'); }); again.hidden = true;
      api.controls.append(sp.el, go, again);
      api.say('Pon el satélite en la órbita baja. ¿Qué velocidad necesita?');
      return api.scene({
        label: 'Un planeta con un anillo punteado donde debe quedar el satélite',
        draw(ctx, t, dt) {
          const b = st.b, o = ORB[Math.min(st.i, 1)];
          if (b && (b.state === 'fly' || b.state === 'orbit')) {
            for (let i = 0; i < 8; i++) {
              const h = dt / 8 * 1.5, dx = b.x - CX, dy = b.y - CY, r = Math.hypot(dx, dy), a = -GM / (r * r * r);
              b.vx += a * dx * h; b.vy += a * dy * h; b.x += b.vx * h; b.y += b.vy * h;
              const an = Math.atan2(b.y - CY, b.x - CX); let d = an - b.pa; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; b.ang += d; b.pa = an;
              if (b.state !== 'fly') continue;
              if (Math.hypot(b.x - CX, b.y - CY) <= PR + 6) { b.state = 'land'; api.sfx('oops'); api.say('Muy lento: cayó al planeta. Prueba con más velocidad.'); break; }
              if (Math.hypot(b.x - CX, b.y - CY) > o.r + 75) { b.state = 'gone'; api.sfx('oops'); api.say('Demasiado rápido: se alejó. Prueba con menos velocidad.'); break; }
              if (Math.abs(b.ang) > 6.2) {
                b.state = 'orbit'; api.sfx('star'); const i = st.i++;
                if (i === 0) { api.say('¡Está en órbita! Ahora ponlo en la órbita alta. ¿Más rápido o más lento?'); disc('satelite', '🛰️', 'Caer sin llegar al suelo', 'Un satélite está cayendo todo el tiempo, pero avanza tan rápido que la Tierra se curva antes de que la toque.'); api.after(2500, () => { if (st.i === 1 && b.state === 'orbit') st.b = null; }); }
                else { st.over = true; go.hidden = true; again.hidden = false; pass(); api.say('¡Arriba va más despacio! Cada altura tiene su velocidad.'); disc('altura', '📡', 'Cada altura, su velocidad', 'Lejos del planeta la gravedad jala menos. Por eso un satélite alto va más despacio y tarda más en dar la vuelta.'); }
              }
            }
            b.trail.push([b.x, b.y]); if (b.trail.length > 300) b.trail.shift();
          }
          ctx.fillStyle = '#0b1026'; ctx.fillRect(-600, -300, 2200, 1200); stars(ctx, 110);
          ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 4; ctx.setLineDash([10, 12]); ctx.beginPath(); ctx.arc(CX, CY, o.r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#3aa0e8'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(CX, CY, PR, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#69c24c'; for (const [dx, dy, r] of [[-38, -20, 36], [44, 38, 26], [28, -56, 16]]) { ctx.beginPath(); ctx.arc(CX + dx, CY + dy, r, 0, 7); ctx.fill(); }
          if (b) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.beginPath(); b.trail.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); }
          const x = b ? b.x : CX, y = b ? b.y : CY - o.r;
          if (!b || b.state !== 'land') { ctx.fillStyle = '#4aa3ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; for (const s of [-1, 1]) { ctx.fillRect(x + s * 25 - 11, y - 7, 22, 14); ctx.strokeRect(x + s * 25 - 11, y - 7, 22, 14); } ctx.fillStyle = '#e8e8ef'; A.rr(ctx, x - 13, y - 12, 26, 24, 6); ctx.fill(); ctx.stroke(); }
          note(ctx, st.over ? '¡Las dos órbitas!' : 'Órbita ' + o.name, 150, 40); note(ctx, 'Dibujo sin escala', 880, 40);
          api.stage.dataset.s = JSON.stringify({ i: st.i, state: b ? b.state : 'ready', over: st.over });
        }
      });
    }

    api.controls.append(path.button);
    const scene = [null, mareas, satelite][path.at] ? [null, mareas, satelite][path.at]() : [caer, saltar, flotar, orbita][api.level]();
    api.controls.append(onward);
    return { destroy() { scene.destroy(); } };
  }
});
