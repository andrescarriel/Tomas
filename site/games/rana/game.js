/* La rana saltarina: El pantano de los saltos imposibles (en vivo desde 2026-12-18).
   Modelo: recta numérica de casillas. El número de la casilla dice DÓNDE está la rana; el botón dice CUÁNTAS casillas avanza o retrocede.
   Un salto de n recorre n tramos (se ven uno por uno) pero solo aterriza en la casilla final: pasar por encima no es caer.
   La misma distancia se puede recorrer de varias maneras (1+3, 3+1, 2+2).
   Niveles, cinco pantallas cada uno: 0 Pantano (hasta 10, solo adelante) · 1 Río (saltos hacia atrás) · 2 Lago (hasta 20, saltos de 1, 2 y 5).
   Sin reloj, vidas ni puntos; fallar deja ver la distancia y se reintenta. */
WE.register('rana', {
  mount(api) {
    const A = api.art, INK = '#16264a', Y = 400, JC = ['#ff7a00', '#8338ec', '#2ec4b6', '#ff5d8f'];
    const L = api.level;
    const SCREENS = [
      [{ max: 5, frog: 1, fly: 3, jumps: 2 }, { max: 8, frog: 2, fly: 6, jumps: 2, croc: 4 }, { max: 8, frog: 2, fly: 6, jumps: 2, differ: true }, { max: 8, frog: 0, fly: 7, jumps: 3, croc: 3 }, { max: 10, frog: 1, fly: 9, jumps: 3, croc: 5 }],
      [{ max: 10, frog: 6, fly: 3, jumps: 1 }, { max: 10, frog: 7, fly: 2, jumps: 2 }, { max: 10, frog: 8, fly: 1, jumps: 3, croc: 5 }, { max: 10, frog: 9, fly: 4, jumps: 2, croc: 6 }, { max: 10, frog: 9, fly: 4, jumps: 2, differ: true }],
      [{ max: 20, frog: 0, fly: 10, jumps: 2 }, { max: 20, frog: 3, fly: 15, jumps: 3 }, { max: 20, frog: 2, fly: 14, jumps: 3, croc: 7 }, { max: 20, frog: 6, fly: 19, jumps: 4 }, { max: 20, frog: 6, fly: 19, jumps: 4, differ: true }]
    ][L];
    const STEPS = L === 2 ? [1, 2, 5] : [1, 2, 3], LAST = SCREENS.length - 1;
    const TEXT = [
      ['Toca un número. La rana salta esa cantidad de casillas.', 'Llega a la mosca en dos saltos. No caigas donde está el cocodrilo.', 'Llega otra vez en dos saltos, pero por un camino distinto.', 'Ahora tienes tres saltos. Cuida dónde caes.', 'La mosca está lejos. Piensa tus tres saltos.'],
      ['La mosca quedó atrás. Las flechas hacen saltar hacia atrás.', 'Vuelve hacia atrás en dos saltos.', 'Tres saltos hacia atrás. No caigas donde está el cocodrilo.', 'Dos saltos. Mira bien dónde espera el cocodrilo.', 'Llega otra vez, pero por un camino distinto.'],
      ['El lago llega hasta veinte. Ahora hay un salto de cinco.', 'Junta saltos grandes y pequeños para llegar.', 'No caigas donde está el cocodrilo. El orden de los saltos importa.', 'Cuatro saltos para una mosca muy lejana.', 'Llega otra vez, pero por un camino distinto.']
    ][L];
    const st = { s: 0, pos: 1, path: [], trails: [], anim: null, phase: 'play', prev: [1, 3], done: SCREENS.map(() => false), touched: false, snap: 0, tongue: 0, eaten: false, wig: 0, fx: [] };
    const C = () => SCREENS[st.s], X = i => 90 + i * 820 / C().max;
    const publish = () => { api.stage.dataset.r = JSON.stringify({ s: st.s, pos: st.pos, path: st.path, phase: st.phase, anim: !!st.anim, prev: st.prev, done: st.done, trails: st.trails.length }); };

    function start(s, keep) {   // keep: reintento (no borra pantallas hechas ni el camino anterior)
      st.s = s; const c = C(); st.pos = c.frog; st.path = []; st.trails = []; st.anim = null; st.phase = 'play'; st.snap = 0; st.tongue = 0; st.eaten = false;
      if (!keep) st.touched = false;
      show(); publish(); if (!keep) api.say(TEXT[s]);
    }
    function show() {
      const play = st.phase === 'play';
      jb.forEach(b => { b.hidden = !play; }); retry.hidden = !(st.phase === 'fail' || st.phase === 'croc' || st.phase === 'same');
      next.hidden = !(st.phase === 'won' && st.s < LAST); again.hidden = done.hidden = !(st.phase === 'won' && st.s === LAST);
    }
    function jump(n) {
      if (st.anim || st.phase !== 'play' || st.path.length >= C().jumps || st.pos + n > C().max || st.pos + n < 0) return;   // un toque doble durante el salto no cuenta
      st.touched = true; st.anim = { from: st.pos, n, t: 0, ticks: 0, col: JC[st.path.length] }; api.sfx('boing'); publish();
    }
    function land() {
      const a = st.anim, c = C(); st.anim = null; st.pos = a.from + a.n; st.path.push(a.n); st.trails.push({ from: a.from, n: a.n, col: a.col }); api.sfx('drop');
      if (c.croc === st.pos) { st.phase = 'croc'; st.snap = 1.2; api.sfx('splash'); api.say('¡Uy! Caíste donde está el cocodrilo. Prueba otros saltos.'); }
      else if (st.pos === c.fly) {
        if (c.differ && st.path.join() === st.prev.join()) { st.phase = 'same'; st.wig = .5; api.sfx('oops'); api.say('Ese es el mismo camino de antes. Busca uno distinto.'); }
        else win();
      } else if ((L !== 1 && st.pos > c.fly) || st.path.length >= c.jumps) { st.phase = 'fail'; st.wig = .5; api.sfx('oops'); api.say(L !== 1 && st.pos > c.fly ? 'Te pasaste. Mira cuántas casillas sobran.' : 'Se acabaron los saltos. Mira cuántas casillas faltan.'); }
      show(); publish();
    }
    function win() {
      st.phase = 'won'; st.done[st.s] = true; st.tongue = .001; api.sfx('good'); if (SCREENS[st.s + 1] && SCREENS[st.s + 1].differ) st.prev = st.path.slice();
      for (let i = 0; i < 18; i++) st.fx.push({ x: X(C().fly), y: Y - 80, vx: (Math.random() - .5) * 360, vy: -120 - Math.random() * 260, c: JC[i % 4], life: 1 + Math.random() * .6 });
      api.say(C().differ ? '¡Dos caminos distintos y la misma distancia!' : C().croc != null ? '¡Pasó por encima del cocodrilo sin caer!' : '¡Llegó! Mira las huellas de sus saltos.', false);
      api.after(1200, () => {
        if (L === 0 && st.s === 0) api.discover('salto', '🐸', 'Casilla y salto', 'El número de la casilla dice dónde estás. El salto dice cuántas casillas avanzas.');
        if (C().differ) api.discover('caminos', '👣', 'Varios caminos', 'La misma distancia se puede recorrer de varias maneras: 1 y 3, 3 y 1, 2 y 2.');
        if (L === 1) api.discover('atras', '↩️', 'Saltar hacia atrás', 'Hacia adelante los números crecen. Hacia atrás se hacen más pequeños.');
        if (L === 2 && st.s === LAST) api.discover('veinte', '🔢', 'Hasta veinte', 'Con saltos grandes se llega lejos en pocos saltos. Con los pequeños se ajusta el final.');
      });
    }
    const mk = n => { const a = Math.abs(n), back = n < 0, b = api.button(back ? '⬅' : '●'.repeat(a), String(a), () => jump(n)); if (!back) b.classList.add('go'); b.dataset.jump = n; b.setAttribute('aria-label', (back ? 'Saltar atrás ' : 'Saltar ') + a); b.style.minWidth = L === 1 ? '92px' : '110px'; b.style.fontSize = '30px'; return b; };
    const jb = (L === 1 ? [-3, -2, -1, 1, 2, 3] : STEPS).map(mk);
    const retry = api.button('🔁', 'Otra vez', () => { api.sfx('tap'); start(st.s, true); });
    const next = api.button('➡️', 'Siguiente', () => { api.sfx('tap'); start(st.s + 1); }, 'go');
    const again = api.button('🐸', 'Desde el inicio', () => { api.sfx('tap'); start(0); });
    const done = api.button('🏠', 'Terminar', () => api.home());
    api.controls.append(...jb, retry, next, again, done);

    const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
    const txt = (ctx, t, x, y, s, col) => { ctx.font = '800 ' + s + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y + s * .35); };
    const H = n => 46 + Math.abs(n) * 30;   // altura del arco de un salto de n casillas
    /* arco de un salto: de `from` avanzando `n`; `p` = parte recorrida (0..1); abajo = camino anterior (tenue, por debajo de los números) */
    function arc(ctx, from, n, p, col, below, alpha) {
      const x0 = X(from), x1 = X(from + n), y0 = below ? 506 : Y - 34, h = below ? -(12 + Math.abs(n) * 9) : H(n), m = Math.abs(n);
      ctx.globalAlpha = alpha; line(ctx, below ? 5 : 7, col); if (below) ctx.setLineDash([10, 9]);
      ctx.beginPath(); for (let k = 0; k <= 40 * p; k++) { const q = k / 40, x = x0 + (x1 - x0) * q, y = y0 - Math.sin(Math.PI * q) * h; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
      /* una huella por cada tramo recorrido: se cuentan */
      for (let i = 1; i <= m; i++) { const q = (i - .5) / m; if (q > p) break; const x = x0 + (x1 - x0) * q, y = y0 - Math.sin(Math.PI * q) * h; ctx.fillStyle = '#fff'; line(ctx, 3, col); ctx.beginPath(); ctx.arc(x, y, below ? 9 : 12, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, below ? 4 : 6, 0, 7); ctx.fill(); }
      if (p >= 1) { const x = (x0 + x1) / 2, y = y0 - h - (below ? -22 : 30); ctx.fillStyle = '#fff'; line(ctx, 3, col); ctx.beginPath(); ctx.arc(x, y, below ? 16 : 20, 0, 7); ctx.fill(); ctx.stroke(); txt(ctx, (n < 0 ? '←' : '') + m, x, y, below ? 22 : 26, col); }
      ctx.globalAlpha = 1;
    }
    function frog(ctx, x, y, sq, scared) {
      ctx.save(); ctx.translate(x, y); ctx.scale(1 + sq * .18, 1 - sq * .22); line(ctx);
      ctx.fillStyle = '#3fae49'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 26, 2, 16, 9, s * .5, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#56c75d'; ctx.beginPath(); ctx.ellipse(0, -14, 30, 24, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9f5c9'; ctx.beginPath(); ctx.ellipse(0, -6, 17, 11, 0, 0, 7); ctx.fill();
      for (const s of [-1, 1]) { ctx.fillStyle = '#56c75d'; ctx.beginPath(); ctx.arc(s * 15, -36, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 15, -37, scared ? 8 : 6.5, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(s * 15 + 1.5, -37, 3, 0, 7); ctx.fill(); }
      line(ctx, 3); ctx.beginPath(); if (scared) ctx.arc(0, -12, 6, 0, 7); else ctx.arc(0, -20, 12, .15 * Math.PI, .85 * Math.PI); ctx.stroke(); ctx.restore();
    }
    function croc(ctx, x, y, open) {
      line(ctx); ctx.fillStyle = '#2f8f5b';
      ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.ellipse(0, 8, 44, 17, 0, 0, 7); ctx.fill(); ctx.stroke();   // mandíbula de abajo
      ctx.rotate(-open * .7); ctx.beginPath(); ctx.ellipse(0, -6, 44, 15, 0, Math.PI, 0); ctx.lineTo(44, 0); ctx.lineTo(-44, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 11 - 4, 0); ctx.lineTo(i * 11, 8); ctx.lineTo(i * 11 + 4, 0); ctx.closePath(); ctx.fill(); line(ctx, 2); ctx.stroke(); }
      line(ctx); for (const s of [-1, 1]) { ctx.fillStyle = '#2f8f5b'; ctx.beginPath(); ctx.arc(s * 16 - 14, -20, 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(s * 16 - 14, -21, 4.5, 0, 7); ctx.fill(); }
      ctx.restore();
    }

    const scene = api.scene({
      label: 'Un pantano con hojas numeradas en fila, una rana, una mosca y, a veces, un cocodrilo. Los botones con números hacen saltar a la rana esa cantidad de casillas; las flechas, hacia atrás',
      draw(ctx, t, dt) {
        const c = C(), step = 820 / c.max, R = Math.min(40, step * .42);
        st.snap = Math.max(0, st.snap - dt); st.wig = Math.max(0, st.wig - dt); if (st.tongue > 0 && st.tongue < 1) { st.tongue = Math.min(1, st.tongue + dt * 4); if (st.tongue >= .5) st.eaten = true; }
        /* pantano */
        const g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#cfeefc'); g.addColorStop(.45, '#bfe8d8'); g.addColorStop(1, '#6fb7b0'); ctx.fillStyle = g; ctx.fillRect(-600, -300, 2200, 1200);
        ctx.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 6; i++) { const wx = (i * 190 + t * 12) % 1100 - 50; ctx.fillRect(wx, 330 + (i % 3) * 22, 70, 4); }
        line(ctx, 5, '#3d8b53'); for (const rx of [28, 52, 955, 978]) { ctx.beginPath(); ctx.moveTo(rx, 330); ctx.quadraticCurveTo(rx + Math.sin(t + rx) * 6, 250, rx + Math.sin(t * 1.3 + rx) * 10, 190); ctx.stroke(); }
        /* saltos disponibles: una casilla por salto, se llena al usarlo */
        for (let i = 0; i < c.jumps; i++) { const x = 60 + i * 64, used = st.path[i] != null || (st.anim && i === st.path.length); ctx.fillStyle = used ? JC[i] : '#fff'; line(ctx, 4); A.rr(ctx, x - 26, 24, 52, 52, 14); ctx.fill(); ctx.stroke(); if (st.path[i] != null) txt(ctx, (st.path[i] < 0 ? '←' : '') + Math.abs(st.path[i]), x, 50, 30, '#fff'); }
        for (let i = 0; i <= LAST; i++) { ctx.fillStyle = st.done[i] ? '#2fbf71' : i === st.s ? '#ffd60a' : '#fff'; line(ctx, 3); ctx.beginPath(); ctx.arc(960 - (LAST - i) * 30, 44, 10, 0, 7); ctx.fill(); ctx.stroke(); }
        /* recta: hojas con su número */
        line(ctx, 6, 'rgba(22,38,74,.35)'); ctx.beginPath(); ctx.moveTo(X(0), Y); ctx.lineTo(X(c.max), Y); ctx.stroke();
        for (let i = 0; i <= c.max; i++) {
          const x = X(i);
          if (c.croc !== i) { ctx.fillStyle = i === c.fly ? '#b6e36b' : '#7fcf74'; line(ctx); ctx.beginPath(); ctx.ellipse(x, Y, R, R * .5, 0, .25, Math.PI * 2 - .1); ctx.lineTo(x, Y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          ctx.fillStyle = '#fff'; line(ctx, 3); const w = Math.min(48, step - 3); A.rr(ctx, x - w / 2, 446, w, 48, 10); ctx.fill(); ctx.stroke(); txt(ctx, i, x, 470, w < 45 ? 24 : 32);
        }
        if (c.croc != null) { const open = st.phase === 'croc' ? .5 + Math.sin(t * 16) * .5 * Math.min(1, st.snap + .3) : Math.max(0, Math.sin(t * 1.6)) * .25; croc(ctx, X(c.croc), Y, open); }
        /* camino anterior (pantalla 3): tenue, por debajo */
        if (c.differ) { let p = c.frog; st.prev.forEach((n, i) => { arc(ctx, p, n, 1, '#5a6785', true, .55 + (st.touched ? 0 : Math.sin(t * 3) * .2)); p += n; }); }
        /* demostración antes del primer toque: arcos fantasma de 1, 2 y 3 casillas (pantalla 1) o un salto que pasa por encima del cocodrilo (pantalla 2) */
        if (!st.touched && st.phase === 'play') {
          if (L === 0 && st.s === 0) { const n = 1 + Math.floor(t / 1.4) % 3, p = Math.min(1, (t % 1.4) / .9); arc(ctx, c.frog, n, p, JC[0], false, .4); jb.forEach((b, i) => { b.style.transform = i === n - 1 ? 'scale(1.12)' : ''; }); }
          if (L === 1 && st.s === 0) arc(ctx, c.frog, -1, Math.min(1, (t % 1.6) / .9), JC[0], false, .4);
          if (L === 0 && st.s === 1) { const p = Math.min(1, (t % 2) / 1.1); arc(ctx, c.croc - 1, 2, p, '#2fbf71', false, .4); if (p >= 1) txt(ctx, '✓', X(c.croc), Y - 150, 40, '#2fbf71'); }
        } else if (jb[0].style.transform || jb[1].style.transform || jb[2].style.transform) jb.forEach(b => { b.style.transform = ''; });
        /* saltos hechos y salto en curso */
        st.trails.forEach(tr => arc(ctx, tr.from, tr.n, 1, tr.col, false, 1));
        let fx = X(st.pos), fy = Y - 8, sq = 0;
        if (st.anim) {
          const a = st.anim; a.t += dt; const m = Math.abs(a.n), p = Math.min(1, a.t / (.34 + m * .3));
          arc(ctx, a.from, a.n, p, a.col, false, 1);
          const seen = Math.min(m, Math.floor(p * m + .5)); if (seen > a.ticks) { a.ticks = seen; api.sfx('tap'); }
          fx = X(a.from) + (X(a.from + a.n) - X(a.from)) * p; fy = Y - 8 - Math.sin(Math.PI * p) * (H(a.n) + 14); sq = -Math.sin(Math.PI * p);
          if (p >= 1) land();
        }
        /* distancia que falta o sobra: se ve casilla por casilla */
        if (st.phase === 'fail') {
          const a = Math.min(st.pos, c.fly), b = Math.max(st.pos, c.fly), yb = 548; line(ctx, 6, '#e63946');
          ctx.beginPath(); ctx.moveTo(X(a), yb - 14); ctx.lineTo(X(a), yb); ctx.lineTo(X(b), yb); ctx.lineTo(X(b), yb - 14); ctx.stroke();
          for (let i = a; i < b; i++) { ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(X(i + .5), yb, 9, 0, 7); ctx.fill(); }
          ctx.fillStyle = '#fff'; line(ctx, 4, '#e63946'); ctx.beginPath(); ctx.arc((X(a) + X(b)) / 2, yb + 26, 20, 0, 7); ctx.fill(); ctx.stroke(); txt(ctx, b - a, (X(a) + X(b)) / 2, yb + 26, 26, '#e63946');
        }
        /* mosca */
        if (!st.eaten) { const mx = X(c.fly) + Math.sin(t * 7) * 8, my = Y - 78 + Math.cos(t * 9) * 6; ctx.fillStyle = 'rgba(255,255,255,.8)'; line(ctx, 2); for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(mx + s * 9, my - 8, 9, 5, s * .6 + Math.sin(t * 40) * .3, 0, 7); ctx.fill(); ctx.stroke(); } ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(mx, my, 8, 0, 7); ctx.fill(); }
        if (st.tongue > 0 && st.tongue < 1) { const k = Math.sin(Math.PI * st.tongue); line(ctx, 6, '#ff5d8f'); ctx.beginPath(); ctx.moveTo(fx, fy - 12); ctx.lineTo(fx, fy - 12 - 58 * k); ctx.stroke(); }
        const scared = st.phase === 'croc';
        if (scared) { fy -= 44 + Math.abs(Math.sin(t * 9)) * 16; fx += Math.sin(t * 30) * 3; }
        if (st.wig > 0) fx += Math.sin(t * 50) * 5;
        frog(ctx, fx, fy, sq, scared);
        st.fx = st.fx.filter(p => (p.life -= dt) > 0); for (const p of st.fx) { p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      }
    });
    start(0);
    return { destroy() { scene.destroy(); } };
  }
});
