/* Lupo el saltarín — juego de plataformas de pura diversión con personaje original (un zorrito).
   Caminar, saltar, rebotar en gelatinas y resortes, juntar estrellas y llegar al globo.
   Camino de etapas: el camino · tablas que se mueven (hay que esperar el momento).
   Sin vidas ni reloj. Caer a un hueco pierde el intento: una burbuja lo devuelve al inicio del camino. No pretende enseñar física. */
WE.register('lupo', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';   // 0 Bosque · 1 Playa · 2 Nubes
    const W = [
      { sky: ['#8fd3ff', '#d9f2ff'], top: '#7cc46a', soil: '#8a6a48', plat: '#c98f4a', hill: '#b9e4a0' },
      { sky: ['#ffb56e', '#ffe9c2'], top: '#f2d28a', soil: '#d9a95a', plat: '#e07a5f', hill: '#f6c98b' },
      { sky: ['#6b5bd6', '#c9b8ff'], top: '#ffffff', soil: '#e6e9ff', plat: '#ffffff', hill: '#8f7fe6' }
    ][L];
    const path = api.path([['🦊', 'El camino'], ['🛗', 'Tablas viajeras']], () => api.setLevel(L)), LIFTS = path.at === 1;
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go'); onward.hidden = true;
    function pass() { if (path.at || !path.isDone(0)) path.done(); onward.hidden = !path.more; }
    const GY = 500, G = 2000, COLS = ['#ff8c42', '#3aa0e8', '#b388eb', '#2fbf71'];
    const st = { x: 120, y: GY, vx: 0, vy: 0, face: 1, on: true, left: false, right: false, jumpHeld: false, coyote: 0, buffer: 0, walk: 0, cam: 0, sx: 120, sy: GY, bub: 0, col: 0,
      plats: [], stars: [], jellies: [], springs: [], fx: [], len: 0, bx: 0, n: 0, phase: 'run', lift: 0, squished: 0, sprung: 0, fell: 0, same: 0, lastFall: -999 };

    function build() {
      st.plats = []; st.stars = []; st.jellies = []; st.springs = []; st.fx = []; st.n = 0; st.lift = 0; st.squished = 0; st.sprung = 0;
      const Gd = (x, w) => st.plats.push({ x, y: GY, w, g: 1 }), P = (x, y, w) => st.plats.push({ x, y, w }), S = (x, y) => st.stars.push({ x, y });
      const C = {
        flat(x) { Gd(x, 400); for (let i = 0; i < 3; i++) S(x + 130 + i * 70, GY - 90 - [0, 40, 0][i]); return 400; },
        steps(x) { Gd(x, 520); P(x + 90, 400, 120); P(x + 270, 310, 120); S(x + 150, 340); S(x + 330, 250); return 520; },
        jelly(x) { Gd(x, 460); st.jellies.push({ x0: x + 110, x1: x + 390, x: x + 250, dir: 1, sq: 0 }); S(x + 250, 330); return 460; },
        spring(x) { Gd(x, 480); st.springs.push({ x: x + 120, t: 0 }); P(x + 230, 220, 190); for (let i = 0; i < 3; i++) S(x + 275 + i * 50, 170); return 480; },
        gap(x) { Gd(x, 200); for (let i = 0; i < 3; i++) S(x + 225 + i * 45, 380 - [0, 30, 0][i]); return 340; },
        lift(x) { Gd(x, 140); st.plats.push({ x: x + 180, y: 430, w: 140, x0: x + 180, x1: x + 390, dir: 1 }); for (let i = 0; i < 3; i++) S(x + 250 + i * 80, 370); return 580; },
        hop(x) { Gd(x, 160); P(x + 230, 430, 110); P(x + 410, 380, 110); S(x + 285, 370); S(x + 465, 320); return 590; }
      };
      const pool = LIFTS ? ['lift', 'flat', 'lift', 'steps', 'lift', 'jelly'] : [['flat', 'steps', 'jelly', 'spring', 'steps', 'jelly'], ['flat', 'steps', 'jelly', 'spring', 'gap', 'hop'], ['steps', 'jelly', 'spring', 'gap', 'hop', 'hop', 'gap']][L];
      st.ride = null;
      let x = 0, last = ''; Gd(0, 500); x = 500;
      for (let i = 0; i < 12; i++) { let k; do k = pool[Math.floor(Math.random() * pool.length)]; while (k === last); last = k; x += C[k](x); }
      Gd(x, 700); st.bx = x + 380; st.len = x + 700;
      st.x = 120; st.y = GY; st.vx = st.vy = 0; st.on = true; st.sx = 120; st.sy = GY; st.cam = 0; st.bub = 0; st.phase = 'run';
    }
    function puff(x, y, col, n, v) { for (let i = 0; i < n; i++) st.fx.push({ x, y, vx: (Math.random() - .5) * v, vy: -Math.random() * v * .8, col, life: .5 + Math.random() * .6, r: 4 + Math.random() * 6 }); }
    const jumpPress = () => { st.buffer = .14; st.jumpHeld = true; }, jumpRelease = () => { st.jumpHeld = false; if (st.vy < -300) st.vy *= .5; };

    function finish() {
      st.phase = 'done'; st.vx = 0; api.sfx('good'); again.hidden = false;
      for (let i = 0; i < 60; i++) st.fx.push({ x: st.bx - 300 + Math.random() * 600, y: 100 + Math.random() * 200, vx: (Math.random() - .5) * 220, vy: -Math.random() * 200, col: COLS[i % 4], life: 2 + Math.random(), r: 6 + Math.random() * 5 });
      const prev = api.best(st.n); done.hidden = false;
      api.say((prev && st.n > prev ? '¡Superaste tu marca! ' : '') + '¡Llegaste al globo! ¿Otro camino?'); mark = Math.max(prev, st.n);
      pass();
      api.after(900, () => {
        if (LIFTS) api.discover('tabla', '🛗', 'Esperar el momento', 'Si algo se mueve, conviene mirar su ritmo y saltar cuando viene, no cuando se va. Y al subirte, te lleva.');
        if (st.sprung) api.discover('resorte', '🌀', '¡Resorte!', 'Los resortes te lanzan muy alto. Así se llega a las plataformas de arriba.');
        if (st.squished >= 2) api.discover('gelatina', '🍮', 'Rebota en la gelatina', 'Si caes encima de una gelatina, rebotas. Si la tocas de lado, solo te empuja un poquito.');
        api.discover('globo', '🎈', '¡Al globo!', 'Caminar, saltar y volver a intentar. Si caes, empiezas el camino otra vez.');
      });
    }

    function publish() {   // para las pruebas automáticas: distancia al borde del piso que pisa y a la gelatina más cercana por delante
      let edge = 9999; if (st.on) { let end = st.x; for (let k = 0; k < 12; k++) { const p = st.plats.find(p => p.y === st.y && p.x <= end + 30 && p.x + p.w > end + 1); if (!p) break; end = p.x + p.w; } edge = Math.round(end - st.x); }
      const j = st.jellies.filter(j => j.sq <= 0 && j.x > st.x).map(j => j.x - st.x).sort((a, b) => a - b)[0];
      const m = st.plats.find(p => p.dir && p.x + p.w > st.x - 20);
      api.stage.dataset.l = JSON.stringify({ lift: m ? Math.round(m.x - st.x) : 9999, end: m ? (m.x >= m.x1 - 14 ? 1 : 0) : 0, ride: st.ride ? 1 : 0, x: Math.round(st.x), y: Math.round(st.y), on: st.on ? 1 : 0, edge, jel: j == null ? 9999 : Math.round(j), fell: st.fell, phase: st.phase });
    }
    function step(dt) {
      publish();
      for (const p of st.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; }
      st.fx = st.fx.filter(p => p.life > 0);
      for (const j of st.jellies) { j.sq = Math.max(0, j.sq - dt); if (j.sq <= 0) { j.x += j.dir * 60 * dt; if (j.x > j.x1) j.dir = -1; if (j.x < j.x0) j.dir = 1; } }
      for (const p of st.plats) if (p.dir) { const before = p.x; p.x += p.dir * 85 * dt; if (p.x > p.x1) { p.x = p.x1; p.dir = -1; } if (p.x < p.x0) { p.x = p.x0; p.dir = 1; } if (st.ride === p && st.on) st.x += p.x - before; }
      for (const s of st.springs) s.t = Math.max(0, s.t - dt * 3);
      if (st.phase === 'done') { st.lift += dt; st.x += (st.bx - st.x) * Math.min(1, dt * 5); st.y = GY - Math.min(260, Math.max(0, st.lift - .6) * 90); st.cam += (Math.max(0, Math.min(st.len - 1000, st.x - 500)) - st.cam) * Math.min(1, dt * 3); return; }
      if (st.bub > 0) { st.bub -= dt; st.y += 110 * dt; st.vy = 0; st.vx = 0; if (st.bub <= 0) { api.sfx('pop'); puff(st.x, st.y - 30, '#d9f2ff', 12, 260); } }
      else {
        const dir = (st.right ? 1 : 0) - (st.left ? 1 : 0); if (dir) st.face = dir;
        st.vx += (dir * 270 - st.vx) * Math.min(1, dt * (st.on ? 12 : 6));
        st.buffer -= dt; st.coyote = st.on ? .1 : st.coyote - dt;
        if (st.buffer > 0 && st.coyote > 0) { st.vy = -770; st.on = false; st.coyote = 0; st.buffer = 0; api.sfx('pop'); puff(st.x, st.y, 'rgba(255,255,255,.8)', 5, 140); if (!st.jumpHeld) st.vy *= .7; }
        const py = st.y; st.vy = Math.min(1100, st.vy + G * dt); st.x = Math.max(24, Math.min(st.len - 24, st.x + st.vx * dt)); st.y += st.vy * dt;
        let on = false;
        if (st.vy >= 0) for (const p of st.plats) if (st.x + 14 > p.x && st.x - 14 < p.x + p.w && py <= p.y + 2 && st.y >= p.y) { st.y = p.y; if (!st.on && st.vy > 300) { api.sfx('tap'); puff(st.x, p.y, 'rgba(255,255,255,.7)', 5, 120); } st.vy = 0; on = true; st.sx = Math.max(p.x + 24, Math.min(p.x + p.w - 24, st.x)); st.sy = p.y; break; }
        st.ride = on ? st.plats.find(p => p.dir && p.y === st.y && st.x + 14 > p.x && st.x - 14 < p.x + p.w) || null : null;
        st.on = on; if (on && Math.abs(st.vx) > 30) st.walk += Math.abs(st.vx) * dt / 22;
        if (on && st.y === GY) for (const s of st.springs) if (Math.abs(st.x - s.x - 25) < 32) { st.vy = -1160; st.on = false; s.t = 1; st.sprung++; api.sfx('go'); puff(s.x + 25, GY, '#ffc93c', 10, 300); }
        for (const j of st.jellies) {
          if (Math.abs(st.x - j.x) > 44 || st.y < GY - 44 || st.y > GY + 4) continue;
          if (st.vy > 120 && j.sq <= 0) { st.vy = -640; j.sq = 1.6; st.squished++; api.sfx('drop'); puff(j.x, GY - 20, '#ff8fb1', 12, 300); }
          else if (j.sq <= 0 && st.on) { st.vx = (st.x < j.x ? -1 : 1) * 320; st.vy = -330; st.on = false; j.sq = .5; api.sfx('tap'); }
        }
        if (st.y > 700) { // rescate: vuelve al último lugar firme; a la tercera caída en el mismo hueco, la burbuja lo cruza al otro lado
          /* perder: caer a un hueco termina el intento; la burbuja lo lleva de vuelta al inicio del mismo camino */
          st.x = 120; st.y = GY - 150; st.sx = 120; st.sy = GY; st.vx = 0; st.vy = 0; st.bub = 1.35; st.fell++; st.n = 0; st.stars.forEach(s => { s.hit = false; }); api.sfx('crash');
          api.say('¡Lupo cayó al hueco! Perdiste este intento. Empieza otra vez y salta antes del borde.');
        }
      }
      for (const s of st.stars) if (!s.hit && Math.abs(s.x - st.x) < 40 && Math.abs(s.y - (st.y - 30)) < 50) { s.hit = true; st.n++; api.sfx('star'); puff(s.x, s.y, '#ffc93c', 8, 260); }
      if (st.on && st.x > st.bx - 40 && st.y === GY) finish();
      st.cam += (Math.max(0, Math.min(st.len - 1000, st.x - 380 + st.face * 60)) - st.cam) * Math.min(1, dt * 4);
    }

    function star(ctx, x, y, r, t) {
      if (A.q > 1) { const g = ctx.createRadialGradient(x, y, r * .3, x, y, r * 2.2); g.addColorStop(0, 'rgba(255,230,120,.55)'); g.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, 7); ctx.fill(); }
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3 + x) * .2); ctx.fillStyle = A.vol(ctx, 0, 0, r, '#ffc93c'); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    function lupo(ctx, x, y, t) { // zorrito original: cuerpo redondo, orejas puntiagudas, cola con punta blanca
      const c = COLS[st.col], dark = A.tone(c, -.25), air = !st.on && st.phase === 'run', sw = st.on ? Math.sin(st.walk) : 0;
      /* su sombra cae en el piso o la tabla que tenga debajo */
      let floor = null; for (const p of st.plats) if (x + 14 > p.x && x - 14 < p.x + p.w && p.y >= y - 2 && (floor === null || p.y < floor)) floor = p.y;
      if (floor !== null && st.phase === 'run') { const h = Math.min(1, (floor - y) / 260); A.shadow(ctx, x, floor + 2, 34 - h * 16, .5 - h * .3); }
      ctx.save(); ctx.translate(x, y); ctx.scale(st.face, 1); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.fillStyle = A.lin(ctx, -30, -50, -20, -16, A.tone(c, .25), dark); ctx.beginPath(); ctx.moveTo(-14, -18); ctx.quadraticCurveTo(-46, -22 - (air ? 14 : 0), -40, -46); ctx.quadraticCurveTo(-24, -40, -12, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = A.vol(ctx, -39, -43, 7, '#f4f4f8'); ctx.beginPath(); ctx.arc(-39, -43, 6, 0, 7); ctx.fill();
      ctx.fillStyle = INK; for (const s of [-1, 1]) { A.rr(ctx, s * 9 - 6 + (air ? s * 3 : sw * s * 7), -8 - (air ? 6 : 0), 12, 10, 4); ctx.fill(); }
      ctx.fillStyle = A.vol(ctx, 0, -30, 25, c); ctx.beginPath(); ctx.ellipse(0, -30, 21, 24, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = A.vol(ctx, 4, -22, 13, '#f7f3ea'); ctx.beginPath(); ctx.ellipse(4, -22, 11, 13, 0, 0, 7); ctx.fill();
      for (const s of [-1, 1]) { ctx.fillStyle = A.lin(ctx, s * 14 - 6, -70, s * 14 + 8, -50, A.tone(c, .25), dark); ctx.beginPath(); ctx.moveTo(s * 14 - 6, -50); ctx.lineTo(s * 13, -74); ctx.lineTo(s * 14 + 8, -50); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd9c2'; ctx.beginPath(); ctx.moveTo(s * 14 - 1, -53); ctx.lineTo(s * 13.5, -66); ctx.lineTo(s * 14 + 4, -53); ctx.fill(); }
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(4, -40, 3.5, 0, 7); ctx.arc(16, -40, 3.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(20, -32, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, -41.5, 1.3, 0, 7); ctx.arc(17, -41.5, 1.3, 0, 7); ctx.fill();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(11, -30, 6, .2, Math.PI - .2); ctx.stroke();
      ctx.restore();
      if (st.bub > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.fillStyle = 'rgba(190,235,255,.35)'; ctx.beginPath(); ctx.arc(x, y - 34, 52, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y - 34, 41, 3.6, 4.5); ctx.stroke(); }
    }

    /* ---------- paisaje en capas: lo lejano se mueve menos ---------- */
    function scenery(ctx, c, t) {
      const q = A.q, wrap = (x, w) => ((x % w) + w) % w - 150;
      if (q > 1) { const sx = 850, sy = 110, col = L === 2 ? '220,225,255' : '255,240,170', g = ctx.createRadialGradient(sx, sy, 10, sx, sy, 150); g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(.22, `rgba(${col},.75)`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(sx - 150, sy - 150, 300, 300); }
      if (L === 2 && q) for (let i = 0; i < 40; i++) { ctx.globalAlpha = .4 + .5 * Math.abs(Math.sin(t * 1.3 + i)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc((i * 263) % 1000, (i * 137) % 260 + 10, 1 + i % 3 * .7, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      for (let i = 0; i < 4; i++) A.cloud(ctx, ((i * 330 - c * .12) % 1320 + 1320) % 1320 - 160, 70 + (i % 2) * 70, .8 + (i % 3) * .2, 'rgba(255,255,255,.8)');
      if (L === 1) { ctx.fillStyle = A.lin(ctx, 0, 330, 0, 480, '#4fc3d9', '#1f7fa8'); ctx.fillRect(0, 350, 1000, 250); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; for (let i = 0; i < 16; i++) { const x = wrap(i * 97 - c * .15 + Math.sin(t + i) * 12, 1300), y = 372 + (i % 4) * 30; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y); ctx.stroke(); } }
      for (const [speed, base, col, amp] of [[.18, 440, A.tone(W.hill, -.12), 70], [.3, 480, W.hill, 50]]) {
        if (L === 1) break;   // en la playa, el fondo es el mar
        ctx.fillStyle = A.lin(ctx, 0, base - amp - 60, 0, base + 60, A.tone(col, .18), A.tone(col, -.2)); ctx.beginPath(); ctx.moveTo(0, 600);
        for (let x = 0; x <= 1000; x += 20) { const u = x + c * speed; ctx.lineTo(x, base - amp * (.6 + .4 * Math.sin(u / 170)) - 16 * Math.sin(u / 53 + base)); }
        ctx.lineTo(1000, 600); ctx.fill();
      }
      /* árboles del bosque, palmeras de la playa o islas entre las nubes */
      for (let i = 0; i < 6; i++) {
        const x = wrap(i * 270 - c * .45, 1620), h = 90 + (i * 37) % 60;
        ctx.strokeStyle = INK; ctx.lineWidth = 3;
        if (L === 0) { ctx.fillStyle = A.lin(ctx, x - 8, 0, x + 8, 0, '#9a6a44', '#5d3d25'); ctx.fillRect(x - 8, 500 - h, 16, h); for (const [dx, dy, r] of [[-28, 14, 30], [28, 10, 32], [0, -14, 40]]) { ctx.fillStyle = A.vol(ctx, x + dx, 500 - h + dy, r, i % 2 ? '#4ea65a' : '#3f9450'); ctx.beginPath(); ctx.arc(x + dx, 500 - h + dy, r, 0, 7); ctx.fill(); } }
        else if (L === 1) { if (i % 2) continue; const tx = x + 26, ty = 440 - h; ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, 510); ctx.quadraticCurveTo(x + 4, 470 - h / 2, tx, ty); ctx.stroke(); ctx.strokeStyle = '#2f9e5b'; ctx.lineWidth = 11; for (const a of [-2.9, -2.2, -1.2, -.4, .2]) { ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * 45, ty + Math.sin(a) * 45 - 14, tx + Math.cos(a) * 72, ty + Math.sin(a) * 34 + 14 + Math.sin(t + i) * 3); ctx.stroke(); } }
        else { const y = 330 + (i * 53) % 110 + Math.sin(t * .7 + i) * 8; ctx.fillStyle = A.lin(ctx, 0, y, 0, y + 46, '#a99bf0', '#6b5bd6'); ctx.beginPath(); ctx.moveTo(x - 50, y); ctx.lineTo(x + 50, y); ctx.lineTo(x + 8, y + 46); ctx.closePath(); ctx.fill(); ctx.fillStyle = A.vol(ctx, x, y - 4, 56, '#e9e6ff'); ctx.beginPath(); ctx.ellipse(x, y, 56, 13, 0, 0, 7); ctx.fill(); }
      }
    }
    function ground(ctx, p, c) {
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      if (p.g) {
        const x0 = Math.max(p.x, c - 40), x1 = Math.min(p.x + p.w, c + 1040);
        ctx.beginPath(); ctx.rect(p.x, GY, p.w, 110); ctx.fillStyle = A.lin(ctx, 0, GY, 0, GY + 100, A.tone(W.soil, .08), A.tone(W.soil, -.45)); ctx.fill(); A.grain(ctx, .25);
        if (A.q) for (let x = Math.ceil(x0 / 46) * 46; x < x1 - 12; x += 46) { ctx.fillStyle = A.tone(W.soil, x % 92 ? .2 : -.3); ctx.beginPath(); ctx.ellipse(x + 8, GY + 44 + (x % 138) / 3, 9, 6, x % 5, 0, 7); ctx.fill(); }
        ctx.fillStyle = A.lin(ctx, 0, GY - 4, 0, GY + 22, A.tone(W.top, L === 2 ? 0 : .25), A.tone(W.top, -.22)); A.rr(ctx, p.x - 4, GY - 4, p.w + 8, 26, 10); ctx.fill(); ctx.stroke();
        if (A.q && L === 0) { ctx.strokeStyle = '#3f8f3a'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = Math.ceil(x0 / 34) * 34; x < x1 - 8; x += 34) { ctx.moveTo(x, GY - 4); ctx.lineTo(x - 3, GY - 13); ctx.moveTo(x, GY - 4); ctx.lineTo(x + 5, GY - 11); } ctx.stroke(); }
      } else {
        ctx.fillStyle = 'rgba(20,26,40,.18)'; A.rr(ctx, p.x + 8, p.y + 14, p.w, 24, 10); ctx.fill();
        ctx.fillStyle = A.lin(ctx, 0, p.y, 0, p.y + 24, A.tone(W.plat, .1), A.tone(W.plat, -.32)); A.rr(ctx, p.x, p.y, p.w, 24, 10); ctx.fill(); A.grain(ctx, .2); ctx.stroke();
        ctx.fillStyle = A.tone(W.top, L === 2 ? 0 : .1); A.rr(ctx, p.x + 2, p.y - 2, p.w - 4, 10, 5); ctx.fill();
        if (A.q && L < 2) { ctx.fillStyle = A.tone(W.plat, -.45); for (const x of [p.x + 10, p.x + p.w - 10]) { ctx.beginPath(); ctx.arc(x, p.y + 15, 3, 0, 7); ctx.fill(); } }
      }
    }
    const meter = A.meter();

    /* ---- controles: flechas que se mantienen apretadas + botón grande de salto ---- */
    function hold(b, down, up) {
      b.style.touchAction = 'none'; b.style.webkitUserSelect = 'none'; b.style.webkitTouchCallout = 'none'; b.style.minWidth = '92px'; b.style.minHeight = '76px';
      b.addEventListener('pointerdown', e => { e.preventDefault(); down(); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, up);
      b.addEventListener('contextmenu', e => e.preventDefault());
      return b;
    }
    const bl = hold(api.button('⬅️', '', () => {}), () => { st.left = true; }, () => { st.left = false; }), br = hold(api.button('➡️', '', () => {}), () => { st.right = true; }, () => { st.right = false; });
    bl.setAttribute('aria-label', 'Izquierda'); br.setAttribute('aria-label', 'Derecha');
    const bj = hold(api.button('⤴️', 'Saltar', () => {}, 'go'), jumpPress, jumpRelease); bj.style.minWidth = '150px'; bj.style.marginLeft = '40px';
    const tint = api.button('🎨', 'Color', () => { st.col = (st.col + 1) % COLS.length; api.sfx('tap'); });
    let mark = api.mark();
    const done = api.button('🏠', 'Terminar', () => api.home()); done.hidden = true;
    const again = api.button('🔁', 'Otro', () => { again.hidden = true; done.hidden = true; onward.hidden = true; build(); api.sfx('go'); }); again.hidden = true;
    api.controls.append(path.button, bl, br, tint, again, onward, done, bj);
    const kd = e => { if (e.key === 'ArrowLeft') st.left = true; else if (e.key === 'ArrowRight') st.right = true; else if ((e.key === ' ' || e.key === 'ArrowUp') && !e.repeat) jumpPress(); else return; e.preventDefault(); };
    const ku = e => { if (e.key === 'ArrowLeft') st.left = false; else if (e.key === 'ArrowRight') st.right = false; else if (e.key === ' ' || e.key === 'ArrowUp') jumpRelease(); };
    addEventListener('keydown', kd); addEventListener('keyup', ku);

    const scene = api.scene({
      label: 'Lupo, un zorrito, camina por un camino con plataformas, gelatinas, resortes y estrellas hasta un globo',
      down: jumpPress, up: jumpRelease,
      draw(ctx, t, dt) {
        meter(dt); step(Math.min(dt, .04));
        const c = st.cam, g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, W.sky[0]); g.addColorStop(1, W.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600);
        /* final con drama (solo decorado): cerca del globo cae la tarde y el globo enciende su llama */
        const dusk = Math.min(1, Math.max(0, 1 - (st.bx - st.x - 300) / 2400));
        if (dusk > 0) { const d = ctx.createLinearGradient(0, 0, 0, 600); d.addColorStop(0, `rgba(90,60,150,${dusk * .5})`); d.addColorStop(1, `rgba(255,120,60,${dusk * .55})`); ctx.fillStyle = d; ctx.fillRect(0, 0, 1000, 600); }
        scenery(ctx, c, t);
        ctx.save(); ctx.translate(-c, 0);
        for (const p of st.plats) if (p.x + p.w >= c - 20 && p.x <= c + 1020) ground(ctx, p, c);
        for (const s of st.springs) { const h = 26 - s.t * 14 + (s.t > 0 ? Math.sin(s.t * 20) * 6 : 0); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i <= 4; i++) ctx.lineTo(s.x + (i % 2 ? 40 : 10), GY - h * i / 4); ctx.stroke(); ctx.strokeStyle = '#d7dde8'; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.fillStyle = A.lin(ctx, 0, GY - h - 12, 0, GY - h, '#ff6b74', '#a81f33'); A.rr(ctx, s.x, GY - h - 12, 50, 12, 5); ctx.fill(); ctx.stroke(); }
        for (const j of st.jellies) { const q = j.sq > 0 ? .45 + .1 * Math.sin(t * 30) * Math.min(1, j.sq) : 1 + Math.sin(t * 6 + j.x) * .06; A.shadow(ctx, j.x, GY + 3, 38); ctx.fillStyle = A.vol(ctx, j.x, GY - 16 * q, 34, '#ff8fb1'); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(j.x, GY, 26 / Math.sqrt(q), 40 * q, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(j.x - 11, GY - 30 * q, 6, 3.5, -.6, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(j.x - 8, GY - 20 * q, 3.5, 0, 7); ctx.arc(j.x + 8, GY - 20 * q, 3.5, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(j.x, GY - 14 * q, 5, .2, Math.PI - .2); ctx.stroke(); }
        for (const s of st.stars) if (!s.hit && s.x > c - 40 && s.x < c + 1040) star(ctx, s.x, s.y + Math.sin(t * 3 + s.x) * 5, 20, t);
        /* globo de llegada: sube con Lupo dentro */
        const by = GY - Math.min(260, Math.max(0, st.lift - .6) * 90); ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(st.bx - 34, by - 50); ctx.lineTo(st.bx - 50, by - 150); ctx.moveTo(st.bx + 34, by - 50); ctx.lineTo(st.bx + 50, by - 150); ctx.stroke();
        ctx.fillStyle = A.vol(ctx, st.bx, by - 210, 100, '#e63946'); ctx.beginPath(); ctx.ellipse(st.bx, by - 210, 90, 100, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = A.vol(ctx, st.bx, by - 210, 98, '#ffc93c'); ctx.beginPath(); ctx.ellipse(st.bx, by - 210, 36, 98, 0, 0, 7); ctx.fill(); ctx.stroke();
        if (dusk > .5) { const f = 26 + 10 * Math.sin(t * 17) + 6 * Math.sin(t * 29); ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.moveTo(st.bx - 13, by - 62); ctx.quadraticCurveTo(st.bx, by - 62 - f * 2, st.bx + 13, by - 62); ctx.fill(); ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(st.bx - 6, by - 62); ctx.quadraticCurveTo(st.bx, by - 62 - f, st.bx + 6, by - 62); ctx.fill(); }
        lupo(ctx, st.x, st.y, t);
        ctx.fillStyle = A.lin(ctx, st.bx - 40, 0, st.bx + 40, 0, '#dfa763', '#96602b'); A.rr(ctx, st.bx - 40, by - 50, 80, 50, 8); ctx.fill(); A.grain(ctx, .35); ctx.stroke();
        for (const p of st.fx) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1; ctx.restore();
        star(ctx, 46, 44, 22, 0); ctx.fillStyle = INK; ctx.font = '800 40px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(st.n, 80, 46); if (mark) { ctx.font = '800 24px Nunito, sans-serif'; ctx.fillText('🚩 ' + mark, 150, 48); }
        ctx.fillStyle = 'rgba(255,255,255,.5)'; A.rr(ctx, 300, 36, 400, 14, 7); ctx.fill(); ctx.fillStyle = '#ffc93c'; A.rr(ctx, 300, 36, Math.max(14, 400 * Math.min(1, st.x / st.bx)), 14, 7); ctx.fill();
      }
    });

    build();
    api.intro(LIFTS ? 'Las tablas se mueven. Espera a que se acerque, salta encima y deja que te lleve.' : L === 2 ? 'Un camino entre las nubes. Hay muchos huecos: salta antes del borde.' : 'Usa las flechas para caminar y el botón grande para saltar. ¡Lleva a Lupo hasta el globo!');
    return { destroy() { scene.destroy(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
  }
});
