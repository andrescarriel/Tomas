/* El globo viajero — ¿Por qué sube un globo de aire caliente?
   Modelo: mantener el dedo enciende el quemador y calienta el aire del globo; el aire caliente pesa menos que el de afuera y el globo sube.
   Al soltar, el aire se enfría poco a poco y el globo baja. El globo NO responde de golpe: primero cambia el calor, después la altura.
   Camino de etapas: viaje (sin viento) · vientos (a cada altura sopla un viento distinto; no hay timón: se llega eligiendo la altura).
   Simplificado: en el viaje no hay viento (en «vientos», tres capas fijas), ni lastre, ni válvula; el calor es un solo número (0 frío · 1 muy caliente). Ver docs/scientific-sources.md */
WE.register('globo', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';   // 0 Pradera · 1 Montañas · 2 Tormenta
    const TX = 260, LEN = [6200, 7600, 8600][L], SPEED = 170, BAL = 0.45;   // BAL: calor con el que el globo ni sube ni baja
    const st = { phase: 'ready', cam: 0, y: 260, vy: 0, heat: BAL, hold: false, pts: 0, obj: [], fx: [], seed: 1, doneT: 0, held: 0, hot: false, cold: false, bump: 0, falls: 0 };
    const STAGES = [['🎈', 'Viaje'], ['🌬️', 'Vientos']], path = api.path(STAGES, () => api.setLevel(L)), W = path.at === 1;
    /* etapa de los vientos: arriba sopla a la derecha, al medio hay calma y abajo sopla a la izquierda */
    const wind = y => (y < 250 ? 1 : y > 330 ? -1 : 0) * [130, 145, 160][L], GOALS = [1500, 700, 1700], HW = [130, 115, 100][L], BX = W ? 500 : TX;
    const amp = x => W ? 0 : Math.min(1, Math.max(0, (x - 700) / 500), Math.max(0, (LEN - 900 - x) / 500));
    /* suelo: pradera casi plana; en los otros niveles hay montañas que obligan a calentar con tiempo */
    const ground = x => 560 - amp(x) * [26, 150, 150][L] * (.5 + .5 * Math.sin(x / [420, 330, 300][L] + st.seed)) - amp(x) * (L ? 30 * Math.max(0, Math.sin(x / 130 + st.seed * 2)) : 0);
    const roof = x => L === 2 && !W ? 30 + amp(x) * 70 * (.5 + .5 * Math.sin(x / 520 + st.seed * 3)) : 0;   // nubes de tormenta arriba (nivel 3)

    function build() {
      st.seed = Math.random() * 100; st.obj = []; st.fx = []; st.cam = 0; st.pts = 0; st.vy = 0; st.y = 260; st.heat = BAL; st.doneT = 0; st.hold = false;
      st.cam = 0; if (W) return;
      for (let x = 800; x < LEN - 700; x += 230 + Math.random() * 170) {
        const lo = Math.max(190, roof(x) + 130), hi = ground(x) - 150, y = lo + Math.random() * Math.max(10, hi - lo);
        if (Math.random() < .3) for (let i = 0; i < 3; i++) st.obj.push({ x: x + i * 64, y: Math.max(lo, Math.min(ground(x + i * 64) - 150, y - i * 34)), c: i });   // escalera de cometas: hay que subir
        else st.obj.push({ x, y, c: Math.floor(Math.random() * 4) });
      }
    }
    function puff(x, y, col, n, v) { for (let i = 0; i < n; i++) st.fx.push({ x, y, vx: (Math.random() - .5) * v, vy: (Math.random() - .5) * v, col, life: .5 + Math.random() * .5, r: 4 + Math.random() * 6 }); }

    function press() {
      if (st.phase === 'ready') { st.phase = 'run'; api.sfx('go'); }
      if (st.phase !== 'run') return;
      st.hold = true; api.sfx('whoosh');
    }
    function finish() {
      st.phase = 'done'; api.sfx('good'); again.hidden = false; done.hidden = false; st.falls = 0;
      const prev = W ? 0 : api.best(st.pts); if (!W) mark = Math.max(prev, st.pts);
      if (W || !path.isDone(0)) path.done(); onward.hidden = !path.more;
      api.say(W ? '¡Llegaste a las tres banderas sin timón! ¿Otro viaje?' : (prev && st.pts > prev ? '¡Superaste tu marca! ' : '') + '¡Aterrizaste! ¿Otro viaje?');
      api.after(900, () => {
        if (W) return api.discover('viento', '🌬️', 'Cada altura, su viento', 'El globo no tiene timón. A distintas alturas el viento sopla distinto: subiendo o bajando eliges hacia dónde ir.');
        if (st.hot) api.discover('caliente', '🔥', 'El aire caliente sube', 'El fuego calienta el aire de adentro. El aire caliente pesa menos que el de afuera, y por eso el globo sube.');
        if (st.cold) api.discover('frio', '❄️', 'Si se enfría, baja', 'Sin fuego, el aire del globo se enfría poco a poco, pesa más y el globo baja.');
        if (L > 0) api.discover('antes', '⏳', 'El globo tarda', 'El globo no sube de golpe: primero hay que calentar el aire. Por eso se enciende el fuego antes de llegar a la montaña.');
      });
    }
    /* perder: la canasta choca con el suelo o la montaña; el viaje vuelve a empezar (sin vidas ni castigo acumulado) */
    function lose(wx, gy) {
      st.phase = 'lost'; st.hold = false; st.falls++; api.sfx('crash'); puff(wx, gy, '#b08968', 22, 420);
      api.say(st.falls >= 3 ? 'Enciende el fuego antes de llegar a la montaña. El globo tarda en subir.' : '¡La canasta chocó! Perdiste este viaje. Mantén el dedo para calentar el aire.');
      api.after(2200, () => { if (st.phase === 'lost') { build(); st.phase = 'ready'; } });
    }
    function step(dt) {
      const wx = st.cam + BX, gy = ground(wx), ry = roof(wx);
      api.stage.dataset.g = JSON.stringify({ y: Math.round(st.y), vy: Math.round(st.vy), heat: +st.heat.toFixed(2), phase: st.phase, pts: st.pts, safe: Math.round((Math.max(170, ry + 110) + ground(wx + 220) - 150) / 2), falls: st.falls, dx: W ? Math.round((GOALS[st.pts] ?? wx) - wx) : 0 });   // para las pruebas automáticas
      for (const p of st.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } st.fx = st.fx.filter(p => p.life > 0);
      if (st.bump > 0) st.bump = Math.max(0, st.bump - dt * 2);
      if (st.phase === 'lost') return;
      if (st.phase === 'ready') { st.y = 260 + Math.sin(performance.now() / 500) * 8; return; }
      const run = st.phase === 'run';
      if (W) { if (run && st.y + 78 < gy - 4) st.cam += wind(st.y) * dt; if (!run) st.hold = false; } else if (run) st.cam += SPEED * dt; else { st.doneT += dt; st.cam += SPEED * Math.max(0, 1 - st.doneT / 1.5) * dt; st.hold = false; }
      /* 1) el dedo cambia el calor · 2) el calor cambia la altura */
      st.heat = Math.max(0, Math.min(1, st.heat + (st.hold ? 1.5 : -.55) * dt));
      if (run) {
        st.vy += (BAL - st.heat) * (W ? 800 : 1500) * dt; st.vy -= st.vy * 1.6 * dt; st.y += st.vy * dt;
        if (st.hold) { st.held += dt; if (st.heat > .75 && st.vy < -40) st.hot = true; if (Math.random() < dt * 20) st.fx.push({ x: wx + (Math.random() - .5) * 10, y: st.y + 34, vx: 0, vy: -60, col: '#ffb703', life: .3, r: 5 }); }
        else { st.held = 0; if (st.hot && st.heat < .2 && st.vy > 40) st.cold = true; }
      } else { st.y += (gy - 150 - st.y) * Math.min(1, dt * 2); st.vy = 0; st.heat += (BAL - st.heat) * dt * 2; }
      const cy = Math.max(150, ry + 90); if (st.y < cy) { st.y = cy; st.vy = Math.max(0, st.vy); if (L === 2 && run && st.bump === 0) { st.bump = 1; st.heat = Math.min(st.heat, .15); api.sfx('drop'); puff(wx, st.y - 80, '#cfd8e6', 10, 260); api.tip('nube', 'La nube de tormenta enfrió tu globo. Pasa por debajo.'); } }
      if (W && run) {
        if (st.y + 78 > gy) { if (L > 0 && st.vy > 190) { st.y = gy - 78; return lose(wx, gy); } st.y = gy - 78; st.vy = Math.min(0, st.vy); }
        if (Math.abs(wx - GOALS[st.pts]) < HW && st.y > 370) { puff(wx, gy - 40, '#ffc93c', 18, 300); api.sfx('star'); st.pts++; if (st.pts === GOALS.length) finish(); else api.say(st.pts === 1 ? '¡Una bandera! La otra quedó atrás. ¿A qué altura el viento te devuelve?' : '¡Dos banderas! Falta una.'); }
        return;
      }
      if (run && st.y + 78 > gy && st.cam > 250) { st.y = gy - 78; return lose(wx, gy); }
      for (const o of st.obj) {
        if (o.hit || Math.abs(o.x - wx) > 90) continue;
        if (Math.hypot(o.x - wx, o.y - st.y) < 74) { o.hit = true; st.pts++; api.sfx('star'); puff(o.x, o.y, KITE[o.c], 8, 280); }
      }
      if (run && wx > LEN - 420) finish();
    }

    const KITE = ['#e63946', '#3aa0e8', '#2fbf71', '#ff8fb1'];
    function kite(ctx, x, y, c, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + x) * .15); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(14, 44, 0, 58); ctx.quadraticCurveTo(-12, 70, 2, 80); ctx.stroke();
      ctx.fillStyle = KITE[c]; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, -2); ctx.lineTo(0, 26); ctx.lineTo(-22, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 26); ctx.moveTo(-22, -2); ctx.lineTo(22, -2); ctx.stroke(); ctx.restore();
    }
    /* el color del globo ES el calor: azul frío → naranja caliente (además del termómetro) */
    const mix = h => { const a = [86, 156, 232], b = [255, 122, 48], k = Math.max(0, Math.min(1, h)); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`; };
    function balloon(ctx, x, y, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.max(-.12, Math.min(.12, st.vy / 1500)) + (st.phase === 'lost' ? .5 : 0)); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-16, 30); ctx.lineTo(-13, 54); ctx.moveTo(16, 30); ctx.lineTo(13, 54); ctx.stroke();
      if (st.hold && st.phase === 'run') { ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.moveTo(-8, 50); ctx.quadraticCurveTo(0, 16 - Math.sin(t * 40) * 6, 8, 50); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = mix(st.heat); ctx.beginPath(); ctx.moveTo(-16, 32); ctx.bezierCurveTo(-78, -6, -62, -84, 0, -84); ctx.bezierCurveTo(62, -84, 78, -6, 16, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(-6, 32); ctx.bezierCurveTo(-30, -6, -26, -84, 0, -84); ctx.bezierCurveTo(26, -84, 30, -6, 6, 32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b08968'; A.rr(ctx, -16, 54, 32, 24, 5); ctx.fill(); ctx.stroke(); ctx.restore();
    }

    let mark = api.mark();
    const done = api.button('🏠', 'Terminar', () => api.home()); done.hidden = true;
    const again = api.button('🔁', 'Otro', () => { again.hidden = true; done.hidden = true; onward.hidden = true; build(); st.phase = 'run'; api.sfx('go'); }, 'go');
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    again.hidden = true; onward.hidden = true; api.controls.append(path.button, again, onward, done);

    const scene = api.scene({
      label: 'Un globo de aire caliente viaja hacia la derecha entre cometas y montañas. Mantén el dedo para encender el fuego: el aire se calienta y el globo sube. Suelta y baja despacio',
      down: press, up() { st.hold = false; },
      draw(ctx, t, dt) {
        step(Math.min(dt, .05));
        const c = st.cam, g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, L === 2 ? '#8fa3c4' : '#6ec6ff'); g.addColorStop(1, L === 2 ? '#dfe7f2' : '#e3f6ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600);
        for (let i = 0; i < 5; i++) A.cloud(ctx, ((i * 290 - c * (.15 + (i % 3) * .1)) % 1400 + 1400) % 1400 - 180, 90 + (i * 83) % 260, .7 + (i % 3) * .3, 'rgba(255,255,255,.8)');
        if (L === 2) { ctx.fillStyle = '#5b6780'; ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, roof(x + c) + 14 * Math.sin((x + c) / 34)); ctx.lineTo(1000, 0); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, roof(x + c) + 14 * Math.sin((x + c) / 34)); ctx.stroke(); }
        ctx.fillStyle = L ? '#8a9a6b' : '#8fcf6e'; ctx.beginPath(); ctx.moveTo(0, 600); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, ground(x + c)); ctx.lineTo(1000, 600); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, ground(x + c)); ctx.stroke();
        if (W) {
          /* las tres capas de viento, con flechas que se mueven hacia donde empujan */
          ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(0, 250, 1000, 80);
          ctx.strokeStyle = 'rgba(22,38,74,.35)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          for (const [y, d] of [[190, 1], [420, -1]]) for (let i = 0; i < 5; i++) { const x = ((i * 240 + d * t * 120 - c * .5) % 1200 + 1200) % 1200 - 100, yy = y + (i % 2) * 38 - 14; ctx.beginPath(); ctx.moveTo(x - d * 34, yy); ctx.lineTo(x + d * 30, yy); ctx.moveTo(x + d * 12, yy - 15); ctx.lineTo(x + d * 30, yy); ctx.lineTo(x + d * 12, yy + 15); ctx.stroke(); }
          ctx.setLineDash([14, 14]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 250); ctx.lineTo(1000, 250); ctx.moveTo(0, 330); ctx.lineTo(1000, 330); ctx.stroke(); ctx.setLineDash([]);
          GOALS.forEach((g, i) => { if (i !== st.pts) return; const x = g - c; ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; A.rr(ctx, x - HW, 552, HW * 2, 16, 6); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, 552); ctx.lineTo(x, 452); ctx.stroke(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(x, 452); ctx.lineTo(x + 52, 470); ctx.lineTo(x, 488); ctx.closePath(); ctx.fill(); ctx.stroke();
            if (x < -40 || x > 1040) { ctx.font = '800 48px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(x < 0 ? '⬅ 🚩' : '🚩 ➡', x < 0 ? 140 : 900, 130); } });
        }
        /* campo de aterrizaje */
        const fx = LEN - 300 - c; if (!W && fx < 1100) { ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; A.rr(ctx, fx - 90, ground(LEN - 300) - 8, 180, 16, 6); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(fx + 110, ground(LEN - 190)); ctx.lineTo(fx + 110, ground(LEN - 190) - 120); ctx.stroke(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(fx + 110, ground(LEN - 190) - 120); ctx.lineTo(fx + 170, ground(LEN - 190) - 100); ctx.lineTo(fx + 110, ground(LEN - 190) - 80); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        for (const o of st.obj) { const x = o.x - c; if (!o.hit && x > -60 && x < 1060) kite(ctx, x, o.y, o.c, t); }
        for (const p of st.fx) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x - c, p.y, p.r, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
        /* flecha: hacia dónde empuja el calor ahora mismo (explica por qué sube o baja) */
        const push = BAL - st.heat; if (st.phase === 'run' && Math.abs(push) > .08) { const up = push < 0, ax = BX + 92, ay = st.y - 26, s = 14 + Math.abs(push) * 40; ctx.fillStyle = up ? '#ff7a30' : '#569ce8'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax, ay + (up ? -s : s)); ctx.lineTo(ax - 14, ay); ctx.lineTo(ax + 14, ay); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        balloon(ctx, BX, st.y, t);
        /* termómetro del aire del globo */
        ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 4; A.rr(ctx, 28, 120, 30, 300, 15); ctx.fill(); ctx.stroke();
        const th = 280 * st.heat; ctx.fillStyle = mix(st.heat); A.rr(ctx, 34, 126 + 288 - Math.max(18, th + 8), 18, Math.max(18, th + 8), 9); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(22, 126 + 288 * (1 - BAL)); ctx.lineTo(64, 126 + 288 * (1 - BAL)); ctx.stroke();
        ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🔥', 43, 96); ctx.fillText('❄️', 43, 446);
        ctx.fillStyle = 'rgba(255,255,255,.85)'; A.rr(ctx, 84, 14, mark ? 210 : 130, 64, 20); ctx.fill();
        if (W) { ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🚩', 110, 46); } else kite(ctx, 110, 44, 0, 0); ctx.fillStyle = INK; ctx.font = '800 40px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(st.pts, 142, 46); if (mark) { ctx.font = '800 24px Nunito, sans-serif'; ctx.fillText('🚩 ' + mark, 210, 48); }
        if (!W) { ctx.fillStyle = 'rgba(255,255,255,.6)'; A.rr(ctx, 340, 36, 400, 14, 7); ctx.fill(); ctx.fillStyle = '#ffc93c'; A.rr(ctx, 340, 36, Math.max(14, 400 * Math.min(1, (c + TX) / (LEN - 420))), 14, 7); ctx.fill(); }
        if (st.phase === 'ready') { ctx.font = '800 44px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👆', 500, 420 + Math.sin(t * 4) * 10); }
      }
    });

    build();
    api.intro(W ? 'El globo no tiene timón. Arriba el viento va hacia un lado y abajo hacia el otro. Llega a la bandera y baja.' : L === 2 ? 'Arriba hay nubes de tormenta que enfrían el globo. Vuela entre las nubes y las montañas.' : L === 1 ? 'Vienen montañas. Enciende el fuego antes de llegar: el globo tarda en subir.' : 'Mantén el dedo para encender el fuego. El aire se calienta y el globo sube. Suelta y baja despacio.');
    return { destroy() { scene.destroy(); } };
  }
});
