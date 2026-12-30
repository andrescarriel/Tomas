/* La nave saltaestrellas — juego de pura diversión: tocar para subir, soltar para bajar, pasar por anillos y atrapar estrellas.
   Sin vidas ni reloj; tocar el suelo pierde el viaje y se vuelve a empezar; las rocas se rompen y solo la desvían. Cada viaje termina en un planeta (pausa natural).
   Camino de etapas: el viaje · planetas que jalan (pasar cerca de un planeta curva el camino de la nave).
   No pretende enseñar física: en el espacio real una nave no "cae" hacia abajo de la pantalla. */
WE.register('nave', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';   // 0 Cielo · 1 Espacio · 2 Cueva
    const W = [
      { sky: ['#6ec6ff', '#d9f2ff'], rock: '#7d8597', bit: '#aab4c5' },
      { sky: ['#10143c', '#3b2f7a'], rock: '#9a7b5c', bit: '#c9a67f' },
      { sky: ['#2a1b3d', '#50306b'], rock: '#7ee0e6', bit: '#c8f7fa' }
    ][L];
    const COLS = ['#e63946', '#3aa0e8', '#2fbf71', '#ffb703'], TX = 260, LEN = 9500, SPEED = 280;
    const st = { col: 0, phase: 'ready', cam: 0, y: 300, vy: 0, hold: false, spin: 0, stars: 0, rings: 0, obj: [], fx: [], seed: 1, doneT: 0 };
    const path = api.path([['🚀', 'El viaje'], ['🧲', 'Planetas que jalan']], () => api.setLevel(L)), PULL = path.at === 1, WR = 200;
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go'); onward.hidden = true;
    function pass() { if (path.at || !path.isDone(0)) path.done(); onward.hidden = !path.more; }
    const amp = x => Math.min(1, Math.max(0, (x - 600) / 500), Math.max(0, (LEN - 500 - x) / 500));
    const top = x => L === 2 ? 40 + amp(x) * (70 + 60 * Math.sin(x / 300 + st.seed)) : 20;
    const bot = x => L === 2 ? 560 - amp(x) * (70 - 60 * Math.sin(x / 300 + st.seed)) : 580;   // la cueva serpentea con ~380 de paso libre
    const mid = x => (top(x) + bot(x)) / 2, room = x => bot(x) - top(x);

    function build() {
      st.seed = Math.random() * 100; st.obj = []; st.fx = []; st.cam = 0; st.stars = 0; st.rings = 0; st.vy = 0; st.y = 300; st.spin = 0; st.doneT = 0;
      for (let x = 900; x < LEN - 800; x += 280 + Math.random() * 200) {
        const r = Math.random(), y = mid(x) + (Math.random() - .5) * (room(x) - 160);
        if (r < .3) st.obj.push({ k: 'ring', x, y });
        else if (r < .55) st.obj.push({ k: 'rock', x, y, r: 30 + Math.random() * 16, a: Math.random() * 6 }, { k: 'star', x: x + 110, y: mid(x + 110) });
        else for (let i = 0; i < 3; i++) st.obj.push({ k: 'star', x: x + i * 70, y: y + Math.sin(i * 1.5 + x) * 40 });
      }
      st.wells = []; if (PULL) for (let x = 1500, i = 0; x < LEN - 1200; x += 950, i++) st.wells.push({ x, y: mid(x) + (i % 2 ? 1 : -1) * Math.min(150, room(x) / 2 - 90), c: i % 3 });
    }
    function puff(x, y, col, n, v) { for (let i = 0; i < n; i++) st.fx.push({ x, y, vx: (Math.random() - .5) * v, vy: (Math.random() - .5) * v, col, life: .5 + Math.random() * .6, r: 4 + Math.random() * 6 }); }

    function press() {
      if (st.phase === 'ready') { st.phase = 'run'; api.sfx('go'); }
      if (st.phase !== 'run') return;
      st.hold = true; st.vy = Math.min(st.vy, -240); api.sfx('tap');
    }
    function finish() {
      st.phase = 'done'; api.sfx('good'); again.hidden = false;
      for (let i = 0; i < 60; i++) st.fx.push({ x: st.cam + 200 + Math.random() * 600, y: 100 + Math.random() * 300, vx: (Math.random() - .5) * 240, vy: (Math.random() - .5) * 240, col: COLS[i % 4], life: 2 + Math.random(), r: 6 + Math.random() * 5 });
      const prev = api.best(st.stars); done.hidden = false;
      api.say((prev && st.stars > prev ? '¡Superaste tu marca! ' : '') + '¡Llegaste al planeta! ¿Otro viaje?'); mark = Math.max(prev, st.stars);
      pass();
      api.after(900, () => {
        if (PULL) return api.discover('jala', '🧲', 'Los planetas jalan', 'Lo que pasa cerca de un planeta se curva hacia él. Las naves de verdad aprovechan ese jalón para cambiar de rumbo.');
        if (L === 2) api.discover('cueva', '💎', 'Piloto de cuevas', 'Cruzaste la cueva de cristales siguiendo sus curvas. ¡Qué buen pulso!');
        if (st.rings >= 3) api.discover('anillos', '⭕', 'Atraviesa anillos', 'Para pasar por un anillo hay que subir o bajar con tiempo, antes de llegar a él.');
        api.discover('planeta', '🪐', '¡Aterrizaje!', 'Toques cortos para subir poquito, toque largo para subir mucho. Así se pilota la nave.');
      });
    }

    /* perder: si la nave toca el suelo, el viaje termina y se vuelve a empezar (sin vidas ni castigo acumulado) */
    function lose(wx, b0) {
      st.phase = 'lost'; st.hold = false; st.spin = 1; api.sfx('crash'); puff(wx, b0 + 20, '#ffb703', 26, 520); puff(wx, b0 + 20, 'rgba(255,255,255,.8)', 14, 300);
      api.say('¡La nave se cayó! Perdiste este viaje. Mantén el dedo para que suba.');
      api.after(2200, () => { if (st.phase === 'lost') { build(); st.phase = 'ready'; } });
    }
    function step(dt) {
      api.stage.dataset.y = Math.round(st.y) + ',' + st.phase;   // para las pruebas automáticas
      if (st.phase === 'lost') { if (st.spin > 0) st.spin = Math.max(0, st.spin - dt * 1.8); return; }
      if (st.phase === 'ready') { st.y = 300 + Math.sin(performance.now() / 400) * 12; return; }
      const run = st.phase === 'run';
      if (run) st.cam += SPEED * dt; else { st.doneT += dt; st.cam += SPEED * Math.max(0, 1 - st.doneT / 1.5) * dt; st.hold = false; }
      const wx = st.cam + TX;
      if (run) { st.vy += (st.hold ? -1500 : 850) * dt; st.vy = Math.max(-430, Math.min(460, st.vy)); st.y += st.vy * dt; }
      else { st.y += (300 - st.y) * Math.min(1, dt * 3); st.vy *= .9; }
      const t0 = top(wx) + 34, b0 = bot(wx) - 34;
      if (st.y < t0) { st.y = t0; if (st.vy < -80) api.sfx('tap'); st.vy = Math.abs(st.vy) * .5; }
      if (st.y > b0) { if (run && st.cam > 250) { st.y = b0; return lose(wx, b0); } st.y = b0; if (st.vy > 80) { api.sfx('tap'); puff(wx, b0 + 30, 'rgba(255,255,255,.7)', 6, 200); } st.vy = -Math.abs(st.vy) * .6 - 60; }
      if (st.spin > 0) st.spin = Math.max(0, st.spin - dt * 1.8);
      if (run && Math.random() < dt * 30) st.fx.push({ x: wx - 46, y: st.y + 4, vx: -160 - Math.random() * 80, vy: (Math.random() - .5) * 60, col: st.hold ? '#ffb703' : 'rgba(255,255,255,.6)', life: .45, r: st.hold ? 8 : 4 });
      for (const o of st.obj) {
        if (o.hit || Math.abs(o.x - wx) > 90) continue;
        const dx = o.x - wx, dy = o.y - st.y, d = Math.hypot(dx, dy);
        if (o.k === 'star') { if (d < 58) { o.hit = true; st.stars++; api.sfx('star'); puff(o.x, o.y, '#ffc93c', 8, 300); } }
        else if (o.k === 'ring') { if (Math.abs(dx) < 12) { o.hit = true; if (Math.abs(dy) < 62) { o.ok = true; st.rings++; st.stars += 2; api.sfx('good'); puff(o.x, o.y, '#ff8fb1', 18, 420); } } }
        else if (d < o.r + 30) { o.hit = true; api.sfx('drop'); st.vy = dy > 0 ? -330 : 330; st.spin = 1; puff(o.x, o.y, W.bit, 16, 460); }
      }
      for (const w of st.wells) {
        const dx = w.x - wx, dy = w.y - st.y, d = Math.hypot(dx, dy); if (!run || d > WR) { w.hit = false; continue; }
        st.y += dy / (d || 1) * 300 * (1 - d / WR) * dt;
        if (d < 68 && !w.hit) { w.hit = true; api.sfx('drop'); st.vy = dy > 0 ? -380 : 380; st.spin = 1; puff(wx, st.y, '#fff', 14, 360); }
      }
      if (run && wx > LEN - 420) finish();
      for (const p of st.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      st.fx = st.fx.filter(p => p.life > 0);
    }

    function star(ctx, x, y, r, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3 + x) * .2); ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    function ship(ctx, x, y, ang, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      if (st.phase === 'run') { ctx.fillStyle = st.hold ? '#ffb703' : '#ffd98a'; ctx.beginPath(); ctx.moveTo(-40, -10); ctx.lineTo(-62 - (st.hold ? 26 : 8) - Math.sin(t * 40) * 6, 0); ctx.lineTo(-40, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = COLS[st.col]; ctx.beginPath(); ctx.moveTo(-34, -30); ctx.lineTo(-10, -14); ctx.lineTo(-34, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-34, 30); ctx.lineTo(-10, 14); ctx.lineTo(-34, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f4f7fb'; ctx.beginPath(); ctx.moveTo(-40, -16); ctx.quadraticCurveTo(10, -30, 48, 0); ctx.quadraticCurveTo(10, 30, -40, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = COLS[st.col]; ctx.beginPath(); ctx.moveTo(24, -15); ctx.quadraticCurveTo(40, -8, 48, 0); ctx.quadraticCurveTo(40, 8, 24, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8fd3ff'; ctx.beginPath(); ctx.arc(2, 0, 11, 0, 7); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    const color = api.choice('Color', COLS.map(() => ({ icon: '■', label: '' })), 0, i => { st.col = i; });
    [...color.el.querySelectorAll('button')].forEach((b, i) => { b.style.color = COLS[i]; b.setAttribute('aria-label', 'Color ' + (i + 1)); });
    let mark = api.mark();
    const done = api.button('🏠', 'Terminar', () => api.home()); done.hidden = true;
    const again = api.button('🔁', 'Otro', () => { again.hidden = true; done.hidden = true; onward.hidden = true; build(); st.phase = 'run'; api.sfx('go'); }, 'go');
    again.hidden = true; api.controls.append(path.button, color.el, again, onward, done);

    const scene = api.scene({
      label: 'Una nave vuela hacia la derecha entre estrellas, anillos y rocas. Mantén el dedo para subir y suelta para bajar',
      down: press, up() { st.hold = false; },
      draw(ctx, t, dt) {
        step(Math.min(dt, .05));
        const c = st.cam, g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, W.sky[0]); g.addColorStop(1, W.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600);
        /* final con drama (solo decorado): al acercarse a la llegada cae la tarde */
        const dusk = Math.min(1, Math.max(0, (st.cam - (LEN - 3600)) / 2600));
        if (dusk > 0 && L === 0) { const d = ctx.createLinearGradient(0, 0, 0, 600); d.addColorStop(0, `rgba(90,60,150,${dusk * .55})`); d.addColorStop(1, `rgba(255,120,60,${dusk * .6})`); ctx.fillStyle = d; ctx.fillRect(0, 0, 1000, 600);
          ctx.fillStyle = '#ffd166'; ctx.globalAlpha = dusk; ctx.beginPath(); ctx.arc(780, 200 + dusk * 230, 60, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        if (dusk > 0 && L === 1) { const kx = 1150 - dusk * 1400, ky = 60 + dusk * 150, tail = ctx.createLinearGradient(kx, ky, kx + 220, ky - 60); tail.addColorStop(0, 'rgba(255,255,255,.9)'); tail.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = tail; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + 220, ky - 60); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(kx, ky, 13, 0, 7); ctx.fill(); }
        if (L === 0) { ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 6; i++) A.cloud(ctx, ((i * 260 - c * (.2 + (i % 3) * .15)) % 1400 + 1400) % 1400 - 180, 60 + (i * 97) % 440, .7 + (i % 3) * .3, 'rgba(255,255,255,.85)'); }
        else { ctx.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { ctx.globalAlpha = .3 + .7 * Math.abs(Math.sin(t + i)); ctx.beginPath(); ctx.arc(((i * 137 - c * (.05 + (i % 4) * .05)) % 1000 + 1000) % 1000, (i * 71) % 600, 1.5 + i % 3, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
        if (L === 2) {
          ctx.fillStyle = '#1b1029'; ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, top(x + c)); ctx.lineTo(1000, 0); ctx.fill();
          ctx.beginPath(); ctx.moveTo(0, 600); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, bot(x + c)); ctx.lineTo(1000, 600); ctx.fill();
          ctx.strokeStyle = '#7ee0e6'; ctx.lineWidth = 5; ctx.beginPath(); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, top(x + c)); ctx.stroke(); ctx.beginPath(); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, bot(x + c)); ctx.stroke();
        }
        /* planeta de llegada */
        const px = LEN + 120 - c; if (px < 1300) { ctx.fillStyle = '#ff8fb1'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(px, 300, 190, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffb3c9'; ctx.beginPath(); ctx.arc(px - 60, 240, 40, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(px + 30, 370, 26, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(px, 300, 260, 50, -.2, Math.PI * .95, Math.PI * 2.05); ctx.stroke(); }
        for (const o of st.obj) {
          const x = o.x - c; if (x < -90 || x > 1090) continue;
          if (o.k === 'star') { if (!o.hit) star(ctx, x, o.y + Math.sin(t * 3 + o.x) * 5, 22, t); }
          else if (o.k === 'ring') { ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.beginPath(); ctx.ellipse(x, o.y, 22, 74, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = o.ok ? '#2fbf71' : '#ff8fb1'; ctx.lineWidth = 9; ctx.stroke(); }
          else if (!o.hit) {
            ctx.save(); ctx.translate(x, o.y); ctx.rotate(o.a + t * .6); ctx.fillStyle = W.rock; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
            if (L === 0) { ctx.arc(-o.r * .5, 0, o.r * .6, 0, 7); ctx.arc(o.r * .4, -4, o.r * .7, 0, 7); ctx.arc(0, o.r * .3, o.r * .6, 0, 7); ctx.rotate(0); ctx.fill(); }
            else { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = o.r * (L === 2 ? (i % 2 ? .55 : 1.1) : .82 + .2 * Math.sin(i * 2.4 + o.a)); ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
            ctx.restore();
          }
        }
        for (const w of st.wells) {
          const x = w.x - c; if (x < -WR || x > 1000 + WR) continue;
          ctx.strokeStyle = L === 0 ? 'rgba(22,38,74,.35)' : 'rgba(255,255,255,.4)'; ctx.lineWidth = 4; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x, w.y, WR - ((t * 60 + k * 45) % 135), 0, 7); ctx.stroke(); }
          ctx.fillStyle = ['#ff9f1c', '#9b5de5', '#2fbf71'][w.c]; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, w.y, 40, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(x - 12, w.y - 12, 11, 0, 7); ctx.fill();
        }
        for (const p of st.fx) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x - c, p.y, p.r, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        ship(ctx, TX, st.y, Math.max(-.5, Math.min(.5, st.vy / 700)) + st.spin * Math.PI * 2, t);
        star(ctx, 46, 44, 22, 0); ctx.fillStyle = L ? '#fff' : INK; ctx.font = '800 40px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(st.stars, 80, 46); if (mark) { ctx.font = '800 24px Nunito, sans-serif'; ctx.fillText('🚩 ' + mark, 150, 48); }
        ctx.fillStyle = 'rgba(255,255,255,.5)'; A.rr(ctx, 300, 36, 400, 14, 7); ctx.fill(); ctx.fillStyle = '#ffc93c'; A.rr(ctx, 300, 36, Math.max(14, 400 * Math.min(1, (c + TX) / (LEN - 420))), 14, 7); ctx.fill();
        if (st.phase === 'ready') { ctx.font = '800 44px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👆', 500, 420 + Math.sin(t * 4) * 10); }
      }
    });

    build();
    api.intro(PULL ? 'Estos planetas jalan la nave. Pasa lejos, o usa el jalón para cambiar de rumbo.' : L === 2 ? 'Una cueva de cristales. Sigue sus curvas sin apuro y no toques el suelo.' : 'Mantén el dedo para que la nave suba. Suelta y baja despacio. ¡Que no toque el suelo!');
    return { destroy() { scene.destroy(); } };
  }
});
