/* El camión saltarín — juego de pura diversión: saltar, dar volteretas y atrapar estrellas.
   Sin vidas ni reloj. Chocar con una roca pierde la pista y se vuelve a empezar. Cada pista termina en una meta (pausa natural).
   Camino de etapas: la pista · los troncos (ruedan hacia el camión: hay que saltar antes).
   Único dato científico: en la Luna la gravedad es más débil, así que los saltos son más altos y lentos (aquí ×0,4 para que sea jugable; la real es ×0,17). */
WE.register('saltarin', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';   // 0 Campo · 1 Desierto · 2 Luna
    const W = [
      { sky: ['#8fd3ff', '#d9f2ff'], ground: '#7cc46a', soil: '#8a6a48', rock: '#8d99ae', g: 1 },
      { sky: ['#ffc56e', '#ffe9c2'], ground: '#e8b96a', soil: '#c98f4a', rock: '#b5653a', g: 1 },
      { sky: ['#141a44', '#3b3f8a'], ground: '#b9bfd0', soil: '#8088a0', rock: '#6b7390', g: .4 }
    ][L];
    const COLS = ['#e63946', '#3aa0e8', '#2fbf71', '#ffb703'], TX = 250, LEN = 9500, G = 1900 * W.g, SPEED = 300;
    const st = { col: 0, phase: 'ready', cam: 0, y: 0, vy: 0, air: false, jumps: 0, hold: false, holdT: 0, spin: 0, flip: 0, stars: 0, flips: 0, obj: [], fx: [], seed: 1, rot: 0, bump: 0, doneT: 0 };
    const path = api.path([['🚚', 'La pista'], ['🪵', 'Los troncos']], () => api.setLevel(L)), LOGS = path.at === 1;
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go'); onward.hidden = true;
    function pass() { if (path.at || !path.isDone(0)) path.done(); onward.hidden = !path.more; }
    const amp = x => Math.min(1, Math.max(0, (x - 500) / 500), Math.max(0, (LEN - 300 - x) / 500));
    const gy = x => 455 - amp(x) * (38 * Math.sin(x / 270 + st.seed) + 22 * Math.sin(x / 120 + st.seed * 2.3));

    function build() {
      st.seed = Math.random() * 100; st.obj = []; st.fx = []; st.cam = 0; st.stars = 0; st.flips = 0; st.vy = 0; st.air = false; st.spin = 0; st.flip = 0; st.doneT = 0;
      for (let x = 900; x < LEN - 700; x += 300 + Math.random() * 220) {
        const r = Math.random();
        if (r < .22 && L < 2) st.obj.push({ k: 'puddle', x });   // en la Luna no hay charcos
        else if (r < .42) { st.obj.push({ k: 'rock', x }); st.obj.push({ k: 'star', x, h: 150 }); }
        else if (r < .75) for (let i = 0; i < 3; i++) st.obj.push({ k: 'star', x: x + i * 70, h: [110, 170, 110][i] / (W.g < 1 ? .7 : 1) });
        else st.obj.push({ k: 'star', x, h: 250 / (W.g < 1 ? .6 : 1) }, { k: 'star', x: x + 60, h: 40 });
        if (st.obj.length % 5 === 0) st.obj.push({ k: 'bolt', x: x + 150, h: 60 });   // rayo de turbo
      }
      if (LOGS) st.obj.forEach(o => { if (o.k === 'rock') o.k = 'log'; else if (o.k === 'puddle') o.k = 'log'; });
      st.y = gy(TX);
    }
    function puff(x, y, col, n, up) { for (let i = 0; i < n; i++) st.fx.push({ x, y, vx: (Math.random() - .5) * 320, vy: -Math.random() * up, col, life: .6 + Math.random() * .5, r: 4 + Math.random() * 6 }); }

    function jump() {
      if (st.phase === 'ready') { st.phase = 'run'; api.sfx('go'); return; }
      if (st.phase !== 'run' || st.jumps >= 2) return;
      st.jumps++; st.vy = st.jumps === 1 ? -700 : -620; st.air = true; st.hold = true; st.holdT = 0; api.sfx('pop');
      if (st.jumps === 2) { st.flip = 1; st.flips++; }
      else puff(st.cam + TX - 30, st.y, 'rgba(255,255,255,.8)', 6, 120);
    }
    function finish() {
      st.phase = 'done'; api.sfx('honk'); api.sfx('good'); again.hidden = false;
      for (let i = 0; i < 60; i++) st.fx.push({ x: st.cam + 200 + Math.random() * 600, y: 80 + Math.random() * 120, vx: (Math.random() - .5) * 200, vy: -Math.random() * 200, col: COLS[i % 4], life: 2 + Math.random(), r: 6 + Math.random() * 5 });
      const prev = api.best(st.stars); done.hidden = false;
      api.say((prev && st.stars > prev ? '¡Superaste tu marca! ' : '') + '¡Llegaste a la meta! ¿Otra pista?'); mark = Math.max(prev, st.stars);
      pass();
      api.after(900, () => {
        if (LOGS) return api.discover('troncos', '🪵', 'Viene hacia ti', 'Cuando algo se acerca mientras tú avanzas, las dos velocidades se suman: llega antes y hay que saltar más pronto.');
        if (L === 2) api.discover('luna', '🌙', 'Saltos de Luna', 'En la Luna la gravedad es más débil: los saltos son más altos y más lentos que en la Tierra.');
        if (st.flips) api.discover('voltereta', '🌀', '¡Voltereta!', 'Si tocas otra vez mientras estás en el aire, el camión da una voltereta y sube un poco más.');
        api.discover('meta', '🏁', '¡A la meta!', 'Mirar lo que viene y saltar justo a tiempo. ¡Cada pista es diferente!');
      });
    }

    /* perder: chocar con una roca termina la pista y se vuelve a empezar (sin vidas ni castigo acumulado) */
    function lose() {
      st.phase = 'lost'; st.spin = 1; st.hold = false; api.sfx('crash');
      api.say(LOGS ? '¡Chocaste con el tronco! Viene rodando: salta antes.' : '¡Chocaste con la roca! Perdiste esta pista. Salta un poquito antes.');
      api.after(2200, () => { if (st.phase === 'lost') { build(); st.phase = 'ready'; } });
    }
    function step(dt) {
      { const wx0 = st.cam + TX, nx = st.obj.find(o => (o.k === 'rock' || o.k === 'log') && !o.hit && o.x > wx0 - 30); api.stage.dataset.o = (nx ? Math.round(nx.x - wx0) : 9999) + ',' + st.phase + ',' + (st.air ? 1 : 0); }   // para las pruebas automáticas
      if (st.phase === 'lost') { st.spin = Math.max(0, st.spin - dt * 1.5); return; }
      if (st.phase === 'ready') { st.y = gy(TX); return; }
      const run = st.phase === 'run';
      st.turbo = Math.max(0, (st.turbo || 0) - dt); const TB = st.turbo > 0 ? 1.6 : 1;
      if (run && TB > 1 && Math.random() < dt * 40) st.fx.push({ x: st.cam + TX - 60, y: st.y - 20, vx: -200, vy: (Math.random() - .5) * 80, col: Math.random() < .5 ? '#ffd60a' : '#ff7f50', life: .4, r: 7 });
      if (run) st.cam += SPEED * TB * dt; else { st.doneT += dt; st.cam += SPEED * Math.max(0, 1 - st.doneT) * dt; }
      const wx = st.cam + TX, ground = gy(wx);
      st.rot += SPEED * dt / 14;
      if (st.air) {
        st.holdT += dt; st.vy += G * (st.hold && st.vy < 0 && st.holdT < .32 ? .4 : 1) * dt; st.y += st.vy * dt;
        if (st.flip > 0) st.flip = Math.max(0, st.flip - dt * 1.9 * (W.g < 1 ? .6 : 1));
        if (st.spin > 0) st.spin = Math.max(0, st.spin - dt * 2);
        if (st.y >= ground && st.vy > 0) { st.y = ground; st.air = false; st.jumps = 0; st.flip = 0; st.spin = 0; st.vy = 0; api.sfx('tap'); puff(wx - 20, ground, 'rgba(255,255,255,.8)', 8, 160); }
      } else { st.y = ground; if (run && Math.random() < dt * 14) st.fx.push({ x: wx - 55, y: ground - 4, vx: -60, vy: -40, col: 'rgba(255,255,255,.6)', life: .5, r: 5 }); }
      if (run && LOGS) for (const o of st.obj) if (o.k === 'log' && !o.hit && o.x - wx < 800) o.x -= 130 * dt;   // el tronco rueda hacia el camión
      for (const o of st.obj) {
        if (o.hit || Math.abs(o.x - wx) > 60) continue;
        if (o.k === 'bolt') { if (Math.abs(gy(o.x) - o.h - (st.y - 38)) < 70) { o.hit = true; st.turbo = 2; api.sfx('whoosh'); } }
        else if (o.k === 'star') { if (Math.abs(gy(o.x) - o.h - (st.y - 38)) < 62) { o.hit = true; st.stars++; api.sfx('star'); puff(o.x, gy(o.x) - o.h, '#ffc93c', 8, 260); } }
        else if (!st.air && Math.abs(o.x - wx) < 34) {
          o.hit = true;
          if (o.k === 'puddle') { api.sfx('splash'); puff(o.x, ground, '#5bc0f8', 22, 520); }
          else { puff(o.x, ground, W.rock, 14, 360); return lose(); }   // chocar con una roca: se pierde la pista
        }
      }
      if (run && wx > LEN - 420) finish();
      for (const p of st.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; }
      st.fx = st.fx.filter(p => p.life > 0);
    }

    const bolt = (ctx, x, y, k) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); [[6, -26], [-14, 4], [-2, 4], [-8, 26], [14, -6], [2, -6]].forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); };
    function star(ctx, x, y, r, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3 + x) * .2); ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }

    const MINE = WE.garage.get(WE.garage.sel()); st.own = true;   // sale con la pintura y las calcomanías del garaje, hasta que elija otro color aquí
    const color = api.choice('Color', COLS.map(() => ({ icon: '■', label: '' })), 0, i => { st.col = i; st.own = false; });
    [...color.el.querySelectorAll('button')].forEach((b, i) => { b.style.color = COLS[i]; b.setAttribute('aria-label', 'Color ' + (i + 1)); });
    const bj = api.button('⤴️', 'Saltar', jump, 'go');
    const horn = api.button('📯', 'Bocina', () => api.sfx('honk'));
    let mark = api.mark();
    const done = api.button('🏠', 'Terminar', () => api.home()); done.hidden = true;
    const again = api.button('🔁', 'Otra', () => { again.hidden = true; done.hidden = true; onward.hidden = true; build(); st.phase = 'run'; api.sfx('go'); });
    again.hidden = true; api.controls.append(path.button, color.el, horn, bj, again, onward, done);

    const scene = api.scene({
      label: 'Un camión corre por una pista con colinas, charcos, rocas y estrellas. Toca para saltar',
      down: jump, up() { st.hold = false; },
      draw(ctx, t, dt) {
        step(Math.min(dt, .05));
        const g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, W.sky[0]); g.addColorStop(1, W.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600);
        /* final con drama (solo decorado): al acercarse a la llegada cae la tarde */
        const dusk = Math.min(1, Math.max(0, (st.cam - (LEN - 3600)) / 2600));
        if (dusk > 0 && L < 2) { const d = ctx.createLinearGradient(0, 0, 0, 600); d.addColorStop(0, `rgba(90,60,150,${dusk * .55})`); d.addColorStop(1, `rgba(255,120,60,${dusk * .6})`); ctx.fillStyle = d; ctx.fillRect(0, 0, 1000, 600);
          ctx.fillStyle = '#ffd166'; ctx.globalAlpha = dusk; ctx.beginPath(); ctx.arc(780, 200 + dusk * 230, 60, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        if (L === 2) {
          ctx.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { ctx.globalAlpha = .4 + .6 * Math.abs(Math.sin(t + i)); ctx.beginPath(); ctx.arc((i * 137 - st.cam * .03 % 1000 + 1000) % 1000, (i * 71) % 300, 2 + i % 3, 0, 7); ctx.fill(); }
          ctx.globalAlpha = 1; ctx.fillStyle = '#3aa0e8'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(800, 110, 46, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#2fbf71'; ctx.beginPath(); ctx.ellipse(790, 100, 20, 13, .4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(815, 128, 12, 8, -.3, 0, 7); ctx.fill();
        } else {
          ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(840, 90, 44, 0, 7); ctx.fill();
          for (let i = 0; i < 4; i++) A.cloud(ctx, ((i * 330 - st.cam * .15) % 1320 + 1320) % 1320 - 160, 70 + (i % 2) * 60, .8 + (i % 3) * .2, '#fff');
          ctx.save(); ctx.translate(-(st.cam * .3 % 1000), 0); A.hills(ctx, 2000, 440, L ? '#f0cf96' : '#b9e4a0'); ctx.restore();
        }
        const c = st.cam;
        ctx.fillStyle = W.soil; ctx.beginPath(); ctx.moveTo(0, 600); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, gy(x + c)); ctx.lineTo(1000, 600); ctx.fill();
        ctx.strokeStyle = W.ground; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, gy(x + c) + 6); ctx.stroke();
        /* meta */
        const fx = LEN - 300 - c;
        if (fx < 1100) { const fy = gy(LEN - 300); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 190); ctx.stroke();
          for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : INK; ctx.fillRect(fx + 4 + i * 22, fy - 190 + j * 22 + Math.sin(t * 5 + i) * 3, 22, 22); } }
        for (const o of st.obj) {
          const x = o.x - c; if (x < -80 || x > 1080) continue; const y = gy(o.x);
          if (o.k === 'bolt') { if (!o.hit) bolt(ctx, x, y - o.h + Math.sin(t * 5 + o.x) * 4, 1.1); }
          else if (o.k === 'star') { if (!o.hit) star(ctx, x, y - o.h + Math.sin(t * 3 + o.x) * 5, 24, t); }
          else if (o.k === 'puddle') { ctx.fillStyle = o.hit ? '#3d8fc4' : '#5bc0f8'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + 8, 50, 11, 0, 0, 7); ctx.fill(); ctx.stroke(); }
          else if (o.k === 'log') { ctx.save(); ctx.translate(x, y - 24); ctx.rotate(-o.x / 24); ctx.fillStyle = '#9a6a44'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 5); ctx.moveTo(0, 0); ctx.lineTo(24, 0); ctx.stroke(); ctx.restore(); }
          else { ctx.fillStyle = W.rock; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y - 14, 30, 24, 0, 0, 7); ctx.fill(); ctx.stroke(); }
        }
        const slope = Math.atan2(gy(c + TX + 30) - gy(c + TX - 30), 60);
        A.truck(ctx, TX, st.y - (st.air ? 0 : 2), 1, st.own ? MINE.col : COLS[st.col], st.rot, (st.air ? 0 : slope) - (1 - st.flip) * Math.PI * 2 * (st.flip > 0 ? 1 : 0) + st.spin * Math.PI * 2, MINE);
        for (const p of st.fx) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x - c, p.y, p.r, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        /* marcador y progreso */
        star(ctx, 46, 44, 22, 0); ctx.fillStyle = L === 2 ? '#fff' : INK; ctx.font = '800 40px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(st.stars, 80, 46); if (mark) { ctx.font = '800 24px Nunito, sans-serif'; ctx.fillText('🚩 ' + mark, 150, 48); }
        ctx.fillStyle = 'rgba(255,255,255,.5)'; A.rr(ctx, 300, 36, 400, 14, 7); ctx.fill(); ctx.fillStyle = '#ffc93c'; A.rr(ctx, 300, 36, Math.max(14, 400 * Math.min(1, (c + TX) / (LEN - 420))), 14, 7); ctx.fill();
        if (st.phase === 'ready') { ctx.fillStyle = L === 2 ? '#fff' : INK; ctx.font = '800 44px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👆', 500, 250 + Math.sin(t * 4) * 10); }
      }
    });

    build();
    api.intro(LOGS ? 'Ahora vienen troncos rodando hacia el camión. ¡Salta antes que con las rocas!' : L === 2 ? '¡A la Luna! Aquí los saltos son enormes. Toca para arrancar.' : 'Toca para saltar. Toca otra vez en el aire para dar una voltereta. ¡Atrapa las estrellas!');
    return { destroy() { scene.destroy(); } };
  }
});
