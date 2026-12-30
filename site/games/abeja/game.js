/* La abeja Zum — juego de pura diversión: cada toquecito es un aleteo que la impulsa hacia arriba; sin toques, cae.
   Vuela sola hacia la derecha, pasa por los huecos entre las flores y las enredaderas, y junta bolitas de polen (puntos).
   Chocar con un tallo o con el suelo pierde el vuelo y se vuelve a empezar; sin vidas ni reloj. Cada vuelo termina en la colmena (pausa natural).
   Camino de etapas: el vuelo · día de viento (entre flores sopla el viento hacia arriba o hacia abajo y hay que aletear menos o más).
   Lo único real que cuenta: las abejas van de flor en flor juntando polen y néctar y lo llevan a la colmena. El vuelo no imita el de una abeja de verdad. */
WE.register('abeja', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';   // 0 Jardín · 1 Pradera · 2 Bosque
    const TX = 260, SPEED = 170, GAP = [310, 255, 220][L], N = [8, 11, 14][L], STEP = 390, FIRST = 1000, LEN = FIRST + N * STEP + 500, FLOOR = 560;
    const path = api.path([['🐝', 'El vuelo'], ['🍃', 'Día de viento']], () => api.setLevel(L)), WIND = path.at === 1;
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go'); onward.hidden = true;
    const st = { phase: 'ready', cam: 0, y: 300, vy: 0, flap: 0, pts: 0, gates: [], pol: [], fx: [], doneT: 0, falls: 0, spin: 0 };

    function build() {
      st.gates = []; st.pol = []; st.fx = []; st.cam = 0; st.pts = 0; st.vy = 0; st.y = 300; st.doneT = 0; st.spin = 0;
      let y = 300;
      for (let i = 0; i < N; i++) {
        y = Math.max(GAP / 2 + 50, Math.min(FLOOR - GAP / 2 - 40, y + (Math.random() - .5) * [200, 260, 300][L]));
        const x = FIRST + i * STEP, prev = i ? st.gates[i - 1].y : 300; st.gates.push({ x, y, col: i % 4 });
        st.pol.push({ x, y });
        for (let k = 1; k <= 2; k++) st.pol.push({ x: x - STEP * k / 3, y: y + (prev - y) * k / 3 });   // camino de polen entre un hueco y el siguiente
      }
      st.gusts = WIND ? st.gates.slice(1).map((g, i) => ({ x: g.x - STEP / 2, d: i % 2 ? 1 : -1 })) : [];   // -1 sube, 1 baja
    }
    function puff(x, y, col, n, v) { for (let i = 0; i < n; i++) st.fx.push({ x, y, vx: (Math.random() - .5) * v, vy: (Math.random() - .5) * v, col, life: .4 + Math.random() * .5, r: 3 + Math.random() * 5 }); }

    function tap() {
      if (st.phase === 'ready') { st.phase = 'run'; api.sfx('go'); }
      if (st.phase !== 'run') return;
      st.vy = -370; st.flap = 1; api.sfx('tap');
    }
    function finish() {
      st.phase = 'done'; api.sfx('good'); again.hidden = false; done.hidden = false; st.falls = 0;
      const prev = api.best(st.pts); mark = Math.max(prev, st.pts);
      api.say((prev && st.pts > prev ? '¡Superaste tu marca! ' : '') + '¡Llegaste a la colmena! ¿Otro vuelo?');
      if (WIND || !path.isDone(0)) path.done(); onward.hidden = !path.more;
      api.after(900, () => {
        if (WIND) return api.discover('aire', '🍃', 'El aire también empuja', 'El viento es aire en movimiento y empuja lo que vuela. Las abejas vuelan menos cuando hay mucho viento.');
        if (L === 2) api.discover('bosque', '🌳', 'Vuelo de experta', 'Cruzaste el bosque por los huecos más angostos. ¡Qué buen ritmo con el dedo!');
        if (st.pts >= 10) api.discover('polen', '🌼', 'De flor en flor', 'Las abejas de verdad van de flor en flor juntando polen y néctar, y lo llevan a su colmena.');
        api.discover('colmena', '🍯', 'Toquecitos', 'Cada toque es un aleteo que empuja hacia arriba. Con toques seguidos subes; si esperas un poquito, bajas.');
      });
    }
    /* perder: chocar con un tallo, una enredadera o el suelo termina el vuelo; se vuelve a empezar (sin vidas ni castigo acumulado) */
    function lose(wx) {
      st.phase = 'lost'; st.falls++; st.spin = 1; api.sfx('crash'); puff(wx, st.y, '#ffc93c', 18, 380);
      api.say(st.falls >= 3 ? 'Toquecitos suaves y seguidos. No dejes de aletear.' : '¡Zum chocó! Perdiste este vuelo. Toca muchas veces para pasar por el hueco.');
      api.after(2200, () => { if (st.phase === 'lost') { build(); st.phase = 'ready'; } });
    }
    function step(dt) {
      const wx = st.cam + TX, next = st.gates.find(g => g.x + 60 > wx);
      api.stage.dataset.b = JSON.stringify({ y: Math.round(st.y), vy: Math.round(st.vy), phase: st.phase, pts: st.pts, target: next ? Math.round(next.y) : 300, falls: st.falls });   // para las pruebas automáticas
      for (const p of st.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } st.fx = st.fx.filter(p => p.life > 0);
      st.flap = Math.max(0, st.flap - dt * 5); if (st.spin > 0) st.spin = Math.max(0, st.spin - dt * 1.5);
      if (st.phase === 'lost') { st.vy += 1100 * dt; st.y = Math.min(FLOOR - 20, st.y + st.vy * dt); return; }
      if (st.phase === 'ready') { st.y = 300 + Math.sin(performance.now() / 300) * 10; st.flap = .5 + .5 * Math.sin(performance.now() / 60); return; }
      const run = st.phase === 'run';
      if (run) st.cam += SPEED * dt; else { st.doneT += dt; st.cam += SPEED * Math.max(0, 1 - st.doneT / 1.5) * dt; }
      if (!run) { st.y += (300 - st.y) * Math.min(1, dt * 3); st.flap = .5 + .5 * Math.sin(performance.now() / 60); return; }
      const gust = st.gusts.find(q => Math.abs(q.x - wx) < 80);
      st.vy = Math.min(430, st.vy + (1100 + (gust ? gust.d * [420, 500, 560][L] : 0)) * dt); st.y += st.vy * dt;
      if (st.y < 34) { st.y = 34; st.vy = Math.max(0, st.vy); }
      if (st.y > FLOOR - 24 && st.cam > 200) { st.y = FLOOR - 24; return lose(wx); }
      if (st.y > FLOOR - 24) { st.y = FLOOR - 24; st.vy = -260; }   // al principio solo rebota: da tiempo de entender el toque
      for (const g of st.gates) if (Math.abs(g.x - wx) < 52 && Math.abs(st.y - g.y) > GAP / 2 - 22) return lose(wx);
      for (const p of st.pol) if (!p.hit && Math.abs(p.x - wx) < 60 && Math.hypot(p.x - wx, p.y - st.y) < 56) { p.hit = true; st.pts++; api.sfx('star'); puff(p.x, p.y, '#ffd84d', 7, 240); }
      if (wx > LEN - 420) finish();
    }

    const PET = ['#ff8fb1', '#e63946', '#b88cf0', '#ff9f43'];
    function gate(ctx, x, g) {
      const top = g.y - GAP / 2, bot = g.y + GAP / 2; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
      /* enredadera que cuelga de arriba */
      ctx.lineWidth = 4; ctx.fillStyle = '#3f9d58'; A.rr(ctx, x - 14, -10, 28, top - 14, 12); ctx.fill(); ctx.stroke();
      for (let y = 30; y < top - 40; y += 46) { const s = (y / 46 | 0) % 2 ? 1 : -1; ctx.fillStyle = '#6ccf7f'; ctx.beginPath(); ctx.ellipse(x + s * 26, y, 22, 11, s * .5, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#6ccf7f'; ctx.beginPath(); ctx.arc(x, top - 22, 30, 0, 7); ctx.fill(); ctx.stroke();
      /* flor que sube desde el suelo */
      ctx.fillStyle = '#3f9d58'; A.rr(ctx, x - 9, bot + 30, 18, 620 - bot, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PET[g.col]; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 26, bot + 30 + Math.sin(a) * 26, 17, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(x, bot + 30, 18, 0, 7); ctx.fill(); ctx.stroke();
    }
    function bee(ctx, x, y, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.max(-.45, Math.min(.6, st.vy / 700)) + st.spin * Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      /* las alas bajan con cada toque: se ve el aleteo que da el impulso */
      const w = -1 + st.flap * 1.5; ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(-4 + s * 9, -14); ctx.rotate(s * .25 + w * .7); ctx.beginPath(); ctx.ellipse(0, -18, 12, 22, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.ellipse(0, 0, 32, 23, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.clip(); ctx.fillStyle = INK; ctx.fillRect(-16, -30, 9, 60); ctx.fillRect(0, -30, 9, 60); ctx.restore();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(-31, -4); ctx.lineTo(-42, 0); ctx.lineTo(-31, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(20, -6, 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(22, -6, 3, 0, 7); ctx.fill();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(17, 6, 7, .2, 2.2); ctx.stroke(); ctx.restore();
    }
    function pollen(ctx, x, y, t) { ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y + Math.sin(t * 3 + x) * 4, 13, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(x - 4, y - 4 + Math.sin(t * 3 + x) * 4, 4, 0, 7); ctx.fill(); }

    let mark = api.mark();
    const done = api.button('🏠', 'Terminar', () => api.home()); done.hidden = true;
    const again = api.button('🔁', 'Otro', () => { again.hidden = true; done.hidden = true; onward.hidden = true; build(); st.phase = 'run'; api.sfx('go'); }, 'go');
    again.hidden = true; api.controls.append(path.button, again, onward, done);

    const scene = api.scene({
      label: 'Una abeja vuela hacia la derecha entre flores altas y enredaderas. Cada toque es un aleteo que la sube; sin toques, baja. Pasa por los huecos y junta polen',
      down: tap,
      draw(ctx, t, dt) {
        step(Math.min(dt, .05));
        const c = st.cam, g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, ['#8fd3ff', '#9fdcff', '#5fae8a'][L]); g.addColorStop(1, ['#eafaff', '#fff6d6', '#d9f2c4'][L]); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600);
        for (let i = 0; i < 5; i++) A.cloud(ctx, ((i * 290 - c * (.15 + (i % 3) * .1)) % 1400 + 1400) % 1400 - 180, 70 + (i * 83) % 240, .7 + (i % 3) * .3, 'rgba(255,255,255,.8)');
        for (const q of st.gusts) { const x = q.x - c; if (x < -100 || x > 1100) continue; ctx.fillStyle = q.d < 0 ? 'rgba(255,255,255,.3)' : 'rgba(58,120,200,.16)'; ctx.fillRect(x - 80, 0, 160, FLOOR); ctx.strokeStyle = 'rgba(22,38,74,.4)'; ctx.lineWidth = 7; ctx.lineCap = ctx.lineJoin = 'round';
          for (let i = 0; i < 6; i++) { const y = (((i * 110 + q.d * t * 160) % 540) + 540) % 540 + 10, xx = x + (i % 2 ? 34 : -34); ctx.beginPath(); ctx.moveTo(xx - 14, y - q.d * 12); ctx.lineTo(xx, y + q.d * 6); ctx.lineTo(xx + 14, y - q.d * 12); ctx.stroke(); } }
        for (const q of st.gates) { const x = q.x - c; if (x > -80 && x < 1080) gate(ctx, x, q); }
        ctx.fillStyle = '#7ccf6a'; ctx.fillRect(0, FLOOR, 1000, 40); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, FLOOR); ctx.lineTo(1000, FLOOR); ctx.stroke();
        /* colmena de llegada */
        const hx = LEN - 240 - c; if (hx < 1150) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx - 140, 70); ctx.lineTo(hx + 200, 50); ctx.stroke(); ctx.lineWidth = 4; ctx.fillStyle = '#f2a93b'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(hx, 110 + i * 44, [58, 82, 92, 82, 56][i], 26, 0, 0, 7); ctx.fill(); ctx.stroke(); } ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(hx - 10, 246, 20, 24, 0, 0, 7); ctx.fill(); }
        for (const p of st.pol) { const x = p.x - c; if (!p.hit && x > -30 && x < 1030) pollen(ctx, x, p.y, t); }
        for (const p of st.fx) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x - c, p.y, p.r, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
        bee(ctx, TX, st.y, t);
        ctx.fillStyle = 'rgba(255,255,255,.85)'; A.rr(ctx, 18, 14, mark ? 220 : 130, 64, 20); ctx.fill();
        pollen(ctx, 46, 44, 0); ctx.fillStyle = INK; ctx.font = '800 40px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(st.pts, 74, 46); if (mark) { ctx.font = '800 24px Nunito, sans-serif'; ctx.fillText('🚩 ' + mark, 150, 48); }
        ctx.fillStyle = 'rgba(255,255,255,.6)'; A.rr(ctx, 300, 36, 400, 14, 7); ctx.fill(); ctx.fillStyle = '#ffc93c'; A.rr(ctx, 300, 36, Math.max(14, 400 * Math.min(1, (c + TX) / (LEN - 420))), 14, 7); ctx.fill();
        if (st.phase === 'ready') { ctx.font = '800 44px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👆', 500, 430 + Math.abs(Math.sin(t * 6)) * 14); }
      }
    });

    build();
    api.intro(WIND ? 'Hoy hay viento. Las flechas dicen si el aire empuja hacia arriba o hacia abajo.' : L === 2 ? 'El bosque tiene huecos angostos. Toquecitos cortos y con calma.' : 'Cada toque es un aleteo y Zum sube. Si no tocas, baja. Pasa por los huecos y junta el polen.');
    return { destroy() { scene.destroy(); } };
  }
});
