/* Carrera de las fuerzas — fusión de carrera + fricción. La elección de carro ES el experimento: cada uno tiene ruedas y peso distintos.
   Modelo (simplificado pero honesto):
   · Agarre (fricción entre rueda y suelo): limita cuánto puede acelerar y girar el carro. En hielo es muy bajo salvo con clavos.
   · Resistencia al rodar: en barro las ruedas lisas se hunden y frenan; las de tacos casi no.
   · En hielo casi no hay freno: el carro sigue con la velocidad que traía (inercia), pero le cuesta cambiar de carril.
   · Choque con una caja: el carro conserva v·m/(m+caja). Uno pesado casi no frena, pero arranca más lento (a = F/m).
   Camino de etapas: carrera · lluvia (el suelo liso mojado agarra menos con ruedas lisas) · cuesta (lo pesado cuesta más subirlo) ·
   niebla (no se ve la pista entera antes de elegir).
   Sin vidas ni reloj. Se puede perder la carrera (llega antes Tuerca o se choca con un cono) y se vuelve a intentar. Los carros nuevos se abren con descubrimientos, nunca al azar. */
WE.register('fuerzas', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';   // 0 Pista · 1 Rutas · 2 Taller
    const SURF = ['#5b6275', '#8a5a3a', '#cfefff', '#3d5a80'];         // 0 liso · 1 barro · 2 hielo · 3 liso mojado
    const MU = [[1, .5, .12, .3], [.9, .9, .25, .75], [.85, .6, .8, .35]];           // agarre por rueda (0 lisas · 1 tacos · 2 clavos) y suelo
    const RES = [[0, .7, 0, 0], [.14, .08, .05, .1], [.2, .4, .05, .15]];          // resistencia al rodar
    /* los carros son los del garaje de la plataforma (WE.garage): mismas ruedas y peso, con la pintura y calcomanías del niño */
    const SAY = ['Rayo: ruedas lisas. Vuela en pista lisa.', 'Trepador: ruedas con tacos. Le gusta el barro.', 'Erizo: ruedas con clavos. Se agarra al hielo.', 'Mamut: pesado y con tacos. Empuja las cajas.', 'Cometa: muy liviano y con ruedas lisas.',
      'Yeti: grande y con clavos.', 'Bólido: ruedas lisas y bastante peso.', 'Tanque: el más pesado. Casi nada lo frena.', 'Pingüino: liviano y con clavos.'];
    const G = WE.garage, CARS = SAY.map((say, i) => Object.assign(G.get(i), { say })), nOpen = () => CARS.filter((c, i) => G.open(i)).length;
        const THEMES = [
      { say: 'Hoy la pista tiene mucho barro. ¿Qué carro eliges?', s: [1, 0, 1, 1, 0, 1, 1, 0] },
      { say: 'Hoy la pista tiene mucho hielo y conos que esquivar. ¿Qué carro eliges?', s: [2, 0, 2, 2, 0, 2, 2, 0] },
      { say: 'Hoy la pista es casi toda lisa. ¿Qué carro eliges?', s: [0, 0, 1, 0, 0, 0, 2, 0] },
      { say: 'Hoy la pista tiene de todo. ¿Qué carro eliges?', s: [1, 2, 0, 1, 2, 0, 1, 2] }
    ];
    const LY = [197, 330, 463], TX = 220, SEG = 900, TUS = [365, 405]; let TU = TUS[0];   // Tuerca tranquila o rápida
    const bolt = (ctx, x, y, k) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); [[6, -26], [-14, 4], [-2, 4], [-8, 26], [14, -6], [2, -6]].forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); };
    const STAGES = [['🏁', 'Carrera'], ['🌧️', 'Lluvia'], ['⛰️', 'Cuesta'], ['🌫️', 'Niebla']];
    let path = null;
    const at = () => path ? path.at : 0;
    /* subiendo, el peso frena: parte de la fuerza se va en levantar el carro */
    const climb = c => at() === 2 ? Math.max(.6, 1 - .14 * c.m) : 1;
    const st = { phase: 'garage', car: G.sel(), wheel: 0, heavy: 0, run: 0, x: 0, y: 330, ty: 330, v: 0, tu: 0, tv: 0, tuDone: false, segs: [], obs: [], fx: [], len: 0, d: [0, 0, 0], tm: [0, 0, 0], boxes: 0, cones: 0, slid: 0, f: {}, told: {}, spin: 0, turbo: 0 };
    const me = () => L === 2 ? Object.assign({}, CARS[st.car], { w: st.wheel, top: st.heavy ? .96 : 1.06, m: st.heavy ? 2.2 : 1 }) : CARS[st.car];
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
      if (at() === 1) segs.forEach(g => { g.s = g.s.map(v => v === 0 ? 3 : v); });
      st.len = 600 + 8 * SEG; segs.push({ x: st.len, w: 900, s: [0, 0, 0] });
      Object.assign(st, { segs, obs, fx: [], x: 0, y: 330, ty: 330, v: 0, tu: 0, tv: 0, tuDone: false, d: [0, 0, 0], tm: [0, 0, 0], boxes: 0, cones: 0, slid: 0, f: {}, spin: 0, turbo: 0 });
    }
    function garage() {
      st.phase = 'garage'; build(); onward.hidden = true; go.hidden = false; rival.el.hidden = false; again.hidden = true; done.hidden = true; if (L === 2) { wheels.el.hidden = false; load.el.hidden = false; }
      if (at()) return api.say(at() === 1 ? 'Hoy llueve. La pista lisa está mojada. ¿Qué ruedas agarran mejor?' : at() === 2 ? 'Hoy la carrera va en subida. Piensa en el peso del carro.' : 'Hay niebla. Solo se ve el comienzo de la pista. Elige un carro que sirva para varias cosas.');
      api.say(L === 0 ? THEMES[st.run % 4].say : L === 1 ? 'Cada carril tiene un suelo distinto. Elige un carro y busca su mejor camino.' : 'Arma tu carro: elige las ruedas y la carga. Luego toca Correr.');
    }
    function start() { if (st.phase !== 'garage') return; st.phase = 'run'; go.hidden = true; rival.el.hidden = true; wheels.el.hidden = true; load.el.hidden = true; api.sfx('go'); api.say('¡A correr! Mueve el dedo para cambiar de carril.'); }
    function puff(x, y, col, n) { for (let i = 0; i < n; i++) st.fx.push({ x, y, vx: -Math.random() * 260, vy: (Math.random() - .5) * 260, col, life: .4 + Math.random() * .4, r: 4 + Math.random() * 6 }); }
    const once = (k, text) => api.tip(k, text);   // consejos: una sola vez en la vida del juego

    /* perder: chocar con un cono termina la carrera; se vuelve al garaje a intentarlo otra vez */
    function crash() {
      st.phase = 'done'; st.run++; api.say('¡Chocaste con un cono! Perdiste esta carrera. Busca el carril libre para esquivarlos.');
      api.after(1500, () => { again.hidden = false; done.hidden = false; });
    }
    function finish() {
      st.phase = 'done'; const win = !st.tuDone, c = me(); st.run++; api.sfx(win ? 'good' : 'tap'); api.sfx('honk');
      const lost = [0, 1, 2].map(i => st.tm[i] - st.d[i] / TU), worst = lost.indexOf(Math.max(...lost));   // suelo donde más tiempo cedió frente a Tuerca
      if (win && (at() || !path.isDone(0))) path.done(); onward.hidden = !(win && path.more);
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
        if (at() === 1 && win) list.push(disc('lluvia', '🌧️', 'Mojado agarra menos', 'El agua queda entre la rueda y el suelo y el agarre baja. Las ruedas con dibujo dejan salir el agua.'));
        if (at() === 2 && win) list.push(disc('cuesta', '⛰️', 'Subir cuesta más', 'En una subida hay que levantar el carro. Cuanto más pesa, más fuerza hace falta.'));
        if (at() === 3 && win) list.push(disc('niebla', '🌫️', 'Elegir sin ver todo', 'Cuando no se sabe lo que viene, conviene una opción que sirva en varias situaciones.'));
        if (L === 1 && win) list.push(disc('ruta', '🧭', 'Cada carro tiene su camino', 'No hay un carro mejor para todo. El mejor camino depende de las ruedas y del suelo.'));
        const before = nOpen();
        (function next() { const d = list.shift(); if (!d) { if (nOpen() > before) api.say('¡Hay un carro nuevo en tu garaje!'); return end(); } api.discover(d[0], d[1], d[2], d[3], next); })();
      });
    }

    function step(dt) {
      for (const p of st.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      st.fx = st.fx.filter(p => p.life > 0);
      if (st.phase === 'garage') return;
      const c = me(), run = st.phase === 'run';
      if (!st.tuDone) { st.tv = Math.min(TU * (at() === 2 ? .82 : at() === 1 ? .92 : 1), st.tv + 300 * dt); st.tu += st.tv * dt; if (st.tu >= st.len && run) st.tuDone = true; }
      const s = surf(st.x, st.y), mu = MU[c.w][s], res = RES[c.w][s];
      if (run) {
        const tb = st.turbo > 0; st.turbo -= dt;   // turbo = más empuje; sin agarre (hielo) el empuje extra casi no sirve
        const vmax = 430 * c.top * (1 - res) * climb(c) * (tb ? 1.4 : 1), acc = Math.min(520 / c.m * (tb ? 2.5 : 1), 900 * mu) * climb(c);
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
          if (o.k === 'bolt') { o.hit = true; o.gone = true; o.vx = o.vy = 0; st.turbo = 1.8; api.sfx('whoosh'); once('turbo', '¡Turbo! El rayo te da más empuje.'); continue; }
          o.hit = true; o.vx = st.v * 1.1; o.vy = (LY[o.l] > st.y ? 1 : -1) * 160;
          if (o.k === 'cone') { st.cones++; st.v = 0; st.spin = 1; api.sfx('crash'); puff(o.x, LY[o.l], '#ff7f50', 14); return crash(); }
          else { st.boxes++; st.v *= c.m / (c.m + .7); api.sfx('drop'); if (c.m >= 2) st.f.peso = 1; else once('caja', '¡Las cajas frenan a los carros livianos!'); puff(o.x, LY[o.l], '#c98f4a', 6); }
        }
        if (st.x >= st.len) finish();
      } else st.v = Math.max(0, st.v - 380 * dt);
      api.stage.dataset.f = JSON.stringify({ stage: at(), phase: st.phase, x: Math.round(st.x), y: Math.round(st.y), obs: st.obs.filter(o => !o.hit && o.k !== 'bolt' && o.x > st.x - 40 && o.x < st.x + 500).map(o => [Math.round(o.x - st.x), o.l, o.k]), lanes: [0, 1, 2].map(l => segAt(st.x + 200).s[l]) });   // para las pruebas automáticas
      st.x += st.v * dt; st.spin = Math.max(0, st.spin - dt);
      for (const o of st.obs) if (o.hit) { o.x += o.vx * dt; o.fy = (o.fy || 0) + o.vy * dt; o.vx *= 1 - 2 * dt; o.vy *= 1 - 2 * dt; }
    }

    const txt = (ctx, t, x, y, size, col) => { ctx.font = '800 ' + (size || 22) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y); };
    const car = A.car;
    function ground(ctx, s, x, y, w, h, wx) {
      ctx.fillStyle = SURF[s]; ctx.fillRect(x, y, w + 1, h);
      if (s === 1) { ctx.fillStyle = '#6b432a'; for (let i = 0; i < w / 90; i++) { ctx.beginPath(); ctx.ellipse(x + 40 + i * 90, y + 20 + ((i * 53 + wx) % (h - 40)), 26, 11, 0, 0, 7); ctx.fill(); } }
      if (s === 3) { ctx.strokeStyle = 'rgba(190,225,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < w / 70; i++) { const px = x + 20 + i * 70, py = y + 20 + ((i * 41 + wx) % (h - 44)); ctx.moveTo(px, py); ctx.lineTo(px - 5, py + 15); } ctx.stroke(); }
      if (s === 2) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < w / 110; i++) { const px = x + 30 + i * 110, py = y + 24 + ((i * 47 + wx) % (h - 50)); ctx.moveTo(px, py + 16); ctx.lineTo(px + 26, py); } ctx.stroke(); }
    }
    function strip(ctx, x, y, w, h) {   // mapa de la pista: sirve para predecir antes de correr
      const k = w / st.len; ctx.lineWidth = 4; ctx.strokeStyle = INK;
      for (const g of st.segs) { if (g.x >= st.len) continue; for (let l = 0; l < 3; l++) { ctx.fillStyle = SURF[g.s[l]]; ctx.fillRect(x + g.x * k, y + l * h / 3, g.w * k + 1, h / 3 + .5); } }
      if (at() === 3) { ctx.fillStyle = '#c9d1dd'; ctx.fillRect(x + w * .28, y, w * .72, h); txt(ctx, '🌫️  ?', x + w * .64, y + h * .7, 32); }
      ctx.strokeRect(x, y, w, h);
    }

    const go = api.button('🏁', '¡Correr!', start, 'go');
    const done = api.button('🏠', 'Terminar', () => api.home());
    const again = api.button('🔁', 'Otra', () => { api.sfx('tap'); garage(); });
    const wheels = api.choice('Ruedas', [{ icon: '⚪', label: 'Lisas' }, { icon: '🛞', label: 'Tacos' }, { icon: '📌', label: 'Clavos' }], 0, i => { st.wheel = i; });
    const load = api.choice('Carga', [{ icon: '🪶', label: 'Liviano' }, { icon: '📦', label: 'Pesado' }], 0, i => { st.heavy = i; });
    const rival = api.choice('Tuerca', [{ icon: '🐢', label: 'Tranquila' }, { icon: '🐇', label: 'Rápida' }], 0, i => { TU = TUS[i]; });
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    path = api.path(STAGES, () => { st.run = 0; garage(); });
    wheels.el.hidden = load.el.hidden = true; api.controls.append(path.button, rival.el, wheels.el, load.el, go, again, onward, done);

    const scene = api.scene({
      label: 'Garaje con carros de ruedas distintas y una pista con suelo liso, barro y hielo. Elige un carro y corre contra Tuerca',
      down(x, y) {
        if (st.phase === 'run') { st.ty = y; return; }
        if (st.phase !== 'garage' || L === 2) return;
        const i = Math.floor((x - 50) / 300) + 3 * Math.floor((y - 112) / 162); if (x < 50 || x > 950 || y < 112 || i < 0 || i > 8) return;
        if (!G.open(i)) { api.sfx('tap'); api.say('Este carro se abre con más descubrimientos.'); return; }
        st.car = i; api.sfx('pop'); api.say(CARS[i].say);
      },
      move(x, y) { if (st.phase === 'run') st.ty = y; },
      draw(ctx, t, dt) {
        step(Math.min(dt, .05));
        if (st.phase === 'garage') {
          ctx.fillStyle = '#e8eefc'; ctx.fillRect(0, 0, 1000, 600);
          strip(ctx, 120, 30, 760, 60); txt(ctx, '🏁', 905, 72, 34); txt(ctx, '🚗', 90, 72, 34);
          if (L === 2) { ctx.fillStyle = '#fff'; A.rr(ctx, 250, 180, 500, 340, 30); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); car(ctx, 510, 350, me(), 2.6, Math.sin(t * 2) * .03); return; }
          CARS.forEach((c, i) => {
            const x = 50 + (i % 3) * 300, y = 112 + Math.floor(i / 3) * 162, ok = G.open(i), sel = st.car === i;
            ctx.fillStyle = sel ? '#fff3b0' : '#fff'; A.rr(ctx, x + 12, y, 276, 150, 22); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = sel ? 8 : 4; ctx.stroke();
            car(ctx, x + 150, y + 62 + (sel ? Math.sin(t * 6) * 4 : 0), c, 1.2, 0, !ok);
            if (ok) txt(ctx, c.name, x + 150, y + 138, 22); else txt(ctx, '★ ' + c.need, x + 150, y + 138, 20, '#6b7390');
          });
          return;
        }
        const cam = st.x - TX, c = me(); api.stage.dataset.x = Math.round(st.x);   // posición, para las pruebas automáticas
        ctx.fillStyle = '#7cc46a'; ctx.fillRect(0, 0, 1000, 600);
        for (const g of st.segs) { const x = g.x - cam; if (x > 1000 || x + g.w < 0) continue; for (let l = 0; l < 3; l++) ground(ctx, g.s[l], x, 130 + l * 133.4, g.w, 133.4, g.x); }
        ctx.fillStyle = '#5b6275'; ctx.fillRect(0, 62, 1000, 56);   // carril de Tuerca
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 5; ctx.setLineDash([36, 30]); ctx.lineDashOffset = cam; ctx.beginPath(); for (const y of [263.4, 396.8]) { ctx.moveTo(0, y); ctx.lineTo(1000, y); } ctx.stroke(); ctx.setLineDash([]);
        if (at() === 2) { ctx.strokeStyle = 'rgba(255,214,10,.8)'; ctx.lineWidth = 8; ctx.beginPath(); for (let i = 0; i < 6; i++) { const x = 1000 - ((cam + i * 190) % 1140); for (const y of [197, 330, 463]) { ctx.moveTo(x - 16, y - 24); ctx.lineTo(x + 8, y); ctx.lineTo(x - 16, y + 24); } } ctx.stroke(); }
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
        if (at() === 3) { const fog = ctx.createLinearGradient(520, 0, 900, 0); fog.addColorStop(0, 'rgba(232,236,244,0)'); fog.addColorStop(1, 'rgba(232,236,244,.93)'); ctx.fillStyle = fog; ctx.fillRect(520, 130, 480, 400); }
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
