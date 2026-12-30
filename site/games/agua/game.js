/* El viaje del agua — ¿De dónde viene la lluvia?
   Camino de etapas: el ciclo (según el nivel) · bajo tierra (la lluvia se mete en el suelo y llena el pozo) · la ciudad (goteras, riego y ducha: que alcance hasta que llueva).
   Modelo: 60 gotas que nunca se pierden. mar → vapor → nube → lluvia/nieve → río → mar. Ver docs/scientific-sources.md */
WE.register('agua', {
  mount(api) {
    const L = api.level, A = api.art, N = 60, FULL = 22, INK = '#16264a';
    const STAGES = [['🌧️', 'El ciclo'], ['🕳️', 'Bajo tierra'], ['🏘️', 'La ciudad']], path = api.path(STAGES, () => api.setLevel(L));
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go'); onward.hidden = true;
    function pass() { if (path.at || !path.isDone(0)) path.done(); onward.hidden = !path.more; }
    api.controls.append(path.button);

    /* ================= ETAPA · El agua bajo tierra ================= */
    function subsuelo() {
      const WELL = [{ icon: '🥄', label: 'Corto', y: 300 }, { icon: '🪣', label: 'Medio', y: 390 }, { icon: '🕳️', label: 'Hondo', y: 500 }];
      const st = { w: 0, table: 440, got: 0, rain: 0, up: 0, dried: false, over: false };
      const depth = api.choice('Pozo', WELL, 0, i => { st.w = i; api.sfx('tap'); });
      const pump = api.button('🪣', 'Sacar agua', () => {
        if (st.over) return;
        if (st.table > WELL[st.w].y - 12) { api.sfx('oops'); st.up = -1;
          if (st.got) { st.dried = true; api.say('El pozo se secó: el agua bajó más que el pozo. Haz llover.'); }
          else api.say('Sale seco: el pozo no llega hasta el agua. Prueba uno más hondo.');
          return; }
        st.got++; st.up = 1; st.table = Math.min(520, st.table + 17); api.sfx('splash');
        if (st.got === 1) api.discover('subterranea', '🕳️', 'Hay agua bajo tus pies', 'Parte de la lluvia se mete en el suelo y llena los huecos entre piedras y arena. De ahí sacan agua los pozos.');
        if (st.got === 8) { st.over = true; pump.hidden = rainB.hidden = true; again.hidden = false; api.sfx('star'); pass(); api.say('¡Ocho baldes! Cuidaste el pozo y la lluvia lo volvió a llenar.'); api.discover('recarga', '🌱', 'La lluvia rellena el pozo', 'Si se saca más agua de la que entra, el pozo se seca. La lluvia la repone poco a poco.'); }
      }, 'go');
      const rainB = api.button('🌧️', 'Lluvia', () => { if (st.rain <= 0 && !st.over) { st.rain = 2.5; api.sfx('drop'); } });
      const again = api.button('🔁', 'Otra vez', () => { st.got = 0; st.table = 440; st.over = st.dried = false; pump.hidden = rainB.hidden = false; again.hidden = true; onward.hidden = true; api.say('Saca ocho baldes de agua.'); }); again.hidden = true;
      api.controls.append(depth.el, pump, rainB, again);
      api.say('Saca ocho baldes de agua del pozo. ¿Qué tan hondo debe ser?');
      return api.scene({
        label: 'El suelo cortado por la mitad, con agua metida entre las piedras y un pozo',
        draw(ctx, t, dt) {
          if (st.rain > 0) { st.rain -= dt; st.table = Math.max(350, st.table - 36 * dt); }
          st.up = st.up > 0 ? Math.max(0, st.up - dt) : Math.min(0, st.up + dt);
          ctx.fillStyle = st.rain > 0 ? '#9db9cc' : '#8fd3ff'; ctx.fillRect(-600, -300, 2200, 500);
          ctx.fillStyle = '#c9a46c'; ctx.fillRect(-600, 200, 2200, 700); ctx.fillStyle = '#7ccf5f'; ctx.fillRect(-600, 192, 2200, 22);
          for (let i = 0; i < 130; i++) { ctx.fillStyle = i % 3 ? '#b18c55' : '#d9bb86'; ctx.beginPath(); ctx.arc((i * 137) % 1000, 228 + (i * 71) % 290, 6 + i % 4 * 2, 0, 7); ctx.fill(); }
          /* agua entre los granos: desde el nivel hasta la arcilla */
          ctx.fillStyle = 'rgba(40,130,220,.62)'; ctx.beginPath(); ctx.moveTo(-600, 900); ctx.lineTo(-600, st.table); for (let x = 0; x <= 1000; x += 25) ctx.lineTo(x, st.table + 3 * Math.sin(x / 40 + t * 2)); ctx.lineTo(1600, st.table); ctx.lineTo(1600, 900); ctx.fill();
          ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-600, 530, 2200, 400); A.text(ctx, 'arcilla: el agua no pasa', 190, 565, 24, '#fff');
          /* pozo */
          const b = WELL[st.w].y; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.fillStyle = '#5b6275'; ctx.fillRect(476, 160, 48, b - 160); ctx.strokeRect(476, 160, 48, b - 160);
          if (st.table < b - 8) { ctx.fillStyle = '#3aa0e8'; const top = Math.max(st.table, 214); ctx.fillRect(480, top, 40, b - top - 4); }
          ctx.fillStyle = '#9a8f86'; ctx.fillRect(462, 160, 76, 40); ctx.strokeRect(462, 160, 76, 40);
          if (st.up) { const y = 150 - Math.abs(st.up) * 40; ctx.fillStyle = '#e9a04b'; A.rr(ctx, 552, y, 44, 38, 8); ctx.fill(); ctx.stroke(); if (st.up > 0) { ctx.fillStyle = '#3aa0e8'; ctx.fillRect(557, y + 6, 34, 10); } }
          if (st.rain > 0) { A.cloud(ctx, 250, 60, 1.2, '#8b97a8'); A.cloud(ctx, 720, 75, 1.1, '#9aa5b5'); ctx.strokeStyle = '#3aa0e8'; ctx.lineWidth = 3; for (let i = 0; i < 50; i++) { const x = (i * 83 + 9) % 960 + 20, y = (t * 300 + i * 97) % 300 + 80; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); ctx.stroke(); } }
          for (let i = 0; i < 8; i++) { ctx.fillStyle = i < st.got ? '#3aa0e8' : '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 3; A.rr(ctx, 40 + i * 44, 30, 34, 34, 8); ctx.fill(); ctx.stroke(); }
          api.stage.dataset.p = JSON.stringify({ got: st.got, table: Math.round(st.table), over: st.over });
        }
      });
    }

    /* ================= ETAPA · La ciudad que ahorra ================= */
    function ciudad() {
      const START = 30, DAYS = 5, PIPES = [{ x: 330, y: 300 }, { x: 520, y: 300 }, { x: 710, y: 300 }];
      const st = { leak: [true, true, true], garden: 4, bath: 4, tank: START, day: 0, t: 0, run: false, over: false };
      const use = () => st.leak.filter(Boolean).length + st.garden + st.bath;
      const garden = api.choice('Riego', [{ icon: '🌞', label: 'Mediodía' }, { icon: '🌙', label: 'Noche' }], 0, i => { if (st.run) return; st.garden = i ? 2 : 4; api.sfx('tap'); if (i) api.tip('noche', 'De noche se evapora menos: las plantas necesitan menos agua.'); });
      const bath = api.choice('Ducha', [{ icon: '🛁', label: 'Larga' }, { icon: '🚿', label: 'Corta' }], 0, i => { if (st.run) return; st.bath = i ? 2 : 4; api.sfx('tap'); });
      const go = api.button('📅', 'Pasar los días', () => { if (st.run || st.over) return; st.run = true; st.day = 0; st.t = 0; st.tank = START; api.sfx('go'); }, 'go');
      const again = api.button('🔁', 'Otra vez', () => { st.leak = [true, true, true]; st.tank = START; st.day = 0; st.over = false; go.hidden = false; again.hidden = true; onward.hidden = true; garden.set(0); bath.set(0); st.garden = st.bath = 4; api.say('Que el tanque alcance cinco días, hasta que vuelva la lluvia.'); }); again.hidden = true;
      api.controls.append(garden.el, bath.el, go, again);
      api.say('No va a llover en cinco días. Haz que el agua del tanque alcance. Toca las goteras para arreglarlas.');
      return api.scene({
        label: 'Una ciudad con un tanque de agua, tuberías con goteras, un jardín y una ducha',
        down(x, y) { if (st.run || st.over) return; PIPES.forEach((p, i) => { if (st.leak[i] && Math.hypot(x - p.x, y - p.y - 20) < 70) { st.leak[i] = false; api.sfx('good'); if (!st.leak.some(Boolean)) api.discover('goteras', '🔧', 'Gota a gota se va mucha agua', 'Una gotera parece poquita cosa, pero no para nunca. Arreglarla ahorra muchos baldes.'); } }); },
        draw(ctx, t, dt) {
          if (st.run) { st.t += dt; if (st.t > 1) { st.t = 0; st.tank = Math.max(0, st.tank - use()); st.day++; api.sfx('drop');
              if (st.tank <= 0 && st.day < DAYS) { st.run = false; api.sfx('oops'); api.say('Se acabó el agua antes de la lluvia. ¿Dónde se está gastando?'); }
              else if (st.day === DAYS) { st.run = false; st.over = true; go.hidden = true; again.hidden = false; api.sfx('star'); pass(); api.say('¡Llegó la lluvia y todavía quedaba agua!'); api.discover('ahorro', '💧', 'Cuidar el agua entre todos', 'El agua para tomar se limpia y se guarda. Si cada casa gasta un poco menos, alcanza en los días sin lluvia.'); } } }
          ctx.fillStyle = st.over ? '#9db9cc' : '#8fd3ff'; ctx.fillRect(-600, -300, 2200, 1200); ctx.fillStyle = '#7ccf5f'; ctx.fillRect(-600, 460, 2200, 500);
          ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round';
          ctx.fillStyle = '#fff'; A.rr(ctx, 50, 140, 160, 250, 24); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3aa0e8'; const h = 230 * st.tank / START; if (h > 2) { A.rr(ctx, 60, 380 - h, 140, h, 12); ctx.fill(); }
          A.text(ctx, '' + st.tank, 130, 175, 34, INK); ctx.fillStyle = '#9a8f86'; ctx.fillRect(75, 390, 20, 70); ctx.fillRect(165, 390, 20, 70);
          ctx.strokeStyle = '#5b6275'; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(210, 300); ctx.lineTo(920, 300); ctx.stroke();
          PIPES.forEach((p, i) => { if (st.leak[i]) { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 10); ctx.lineTo(p.x + 6, p.y); ctx.lineTo(p.x - 4, p.y + 11); ctx.stroke(); ctx.fillStyle = '#3aa0e8'; for (let k = 0; k < 3; k++) { const u = (t * 1.4 + k / 3 + i * .2) % 1; ctx.beginPath(); ctx.arc(p.x, p.y + 16 + u * 130, 8, 0, 7); ctx.fill(); } ctx.beginPath(); ctx.ellipse(p.x, 468, 34, 8, 0, 0, 7); ctx.fill(); } else { ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; A.rr(ctx, p.x - 20, p.y - 17, 40, 34, 8); ctx.fill(); ctx.stroke(); } });
          ctx.strokeStyle = INK; ctx.lineWidth = 5;
          for (const [x, c] of [[420, '#ffdfba'], [620, '#cfe8ff']]) { ctx.fillStyle = c; ctx.fillRect(x - 55, 370, 110, 90); ctx.strokeRect(x - 55, 370, 110, 90); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(x - 68, 370); ctx.lineTo(x, 325); ctx.lineTo(x + 68, 370); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          ctx.font = '52px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(st.bath > 2 ? '🛁' : '🚿', 620, 420); ctx.fillText('🌻', 830, 430); ctx.fillText('🌷', 890, 434); ctx.fillText(st.garden > 2 ? '🌞' : '🌙', 870, 110);
          for (let i = 0; i < DAYS; i++) { ctx.fillStyle = i < st.day ? '#ffc93c' : '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 3; A.rr(ctx, 330 + i * 66, 30, 54, 54, 10); ctx.fill(); ctx.stroke(); A.text(ctx, '' + (i + 1), 357 + i * 66, 58, 26, INK); }
          A.text(ctx, 'Al día se gastan ' + use(), 500, 125, 30, INK);
          api.stage.dataset.k = JSON.stringify({ tank: st.tank, day: st.day, run: st.run, over: st.over, use: use() });
        }
      });
    }

    if (path.at) { const sc = [subsuelo, ciudad][path.at - 1](); api.controls.append(onward); return { destroy() { sc.destroy(); } }; }
    const LAND = [[470, 600], [500, 442], [600, 420], [700, 300], [780, 170], [860, 300], [940, 400], [1000, 420], [1000, 600]];
    const RIVER = [[770, 235], [735, 300], [690, 350], [640, 392], [575, 424], [505, 446]];
    const st = { sun: 1, cx: 250, cy: 120, tx: 250, cloud: 0, raining: false, cold: false, acc: 0, rainAcc: 0, melt: 0, drag: false, guess: null, sawRain: false, ready: L !== 0 && L !== 2 };
    const drops = []; for (let i = 0; i < N; i++) drops.push({ s: 'sea', x: 0, y: 0, u: 0, ph: Math.random() * 7 });
    const count = s => drops.reduce((n, d) => n + (d.s === s), 0);
    const seaY = () => 432 + (N - count('sea')) * 0.45;
    function landY(x) { for (let i = 1; i < LAND.length - 1; i++) { const a = LAND[i], b = LAND[i + 1]; if (x >= a[0] && x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 440; }
    function riverPt(u) { const f = Math.min(0.999, Math.max(0, u)) * (RIVER.length - 1), i = Math.floor(f), a = RIVER[i], b = RIVER[i + 1]; return [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)]; }

    /* ---- controles ---- */
    const sun = api.choice('Sol', [{ icon: '🌥️', label: 'Poco' }, { icon: '☀️', label: 'Sol' }, { icon: '🔥', label: 'Mucho' }], 1, i => { st.sun = i; });
    const wind = api.button('💨', 'Viento', () => { api.sfx('go'); st.tx = st.tx < 500 ? 780 : 250; });
    const cold = api.button('❄️', 'Frío', () => { st.cold = !st.cold; cold.setAttribute('aria-pressed', String(st.cold)); api.sfx('tap'); });
    cold.setAttribute('aria-pressed', 'false');
    api.controls.append(sun.el, wind); if (L >= 1) api.controls.append(cold);

    /* ---- guion ---- */
    if (L === 0) api.ask('¿Qué le pasa al agua del mar cuando el sol calienta mucho?', [{ icon: '⬆️', label: 'Sube al cielo', value: 'sube' }, { icon: '🌊', label: 'Se queda ahí', value: 'queda' }])
      .then(v => { st.guess = v; st.ready = true; api.say('¡Vamos a probar! Toca el sol para que caliente más.'); });
    else if (L === 2) api.ask('Si llueve muchísimo, ¿habrá más agua en el mundo o la misma?', [{ icon: '➕', label: 'Más agua', value: 'mas' }, { icon: '🔁', label: 'La misma', value: 'misma' }])
      .then(v => { st.guess = v; st.ready = true; api.say('Mira los números de arriba mientras el agua viaja. ¿Cambia el total?'); });
    else api.say('Tú mandas en el sol, el viento y el frío. ¿Puedes hacer nevar en la montaña?');

    function onVapor() {
      api.discover('evap', '☀️', 'El agua sube', (st.guess === 'queda' ? '¡Sorpresa! ' : '') + 'El sol calienta el agua y la vuelve vapor. El vapor de verdad es invisible y sube al cielo.',
        () => { if (L === 0) api.say('Sigue calentando: mira cómo crece la nube.'); });
    }
    function onRain() {
      st.sawRain = true;
      api.discover('lluvia', '🌧️', '¡Llueve!', 'Cuando la nube junta muchas gotas, pesan demasiado y caen.',
        () => { if (st.cx < 500) api.say('Arrastra la nube hasta la montaña, o toca Viento.'); });
    }

    function update(dt, t) {
      if (!st.ready) return;
      /* la nube sigue al viento */
      if (!st.drag) st.cx += Math.max(-140 * dt, Math.min(140 * dt, st.tx - st.cx));
      /* evaporación: depende del sol */
      st.acc += [0.25, 2.2, 5][st.sun] * dt;
      while (st.acc >= 1) { st.acc--; const d = drops.find(d => d.s === 'sea'); if (d && count('sea') > 10) { d.s = 'vap'; d.x = 40 + Math.random() * 400; d.y = seaY(); } }
      /* lluvia */
      if (st.cloud >= FULL && !st.raining) { st.raining = true; onRain(); }
      if (st.raining) {
        st.rainAcc += 9 * dt;
        while (st.rainAcc >= 1 && st.cloud > 0) { st.rainAcc--; const d = drops.find(d => d.s === 'cloud'); st.cloud--; d.s = 'rain'; d.x = st.cx + (Math.random() - 0.5) * 130; d.y = st.cy + 30; d.snow = st.cold && d.x > 640; api.sfx('drop'); }
        if (st.cloud === 0) st.raining = false;
      }
      /* deshielo */
      if (!st.cold) { st.melt += dt * 4; while (st.melt >= 1) { st.melt--; const d = drops.find(d => d.s === 'snow'); if (d) { d.s = 'river'; d.u = 0.02; } } }
      for (const d of drops) {
        if (d.s === 'vap') {
          const dx = st.cx - d.x, dy = st.cy + 10 - d.y, m = Math.hypot(dx, dy);
          if (m < 22) { d.s = 'cloud'; st.cloud++; onVapor(); if (st.cloud === 10) api.discover('nube', '☁️', 'Así nace una nube', 'Arriba hace frío. El vapor se junta en gotitas muy pequeñas: ¡eso es una nube!'); }
          else { d.x += dx / m * 70 * dt + Math.sin(t * 3 + d.ph) * 18 * dt; d.y += dy / m * 70 * dt; }
        } else if (d.s === 'rain') {
          d.y += (d.snow ? 110 : 330) * dt; if (d.snow) d.x += Math.sin(t * 4 + d.ph) * 25 * dt;
          if (d.x < 490) { if (d.y >= seaY()) d.s = 'sea'; }
          else if (d.y >= landY(d.x)) {
            if (d.snow) { d.s = 'snow'; d.y = landY(d.x); api.discover('nieve', '❄️', '¡Nieve!', 'Si hace mucho frío, el agua cae congelada. Cuando sale el calor, se derrite y baja por el río.'); }
            else { d.s = 'river'; d.u = d.x > 735 ? 0.02 : Math.min(0.9, (770 - d.x) / 265); }
          }
        } else if (d.s === 'river') {
          d.u += 0.33 * dt;
          if (d.u >= 1) {
            d.s = 'sea'; if (!st.cycled) { st.cycled = true; pass(); }
            api.discover('ciclo', '🔁', 'El agua vuelve al mar', 'El río lleva el agua de vuelta al mar. Y el viaje empieza otra vez: se llama ciclo del agua.',
              () => { if (L === 2) api.discover('total', '🦕', 'Siempre la misma agua', (st.guess === 'mas' ? '¿Viste? El total no cambió. ' : '') + 'El agua no se gasta: solo viaja. ¡La lluvia de hoy es agua que ya existía con los dinosaurios!'); else api.say('¿Qué pasa si hay poco sol? ¡Prueba!'); });
          }
        }
      }
    }

    const scene = api.scene({
      label: 'Mar, sol, nube y montaña con un río',
      down(x, y) {
        if (!st.ready) return;
        if (Math.hypot(x - 120, y - 95) < 85) { st.sun = (st.sun + 1) % 3; sun.set(st.sun); api.sfx('pop'); }
        else if (Math.abs(x - st.cx) < 120 && Math.abs(y - st.cy) < 80) st.drag = true;
      },
      move(x) { if (st.drag) { st.cx = Math.max(120, Math.min(880, x)); st.tx = st.cx; } },
      up() { st.drag = false; },
      draw(ctx, t, dt) {
        update(dt, t);
        const sy = seaY(), p = st.sun;
        const sky = ctx.createLinearGradient(0, 0, 0, 450); sky.addColorStop(0, ['#9cc3dd', '#7fcdff', '#5fc3ff'][p]); sky.addColorStop(1, '#eaf8ff');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 600);
        /* sol */
        const R = [34, 46, 58][p];
        ctx.save(); ctx.translate(120, 95); ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 0.3, r1 = R + 10, r2 = R + [12, 24, 40][p] + 5 * Math.sin(t * 4 + i); ctx.beginPath(); ctx.moveTo(r1 * Math.cos(a), r1 * Math.sin(a)); ctx.lineTo(r2 * Math.cos(a), r2 * Math.sin(a)); ctx.stroke(); }
        ctx.fillStyle = ['#ffe28a', '#ffc93c', '#ff9f1c'][p]; ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#16264a'; ctx.beginPath(); ctx.arc(-R * 0.3, -R * 0.12, 4, 0, 7); ctx.arc(R * 0.3, -R * 0.12, 4, 0, 7); ctx.fill();
        ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, R * 0.1, R * 0.35, 0.2, Math.PI - 0.2); ctx.stroke();
        ctx.restore();
        /* montaña */
        ctx.fillStyle = '#8fbf6a'; ctx.strokeStyle = '#16264a'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
        ctx.beginPath(); LAND.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#9a8f86'; ctx.beginPath(); ctx.moveTo(700, 300); ctx.lineTo(780, 170); ctx.lineTo(860, 300); ctx.lineTo(820, 330); ctx.lineTo(770, 300); ctx.lineTo(730, 335); ctx.closePath(); ctx.fill(); ctx.stroke();
        const snow = count('snow');
        if (snow || st.cold) { const k = Math.min(1, 0.25 + snow / 30); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(780, 170); ctx.lineTo(780 - 62 * k, 170 + 100 * k); ctx.lineTo(780 - 20 * k, 170 + 80 * k); ctx.lineTo(780 + 10 * k, 170 + 105 * k); ctx.lineTo(780 + 62 * k, 170 + 100 * k); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        /* río */
        ctx.strokeStyle = '#3aa0e8'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); RIVER.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
        /* mar */
        ctx.fillStyle = '#2f8fdd'; ctx.beginPath(); ctx.moveTo(0, 600); ctx.lineTo(0, sy);
        for (let x = 0; x <= 510; x += 15) ctx.lineTo(x, sy + 5 * Math.sin(x / 38 + t * 2));
        ctx.lineTo(505, 600); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 4;
        for (let i = 0; i < 4; i++) { const x = 60 + i * 110 + 20 * Math.sin(t + i); ctx.beginPath(); ctx.arc(x, sy + 50 + i % 2 * 40, 16, 3.5, 5.9); ctx.stroke(); }
        /* gotas */
        for (const d of drops) {
          if (d.s === 'vap') { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(d.x, d.y + 12); ctx.quadraticCurveTo(d.x + 9, d.y + 4, d.x, d.y - 2); ctx.quadraticCurveTo(d.x - 9, d.y - 8, d.x, d.y - 14); ctx.stroke(); }
          else if (d.s === 'rain') { if (d.snow) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(d.x, d.y, 5, 0, 7); ctx.fill(); } else drop(ctx, d.x, d.y, 6); }
          else if (d.s === 'river') { const q = riverPt(d.u); drop(ctx, q[0], q[1] - 2, 5); }
        }
        /* nube */
        const g = Math.round(255 - Math.min(1, st.cloud / FULL) * 110);
        if (st.cloud > 0 || st.ready) { ctx.globalAlpha = st.cloud ? 1 : 0.45; A.cloud(ctx, st.cx, st.cy, 0.55 + st.cloud / 34, 'rgb(' + g + ',' + g + ',' + (g + 8) + ')'); ctx.globalAlpha = 1; }
        if (st.cold) A.text(ctx, '❄', 900, 150, 40, '#fff');
        /* contadores del científico */
        if (L === 2) {
          const mar = count('sea'), aire = count('vap') + st.cloud + count('rain'), tierra = count('river') + snow;
          ctx.fillStyle = 'rgba(255,255,255,.9)'; A.rr(ctx, 300, 12, 400, 48, 16); ctx.fill();
          A.text(ctx, 'Mar ' + mar + '  +  Cielo ' + aire + '  +  Tierra ' + tierra + '  =  ' + (mar + aire + tierra), 500, 38, 22);
        }
      }
    });
    function drop(ctx, x, y, r) { ctx.fillStyle = '#1f7fd6'; ctx.beginPath(); ctx.moveTo(x, y - r * 1.8); ctx.quadraticCurveTo(x + r * 1.3, y, x, y + r); ctx.quadraticCurveTo(x - r * 1.3, y, x, y - r * 1.8); ctx.fill(); }

    api.controls.append(onward);
    return { destroy() { scene.destroy(); } };
  }
});
