/* Rampas y ruedas — ¿Hasta dónde llega el camión?
   Modelo: distancia = altura × K(suelo). (Física real con fricción constante: d = h/μ.)
   Camino de etapas: rampas · dos suelos (cambia en la bandera 2: cada tramo gasta parte del impulso) · la loma (hay que llegar a ella con
   suficiente impulso para subirla). Ver docs/scientific-sources.md */
WE.register('rampas', {
  mount(api) {
    const L = api.level, A = api.art;
    const G = 470, X0 = 290, U = 65, RX = 90, HU = 95;
    const SURF = [
      { label: 'Pista', icon: '🛣️', k: 3, col: '#9aa7bd', det: '#e9eef7' },
      { label: 'Pasto', icon: '🌱', k: 2, col: '#69c24c', det: '#3f9a2c' },
      { label: 'Arena', icon: '🏖️', k: 1, col: '#f3cf72', det: '#c99c3a' }
    ];
    const HS = L === 2 ? [1, 1.5, 2, 2.5, 3] : [1, 2, 3];
    const STAGES = [['🛝', 'Rampas'], ['🟨', 'Dos suelos'], ['⛰️', 'La loma']];
    let path = null, predictMode = L !== 1;
    const at = () => path ? path.at : 0;
    const SPLIT = 2, HILL = 2.5, BUMP = .5;
    /* con dos suelos o una loma: cuánto recorre (en banderas) */
    function reach(h, s1, s2) {
      if (at() === 1) return h * SURF[s1].k <= SPLIT ? h * SURF[s1].k : SPLIT + (h - SPLIT / SURF[s1].k) * SURF[s2].k;
      return h - HILL / SURF[s1].k > BUMP ? h * SURF[s1].k : Math.min(h * SURF[s1].k, HILL - .5);
    }
    const hill = x => at() === 2 && Math.abs(x - HILL) < .5 ? BUMP * Math.cos((x - HILL) * Math.PI) : 0;
    const MINE = WE.garage.get(WE.garage.sel());   // el camión lleva la pintura y las calcomanías del carro elegido en el garaje
    const V0 = [[2, 0], [1, 1], [3, 2], [3, 1]][api.bag('ini', 4)];   // variante: se empieza con otra altura y otro suelo
    const st = { h: V0[0], surf: V0[1], surf2: 2, pred: null, phase: 'setup', t: 0, x: 0, y: 0, ang: 0, rot: 0, dist: 0, runs: [], target: null, hits: 0, drag: false, run: null };

    const flagName = d => Number.isInteger(d) ? 'la bandera ' + d : 'entre la ' + Math.floor(d) + ' y la ' + Math.ceil(d);
    const top = () => [RX, G - st.h * HU];
    function place(f) { // f: 0 arriba, 1 abajo de la rampa
      const [tx, ty] = top(); st.x = tx + (X0 - tx) * f; st.y = ty + (G - ty) * f; st.ang = Math.atan2(G - ty, X0 - tx);
    }
    function reset() { st.phase = 'setup'; st.pred = null; place(0.14); go.firstChild.textContent = '▶'; go.lastChild.textContent = '¡Soltar!'; publish(); }

    function newTarget() {
      if (at()) {
        const all = [...new Set(HS.flatMap(h => [0, 1, 2].flatMap(a => [0, 1, 2].map(b => reach(h, a, b)))))].filter(d => d <= 9.5 && (at() === 1 ? d > SPLIT : d > HILL + .5));
        let t; do { t = all[Math.floor(Math.random() * all.length)]; } while (t === st.target);
        st.target = t; return;
      }
      const opts = L === 2 ? [1.5, 2, 3, 4, 4.5, 5, 6, 7.5] : [2, 3, 6, 2, 3, 6, 4, 9];
      let t; do { t = opts[Math.floor(Math.random() * opts.length)]; } while (t === st.target);
      st.target = t;
    }

    function intro() {
      if (at()) return api.say(at() === 1 ? 'El suelo cambia a mitad del camino. Elige los dos suelos para parar en la estrella.' : 'Hay una loma. Con poco impulso no la sube. Llega a la estrella.');
      if (predictMode) api.say(L === 2 ? 'Cambia la altura y el suelo. Toca la pista: ¿dónde va a parar?' : '¿Hasta qué bandera llegará el camión? ¡Tócala!');
      else api.say('¿Puedes parar el camión justo en la estrella?');
    }

    function launch() {
      if (st.phase === 'run') return;
      if (st.phase === 'done') { reset(); intro(); return; }
      if (predictMode && st.pred == null) { api.sfx('oops'); api.say('Primero toca una bandera: ¿hasta dónde crees que llega?'); return; }
      const [tx, ty] = top(), Lr = Math.hypot(X0 - tx, G - ty), TA = 1.15 - 0.12 * st.h;
      const d = st.h * SURF[st.surf].k, D = d * U, v0 = 2 * 0.86 * Lr / TA;
      st.run = { TA, TB: 2 * D / v0, v0, D, d: at() ? reach(st.h, st.surf, st.surf2) : d, Lr, x: 0, E: st.h }; st.t = 0; st.phase = 'run'; api.sfx('go');
    }

    function finish() {
      const d = st.run.d; st.phase = 'done'; st.dist = d;
      st.runs.push({ h: st.h, s: st.surf, d }); publish();
      go.firstChild.textContent = '↺'; go.lastChild.textContent = 'Otra vez';
      if (L === 2 && !at()) renderLog();
      if (!at() && st.runs.length >= 3 && !path.isDone(0)) { path.done(); onward.hidden = !path.more; }
      if (predictMode) {
        if (Math.abs(d - st.pred) < 0.3) { api.sfx('good'); api.say('¡Justo! Llegó a ' + flagName(d) + '. ¡Qué buena predicción!'); }
        else { api.sfx('pop'); api.say('¡Mira! Llegó a ' + flagName(d) + '. Tú pensaste en ' + flagName(st.pred) + '. ¿Qué pasa si cambias algo?'); }
      } else if (Math.abs(d - st.target) < 0.01) {
        st.hits++; api.sfx('good'); api.say('¡En la estrella! ¿Habrá otra forma de llegar ahí?');
        if (at() && st.hits >= 2) { path.done(); onward.hidden = !path.more; }
        if (at() === 1) api.discover('dossuelos', '🟨', 'Cada tramo gasta', 'En cada suelo el camión gasta parte de su impulso. El orden de los suelos cambia dónde para.');
        if (at() === 2) api.discover('loma', '⛰️', 'Subir la loma', 'Para subir una loma hace falta impulso. Se consigue empezando más alto o rozando menos.');
        if (!at())
        api.discover('estrella', '⭐', '¡Diste en la estrella!', 'Cambiaste la altura y el suelo hasta lograrlo. Así trabajan los inventores: prueban y ajustan.');
        api.after(2600, () => { if (st.phase === 'done') { newTarget(); reset(); api.say('¡Nueva estrella! ¿Cómo llegas ahora?'); } });
      } else { api.sfx('pop'); api.say(d < st.target ? '¡Casi! Se quedó antes de la estrella. ¿Qué podemos cambiar para que llegue más lejos?' : '¡Uy, se pasó! ¿Qué podemos cambiar para que frene antes?'); }
      if (!at()) api.after(900, checkDiscoveries);
    }

    function checkDiscoveries() {
      const R = st.runs;
      if (R.some(a => R.some(b => a.s === b.s && a.h !== b.h)))
        api.discover('altura', '⛰️', 'Más alto, más lejos', 'Desde más arriba, el camión baja más rápido y llega más lejos.', () => { if (L === 0) { surf.el.hidden = false; api.say('¡Nuevo! Ahora puedes cambiar el suelo. ¿Qué pasará en la arena?'); } });
      if (R.some(a => R.some(b => a.s !== b.s)))
        api.discover('suelo', '🏖️', 'El suelo frena', 'La arena y el pasto rozan las ruedas y frenan el camión. Eso se llama fricción.');
      if (L === 2 && R.some(a => R.some(b => a.s === b.s && b.h === a.h * 2)))
        api.discover('regla', '📏', 'El doble de alto, el doble de lejos', 'Mira tu tabla: si la rampa es el doble de alta, el camión llega el doble de lejos.');
    }

    /* ---- controles ---- */
    const hIcons = HS.map(h => ({ icon: L === 2 ? '' : ['◺', '◣', '▲'][h - 1], label: L === 2 ? String(h).replace('.5', '½') : ['Baja', 'Media', 'Alta'][h - 1] }));
    const height = api.choice('Altura', hIcons, HS.indexOf(st.h), i => { st.h = HS[i]; if (st.phase !== 'run') { const p = st.pred; reset(); st.pred = p; } });
    const surf = api.choice('Suelo', SURF, st.surf, i => { st.surf = i; if (st.phase !== 'run') { const p = st.pred; reset(); st.pred = p; } });
    const surf2 = api.choice('Después', SURF, st.surf2, i => { st.surf2 = i; if (st.phase !== 'run') reset(); });
    const go = api.button('▶', '¡Soltar!', launch, 'go');
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    const log = api.el('div', { cls: 'log', 'aria-label': 'Tabla de pruebas' });
    function renderLog() {
      log.textContent = ''; log.append('Pruebas: ');
      for (const r of st.runs.slice(-6)) log.append(api.el('span', null, '▲' + r.h + ' · ' + SURF[r.s].label + ' → ' + r.d));
    }
    function setStage() {
      const a = at(); predictMode = !a && L !== 1; st.target = null; st.hits = 0; st.runs = []; onward.hidden = true;
      surf2.el.hidden = a !== 1; log.hidden = !!a; surf.el.hidden = !a && L === 0 && !api.has('altura');
      if (!predictMode) newTarget(); reset(); intro(); publish();
    }
    const publish = () => { api.stage.dataset.r = JSON.stringify({ stage: at(), phase: st.phase, target: st.target, h: st.h, surf: st.surf, surf2: st.surf2, hs: HS }); };
    path = api.path(STAGES, () => setStage());
    api.controls.append(path.button, height.el, surf.el, surf2.el, go, onward);
    if (L === 2) api.controls.append(log);

    /* ---- escena ---- */
    function snap(x) { const s = L === 2 ? 0.5 : 1; return Math.max(1, Math.min(10, Math.round((x - X0) / U / s) * s)); }
    function setH(y) {
      const raw = (G - y) / HU; let best = HS[0];
      for (const h of HS) if (Math.abs(h - raw) < Math.abs(best - raw)) best = h;
      if (best !== st.h) { st.h = best; height.set(HS.indexOf(best)); api.sfx('tap'); const p = st.pred; reset(); st.pred = p; }
    }
    const scene = api.scene({
      label: 'Rampa con un camión y una pista con banderas numeradas',
      down(x, y) {
        if (st.phase === 'run') return;
        if (x < X0 - 20) { st.drag = true; if (st.phase === 'done') reset(); setH(y); return; }
        if (predictMode && y > 300) { if (st.phase === 'done') { reset(); } st.pred = snap(x); api.sfx('tap'); api.say('¿Listo? ¡Toca Soltar!', true); }
      },
      move(x, y) { if (st.drag && st.phase !== 'run') setH(y); },
      up() { st.drag = false; },
      draw(ctx, t, dt) {
        const S = SURF[st.surf];
        /* física */
        if (st.phase === 'run') {
          const r = st.run, px = st.x; st.t += dt;
          if (st.t < r.TA) place(0.14 + 0.86 * Math.pow(st.t / r.TA, 2));
          else if (at()) {
            /* la velocidad depende del impulso que queda; la loma se lo lleva al subir y lo devuelve al bajar */
            const step = Math.min(dt, .05) * 3.1 * Math.sqrt(Math.max(.12, r.E - hill(r.x))), nx = Math.min(r.d, r.x + step);
            r.E -= (nx - r.x) / SURF[at() === 1 && r.x >= SPLIT ? st.surf2 : st.surf].k; r.x = nx;
            st.x = X0 + nx * U; st.y = G - hill(nx) * HU; st.ang = 0;
            if (nx >= r.d) { finish(); }
          }
          else {
            const u = Math.min(st.t - r.TA, r.TB);
            st.x = X0 + r.v0 * u * (1 - u / (2 * r.TB)); st.y = G; st.ang *= 0.75;
            if (u >= r.TB) { st.x = X0 + r.D; st.ang = 0; finish(); }
          }
          st.rot += (st.x - px) / 12;
        }
        /* fondo */
        const sky = ctx.createLinearGradient(0, 0, 0, G); sky.addColorStop(0, '#8fd3ff'); sky.addColorStop(1, '#e6f7ff');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 600);
        A.cloud(ctx, 640 + 20 * Math.sin(t / 5), 90, 0.9, '#fff'); A.cloud(ctx, 880 + 14 * Math.sin(t / 7 + 1), 160, 0.6, '#fff');
        A.hills(ctx, 1000, G, '#b9e4a0');
        ctx.fillStyle = '#8a6a48'; ctx.fillRect(0, G, 1000, 130);
        ctx.fillStyle = '#7ccf5f'; ctx.fillRect(0, G, X0, 16);
        /* suelo de la pista */
        ctx.fillStyle = S.col; ctx.fillRect(X0 - 4, G, 1004 - X0, 34);
        ctx.fillStyle = S.det;
        for (let x = X0 + 8; x < 1000; x += 22) {
          if (st.surf === 0) { if ((x / 22 | 0) % 2) ctx.fillRect(x, G + 15, 26, 4); }
          else if (st.surf === 1) { ctx.fillRect(x, G - 7, 3, 9); ctx.fillRect(x + 8, G - 5, 3, 7); }
          else { ctx.beginPath(); ctx.arc(x, G + 9 + (x % 3) * 6, 2.4, 0, 7); ctx.fill(); }
        }
        if (at() === 1) { const x2 = X0 + SPLIT * U; ctx.fillStyle = SURF[st.surf2].col; ctx.fillRect(x2, G, 1004 - x2, 34); ctx.fillStyle = '#16264a'; ctx.fillRect(x2 - 3, G - 10, 6, 46); for (let x = x2 + 14; x < 1000; x += 46) A.text(ctx, SURF[st.surf2].icon, x, G + 18, 18); }
        if (at() === 2) { const x = X0 + HILL * U; ctx.fillStyle = SURF[st.surf].col; ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - .5 * U, G + 2); for (let k = -.5; k <= .51; k += .05) ctx.lineTo(x + k * U, G - BUMP * Math.cos(k * Math.PI) * HU); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        /* banderas */
        for (let n = 1; n <= 10; n++) {
          const x = X0 + n * U;
          ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, G + 34); ctx.lineTo(x, G + 62); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, G + 78, 19, 0, 7); ctx.fill(); ctx.stroke();
          A.text(ctx, String(n), x, G + 80, 24);
          if (L === 2 && n < 10) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + U / 2, G + 34); ctx.lineTo(x + U / 2, G + 46); ctx.stroke(); }
        }
        /* rampa */
        const [tx, ty] = top();
        ctx.fillStyle = '#e9a04b'; ctx.strokeStyle = '#16264a'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(tx - 50, ty); ctx.lineTo(tx, ty); ctx.lineTo(X0, G); ctx.lineTo(tx - 50, G); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(22,38,74,.25)'; ctx.lineWidth = 3;
        for (let y = G - 30; y > ty + 8; y -= 30) { ctx.beginPath(); ctx.moveTo(tx - 48, y); ctx.lineTo(tx + (X0 - tx) * (y - ty) / (G - ty) - 4, y); ctx.stroke(); }
        if (st.phase === 'setup') { // asa para arrastrar la altura
          const b = 4 * Math.sin(t * 3);
          ctx.fillStyle = '#fff'; ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(tx - 25, ty - 26 + b, 18, 0, 7); ctx.fill(); ctx.stroke();
          A.text(ctx, '↕', tx - 25, ty - 25 + b, 26);
        }
        /* estrella objetivo */
        if (st.target != null) star(ctx, X0 + st.target * U, G - 110 + 6 * Math.sin(t * 2.5), 26, '#ffc93c');
        /* predicción */
        if (st.pred != null) {
          const x = X0 + st.pred * U, y = G - 96 + 5 * Math.sin(t * 3);
          ctx.fillStyle = '#ff6b3d'; ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(x, G - 44); ctx.lineTo(x - 16, y + 10); ctx.arc(x, y, 20, 2.6, 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
          A.text(ctx, '?', x, y + 2, 26, '#fff');
        }
        A.truck(ctx, st.x, st.y, 1, MINE.col, st.rot, st.ang, MINE);
        if (st.phase === 'done') { ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(st.x, G + 4); ctx.lineTo(st.x, G + 34); ctx.stroke(); ctx.setLineDash([]); }
      }
    });
    function star(ctx, x, y, r, col) {
      ctx.fillStyle = col; ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x, G); ctx.stroke(); ctx.setLineDash([]);
    }

    setStage();
    return { destroy() { scene.destroy(); } };
  }
});
