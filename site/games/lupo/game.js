/* Lupo el saltarín — juego de plataformas de pura diversión con personaje original (un zorrito).
   Caminar, saltar, rebotar en gelatinas y resortes, juntar estrellas y llegar al globo.
   Sin vidas ni reloj. Caer a un hueco pierde el intento: una burbuja lo devuelve al inicio del camino. No pretende enseñar física. */
WE.register('lupo', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';   // 0 Bosque · 1 Playa · 2 Nubes
    const W = [
      { sky: ['#8fd3ff', '#d9f2ff'], top: '#7cc46a', soil: '#8a6a48', plat: '#c98f4a', hill: '#b9e4a0' },
      { sky: ['#ffb56e', '#ffe9c2'], top: '#f2d28a', soil: '#d9a95a', plat: '#e07a5f', hill: '#f6c98b' },
      { sky: ['#6b5bd6', '#c9b8ff'], top: '#ffffff', soil: '#e6e9ff', plat: '#ffffff', hill: '#8f7fe6' }
    ][L];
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
        hop(x) { Gd(x, 160); P(x + 230, 430, 110); P(x + 410, 380, 110); S(x + 285, 370); S(x + 465, 320); return 590; }
      };
      const pool = [['flat', 'steps', 'jelly', 'spring', 'steps', 'jelly'], ['flat', 'steps', 'jelly', 'spring', 'gap', 'hop'], ['steps', 'jelly', 'spring', 'gap', 'hop', 'hop', 'gap']][L];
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
      api.after(900, () => {
        if (st.sprung) api.discover('resorte', '🌀', '¡Resorte!', 'Los resortes te lanzan muy alto. Así se llega a las plataformas de arriba.');
        if (st.squished >= 2) api.discover('gelatina', '🍮', 'Rebota en la gelatina', 'Si caes encima de una gelatina, rebotas. Si la tocas de lado, solo te empuja un poquito.');
        api.discover('globo', '🎈', '¡Al globo!', 'Caminar, saltar y volver a intentar. Si caes, empiezas el camino otra vez.');
      });
    }

    function publish() {   // para las pruebas automáticas: distancia al borde del piso que pisa y a la gelatina más cercana por delante
      let edge = 9999; if (st.on) { let end = st.x; for (let k = 0; k < 12; k++) { const p = st.plats.find(p => p.y === st.y && p.x <= end + 30 && p.x + p.w > end + 1); if (!p) break; end = p.x + p.w; } edge = Math.round(end - st.x); }
      const j = st.jellies.filter(j => j.sq <= 0 && j.x > st.x).map(j => j.x - st.x).sort((a, b) => a - b)[0];
      api.stage.dataset.l = JSON.stringify({ x: Math.round(st.x), y: Math.round(st.y), on: st.on ? 1 : 0, edge, jel: j == null ? 9999 : Math.round(j), fell: st.fell, phase: st.phase });
    }
    function step(dt) {
      publish();
      for (const p of st.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; }
      st.fx = st.fx.filter(p => p.life > 0);
      for (const j of st.jellies) { j.sq = Math.max(0, j.sq - dt); if (j.sq <= 0) { j.x += j.dir * 60 * dt; if (j.x > j.x1) j.dir = -1; if (j.x < j.x0) j.dir = 1; } }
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
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3 + x) * .2); ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    function lupo(ctx, x, y, t) { // zorrito original: cuerpo redondo, orejas puntiagudas, cola con punta blanca
      const c = COLS[st.col], air = !st.on && st.phase === 'run', sw = st.on ? Math.sin(st.walk) : 0;
      ctx.save(); ctx.translate(x, y); ctx.scale(st.face, 1); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-14, -18); ctx.quadraticCurveTo(-46, -22 - (air ? 14 : 0), -40, -46); ctx.quadraticCurveTo(-24, -40, -12, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-39, -43, 6, 0, 7); ctx.fill();
      ctx.fillStyle = INK; for (const s of [-1, 1]) { A.rr(ctx, s * 9 - 6 + (air ? s * 3 : sw * s * 7), -8 - (air ? 6 : 0), 12, 10, 4); ctx.fill(); }
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -30, 21, 24, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(4, -22, 11, 13, 0, 0, 7); ctx.fill();
      ctx.fillStyle = c; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 14 - 6, -50); ctx.lineTo(s * 13, -74); ctx.lineTo(s * 14 + 8, -50); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(4, -40, 3.5, 0, 7); ctx.arc(16, -40, 3.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(20, -32, 3, 0, 7); ctx.fill();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(11, -30, 6, .2, Math.PI - .2); ctx.stroke();
      ctx.restore();
      if (st.bub > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.fillStyle = 'rgba(190,235,255,.4)'; ctx.beginPath(); ctx.arc(x, y - 34, 52, 0, 7); ctx.fill(); ctx.stroke(); }
    }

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
    const again = api.button('🔁', 'Otro', () => { again.hidden = true; done.hidden = true; build(); api.sfx('go'); }); again.hidden = true;
    api.controls.append(bl, br, tint, again, done, bj);
    const kd = e => { if (e.key === 'ArrowLeft') st.left = true; else if (e.key === 'ArrowRight') st.right = true; else if ((e.key === ' ' || e.key === 'ArrowUp') && !e.repeat) jumpPress(); else return; e.preventDefault(); };
    const ku = e => { if (e.key === 'ArrowLeft') st.left = false; else if (e.key === 'ArrowRight') st.right = false; else if (e.key === ' ' || e.key === 'ArrowUp') jumpRelease(); };
    addEventListener('keydown', kd); addEventListener('keyup', ku);

    const scene = api.scene({
      label: 'Lupo, un zorrito, camina por un camino con plataformas, gelatinas, resortes y estrellas hasta un globo',
      down: jumpPress, up: jumpRelease,
      draw(ctx, t, dt) {
        step(Math.min(dt, .04));
        const c = st.cam, g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, W.sky[0]); g.addColorStop(1, W.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600);
        /* final con drama (solo decorado): cerca del globo cae la tarde y el globo enciende su llama */
        const dusk = Math.min(1, Math.max(0, 1 - (st.bx - st.x - 300) / 2400));
        if (dusk > 0) { const d = ctx.createLinearGradient(0, 0, 0, 600); d.addColorStop(0, `rgba(90,60,150,${dusk * .5})`); d.addColorStop(1, `rgba(255,120,60,${dusk * .55})`); ctx.fillStyle = d; ctx.fillRect(0, 0, 1000, 600); }
        for (let i = 0; i < 4; i++) A.cloud(ctx, ((i * 330 - c * .12) % 1320 + 1320) % 1320 - 160, 70 + (i % 2) * 70, .8 + (i % 3) * .2, 'rgba(255,255,255,.8)');
        ctx.save(); ctx.translate(-(c * .3 % 1000), 0); A.hills(ctx, 2000, 470, W.hill); ctx.restore();
        ctx.save(); ctx.translate(-c, 0);
        for (const p of st.plats) {
          if (p.x + p.w < c - 20 || p.x > c + 1020) continue; ctx.strokeStyle = INK; ctx.lineWidth = 4;
          if (p.g) { ctx.fillStyle = W.soil; ctx.fillRect(p.x, GY, p.w, 110); ctx.fillStyle = W.top; A.rr(ctx, p.x - 4, GY - 4, p.w + 8, 26, 10); ctx.fill(); ctx.stroke(); }
          else { ctx.fillStyle = W.plat; A.rr(ctx, p.x, p.y, p.w, 24, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = W.top; A.rr(ctx, p.x, p.y - 2, p.w, 10, 5); ctx.fill(); }
        }
        for (const s of st.springs) { const h = 26 - s.t * 14 + (s.t > 0 ? Math.sin(s.t * 20) * 6 : 0); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); for (let i = 0; i <= 4; i++) ctx.lineTo(s.x + (i % 2 ? 40 : 10), GY - h * i / 4); ctx.stroke(); ctx.fillStyle = '#e63946'; A.rr(ctx, s.x, GY - h - 12, 50, 12, 5); ctx.fill(); ctx.stroke(); }
        for (const j of st.jellies) { const q = j.sq > 0 ? .45 + .1 * Math.sin(t * 30) * Math.min(1, j.sq) : 1 + Math.sin(t * 6 + j.x) * .06; ctx.fillStyle = '#ff8fb1'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(j.x, GY, 26 / Math.sqrt(q), 40 * q, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(j.x - 8, GY - 20 * q, 3.5, 0, 7); ctx.arc(j.x + 8, GY - 20 * q, 3.5, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(j.x, GY - 14 * q, 5, .2, Math.PI - .2); ctx.stroke(); }
        for (const s of st.stars) if (!s.hit && s.x > c - 40 && s.x < c + 1040) star(ctx, s.x, s.y + Math.sin(t * 3 + s.x) * 5, 20, t);
        /* globo de llegada: sube con Lupo dentro */
        const by = GY - Math.min(260, Math.max(0, st.lift - .6) * 90); ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(st.bx - 34, by - 50); ctx.lineTo(st.bx - 50, by - 150); ctx.moveTo(st.bx + 34, by - 50); ctx.lineTo(st.bx + 50, by - 150); ctx.stroke();
        ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.ellipse(st.bx, by - 210, 90, 100, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.ellipse(st.bx, by - 210, 36, 98, 0, 0, 7); ctx.fill(); ctx.stroke();
        if (dusk > .5) { const f = 26 + 10 * Math.sin(t * 17) + 6 * Math.sin(t * 29); ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.moveTo(st.bx - 13, by - 62); ctx.quadraticCurveTo(st.bx, by - 62 - f * 2, st.bx + 13, by - 62); ctx.fill(); ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(st.bx - 6, by - 62); ctx.quadraticCurveTo(st.bx, by - 62 - f, st.bx + 6, by - 62); ctx.fill(); }
        lupo(ctx, st.x, st.y, t);
        ctx.fillStyle = '#c98f4a'; A.rr(ctx, st.bx - 40, by - 50, 80, 50, 8); ctx.fill(); ctx.stroke();
        for (const p of st.fx) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1; ctx.restore();
        star(ctx, 46, 44, 22, 0); ctx.fillStyle = INK; ctx.font = '800 40px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(st.n, 80, 46); if (mark) { ctx.font = '800 24px Nunito, sans-serif'; ctx.fillText('🚩 ' + mark, 150, 48); }
        ctx.fillStyle = 'rgba(255,255,255,.5)'; A.rr(ctx, 300, 36, 400, 14, 7); ctx.fill(); ctx.fillStyle = '#ffc93c'; A.rr(ctx, 300, 36, Math.max(14, 400 * Math.min(1, st.x / st.bx)), 14, 7); ctx.fill();
      }
    });

    build();
    api.intro(L === 2 ? 'Un camino entre las nubes. Hay muchos huecos: salta antes del borde.' : 'Usa las flechas para caminar y el botón grande para saltar. ¡Lleva a Lupo hasta el globo!');
    return { destroy() { scene.destroy(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
  }
});
