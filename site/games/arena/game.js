/* El laboratorio de la arena — ¿Cómo se forma la arena?
   4 etapas: 0 montaña→río (romper, viajar, desgastar) · 1 el viaje (corriente y tamaño) · 2 lupa (tres arenas) · 3 tu playa (creación libre).
   Camino de etapas: la arena (las 4 de siempre, según el nivel) · dunas (el viento la mueve, las plantas la frenan) · castillo (un poco de agua pega los granos).
   Simulación acelerada y simplificada. Ver docs/scientific-sources.md */
WE.register('arena', {
  mount(api) {
    const A = api.art, INK = '#16264a';
    const done = {}; // cada descubrimiento se intenta una sola vez por montaje (se comprueba en cada fotograma)
    const STAGES = [['🏖️', 'La arena'], ['💨', 'Dunas'], ['🏰', 'Castillo']], path = api.path(STAGES, () => api.setLevel(api.level));
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go'); onward.hidden = true;
    function pass() { if (path.at || !path.isDone(0)) path.done(); onward.hidden = !path.more; }
    const disc = (id, ...rest) => { if (!done[id]) { done[id] = true; api.discover(id, ...rest); if (!path.at) pass(); } };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const hash = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
    const toggle = api.toggle;
    function sky(ctx, top) { const g = ctx.createLinearGradient(0, 0, 0, 460); g.addColorStop(0, top || '#8fd3ff'); g.addColorStop(1, '#e6f7ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600); }
    function clock(ctx, t) { // aviso permanente: el tiempo está acelerado
      ctx.fillStyle = 'rgba(255,255,255,.9)'; A.rr(ctx, 700, 14, 286, 44, 16); ctx.fill();
      ctx.save(); ctx.translate(728, 36); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.stroke();
      ctx.rotate(t * 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.stroke(); ctx.restore();
      A.text(ctx, 'Tiempo acelerado', 752, 37, 22, INK, 'left');
    }
    function rock(ctx, x, y, r, round, seed, fill, rot) { // fragmento: anguloso → redondeado
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = r * (1 + (hash(seed, i, 3) - 0.5) * 0.9 * (1 - round)); ctx.lineTo(q * Math.cos(a), q * Math.sin(a)); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = Math.min(4, 1 + r / 6); ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    }
    function tag(ctx, n, txt, x, y) { ctx.fillStyle = '#fffbe6'; ctx.strokeStyle = INK; ctx.lineWidth = 3; const w = 44 + txt.length * 11.5; A.rr(ctx, x - w / 2, y - 19, w, 38, 14); ctx.fill(); ctx.stroke(); A.text(ctx, n + ' ' + txt, x, y + 1, 21); }
    function waves(ctx, x0, x1, y, t) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; for (let x = x0 + 20; x < x1; x += 70) { ctx.beginPath(); ctx.arc(x + 12 * Math.sin(t + x), y, 12, 3.5, 5.9); ctx.stroke(); } }

    /* ================= ETAPA 0 · De la montaña al río ================= */
    function montana() {
      const st = { rain: false, cold: false, crack: 0.15, R: 78, bits: [], ready: false, guess: null, seed: 1, seen: {} };
      const RX = 250, RY = 215, slopeY = x => 150 + (x - 170) * 0.86;   // ladera hasta el río (x≈520, y≈450)
      const rainB = toggle('🌧️', 'Lluvia', on => { st.rain = on; if (on) api.say('El agua entra en las grietas de la roca. Mira bien…', true); });
      const coldB = toggle('❄️', 'Hielo', on => { st.cold = on; if (on) api.say('El agua se congela dentro de las grietas y empuja la roca.', true); });
      api.controls.append(rainB, coldB);
      api.ask('Si llueve muchísimo tiempo sobre una roca enorme, ¿qué le pasa?', [{ icon: '🪨', label: 'Sigue igual', value: 'igual' }, { icon: '💥', label: 'Se rompe', value: 'rompe' }])
        .then(v => { st.guess = v; st.ready = true; api.say('¡Vamos a probar! Toca Lluvia.'); });
      function breakOff() {
        st.crack = 0.2; st.R = Math.max(40, st.R - 7); api.sfx('pop');
        for (let i = 0; i < 3; i++) st.bits.push({ x: RX + 40 + i * 14, y: 0, r: rnd(15, 24), seed: st.seed++, rot: 0, river: false });
        disc('rompe', '💥', 'Las rocas se rompen', (st.guess === 'igual' ? '¡Sorpresa! ' : '') + 'El agua y el hielo abren las grietas. Con muchísimo tiempo, la roca se parte en pedazos.',
          () => api.say('Sigue a los pedazos: ¿a dónde van?'));
      }
      return api.scene({
        label: 'Montaña con una roca grande, lluvia y un río',
        down(x, y) { if (st.ready && Math.hypot(x - RX, y - RY) < 110 && !st.rain) { api.sfx('tap'); api.say('La roca es durísima. Tu dedo no puede… pero el agua sí, con mucho tiempo. Toca Lluvia.'); } },
        draw(ctx, t, dt) {
          if (st.ready && st.rain) { st.crack += dt * (st.cold ? 0.34 : 0.13); if (st.crack >= 1 && st.bits.length < 14) breakOff(); }
          sky(ctx, st.rain ? '#9db9cc' : '#8fd3ff');
          A.hills(ctx, 1000, 470, '#b9e4a0');
          /* montaña */
          ctx.fillStyle = '#9a8f86'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(-10, 600); ctx.lineTo(-10, 260); ctx.lineTo(170, 80); ctx.lineTo(560, 470); ctx.lineTo(560, 600); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(170, 80); ctx.lineTo(118, 132); ctx.lineTo(150, 122); ctx.lineTo(176, 146); ctx.lineTo(204, 126); ctx.lineTo(232, 142); ctx.closePath(); ctx.fill(); ctx.stroke();
          /* suelo y río */
          ctx.fillStyle = '#8a6a48'; ctx.fillRect(0, 500, 1000, 100); ctx.fillStyle = '#7ccf5f'; ctx.fillRect(540, 440, 460, 20);
          ctx.fillStyle = '#3aa0e8'; ctx.beginPath(); ctx.moveTo(470, 452); for (let x = 470; x <= 1000; x += 20) ctx.lineTo(x, 452 + 4 * Math.sin(x / 30 + t * 3)); ctx.lineTo(1000, 505); ctx.lineTo(470, 505); ctx.closePath(); ctx.fill();
          waves(ctx, 520, 1000, 485, t * 2);
          /* roca grande con grietas */
          rock(ctx, RX, RY, st.R, 0.35, 99, '#b3aaa2', 0.2);
          ctx.strokeStyle = st.cold && st.rain ? '#e8f6ff' : INK; ctx.lineWidth = 2 + st.crack * 5; ctx.lineCap = 'round';
          const k = st.crack * st.R;
          ctx.beginPath(); ctx.moveTo(RX + 10, RY - st.R * 0.8); ctx.lineTo(RX + 2, RY - st.R * 0.8 + k * 0.7); ctx.lineTo(RX + 16, RY - st.R * 0.8 + k * 1.2); ctx.lineTo(RX + 6, RY - st.R * 0.8 + k * 1.6);
          ctx.moveTo(RX + 2, RY - st.R * 0.8 + k * 0.7); ctx.lineTo(RX - k * 0.5, RY - st.R * 0.3 + k * 0.4); ctx.stroke();
          /* fragmentos */
          for (const b of st.bits) {
            if (!b.river) { b.x += 170 * dt; b.y = slopeY(b.x) - b.r; b.rot += 7 * dt; if (b.x >= 525) { b.river = true; b.y = 478; api.sfx('splash'); } }
            else { const v = st.rain ? 95 : 35; b.x += v * dt; b.rot += v / 30 * dt; b.y = 478 + 3 * Math.sin(t * 4 + b.seed); }
            const round = b.river ? Math.min(1, (b.x - 525) / 430) : 0;
            rock(ctx, b.x, b.y, b.r * (1 - 0.62 * round), round, b.seed, '#b3aaa2', b.rot);
            if (b.river && round > 0.35) disc('viaja', '🌊', 'El río se los lleva', 'El agua empuja los pedazos montaña abajo. Mover cosas de un lugar a otro se llama transporte.');
            if (round > 0.8) disc('desgasta', '⚪', 'Cada vez más pequeños', 'Al rodar y chocar, los pedazos pierden sus puntas. Quedan redondos y pequeños. De verdad, esto tarda miles o millones de años.',
              () => api.say('Así nacen muchos granitos de arena. Cambia de etapa arriba para seguir su viaje.'));
          }
          st.bits = st.bits.filter(b => b.x < 1030);
          /* lluvia / hielo */
          if (st.rain) {
            A.cloud(ctx, 250, 50, 1.3, '#8b97a8'); A.cloud(ctx, 520, 70, 1, '#9aa5b5');
            ctx.strokeStyle = st.cold ? '#fff' : '#3aa0e8'; ctx.lineWidth = 3;
            for (let i = 0; i < 46; i++) { const x = (i * 61 + 13) % 640 + 40, y = (t * 420 + i * 97) % 380 + 70; ctx.beginPath(); if (st.cold) ctx.arc(x, y, 3, 0, 7); else { ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); } ctx.stroke(); }
          }
          /* etiquetas de los tres procesos, cuando ya los vio */
          if (api.has('rompe')) tag(ctx, '1', 'Se rompe', RX + 40, RY - st.R - 34);
          if (api.has('viaja')) tag(ctx, '2', 'Viaja', 620, 415);
          if (api.has('desgasta')) tag(ctx, '3', 'Se desgasta', 880, 415);
          clock(ctx, st.rain ? t : 0);
        }
      });
    }

    /* ================= ETAPA 1 · El viaje de la arena ================= */
    function viaje() {
      const BED = [[0, 345], [400, 400], [440, 458], [600, 458], [640, 410], [860, 445], [1000, 475]], SURF = [[0, 300], [400, 358], [640, 372], [860, 400], [1000, 400]];
      const at = (P, x) => { for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) return P[i][1] + (P[i + 1][1] - P[i][1]) * (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return P[P.length - 1][1]; };
      const KIND = [{ r: 5, thr: 0.5, col: '#e8d5a8' }, { r: 10, thr: 1.2, col: '#b9b3a6' }, { r: 18, thr: 2.2, col: '#9a8f86' }];
      const factor = x => x > 860 ? 0 : (x > 425 && x < 635 ? 0.45 : 1);
      const st = { c: 1, ps: [], ready: false, guess: null, seed: 1, told: false };
      function add() { if (st.ps.length > 42) { api.sfx('oops'); api.say('El río ya lleva muchas piedras. Cambia la corriente y mira.'); return; } for (const s of [2, 1, 0, 0, 0]) st.ps.push({ s, x: rnd(20, 130), x0: 0, seed: st.seed++, rot: 0, rest: rnd(872, 985) }); st.ps.forEach(p => { if (!p.x0) p.x0 = p.x; }); }
      add();
      const cur = api.choice('Corriente', [{ icon: '🐢', label: 'Lenta' }, { icon: '🌊', label: 'Media' }, { icon: '🚀', label: 'Fuerte' }], 0, i => { st.c = i + 1; });
      api.controls.append(cur.el, api.button('🪨', 'Soltar más', () => { api.sfx('pop'); add(); }));
      api.ask('El río va lento. ¿Qué llega más lejos?', [{ icon: '🪨', label: 'La piedra grande', value: 'piedra' }, { icon: '✨', label: 'El granito de arena', value: 'grano' }])
        .then(v => { st.guess = v; st.ready = true; api.say('¡Mira qué se mueve y qué se queda!'); });
      return api.scene({
        label: 'Río visto de lado con un remanso de agua lenta y el mar',
        draw(ctx, t, dt) {
          sky(ctx); A.hills(ctx, 1000, 330, '#c5e8b0');
          /* agua */
          ctx.fillStyle = '#3aa0e8'; ctx.beginPath(); ctx.moveTo(0, 600); SURF.forEach(q => ctx.lineTo(q[0], q[1] + 3 * Math.sin(q[0] / 50 + t * 2))); ctx.lineTo(1000, 600); ctx.closePath(); ctx.fill();
          /* flechas de corriente: más largas y rápidas donde el agua corre más */
          ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          for (let i = 0; i < 12; i++) { const x = (i * 83 + t * 60 * st.c * (0.3 + factor((i * 83) % 860))) % 860, v = st.c * factor(x), y = (at(SURF, x) + at(BED, x)) / 2 - 6 + (i % 3) * 9; if (v > 0.1) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10 + v * 12, y + 2); ctx.stroke(); } }
          /* fondo */
          ctx.fillStyle = '#8a6a48'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-10, 610); BED.forEach(q => ctx.lineTo(q[0], q[1])); ctx.lineTo(1010, 610); ctx.closePath(); ctx.fill(); ctx.stroke();
          /* partículas */
          let pool = 0, far = 0;
          for (const p of st.ps) {
            const K = KIND[p.s], v = st.c * factor(p.x);
            if (st.ready && v >= K.thr && p.x < p.rest) { const d = (38 + 50 * (v - K.thr)) * dt; p.x += d; p.rot += d / K.r; }
            if (p.x > 425 && p.x < 635 && v < K.thr) pool++;
            if (p.s === 0 && p.x > 660) far++;
            rock(ctx, p.x, at(BED, p.x) - K.r + 1, K.r, p.s === 0 ? 0.9 : 0.6, p.seed, K.col, p.rot);
          }
          const bigMoved = st.ps.some(p => p.s === 2 && p.x - p.x0 > 140);
          if (st.ready && !st.told && st.ps.some(p => p.s === 0 && p.x > 260)) { st.told = true; api.say((st.guess === 'grano' ? '¡Como pensaste! ' : '¡Mira! ') + 'El granito viaja. La piedra grande pesa mucho y no se mueve.'); }
          if (pool >= 3) disc('sedimento', '🛑', 'Se quedan en el camino', 'Donde el agua va lenta, suelta lo que lleva. Muchísima arena nunca llega a una playa: se queda en ríos y lagos.', () => api.say('¿Y si la corriente va más fuerte? ¡Prueba!'));
          if (far >= 2) disc('tamano', '✨', 'Lo pequeño viaja más', 'El agua mueve fácil los granitos pequeños. Las piedras grandes necesitan mucha más fuerza.');
          if (bigMoved && st.c === 3) disc('fuerte', '🚀', 'Corriente fuerte', 'Un río con mucha fuerza puede mover hasta piedras grandes. Por eso los ríos cambian tanto después de una tormenta.');
          tag(ctx, '', 'agua lenta', 530, 330); tag(ctx, '', 'mar', 930, 360);
          clock(ctx, st.ready ? t : 0);
        }
      });
    }

    /* ================= ETAPA 2 · Descubre diferentes arenas ================= */
    function lupa() {
      const PILES = [
        { x: 180, id: 'mineral', col: '#e8d5a8', pal: ['#e8d5a8', '#f6efd9', '#cdb98a', '#b9b3a6', '#e9c9a0', '#f3f3ee'], icon: '⛰️', title: 'Arena de roca', text: 'Granitos de rocas que se rompieron. Muchos son de cuarzo, un mineral muy duro que aguanta el viaje.', label: 'Roca' },
        { x: 500, id: 'volcan', col: '#2e3036', pal: ['#1f2126', '#2e3036', '#3a3d45', '#17181c', '#6f8f3a'], icon: '🌋', title: 'Arena de volcán', text: 'Es negra porque viene de lava que se enfrió y se rompió en pedacitos.', label: 'Volcán' },
        { x: 820, id: 'conchas', col: '#ffe3d6', pal: ['#fff6ee', '#ffd9cf', '#f7c9b6', '#fbe9d2', '#ffffff'], icon: '🐚', title: 'Arena de conchas y coral', text: 'Pedacitos de conchas, corales y esqueletos de animales del mar. ¡El pez loro muerde coral y hace arena blanca con su popó!', label: 'Conchas' }
      ];
      const st = { lx: 500, ly: 200, tx: 500, ty: 200, drag: false, seen: [0, 0, 0], ready: false, guess: null };
      PILES.forEach((p, i) => api.controls.append(api.button(p.icon, p.label, () => { api.sfx('tap'); st.tx = p.x; st.ty = 420; })));
      api.ask('¿Toda la arena del mundo es igual?', [{ icon: '👍', label: 'Sí, igual', value: true }, { icon: '👎', label: 'No, diferente', value: false }])
        .then(v => { st.guess = v; st.ready = true; api.say('Arrastra la lupa sobre cada montoncito de arena.'); });
      function grains(ctx, P, i0, j0, ox, oy, k) {
        for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
          const a = i0 + i, b = j0 + j, h = hash(a, b, k), x = ox + i * 44 + (hash(a, b, 5) - 0.5) * 20, y = oy + j * 44 + (hash(b, a, 6) - 0.5) * 20, col = P.pal[Math.floor(h * P.pal.length)], r = 13 + hash(a, b, 7) * 9;
          if (P.id === 'conchas' && h > 0.55) { // espirales y medias lunas
            ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillStyle = col;
            if (h > 0.8) { ctx.beginPath(); for (let q = 0; q < 14; q++) { const an = q * 0.7 + h * 6, rr2 = 2 + q * 1.3; ctx.lineTo(x + rr2 * Math.cos(an), y + rr2 * Math.sin(an)); } ctx.lineWidth = 4; ctx.strokeStyle = '#e8a58f'; ctx.stroke(); }
            else { ctx.beginPath(); ctx.arc(x, y, r, h * 6, h * 6 + 3.4); ctx.arc(x + 4, y + 3, r * 0.6, h * 6 + 3.4, h * 6, true); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          } else rock(ctx, x, y, r, P.id === 'volcan' ? 0.15 : 0.75, a * 31 + b, col, h * 6);
          if (P.id === 'volcan' && h < 0.2) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x - 4, y - 4, 2.5, 0, 7); ctx.fill(); }
        }
      }
      return api.scene({
        label: 'Tres montones de arena distintos y una lupa',
        down(x, y) { if (!st.ready) return; if (Math.hypot(x - st.lx, y - st.ly) < 130) st.drag = true; else { st.tx = x; st.ty = Math.min(y, 440); api.sfx('tap'); } },
        move(x, y) { if (st.drag) { st.lx = st.tx = Math.max(90, Math.min(910, x)); st.ly = st.ty = Math.max(110, Math.min(460, y)); } },
        up() { st.drag = false; },
        draw(ctx, t, dt) {
          st.lx += (st.tx - st.lx) * Math.min(1, dt * 8); st.ly += (st.ty - st.ly) * Math.min(1, dt * 8);
          sky(ctx);
          ctx.fillStyle = '#2f8fdd'; ctx.fillRect(0, 300, 1000, 80); waves(ctx, 0, 1000, 340, t);
          ctx.fillStyle = '#d9c9a3'; ctx.fillRect(0, 370, 1000, 230);
          /* de dónde viene cada una */
          ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round';
          ctx.fillStyle = '#9a8f86'; ctx.beginPath(); ctx.moveTo(80, 300); ctx.lineTo(180, 150); ctx.lineTo(280, 300); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#4a4450'; ctx.beginPath(); ctx.moveTo(390, 300); ctx.lineTo(470, 170); ctx.lineTo(530, 170); ctx.lineTo(610, 300); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ff6b3d'; ctx.beginPath(); ctx.moveTo(470, 170); ctx.lineTo(530, 170); ctx.lineTo(515, 200 + 6 * Math.sin(t * 2)); ctx.lineTo(500, 186); ctx.lineTo(486, 206); ctx.closePath(); ctx.fill(); ctx.stroke();
          for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#ff8fa3', '#ffb37a', '#ffd9cf', '#ff9f8a'][i]; ctx.beginPath(); const x = 750 + i * 46; ctx.moveTo(x - 16, 330); ctx.quadraticCurveTo(x - 22, 270 - i % 2 * 20, x - 6, 285); ctx.quadraticCurveTo(x, 250, x + 8, 288); ctx.quadraticCurveTo(x + 24, 272, x + 16, 330); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          /* montoncitos */
          PILES.forEach((P, i) => { ctx.fillStyle = P.col; ctx.beginPath(); ctx.ellipse(P.x, 480, 135, 90, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); if (st.seen[i] >= 1.2) A.text(ctx, '✓', P.x, 520, 40, '#2fbf71'); });
          /* lupa */
          const over = PILES.findIndex(P => Math.hypot(st.lx - P.x, st.ly - 440) < 125), R = 108;
          ctx.save(); ctx.beginPath(); ctx.arc(st.lx, st.ly, R, 0, 7); ctx.clip();
          ctx.fillStyle = over >= 0 ? PILES[over].col : 'rgba(255,255,255,.35)'; ctx.fillRect(st.lx - R, st.ly - R, 2 * R, 2 * R);
          if (over >= 0) { const sx = st.lx * 2.2, sy = st.ly * 2.2, i0 = Math.floor(sx / 44), j0 = Math.floor(sy / 44); grains(ctx, PILES[over], i0, j0, st.lx - (sx % 44), st.ly - (sy % 44), over); }
          ctx.restore();
          ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(st.lx, st.ly, R, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 6; ctx.stroke();
          ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(st.lx + R * 0.75, st.ly + R * 0.75); ctx.lineTo(st.lx + R * 1.25, st.ly + R * 1.25); ctx.stroke();
          if (over >= 0 && st.ready) {
            st.seen[over] += dt; const P = PILES[over];
            if (st.seen[over] >= 1.2) disc(P.id, P.icon, P.title, (st.guess === true && !st.seen.some((s, j) => j !== over && s >= 1.2) ? '¡Mira qué diferente! ' : '') + P.text,
              () => { if (st.seen.every(s => s >= 1.2)) api.say('¡Tres arenas, tres historias! El color cuenta de dónde vino cada una.'); });
          }
        }
      });
    }

    /* ================= ETAPA 3 · Construye tu propia playa ================= */
    function playa() {
      const COL = ['#e8d5a8', '#2e3036', '#ffd9cf'], NC = 26, X0 = 540, CW = 10;
      const st = { src: [true, false, false], rain: false, strong: false, wind: false, cols: Array.from({ length: NC }, () => []), fly: [], bed: [], acc: [0, 0, 0], wacc: 0 };
      const names = [['⛰️', 'Montaña'], ['🌋', 'Volcán'], ['🐚', 'Arrecife']];
      const srcBtns = names.map((n, i) => { const b = toggle(n[0], n[1], on => { st.src[i] = on; }); if (i === 0) b.setAttribute('aria-pressed', 'true'); return b; });
      const box = api.el('div', { cls: 'ctl', role: 'group', 'aria-label': 'De dónde viene la arena' }, api.el('label', null, 'Arena de'), ...srcBtns);
      api.controls.append(box, toggle('🌧️', 'Lluvia', on => { st.rain = on; }), toggle('🌊', 'Río fuerte', on => { st.strong = on; }), toggle('💨', 'Viento', on => { st.wind = on; }),
        api.button('🏁', 'Terminar', finish));
      api.say('Esta playa es tuya. Elige de dónde viene la arena y haz llover. ¡No hay una forma correcta!');
      const total = k => st.cols.reduce((n, c) => n + c.filter(v => v === k).length, 0);
      function drop(k, col) { col = Math.max(0, Math.min(NC - 1, Math.round(col))); while (st.cols[col].length >= 26 && col > 0) col--; st.cols[col].push(k); }
      function finish() {
        api.sfx('good');
        api.card('💥', 'Descubrimiento 1 de 3', 'Las rocas se rompen', 'El agua, el hielo y el viento rompen las rocas poco a poco. Tarda muchísimo tiempo.');
        api.card('🌊', 'Descubrimiento 2 de 3', 'Los pedazos viajan', 'Los ríos y las olas los llevan lejos. En el viaje se hacen pequeños y redondos.');
        api.card('🔍', 'Descubrimiento 3 de 3', 'Cada arena es distinta', 'Puede venir de rocas, de volcanes o de conchas y corales. Por eso hay arenas de muchos colores.', () => api.mission());
      }
      return api.scene({
        label: 'Paisaje con montaña, volcán, río, playa y mar para crear libremente',
        draw(ctx, t, dt) {
          /* fuentes → granos */
          const rate = st.strong ? 5 : 2.2;
          for (const k of [0, 1]) if (st.src[k] && st.rain) { st.acc[k] += rate * dt; while (st.acc[k] >= 1) { st.acc[k]--; st.fly.push({ k, u: 0, river: true }); } }
          if (st.src[2]) { st.acc[2] += (st.wind ? 3.2 : 0.9) * dt; while (st.acc[2] >= 1) { st.acc[2]--; st.fly.push({ k: 2, u: 0, river: false }); } }
          for (const g of st.fly) {
            g.u += dt * (g.river ? (st.strong ? 0.45 : 0.2) : 0.5);
            if (g.river && !st.strong && !g.checked && g.u > 0.5) { g.checked = true; if (Math.random() < 0.45 && st.bed.length < 40) { g.dead = true; st.bed.push({ k: g.k, x: rnd(330, 520) }); } }
            if (g.u >= 1) { g.dead = true; drop(g.k, g.river ? rnd(0, st.strong ? 16 : 8) : NC - 1 - rnd(0, 9)); }
          }
          st.fly = st.fly.filter(g => !g.dead);
          if (st.strong && st.bed.length && Math.random() < dt * 3) { const b = st.bed.pop(); st.fly.push({ k: b.k, u: 0.6, river: true, checked: true }); }
          if (st.wind) { st.wacc += dt * 14; while (st.wacc >= 1) { st.wacc--; const i = 1 + Math.floor(Math.random() * (NC - 1)); if (st.cols[i].length && st.cols[i - 1].length < 30 && st.cols[i].length > 2) st.cols[i - 1].push(st.cols[i].pop()); } }
          if ([0, 1, 2].filter(k => total(k) >= 8).length >= 2) disc('mezcla', '🏖️', 'Tu playa es una mezcla', 'Cada playa del mundo tiene su propia receta de arena. ¡La tuya también!');
          /* dibujo */
          sky(ctx, st.rain ? '#9db9cc' : '#8fd3ff');
          ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round';
          ctx.globalAlpha = st.src[1] ? 1 : 0.35; ctx.fillStyle = '#4a4450'; ctx.beginPath(); ctx.moveTo(170, 430); ctx.lineTo(270, 190); ctx.lineTo(330, 190); ctx.lineTo(440, 430); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ff6b3d'; ctx.beginPath(); ctx.moveTo(270, 190); ctx.lineTo(330, 190); ctx.lineTo(316, 224); ctx.lineTo(300, 208); ctx.lineTo(286, 230); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.globalAlpha = st.src[0] ? 1 : 0.35; ctx.fillStyle = '#9a8f86'; ctx.beginPath(); ctx.moveTo(-10, 430); ctx.lineTo(110, 120); ctx.lineTo(260, 430); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#7ccf5f'; ctx.fillRect(0, 425, 560, 30); ctx.fillStyle = '#8a6a48'; ctx.fillRect(0, 455, 1000, 145);
          /* río y mar */
          ctx.strokeStyle = '#3aa0e8'; ctx.lineWidth = st.rain ? 20 : 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(190, 436); ctx.quadraticCurveTo(380, 470, X0, 448); ctx.stroke();
          ctx.fillStyle = '#2f8fdd'; ctx.beginPath(); ctx.moveTo(X0 + 40, 600); ctx.lineTo(X0 + 40, 452); for (let x = X0 + 40; x <= 1000; x += 20) ctx.lineTo(x, 440 + (st.wind ? 9 : 4) * Math.sin(x / 34 + t * (st.wind ? 4 : 2))); ctx.lineTo(1000, 600); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = st.src[2] ? 1 : 0.3; ctx.strokeStyle = INK; ctx.lineWidth = 4;
          for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#ff8fa3', '#ffb37a', '#ffd9cf'][i]; const x = 880 + i * 42; ctx.beginPath(); ctx.moveTo(x - 16, 560); ctx.quadraticCurveTo(x - 24, 500, x - 6, 512); ctx.quadraticCurveTo(x, 478, x + 8, 514); ctx.quadraticCurveTo(x + 24, 500, x + 16, 560); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          ctx.globalAlpha = 1;
          /* sedimento en el río y granos viajando */
          for (const b of st.bed) { ctx.fillStyle = COL[b.k]; ctx.beginPath(); ctx.arc(b.x, 462 + (b.x % 7), 4, 0, 7); ctx.fill(); }
          for (const g of st.fly) { let x, y; if (g.river) { const u = g.u; x = 190 + (X0 - 190) * u; y = 436 + 44 * u * (1 - u) + 12 * u - 3; } else { x = 960 - (960 - (X0 + NC * CW)) * g.u; y = 500 - 60 * g.u + 6 * Math.sin(t * 6 + g.u * 9); } ctx.fillStyle = COL[g.k]; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.stroke(); }
          /* la playa: columnas de granos de colores */
          ctx.fillStyle = '#c9b28a'; ctx.beginPath(); ctx.moveTo(X0 - 10, 600); ctx.lineTo(X0 - 10, 452); ctx.lineTo(X0 + NC * CW + 30, 470); ctx.lineTo(X0 + NC * CW + 80, 600); ctx.closePath(); ctx.fill();
          st.cols.forEach((c, i) => c.forEach((k, j) => { ctx.fillStyle = COL[k]; ctx.fillRect(X0 + i * CW, 452 + i * 0.6 - (j + 1) * 5, CW + 0.5, 5.5); }));
          if (st.rain) { A.cloud(ctx, 200, 60, 1.2, '#8b97a8'); ctx.strokeStyle = '#3aa0e8'; ctx.lineWidth = 3; for (let i = 0; i < 30; i++) { const x = (i * 53 + 9) % 420 + 20, y = (t * 420 + i * 97) % 340 + 80; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); ctx.stroke(); } }
          if (st.wind) { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { const x = 980 - ((t * 220 + i * 190) % 520), y = 300 + i * 34; ctx.beginPath(); ctx.moveTo(x + 60, y); ctx.quadraticCurveTo(x + 20, y - 12, x, y); ctx.stroke(); } }
          if (!st.rain && (st.src[0] || st.src[1]) && !st.cols.some(c => c.length)) A.text(ctx, 'Sin lluvia, la arena de la montaña no viaja', 500, 90, 24, INK);
          clock(ctx, st.rain || st.wind ? t : 0);
        }
      });
    }

    /* ================= ETAPA · El viento hace dunas ================= */
    function dunas() {
      const G = 470, HX = 870, ROUND = [{ sand: 60, hold: 40, say: 'El viento lleva la duna hacia la casa. Toca el suelo para sembrar plantas y luego toca Viento.' }, { sand: 90, hold: 34, say: 'Ahora hay más arena y el viento es fuerte. ¿Cuántas plantas hacen falta?' }];
      const st = { i: 0, plants: [], left: 0, home: 0, fly: [], run: false, over: false, acc: 0 };
      const go = api.button('💨', 'Viento', () => { if (st.run || st.over) return; st.run = true; api.sfx('whoosh'); }, 'go');
      const clear = api.button('↩️', 'Quitar', () => { if (st.run) return; st.plants.pop(); api.sfx('tap'); });
      const again = api.button('🔁', 'Otra vez', () => { st.i = 0; st.over = false; again.hidden = true; onward.hidden = true; go.hidden = false; set(); }); again.hidden = true;
      api.controls.append(clear, go, again);
      function set() { st.plants = []; st.left = ROUND[st.i].sand; st.home = 0; st.fly = []; st.run = false; api.say(ROUND[st.i].say); }
      set();
      function end() {
        st.run = false;
        if (st.home > 8) { api.sfx('oops'); api.say('La arena tapó la puerta. Prueba con más plantas.'); api.after(2200, () => { if (!st.run && st.home > 8) { st.left = ROUND[st.i].sand; st.home = 0; st.plants.forEach(p => { p.n = 0; }); } }); return; }
        api.sfx('star');
        if (st.i === 0) { disc('plantas', '🌿', 'Las plantas frenan la arena', 'Las plantas frenan el viento y la arena se queda junto a ellas. Así se protegen playas y pueblos.'); st.i = 1; api.after(1800, set); }
        else { st.over = true; go.hidden = true; again.hidden = false; pass(); api.say('¡La casa se salvó! Las plantas sujetan la arena.'); disc('dunas', '🏜️', 'El viento mueve montañas de arena', 'El viento levanta los granitos y los deja un poco más allá. Así las dunas caminan despacio.'); }
      }
      return api.scene({
        label: 'Una duna, una casa y el viento. Toca el suelo para sembrar plantas que frenen la arena',
        down(x, y) { if (st.run || st.over || y < 330 || x < 280 || x > 790) return; if (st.plants.length >= 3) { api.sfx('oops'); api.say('Solo hay tres plantas. Puedes quitar una.'); return; } st.plants.push({ x, n: 0 }); st.plants.sort((a, b) => a.x - b.x); api.sfx('drop'); },
        draw(ctx, t, dt) {
          const R = ROUND[st.i];
          if (st.run) {
            st.acc += dt * 16; while (st.acc >= 1 && st.left > 0) { st.acc--; st.left--; st.fly.push({ x: 90 + Math.random() * 130, y: 380 + Math.random() * 60, seen: 0 }); }
            for (const g of st.fly) {
              g.x += (220 + 90 * st.i) * dt; g.y += Math.sin(t * 9 + g.x / 30) * 1.4;
              for (let k = g.seen; k < st.plants.length; k++) { const p = st.plants[k]; if (g.x < p.x - 10) break; g.seen = k + 1; if (p.n < R.hold) { p.n++; g.dead = true; break; } }
              if (!g.dead && g.x >= HX - 50) { st.home++; g.dead = true; }
            }
            st.fly = st.fly.filter(g => !g.dead);
            if (!st.left && !st.fly.length) end();
          }
          sky(ctx); A.hills(ctx, 1000, G, '#f1d9a0');
          ctx.fillStyle = '#e8c982'; ctx.fillRect(-600, G, 2200, 700); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-600, G); ctx.lineTo(1600, G); ctx.stroke();
          const mound = (x, w, h) => { if (h < 3) return; ctx.fillStyle = '#d9a94f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - w, G); ctx.quadraticCurveTo(x, G - h * 2, x + w, G); ctx.closePath(); ctx.fill(); ctx.stroke(); };
          mound(150, 140, st.left * 1.3);
          ctx.fillStyle = '#ffdfba'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.fillRect(HX - 50, G - 110, 110, 110); ctx.strokeRect(HX - 50, G - 110, 110, 110); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(HX - 66, G - 110); ctx.lineTo(HX + 5, G - 170); ctx.lineTo(HX + 76, G - 110); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#8a5a3a'; ctx.fillRect(HX - 30, G - 60, 34, 60); ctx.strokeRect(HX - 30, G - 60, 34, 60);
          mound(HX - 24, 60, st.home * 2.2);
          for (const p of st.plants) { mound(p.x + 26, 46, p.n); ctx.strokeStyle = '#2f8a3c'; ctx.lineWidth = 7; ctx.lineCap = 'round'; const lean = st.run ? 10 + 6 * Math.sin(t * 8 + p.x) : 0; for (const d of [-22, -9, 4, 17]) { ctx.beginPath(); ctx.moveTo(p.x + d * .5, G); ctx.quadraticCurveTo(p.x + d, G - 40, p.x + d * 1.6 + lean, G - 64 + Math.abs(d)); ctx.stroke(); } }
          ctx.fillStyle = '#b07f2c'; for (const g of st.fly) { ctx.beginPath(); ctx.arc(g.x, g.y, 4, 0, 7); ctx.fill(); }
          if (st.run) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; for (let i = 0; i < 5; i++) { const x = ((t * 420 + i * 230) % 1100) - 60, y = 190 + i * 40; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40, y - 10, x + 80, y); ctx.stroke(); } }
          if (!st.run && !st.over) { ctx.setLineDash([10, 10]); ctx.strokeStyle = 'rgba(22,38,74,.4)'; ctx.lineWidth = 4; ctx.strokeRect(280, G + 14, 510, 60); ctx.setLineDash([]); A.text(ctx, 'Toca aquí: 🌿 ' + (3 - st.plants.length), 535, G + 45, 26, INK); }
          clock(ctx, st.run ? t : 0);
          api.stage.dataset.d = JSON.stringify({ i: st.i, run: st.run, over: st.over, home: st.home, plants: st.plants.length });
        }
      });
    }

    /* ================= ETAPA · El castillo de arena ================= */
    function castillo() {
      const G = 500, KIND = [{ icon: '🏜️', label: 'Seca', max: 1 }, { icon: '💧', label: 'Húmeda', max: 6 }, { icon: '🌊', label: 'Empapada', max: 0 }];
      const st = { w: 0, n: 0, fall: 0, over: false, tried: {} };
      const water = api.choice('Arena', KIND, 0, i => { if (st.fall > 0) return water.set(st.w); st.w = i; st.n = 0; api.say(['Arena seca. Toca Balde y mira.', 'Arena con un poco de agua. Toca Balde y mira.', 'Arena con muchísima agua. Toca Balde y mira.'][i]); });
      const add = api.button('🪣', 'Balde', () => {
        if (st.fall > 0 || st.over) return; st.n++; api.sfx('drop');
        if (st.n > KIND[st.w].max) { st.fall = 1.4; api.sfx('crash'); st.tried[st.w] = true;
          api.say(st.w === 0 ? 'Se desmoronó: los granos secos resbalan y hacen un montón.' : 'Se escurrió: con tanta agua los granos flotan y se deslizan.');
          if (st.w === 2) disc('charco', '🫠', 'Demasiada agua tampoco', 'Cuando el agua llena todos los huecos, separa los granos y la arena se escurre.');
          return; }
        if (st.n === 5) { st.over = true; add.hidden = true; again.hidden = false; api.sfx('star'); pass(); api.say('¡Qué torre tan alta! La arena húmeda se queda pegada.'); disc('castillo', '🏰', 'Un poco de agua pega la arena', 'El agua forma puentecitos entre los granos y los mantiene juntos. Por eso el castillo se hace con arena húmeda.'); }
      }, 'go');
      const again = api.button('🔁', 'Otra vez', () => { st.n = 0; st.over = false; add.hidden = false; again.hidden = true; onward.hidden = true; api.say('Construye otra torre.'); }); again.hidden = true;
      api.controls.append(water.el, add, again);
      api.say('Quiero una torre de cinco baldes. ¿Qué arena sirve?');
      return api.scene({
        label: 'Una torre de arena hecha con baldes, en la playa',
        draw(ctx, t, dt) {
          if (st.fall > 0) { st.fall -= dt; if (st.fall <= 0) st.n = 0; }
          sky(ctx); ctx.fillStyle = '#2f8fdd'; ctx.fillRect(-600, 330, 2200, 80); waves(ctx, 0, 1000, 370, t);
          ctx.fillStyle = '#ecd59c'; ctx.fillRect(-600, 400, 2200, 600);
          const col = ['#ead39a', '#c99f55', '#a98449'][st.w], k = st.fall > 0 ? Math.min(1, (1.4 - st.fall) * 2.2) : 0;
          ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.fillStyle = col;
          if (k) { const flat = st.w === 2 ? 2.6 : 1; ctx.beginPath(); ctx.ellipse(500, G, 80 + 110 * k * flat, 14 + st.n * 30 * (1 - k) + (st.w === 2 ? 8 : 42) * k, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          else for (let i = 0; i < st.n; i++) { const w = 170 - i * 18, y = G - (i + 1) * 62; ctx.beginPath(); ctx.moveTo(500 - w / 2 - 8, y + 62); ctx.lineTo(500 - w / 2 + 8, y); ctx.lineTo(500 + w / 2 - 8, y); ctx.lineTo(500 + w / 2 + 8, y + 62); ctx.closePath(); ctx.fill(); ctx.stroke(); if (i === 4) { ctx.beginPath(); ctx.moveTo(500, y); ctx.lineTo(500, y - 46); ctx.stroke(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(500, y - 46); ctx.lineTo(540, y - 34); ctx.lineTo(500, y - 22); ctx.closePath(); ctx.fill(); ctx.fillStyle = col; } }
          /* lupa: qué pasa entre los granos */
          ctx.save(); ctx.translate(820, 230); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 96, 0, 7); ctx.fill(); ctx.stroke(); ctx.clip();
          if (st.w === 2) { ctx.fillStyle = '#9fd4ff'; ctx.fillRect(-100, -100, 200, 200); }
          const gap = st.w === 2 ? 60 : 44;
          for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = i * gap + (j % 2) * 16, y = j * gap * .86; if (st.w === 1) { ctx.strokeStyle = '#3aa0e8'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30, y); ctx.moveTo(x, y); ctx.lineTo(x + 12, y + 30); ctx.stroke(); } ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 18, 0, 7); ctx.fill(); ctx.stroke(); }
          ctx.restore();
          A.text(ctx, 'Baldes: ' + st.n + ' de 5', 180, 70, 34, INK);
          api.stage.dataset.c = JSON.stringify({ w: st.w, n: st.n, over: st.over });
        }
      });
    }

    api.controls.append(path.button);
    const scene = path.at ? [dunas, castillo][path.at - 1]() : [montana, viaje, lupa, playa][api.level]();
    api.controls.append(onward);
    return { destroy() { scene.destroy(); } };
  }
});
