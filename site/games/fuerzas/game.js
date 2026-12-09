/* Carrera de las fuerzas — fusión de carrera + fricción. La elección de carro ES el experimento: cada uno tiene ruedas y peso distintos.
   Modelo (simplificado pero honesto):
   · Agarre (fricción entre rueda y suelo): limita cuánto puede acelerar y girar el carro. En hielo es muy bajo salvo con clavos.
   · Resistencia al rodar: en barro las ruedas lisas se hunden y frenan; las de tacos casi no.
   · En hielo casi no hay freno: el carro sigue con la velocidad que traía (inercia), pero le cuesta cambiar de carril.
   · Choque con una caja: el carro conserva v·m/(m+caja). Uno pesado casi no frena, pero arranca más lento (a = F/m).
   Sin vidas, sin reloj y sin forma de perder: Tuerca, la rival, solo sirve de comparación. Los carros nuevos se abren con descubrimientos, nunca al azar. */
WE.register('fuerzas', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';   // 0 Pista · 1 Rutas · 2 Taller
    const SURF = ['#5b6275', '#8a5a3a', '#cfefff'];                    // 0 liso · 1 barro · 2 hielo
    const MU = [[1, .5, .12], [.9, .9, .25], [.85, .6, .8]];           // agarre por rueda (0 lisas · 1 tacos · 2 clavos) y suelo
    const RES = [[0, .7, 0], [.14, .08, .05], [.2, .4, .05]];          // resistencia al rodar
    const CARS = [
      { say: 'Rayo: ruedas lisas. Vuela en pista lisa.', col: '#e63946', w: 0, top: 1.14, m: 1, need: 0 },
      { say: 'Trepador: ruedas con tacos. Le gusta el barro.', col: '#2fbf71', w: 1, top: 1, m: 1.1, need: 0 },
      { say: 'Erizo: ruedas con clavos. Se agarra al hielo.', col: '#3aa0e8', w: 2, top: 1, m: 1, need: 0 },
      { say: 'Mamut: pesado y con tacos. Empuja las cajas.', col: '#ffb703', w: 1, top: .96, m: 2.2, need: 2 },
      { say: 'Cometa: muy liviano y con ruedas lisas.', col: '#b388eb', w: 0, top: 1.25, m: .7, need: 3 },
      { say: 'Yeti: grande y con clavos.', col: '#ff8fb1', w: 2, top: 1.06, m: 1.5, need: 4 }
    ];
    const IDS = ['hielo', 'clavos', 'barro', 'liso', 'peso', 'ruta'], nDisc = () => IDS.filter(d => api.has(d)).length;
    const THEMES = [
      { say: 'Hoy la pista tiene mucho barro. ¿Qué carro eliges?', s: [1, 0, 1, 1, 0, 1, 1, 0] },
      { say: 'Hoy la pista tiene mucho hielo y conos que esquivar. ¿Qué carro eliges?', s: [2, 0, 2, 2, 0, 2, 2, 0] },
      { say: 'Hoy la pista es casi toda lisa. ¿Qué carro eliges?', s: [0, 0, 1, 0, 0, 0, 2, 0] },
      { say: 'Hoy la pista tiene de todo. ¿Qué carro eliges?', s: [1, 2, 0, 1, 2, 0, 1, 2] }
    ];
    const LY = [197, 330, 463], TX = 220, SEG = 900, TUS = [365, 405]; let TU = TUS[0];   // Tuerca tranquila o rápida
    const bolt = (ctx, x, y, k) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); [[6, -26], [-14, 4], [-2, 4], [-8, 26], [14, -6], [2, -6]].forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); };
    const st = { phase: 'garage', car: 0, wheel: 0, heavy: 0, run: 0, x: 0, y: 330, ty: 330, v: 0, tu: 0, tv: 0, tuDone: false, segs: [], obs: [], fx: [], len: 0, d: [0, 0, 0], tm: [0, 0, 0], boxes: 0, cones: 0, slid: 0, f: {}, told: {}, spin: 0, turbo: 0 };
    const me = () => L === 2 ? { col: '#ff7f50', w: st.wheel, top: st.heavy ? .96 : 1.06, m: st.heavy ? 2.2 : 1, shape: 6 } : Object.assign({ shape: st.car }, CARS[st.car]);
    const lane = y => Math.max(0, Math.min(2, Math.floor((y - 130) / 133.4)));
    const segAt = x => st.segs[Math.max(0, Math.min(st.segs.length - 1, Math.floor((x - 600) / SEG) + 1))];
    const surf = (x, y) => x < 600 ? 0 : segAt(x).s[lane(y)];

    function build() {
      const th = THEMES[L === 0 ? st.run % 4 : 3], segs = [{ x: 0, w: 600, s: [0, 0, 0] }], obs = []; let ti = 0;   // el carril libre rota: quedarse en un solo carril no alcanza
      for (let i = 0; i < 8; i++) {
        const x = 600 + i * SEG; let s;
        if (L === 1) { s = [1, 2, 0]; for (let k = 2; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [s[k], s[j]] = [s[j], s[k]]; } }
        else { s = [th.s[i], th.s[i], th.s[i]]; if (th.s[i]) s[(ti++ + st.run) % 3] = 0; }   // en barro o hielo siempre queda un carril liso: con habilidad, cualquier carro puede ganar
        segs.push({ x, w: SEG, s }); obs.push({ k: 'bolt', x: x + 640, l: (i * 2 + st.run + 1) % 3 });   // rayo de turbo
        for (let l = 0; l < 3; l++) {
          if (s[l] === 2 && L !== 1) { for (let k = 0; k < 3; k++) obs.push({ k: 'cone', x: x + 150 + k * 300, l }); }
          else if (s[l] === 0 && (L === 1 || (th.s[i] === 0 && (L > 0 || st.run % 4 === 3))) && (i + l) % 2 === 0) obs.push({ k: 'box', x: x + 300 + ((i * 7 + l * 5) % 4) * 100, l });
        }
      }
      st.len = 600 + 8 * SEG; segs.push({ x: st.len, w: 900, s: [0, 0, 0] });
      Object.assign(st, { segs, obs, fx: [], x: 0, y: 330, ty: 330, v: 0, tu: 0, tv: 0, tuDone: false, d: [0, 0, 0], tm: [0, 0, 0], boxes: 0, cones: 0, slid: 0, f: {}, spin: 0, turbo: 0 });
    }
    function garage() {
      st.phase = 'garage'; build(); go.hidden = false; rival.el.hidden = false; again.hidden = true; done.hidden = true; if (L === 2) { wheels.el.hidden = false; load.el.hidden = false; }
      api.say(L === 0 ? THEMES[st.run % 4].say : L === 1 ? 'Cada carril tiene un suelo distinto. Elige un carro y busca su mejor camino.' : 'Arma tu carro: elige las ruedas y la carga. Luego toca Correr.');
    }
    function start() { if (st.phase !== 'garage') return; st.phase = 'run'; go.hidden = true; rival.el.hidden = true; wheels.el.hidden = true; load.el.hidden = true; api.sfx('go'); api.say('¡A correr! Mueve el dedo para cambiar de carril.'); }
    function puff(x, y, col, n) { for (let i = 0; i < n; i++) st.fx.push({ x, y, vx: -Math.random() * 260, vy: (Math.random() - .5) * 260, col, life: .4 + Math.random() * .4, r: 4 + Math.random() * 6 }); }
    function once(k, text) { if (!st.told[k]) { st.told[k] = 1; api.say(text); } }

    function finish() {
      st.phase = 'done'; const win = !st.tuDone, c = me(); st.run++; api.sfx(win ? 'good' : 'tap'); api.sfx('honk');
      const lost = [0, 1, 2].map(i => st.tm[i] - st.d[i] / TU), worst = lost.indexOf(Math.max(...lost));   // suelo donde más tiempo cedió frente a Tuerca
      api.say(win ? '¡Llegaste antes que Tuerca! ¿Probamos otra pista?'
        : st.boxes > 2 && c.m < 2 ? 'Tuerca llegó primero. Las cajas te frenaron. ¿Qué carro las empuja mejor?'
        : worst === 1 ? 'Tuerca llegó primero. En el barro tu carro se hundió. ¿Qué ruedas irían mejor?'
        : worst === 2 ? 'Tuerca llegó primero. En el hielo tu carro resbaló. ¿Qué ruedas agarran más?'
        : 'Tuerca llegó primero. En la pista lisa te faltó velocidad. ¿Qué carro corre más ahí?');
      api.after(1100, () => {
        const end = () => { again.hidden = false; done.hidden = false; };
        const list = [], disc = (...d) => d;
        if (st.f.hielo) list.push(disc('hielo', '🧊', 'El hielo resbala', 'En el hielo las ruedas casi no se agarran. El carro sigue derecho y le cuesta girar o acelerar.'));
        if (st.f.clavos) list.push(disc('clavos', '📌', 'Clavos para el hielo', 'Los clavos se entierran un poquito en el hielo. Así las ruedas se agarran y el carro puede girar.'));
        if (st.f.barro) list.push(disc('barro', '🛞', 'Tacos para el barro', 'Las ruedas lisas se hunden y patinan en el barro. Las ruedas con tacos se agarran y empujan el carro.'));
        if (st.f.liso) list.push(disc('liso', '💨', 'Rápido en pista lisa', 'En suelo liso y duro, las ruedas lisas ruedan sin perder fuerza. Por eso ahí son las más rápidas.'));
        if (st.f.peso) list.push(disc('peso', '📦', 'Lo pesado empuja más', 'Un carro pesado casi no frena al chocar con una caja. Pero tarda más en arrancar.'));
        if (L === 1 && win) list.push(disc('ruta', '🧭', 'Cada carro tiene su camino', 'No hay un carro mejor para todo. El mejor camino depende de las ruedas y del suelo.'));
        const before = CARS.filter(c => c.need <= nDisc()).length;
        (function next() { const d = list.shift(); if (!d) { if (L < 2 && CARS.filter(c => c.need <= nDisc()).length > before) api.say('¡Hay un carro nuevo en tu garaje!'); return end(); } api.discover(d[0], d[1], d[2], d[3], next); })();
      });
    }

    function step(dt) {
      for (const p of st.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      st.fx = st.fx.filter(p => p.life > 0);
      if (st.phase === 'garage') return;
      const c = me(), run = st.phase === 'run';
      if (!st.tuDone) { st.tv = Math.min(TU, st.tv + 300 * dt); st.tu += st.tv * dt; if (st.tu >= st.len && run) st.tuDone = true; }
      const s = surf(st.x, st.y), mu = MU[c.w][s], res = RES[c.w][s];
      if (run) {
        const tb = st.turbo > 0; st.turbo -= dt;   // turbo = más empuje; sin agarre (hielo) el empuje extra casi no sirve
        const vmax = 430 * c.top * (1 - res) * (tb ? 1.4 : 1), acc = Math.min(520 / c.m * (tb ? 2.5 : 1), 900 * mu);
        if (tb && Math.random() < dt * 40) puff(st.x - 50, st.y + (Math.random() - .5) * 20, Math.random() < .5 ? '#ffd60a' : '#ff7f50', 1);
        st.v = st.v < vmax ? Math.min(vmax, st.v + acc * dt) : Math.max(vmax, st.v - (150 + 1400 * res) * dt);
        const want = st.ty - st.y, lat = 520 * mu; st.y += Math.max(-lat * dt, Math.min(lat * dt, want)); st.y = Math.max(160, Math.min(500, st.y));
        st.d[s] += st.v * dt; st.tm[s] += dt;
        if (s === 2 && mu < .3 && Math.abs(want) > 40) { st.slid += dt; if (st.slid > .5) { st.f.hielo = 1; once('hielo', '¡El hielo resbala! Cuesta girar.'); } }
        if (s === 2 && c.w === 2 && st.d[2] > 700) st.f.clavos = 1;
        if (s === 1 && c.w === 1 && st.d[1] > 700) st.f.barro = 1;
        if (s === 1 && c.w === 0 && st.tm[1] > .6) once('barro', '¡Las ruedas lisas se hunden en el barro!');
        if (s === 0 && c.w === 0 && st.v > 470) st.f.liso = 1;
        if (s === 1 && Math.random() < dt * 20) puff(st.x - 40, st.y + (Math.random() - .5) * 40, '#6b432a', 1);
        if (s === 2 && mu < .3 && Math.random() < dt * 12) puff(st.x - 40, st.y, '#fff', 1);
        for (const o of st.obs) {
          if (o.hit || Math.abs(o.x - st.x) > 46 || Math.abs(LY[o.l] - st.y) > (o.k === 'cone' ? 66 : 52)) continue;
          if (o.k === 'bolt') { o.hit = true; o.gone = true; o.vx = o.vy = 0; st.turbo = 1.8; api.sfx('go'); once('turbo', '¡Turbo! El rayo te da más empuje.'); continue; }
          o.hit = true; o.vx = st.v * 1.1; o.vy = (LY[o.l] > st.y ? 1 : -1) * 160;
          if (o.k === 'cone') { st.cones++; st.v *= .35; st.spin = .5; api.sfx('drop'); }
          else { st.boxes++; st.v *= c.m / (c.m + .7); api.sfx('drop'); if (c.m >= 2) st.f.peso = 1; else once('caja', '¡Las cajas frenan a los carros livianos!'); puff(o.x, LY[o.l], '#c98f4a', 6); }
        }
        if (st.x >= st.len) finish();
      } else st.v = Math.max(0, st.v - 380 * dt);
      st.x += st.v * dt; st.spin = Math.max(0, st.spin - dt);
      for (const o of st.obs) if (o.hit) { o.x += o.vx * dt; o.fy = (o.fy || 0) + o.vy * dt; o.vx *= 1 - 2 * dt; o.vy *= 1 - 2 * dt; }
    }

    const txt = (ctx, t, x, y, size, col) => { ctx.font = '800 ' + (size || 22) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y); };
    /* carro visto desde arriba, mirando a la derecha. Las ruedas muestran su tipo: lisas (finas), tacos (anchas con marcas), clavos (con puntitos) */
    function car(ctx, x, y, c, k, rot, dark) {
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(rot || 0); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      const long = c.m >= 2 ? 16 : 0, big = c.shape === 5 || c.w === 1 ? 4 : 0, wh = c.w === 0 ? 9 : 13 + big, ww = 24 + big;
      for (const [wx, wy] of [[-26 - long, -27], [-26 - long, 27], [24, -27], [24, 27]]) {
        ctx.fillStyle = dark ? '#8d99ae' : '#22283a'; A.rr(ctx, wx - ww / 2, wy - wh / 2, ww, wh, 4); ctx.fill(); ctx.stroke();
        if (!dark && c.w === 1) { ctx.strokeStyle = '#c9d1e0'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(wx + i * 7, wy - wh / 2 + 2); ctx.lineTo(wx + i * 7, wy + wh / 2 - 2); } ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 4; }
        if (!dark && c.w === 2) { ctx.fillStyle = '#fff'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(wx + i * 7, wy + (wy < 0 ? -wh / 2 : wh / 2), 3, 0, 7); ctx.fill(); } }
      }
      ctx.fillStyle = dark ? '#aab4c5' : c.col; A.rr(ctx, -44 - long, -22, 88 + long, 44, c.shape === 0 || c.shape === 4 ? 18 : 9); ctx.fill(); ctx.stroke();
      if (!dark) {
        ctx.fillStyle = '#d9f2ff'; A.rr(ctx, 4, -16, 18, 32, 5); ctx.fill(); ctx.stroke();
        if (c.shape === 0 || c.shape === 4) { ctx.fillStyle = INK; A.rr(ctx, -50, -24, 9, 48, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-36, -4, 34, 8); }
        if (c.shape === 1) { ctx.strokeRect(-34, -14, 30, 28); ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-4, 0); ctx.stroke(); }
        if (c.shape === 2 || c.shape === 5) { ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j += 2) { ctx.beginPath(); ctx.moveTo(-36 + i * 13, j * 22); ctx.lineTo(-30 + i * 13, j * 32); ctx.lineTo(-24 + i * 13, j * 22); ctx.fill(); ctx.stroke(); } }
        if (c.m >= 2) { ctx.fillStyle = '#c98f4a'; A.rr(ctx, -54, -16, 48, 32, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-30, -16); ctx.lineTo(-30, 16); ctx.stroke(); }
        ctx.fillStyle = '#fff7c2'; ctx.beginPath(); ctx.arc(40, -13, 4, 0, 7); ctx.arc(40, 13, 4, 0, 7); ctx.fill();
      } else txt(ctx, '?', -4, 12, 34, '#6b7390');
      ctx.restore();
    }
    function ground(ctx, s, x, y, w, h, wx) {
      ctx.fillStyle = SURF[s]; ctx.fillRect(x, y, w + 1, h);
      if (s === 1) { ctx.fillStyle = '#6b432a'; for (let i = 0; i < w / 90; i++) { ctx.beginPath(); ctx.ellipse(x + 40 + i * 90, y + 20 + ((i * 53 + wx) % (h - 40)), 26, 11, 0, 0, 7); ctx.fill(); } }
      if (s === 2) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < w / 110; i++) { const px = x + 30 + i * 110, py = y + 24 + ((i * 47 + wx) % (h - 50)); ctx.moveTo(px, py + 16); ctx.lineTo(px + 26, py); } ctx.stroke(); }
    }
    function strip(ctx, x, y, w, h) {   // mapa de la pista: sirve para predecir antes de correr
      const k = w / st.len; ctx.lineWidth = 4; ctx.strokeStyle = INK;
      for (const g of st.segs) { if (g.x >= st.len) continue; for (let l = 0; l < 3; l++) { ctx.fillStyle = SURF[g.s[l]]; ctx.fillRect(x + g.x * k, y + l * h / 3, g.w * k + 1, h / 3 + .5); } }
      ctx.strokeRect(x, y, w, h);
    }

    const go = api.button('🏁', '¡Correr!', start, 'go');
    const done = api.button('🏠', 'Terminar', () => api.home());
    const again = api.button('🔁', 'Otra', () => { api.sfx('tap'); garage(); });
    const wheels = api.choice('Ruedas', [{ icon: '⚪', label: 'Lisas' }, { icon: '🛞', label: 'Tacos' }, { icon: '📌', label: 'Clavos' }], 0, i => { st.wheel = i; });
    const load = api.choice('Carga', [{ icon: '🪶', label: 'Liviano' }, { icon: '📦', label: 'Pesado' }], 0, i => { st.heavy = i; });
    const rival = api.choice('Tuerca', [{ icon: '🐢', label: 'Tranquila' }, { icon: '🐇', label: 'Rápida' }], 0, i => { TU = TUS[i]; });
    wheels.el.hidden = load.el.hidden = true; api.controls.append(rival.el, wheels.el, load.el, go, again, done);

    const scene = api.scene({
      label: 'Garaje con carros de ruedas distintas y una pista con suelo liso, barro y hielo. Elige un carro y corre contra Tuerca',
      down(x, y) {
        if (st.phase === 'run') { st.ty = y; return; }
        if (st.phase !== 'garage' || L === 2) return;
        const i = Math.floor((x - 50) / 300) + (y > 380 ? 3 : 0); if (x < 50 || x > 950 || y < 170 || i < 0 || i > 5) return;
        if (CARS[i].need > nDisc()) { api.sfx('tap'); api.say('Este carro se abre con más descubrimientos.'); return; }
        st.car = i; api.sfx('pop'); api.say(CARS[i].say);
      },
      move(x, y) { if (st.phase === 'run') st.ty = y; },
      draw(ctx, t, dt) {
        step(Math.min(dt, .05));
        if (st.phase === 'garage') {
          ctx.fillStyle = '#e8eefc'; ctx.fillRect(0, 0, 1000, 600);
          strip(ctx, 120, 40, 760, 60); txt(ctx, '🏁', 905, 82, 34); txt(ctx, '🚗', 90, 82, 34);
          if (L === 2) { ctx.fillStyle = '#fff'; A.rr(ctx, 250, 180, 500, 340, 30); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); car(ctx, 510, 350, me(), 2.6, Math.sin(t * 2) * .03); return; }
          CARS.forEach((c, i) => {
            const x = 50 + (i % 3) * 300, y = i < 3 ? 170 : 380, ok = c.need <= nDisc(), sel = st.car === i;
            ctx.fillStyle = sel ? '#fff3b0' : '#fff'; A.rr(ctx, x + 12, y, 276, 190, 24); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = sel ? 8 : 4; ctx.stroke();
            car(ctx, x + 150, y + 84 + (sel ? Math.sin(t * 6) * 4 : 0), Object.assign({ shape: i }, c), 1.45, 0, !ok);
            if (ok) txt(ctx, c.say.split(':')[0], x + 150, y + 172, 24);
          });
          return;
        }
        const cam = st.x - TX, c = me(); api.stage.dataset.x = Math.round(st.x);   // posición, para las pruebas automáticas
        ctx.fillStyle = '#7cc46a'; ctx.fillRect(0, 0, 1000, 600);
        for (const g of st.segs) { const x = g.x - cam; if (x > 1000 || x + g.w < 0) continue; for (let l = 0; l < 3; l++) ground(ctx, g.s[l], x, 130 + l * 133.4, g.w, 133.4, g.x); }
        ctx.fillStyle = '#5b6275'; ctx.fillRect(0, 62, 1000, 56);   // carril de Tuerca
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 5; ctx.setLineDash([36, 30]); ctx.lineDashOffset = cam; ctx.beginPath(); for (const y of [263.4, 396.8]) { ctx.moveTo(0, y); ctx.lineTo(1000, y); } ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); for (const y of [62, 118, 130, 530]) { ctx.moveTo(0, y); ctx.lineTo(1000, y); } ctx.stroke();
        const fx = st.len - cam; if (fx < 1100) for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : INK; ctx.fillRect(fx + j * 26, 62 + i * 26, 26, 26); }
        for (const o of st.obs) {
          const x = o.x - cam, y = LY[o.l] + (o.fy || 0); if (x < -60 || x > 1060) continue; ctx.strokeStyle = INK; ctx.lineWidth = 4;
          if (o.k === 'bolt') { if (!o.gone) bolt(ctx, x, y + Math.sin(t * 5 + o.x) * 4, 1.15); }
          else if (o.k === 'cone') { ctx.fillStyle = '#ff7f50'; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill(); ctx.stroke(); }
          else { ctx.fillStyle = '#c98f4a'; A.rr(ctx, x - 30, y - 30, 60, 60, 6); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 30, y - 30); ctx.lineTo(x + 30, y + 30); ctx.moveTo(x + 30, y - 30); ctx.lineTo(x - 30, y + 30); ctx.stroke(); }
        }
        for (const p of st.fx) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x - cam, p.y, p.r, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        car(ctx, st.tu - cam, 90, { col: '#8d99ae', w: 1, m: 1, shape: 1 }, .8);
        car(ctx, TX, st.y, c, 1, st.spin * 12 + Math.max(-.25, Math.min(.25, (st.ty - st.y) / 300)) * (st.phase === 'run' ? 1 : 0));
        /* avance: tú y Tuerca */
        ctx.fillStyle = 'rgba(255,255,255,.85)'; A.rr(ctx, 250, 18, 500, 30, 15); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
        const mk = (v, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(265 + 470 * Math.min(1, v / st.len), 33, 11, 0, 7); ctx.fill(); ctx.stroke(); };
        mk(st.tu, '#8d99ae'); mk(st.x, c.col);
      }
    });
    garage();
    return { destroy() { scene.destroy(); } };
  }
});
