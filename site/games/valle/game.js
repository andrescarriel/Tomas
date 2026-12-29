/* El valle dormido — ¿Cómo vuelve la vida a un valle seco?
   Aventura sin peleas en una zona: un explorador, una compañera (Goti, una gota), una mochila que se llena y tres misiones:
   1) abrir el cauce: el agua solo baja; para pasar un hoyo primero tiene que llenarlo, y hay poca agua.
   2) sembrar donde una semilla puede brotar: tierra húmeda, con luz, ni bajo el agua ni sobre piedra.
   3) dar a cada animal lo que necesita para quedarse.
   Vista de lado en capas, con una sola luz: el estanque refleja lo que tiene arriba. Lo que el niño logra se ve en el mundo.
   Simplificación: el cauce se cuenta en escalones de altura, las plantas crecen en segundos y cada animal pide una sola cosa. Ver docs/scientific-sources.md */
(() => {
  /*SIM*/
  /* alturas del cauce en escalones: h0 = salida del manantial; el estanque está en 0 */
  const DITCH = [
    { h0: 4, cells: [3, 5, 2, 2, 1], water: 1 },
    { h0: 4, cells: [3, 5, 2, 0, 2, 1], water: 1 },
    { h0: 5, cells: [3, 6, 2, 0, 3, 5, 1], water: 1 }
  ];
  const HMAX = 6;
  /* el agua avanza celda a celda. Sube solo llenando lo que dejó atrás, nunca por encima de la salida, y gasta agua al llenar */
  function flow(h0, cells, water) {
    let level = h0, left = water; const surf = cells.slice();
    for (let i = 0; i < cells.length; i++) {
      const h = cells[i];
      if (h <= level) { level = h; continue; }
      if (h > h0) return { ok: false, why: 'loma', at: i, reach: i, surf };
      let j = i - 1, cost = 0; while (j >= 0 && surf[j] < h) { cost += h - surf[j]; j--; }
      if (cost > left) return { ok: false, why: 'hoyo', at: j + 1 + surf.slice(j + 1, i).indexOf(Math.min(...surf.slice(j + 1, i))), reach: i, surf };
      left -= cost; for (let k = j + 1; k < i; k++) surf[k] = h; level = h;
    }
    return { ok: true, reach: cells.length, surf };
  }
  const SPOTS = { humedo: { ok: true }, agua: { why: 'Bajo el agua, la semilla se pudre.' }, seco: { why: 'La tierra seca y partida no la despierta: necesita humedad.' }, roca: { why: 'Sobre la piedra no hay tierra donde echar raíz.' }, sombra: { why: 'Ahí brotó pálida y se cayó: sin luz no puede crecer.' } };
  const SEEDS = [
    { need: 2, spots: ['seco', 'humedo', 'roca', 'humedo'] },
    { need: 3, spots: ['agua', 'humedo', 'roca', 'humedo', 'seco', 'humedo'] },
    { need: 3, spots: ['agua', 'humedo', 'sombra', 'seco', 'humedo', 'roca', 'humedo'] }
  ];
  const ITEMS = { tronco: ['🪵', 'Tronco'], flores: ['🌼', 'Flores'], nido: ['🏠', 'Casita'], piedra: ['🪨', 'Piedra'] };
  const ANIMALS = [
    { id: 'rana', name: 'Rana', item: 'tronco', spot: 'orilla', clue: 'Busco sombra fresca justo al borde del agua.' },
    { id: 'abeja', name: 'Abeja', item: 'flores', spot: 'pradera', clue: 'Busco polen y néctar en el campo.' },
    { id: 'ave', name: 'Pajarito', item: 'nido', spot: 'arbol', clue: 'Busco un hueco alto donde cuidar mis huevos.' }
  ];
  /*MIS*/
  WE.register('valle', {
    mount(api) {
      const L = api.level, D = DITCH[L], S = SEEDS[L], INK = '#16264a';
      const saved = api.keep() || {}, mine = saved['l' + L] || { m: 0 };
      const SHIRTS = ['#e85d3f', '#3f7fe8', '#8a4fd0', '#1f9d6b'];
      const CX = 330, CW = 88, BASE = 548, STEP = 22;      // cauce
      const POND = { x: 1330, y: 556, rx: 340, ry: 40 }, GY = 418, WORLD = 2800;
      const SEEDX = i => 1745 + i * 92, SPOTX = { orilla: 1130, pradera: 1960, arbol: 2470 }, WAITX = i => 2545 + i * 88;
      const st = { m: mine.m, av: saved.av || 0, x: 180, v: 0, to: 180, act: null, cam: 0, tool: null, cells: D.cells.slice(), run: null, pondW: 0, green: 0, planted: {}, sprout: {}, homes: {}, asked: {}, tw: 0, phase: 'juego', t: 0, fx: [] };
      if (st.m >= 2) { if (mine.cells) st.cells = mine.cells; st.pondW = 1; st.x = st.to = 1650; }
      if (st.m >= 3) { st.green = 1; S.spots.forEach((k, i) => { if (SPOTS[k].ok) st.sprout[i] = 1; }); st.x = st.to = 2440; }
      if (st.m >= 4) { ANIMALS.forEach(a => st.homes[a.spot] = a.item); st.x = st.to = 1500; }
      st.cam = Math.max(0, Math.min(WORLD - 1000, st.x - 450));
      const save = () => { saved['l' + L] = { m: st.m, cells: st.cells }; saved.av = st.av; api.keep(saved); };
      const cardOpen = () => { const c = document.getElementById('card'); return !!c && !c.hidden; };
      const publish = () => { api.stage.dataset.v = JSON.stringify({ m: st.m, phase: st.phase, x: Math.round(st.x), cam: Math.round(st.cam), busy: Math.abs(st.to - st.x) > 2 || !!st.act || !!st.run, tool: st.tool, cells: st.cells, planted: Object.keys(st.planted).map(Number), sprout: Object.keys(st.sprout).map(Number), homes: st.homes }); };   // para las pruebas automáticas

      /* ---------- mochila ---------- */
      const bs = {};
      const mk = (id, icon, label, on, cls) => { bs[id] = api.button(icon, label, on, cls); api.controls.append(bs[id]); return bs[id]; };
      const pick = id => () => { st.tool = id; api.sfx('tap'); sync(); };
      mk('cavar', '⛏️', 'Cavar', pick('cavar')); mk('tapar', '🧱', 'Tapar', pick('tapar'));
      mk('soltar', '💧', 'Soltar agua', () => release(), 'go');
      mk('sembrar', '🌰', 'Sembrar', pick('sembrar')); mk('esperar', '⏳', 'Esperar', () => wait(), 'go');
      mk('lupa', '🔍', 'Preguntar', pick('lupa'));
      (L === 2 ? ['tronco', 'flores', 'nido', 'piedra'] : ['tronco', 'flores', 'nido']).forEach(k => mk(k, ITEMS[k][0], ITEMS[k][1], pick(k)));
      mk('seguir', '➡️', 'Seguir', () => nextMission(), 'go');
      mk('ropa', '🎨', 'Mi ropa', () => { st.av = (st.av + 1) % SHIRTS.length; api.sfx('pop'); save(); });
      mk('otra', '🌱', 'Empezar de nuevo', () => { saved['l' + L] = { m: 0 }; api.keep(saved); api.setLevel(L); });
      function sync() {
        const on = { ropa: st.m === 0 || st.m === 4, seguir: st.phase === 'listo' || st.m === 0, otra: st.m === 4 };
        if (st.phase === 'juego') {
          if (st.m === 1) on.cavar = on.tapar = on.soltar = true;
          if (st.m === 2) on.sembrar = on.esperar = true;
          if (st.m === 3) { on.lupa = true; (L === 2 ? ['tronco', 'flores', 'nido', 'piedra'] : ['tronco', 'flores', 'nido']).forEach(k => on[k] = true); }
        }
        for (const [id, b] of Object.entries(bs)) { b.hidden = !on[id]; b.setAttribute('aria-pressed', String(st.tool === id)); }
        if (bs.seguir.lastChild) bs.seguir.lastChild.textContent = st.m === 0 ? '¡Vamos!' : 'Seguir';
        publish();
      }
      function briefing() {
        if (st.m === 0) { api.intro('El valle se quedó dormido, sin agua ni animales. Soy Goti. ¿Me ayudas a despertarlo?'); }
        else if (st.m === 1) { st.tool = 'cavar'; st.to = 560; api.say(L === 0 ? 'El manantial no llega al estanque. Cava la loma y suelta el agua.' : 'El agua solo baja, y hay muy poca. Arregla el camino con la pala y suéltala.'); }
        else if (st.m === 2) { st.tool = 'sembrar'; st.to = 1950; api.say('Ya hay agua. Toma las semillas. ¿En qué tierra crees que van a brotar?'); }
        else if (st.m === 3) { st.tool = 'lupa'; st.to = 2440; api.say('Ya hay verde. Los animales quieren quedarse. Tócalos para saber qué necesita cada uno.'); }
        else { api.say('¡El valle despertó! Camina y míralo.'); }
        sync();
      }
      function nextMission() { api.sfx('go'); st.m = Math.min(4, st.m + 1); st.phase = 'juego'; st.tool = null; save(); briefing(); }
      function solved() { st.phase = 'listo'; st.tool = null; save(); sync(); }

      /* misión 1: el agua */
      const cellX = i => CX + CW * (i + .5), top = h => BASE - h * STEP;
      function dig(i, d) { const h = st.cells[i] + d; if (h < 0 || h > HMAX) { api.sfx('oops'); return; } st.cells[i] = h; api.sfx(d < 0 ? 'crash' : 'drop'); burst(cellX(i), top(h), '#8a6446'); sync(); }
      function release() {
        if (st.run) return;
        api.sfx('splash'); const r = flow(D.h0, st.cells, D.water); st.run = { r, at: 0 }; st.to = st.x; sync();
      }
      function ran(r) {
        if (r.ok) {
          api.sfx('star'); st.phase = 'llenando'; sync();
          api.after(1700, () => { st.phase = 'listo'; save2(1); sync(); api.discover('baja', '💧', 'El agua baja', 'El agua corre hacia abajo. Si le abres un camino que baja, llega sola.', () => api.say('¡El estanque vuelve! Toca Seguir.')); });
        } else {
          api.sfx('oops');
          if (r.why === 'loma') api.say('El agua se paró en una loma. No puede subir más alto de donde salió.');
          else api.discover('hoyo', '🕳️', 'Primero llena el hoyo', 'El agua se queda llenando el hoyo antes de seguir. Con poca agua, no alcanza.', () => api.say('Tapa el hoyo y prueba otra vez.'));
        }
      }
      /* el avance guardado: misión superada */
      function save2(done) { saved['l' + L] = { m: done + 1, cells: st.cells }; saved.av = st.av; api.keep(saved); }

      /* misión 2: las semillas */
      function seed(i) { if (st.sprout[i]) return; if (st.planted[i]) delete st.planted[i]; else if (Object.keys(st.planted).length + Object.keys(st.sprout).length >= S.need) { api.sfx('oops'); api.say('Ya no quedan semillas. Toca Esperar, o toca una para sacarla.'); return; } else st.planted[i] = true; api.sfx('pop'); sync(); }
      function wait() {
        const ids = Object.keys(st.planted).map(Number);
        if (!ids.length) { api.say('Primero pon una semilla en la tierra.'); return; }
        api.sfx('whoosh'); let why = null;
        for (const i of ids) { const k = SPOTS[S.spots[i]]; if (k.ok) st.sprout[i] = .01; else why = k.why; }
        st.planted = {}; sync();
        api.after(1300, () => {
          if (Object.keys(st.sprout).length >= S.need) {
            st.phase = 'listo'; save2(2); sync();
            api.discover('brota', '🌱', 'Para brotar', 'Una semilla despierta con agua y tierra. Luego la planta necesita luz para crecer.', () => api.say('¡El valle se está poniendo verde! Toca Seguir.'));
          } else if (why) { api.sfx('oops'); api.say(why); } else api.say('¡Brotó! Faltan más. Siembra otra.');
        });
      }

      /* misión 3: los animales */
      function ask(a) { api.sfx('boing'); st.asked[a.id] = true; api.say(L === 0 ? (a.id === 'rana' ? 'Rana: necesito un tronco junto al agua.' : a.id === 'abeja' ? 'Abeja: necesito flores en el campo.' : 'Pajarito: necesito una casita en el árbol.') : a.clue); sync(); }
      const home = {
        rana: then => api.discover('rana', '🐸', 'La rana se queda', 'La rana se refugia cerca del agua, donde su piel no se seca.', then),
        abeja: then => api.discover('abeja', '🐝', 'La abeja se queda', 'La abeja come de las flores y lleva polen de una a otra.', then),
        ave: then => api.discover('ave', '🐦', 'El pajarito se queda', 'Muchos pájaros anidan en huecos altos, lejos del suelo.', then)
      };
      function place(spot) {
        const item = st.tool, a = ANIMALS.find(a => a.spot === spot);
        if (!ITEMS[item] || st.homes[a.spot]) return;
        if (a.item !== item) { api.sfx('oops'); api.say('Nadie vino. Pregunta otra vez qué buscan, y mira en qué lugar.'); return; }
        st.homes[spot] = item; api.sfx('good'); burst(SPOTX[spot], spot === 'arbol' ? 300 : 470, '#ffd60a'); sync();
        home[a.id](() => {
          if (Object.keys(st.homes).length === ANIMALS.length) { st.m = 4; st.phase = 'juego'; save2(3); api.best(1); sync(); api.sfx('star'); api.after(600, () => api.discover('despierta', '🌈', 'El valle despertó', 'Con agua llegan las plantas, y con las plantas, los animales. Todo está conectado.', () => api.say('¡El valle despertó! Camina y míralo.'))); }
        });
      }

      /* ---------- caminar ---------- */
      const go = (x, act) => { st.to = Math.max(60, Math.min(WORLD - 60, x)); st.act = act || null; publish(); };
      function tap(sx, sy) {
        if (cardOpen() || st.run) return;
        const x = sx + st.cam;
        if (st.phase === 'juego' && st.m === 1 && (st.tool === 'cavar' || st.tool === 'tapar') && sy > 370) { const i = Math.floor((x - CX) / CW); if (i >= 0 && i < st.cells.length) return go(cellX(i), () => dig(i, st.tool === 'cavar' ? -1 : 1)); }
        if (st.phase === 'juego' && st.m === 2 && sy > 420) { const i = S.spots.findIndex((k, i) => Math.abs(x - SEEDX(i)) < 44); if (i >= 0) return go(SEEDX(i), () => seed(i)); }
        if (st.phase === 'juego' && st.m === 3) {
          const a = ANIMALS.findIndex((a, i) => !st.homes[a.spot] && Math.abs(x - WAITX(i)) < 52 && sy > 330 && sy < 500);
          if (a >= 0) return go(WAITX(a) - 70, () => ask(ANIMALS[a]));
          const spot = Object.keys(SPOTX).find(k => Math.abs(x - SPOTX[k]) < 80 && (k !== 'arbol' || sy > 180));
          if (spot && ITEMS[st.tool]) return go(SPOTX[spot], () => place(spot));
        }
        api.sfx('tap'); go(x);
      }
      function burst(x, y, col) { for (let i = 0; i < 14; i++) st.fx.push({ x, y, vx: (Math.random() - .5) * 160, vy: -Math.random() * 180, t: .7, col }); }

      /* ---------- dibujo ---------- */
      const mix = (a, b, u) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
      let seedR = 1; const R = () => (seedR = (seedR * 16807) % 2147483647) / 2147483647;
      const oval = (c, x, y, rx, ry, fill) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill(); };
      const soft = (c, x, y, rx, ry, col) => { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore(); };
      const ball = (c, x, y, r, a, b) => { const g = c.createRadialGradient(x - r * .4, y - r * .45, r * .1, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); oval(c, x, y, r, r, g); };
      /* dibujos que se calculan una vez y se reutilizan (fluidez en iPad) */
      const sprite = (w, h, f) => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.scale(2, 2); f(x); return c; };
      seedR = 11;
      const CROWN = sprite(200, 160, c => { for (let i = 0; i < 90; i++) { const a = R() * 6.28, d = Math.sqrt(R()), x = 100 + Math.cos(a) * d * 74, y = 80 + Math.sin(a) * d * 54, l = Math.max(0, Math.min(1, .5 - (Math.cos(a) * .4 + Math.sin(a)) * d * .6)); ball(c, x, y, 14 + R() * 10, 'hsl(' + (92 + R() * 30) + ',55%,' + (34 + l * 32) + '%)', 'hsl(135,45%,' + (15 + l * 17) + '%)'); } });
      const ROCK = sprite(100, 80, c => { soft(c, 56, 62, 46, 14, 'rgba(0,0,0,.45)'); ball(c, 46, 44, 30, '#e2dcd2', '#655e56'); ball(c, 68, 54, 16, '#cfc8bd', '#575049'); });
      seedR = 23;
      const GRASS = []; for (let i = 0; i < 520; i++) GRASS.push({ x: R() * WORLD, y: 404 + R() * 190, h: 8 + R() * 14, k: R(), f: R() });
      const rock = (c, x, y, k) => c.drawImage(ROCK, x - 50 * k, y - 62 * k, 100 * k, 80 * k);
      function tree(c, x, y, k, life, t) {
        soft(c, x + 34 * k, y + 2, 86 * k, 17 * k, 'rgba(20,25,35,.34)');
        const g = c.createLinearGradient(x - 14 * k, 0, x + 14 * k, 0); g.addColorStop(0, '#9b7052'); g.addColorStop(1, '#4e3424');
        c.strokeStyle = g; c.lineCap = 'round'; c.lineWidth = 20 * k; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 92 * k); c.stroke();
        c.lineWidth = 10 * k; c.beginPath(); c.moveTo(x, y - 62 * k); c.lineTo(x - 34 * k, y - 112 * k); c.moveTo(x, y - 74 * k); c.lineTo(x + 36 * k, y - 120 * k); c.moveTo(x, y - 90 * k); c.lineTo(x - 4 * k, y - 138 * k); c.stroke();
        if (life > .02) { const s = k * life, sway = Math.sin(t * 1.1 + x) * 3; c.drawImage(CROWN, x - 100 * s + sway, y - 122 * k - 80 * s, 200 * s, 160 * s); }
      }
      function hero(c, x, y, t, moving) {
        const step = moving ? Math.sin(t * 11) : 0, bob = moving ? Math.abs(Math.cos(t * 11)) * 4 : Math.sin(t * 2) * 1.5, dir = st.to < st.x - 2 ? -1 : 1;
        soft(c, x + 12, y + 2, 44, 11, 'rgba(20,20,40,.45)'); c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(moving ? Math.min(.09, Math.abs(st.v) / 3000) : 0);
        c.lineCap = 'round'; c.strokeStyle = '#3b3f66'; c.lineWidth = 14; c.beginPath(); c.moveTo(-9, -38); c.lineTo(-10 + step * 16, -5); c.moveTo(9, -38); c.lineTo(10 - step * 16, -5); c.stroke();
        c.translate(0, -bob);
        const pack = c.createLinearGradient(-42, 0, -18, 0); pack.addColorStop(0, '#6d4526'); pack.addColorStop(1, '#b07a45'); c.fillStyle = pack; c.beginPath(); c.roundRect(-42, -90, 24, 46, 10); c.fill();
        const g = c.createLinearGradient(-24, -96, 24, -34); g.addColorStop(0, mix(SHIRTS[st.av], '#ffffff', .3)); g.addColorStop(1, mix(SHIRTS[st.av], '#000000', .25)); c.fillStyle = g; c.beginPath(); c.roundRect(-24, -96, 48, 62, 21); c.fill();
        ball(c, 2, -118, 25, '#ffdcb8', '#cf8f62'); ball(c, -4, -130, 21, '#70503a', '#37231a'); ball(c, 4, -116, 21, '#ffdcb8', '#d99a6c');
        oval(c, 2, -136, 36, 9, '#d9a13a'); ball(c, 2, -146, 18, '#ffe08a', '#bd8426'); oval(c, 2, -139, 18, 4, '#8a4a2a');
        oval(c, 14, -116, 3, 4.5, INK); c.strokeStyle = '#8a4a3a'; c.lineWidth = 2.5; c.beginPath(); c.arc(11, -106, 6, .3, 2.2); c.stroke();
        c.restore();
      }
      function goti(c, x, y, t) {
        const by = y + Math.sin(t * 3) * 7; soft(c, x, GY + 2, 18, 5, 'rgba(20,20,40,.3)');
        const g = c.createRadialGradient(x - 7, by - 2, 2, x, by + 4, 22); g.addColorStop(0, '#e6fbff'); g.addColorStop(1, '#2a8fd0');
        c.fillStyle = g; c.beginPath(); c.moveTo(x, by - 28); c.bezierCurveTo(x + 24, by - 2, x + 20, by + 20, x, by + 20); c.bezierCurveTo(x - 20, by + 20, x - 24, by - 2, x, by - 28); c.fill();
        oval(c, x - 6, by + 3, 3, 4, INK); oval(c, x + 7, by + 3, 3, 4, INK); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x, by + 7, 5, .4, 2.7); c.stroke();
      }
      function frog(c, x, y, sad, t) { soft(c, x, y + 2, 30, 8, 'rgba(0,0,0,.3)'); ball(c, x, y - 15 - (sad ? 0 : Math.max(0, Math.sin(t * 2)) * 8), 21, '#b9ef7a', '#2f7d32'); const yy = y - 33 - (sad ? 0 : Math.max(0, Math.sin(t * 2)) * 8); for (const d of [-11, 11]) { ball(c, x + d, yy, 9, '#d8ffb0', '#3f9e42'); oval(c, x + d, yy, 3, sad ? 1.5 : 4, INK); } c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x, y - (sad ? 4 : 16), 8, sad ? 3.8 : .5, sad ? 5.6 : 2.6); c.stroke(); }
      function bee(c, x, y, sad, t) { const b = sad ? 0 : Math.sin(t * 5) * 9, xx = x + (sad ? 0 : Math.sin(t * 1.4) * 34), yy = y - (sad ? 16 : 56) + b; soft(c, xx, y + 2, 16, 4, 'rgba(0,0,0,.25)'); c.globalAlpha = .75; const f = sad ? 0 : Math.sin(t * 30) * 5; oval(c, xx - 6, yy - 16 + f, 9, 13, '#e8f7ff'); oval(c, xx + 9, yy - 15 - f, 9, 13, '#e8f7ff'); c.globalAlpha = 1; ball(c, xx, yy, 16, '#ffe566', '#e09a10'); c.fillStyle = INK; c.fillRect(xx - 6, yy - 14, 5, 28); c.fillRect(xx + 4, yy - 13, 4, 26); ball(c, xx + 16, yy - 2, 9, '#555', '#111'); oval(c, xx + 19, yy - 4, 2.5, 3, '#fff'); }
      function bird(c, x, y, sad, t) { const b = sad ? 0 : Math.abs(Math.sin(t * 3)) * 5; soft(c, x, y + 2, 24, 6, sad ? 'rgba(0,0,0,.3)' : 'rgba(0,0,0,0)'); ball(c, x, y - 18 - b, 19, '#9fd8ff', '#1f5fae'); ball(c, x + 13, y - 34 - b, 12, '#bfe6ff', '#2a6fc0'); c.fillStyle = '#ffa31a'; c.beginPath(); c.moveTo(x + 23, y - 37 - b); c.lineTo(x + 38, y - 33 - b); c.lineTo(x + 23, y - 29 - b); c.fill(); oval(c, x + 17, y - 36 - b, 2.5, sad ? 1 : 3, INK); c.fillStyle = '#17487f'; c.beginPath(); c.moveTo(x - 6, y - 24 - b); c.lineTo(x - 32, y - 8 - b); c.lineTo(x - 2, y - 10 - b); c.fill(); }
      const CRIT = { rana: frog, abeja: bee, ave: bird };
      function flower(c, x, y, k, col) { c.strokeStyle = '#2f7d32'; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 20 * k); c.stroke(); for (let i = 0; i < 5; i++) oval(c, x + Math.cos(i * 1.26) * 7 * k, y - 22 * k + Math.sin(i * 1.26) * 7 * k, 5 * k, 5 * k, col); oval(c, x, y - 22 * k, 4 * k, 4 * k, '#ffcf33'); }

      /* lo que está en la orilla de atrás: se dibuja una vez derecho y otra reflejado en el estanque */
      function backstage(c, t, life, moving) {
        tree(c, 130, 404, .85, life * .9, t); tree(c, 1010, 396, .95, life, t); tree(c, 1560, 398, .75, life, t); tree(c, 2470, 420, 1.35, life, t); tree(c, 2710, 400, .9, life, t);
        if (st.homes.arbol) { c.fillStyle = '#b5793f'; c.beginPath(); c.roundRect(2448, 268, 46, 44, 6); c.fill(); c.fillStyle = '#c0432f'; c.beginPath(); c.moveTo(2440, 272); c.lineTo(2471, 244); c.lineTo(2502, 272); c.fill(); oval(c, 2471, 292, 9, 9, '#3a2415'); bird(c, 2516, 292, false, t); }
        const gy = st.x < 960 ? GY - 2 : GY;
        hero(c, st.x, gy, t, moving); goti(c, st.x - 70, gy - 70, t);
      }

      const scene = api.scene({
        label: 'Un valle visto de lado: un manantial, un cauce, un estanque y un campo. Toca para caminar. Con una herramienta elegida, toca el lugar donde usarla',
        down: tap,
        draw(c, t, dt) {
          st.t = t;
          const speed = Number(window.WE_SPEED) || 1, d = dt * speed;   // WE_SPEED solo lo usan las pruebas automáticas
          /* caminar: acelera, avanza y frena */
          const gap = st.to - st.x, want = Math.sign(gap) * Math.min(330, Math.abs(gap) * 4 + 30);
          st.v += (want - st.v) * Math.min(1, d * 8);
          let moving = Math.abs(gap) > 2;
          if (moving) { const s = st.v * d; st.x = Math.abs(s) >= Math.abs(gap) ? st.to : st.x + s; } else { st.v = 0; if (st.act && !cardOpen()) { const f = st.act; st.act = null; f(); } }
          if (st.run && !cardOpen()) { st.run.at += d * 4; if (st.run.at >= st.run.r.reach + 1) { const r = st.run.r; st.run.done = (st.run.done || 0) + d; if (st.run.done > .5) { st.run = null; ran(r); sync(); } } }
          if (st.phase === 'llenando' || st.m > 1 || (st.m === 1 && st.phase === 'listo')) st.pondW = Math.min(1, st.pondW + d * .65);
          for (const k in st.sprout) st.sprout[k] = Math.min(1, st.sprout[k] + d * .7);
          const greenTo = st.m > 2 || (st.m === 2 && st.phase === 'listo') ? 1 : 0; st.green += (greenTo - st.green) * Math.min(1, d * .9);
          /* la cámara solo se mueve cuando hay algo que seguir */
          const off = st.x - st.cam, camTo = off > 620 ? st.x - 620 : off < 360 ? st.x - 360 : st.cam;
          st.cam += (Math.max(0, Math.min(WORLD - 1000, camTo)) - st.cam) * Math.min(1, d * 4);
          if ((st.pub = (st.pub || 0) + dt) > .1) { st.pub = 0; publish(); }

          const w = st.pondW, g = st.green, life = .15 * w + .85 * g, cam = st.cam;
          /* cielo y sol */
          const sky = c.createLinearGradient(0, 0, 0, 400); sky.addColorStop(0, mix('#b7a28a', '#3f95dd', Math.max(w * .6, g))); sky.addColorStop(1, mix('#f3dfbd', '#dbf3ff', Math.max(w * .6, g)));
          c.fillStyle = sky; c.fillRect(-600, -300, 2200, 1200);
          soft(c, 850, 80, 150, 150, 'rgba(255,232,160,.85)'); ball(c, 850, 80, 34, '#fffbe8', '#ffe28a');
          c.fillStyle = 'rgba(255,255,255,' + (.25 + .45 * w) + ')'; for (let i = 0; i < 4; i++) { const x = ((i * 390 + t * 7 - cam * .08) % 1500 + 1500) % 1500 - 200, y = 70 + (i % 3) * 36; for (const [dx, dy, r] of [[0, 0, 26], [28, -12, 32], [60, 0, 24]]) oval(c, x + dx, y + dy, r, r * .7, c.fillStyle); }
          /* montañas: lo lejano se funde con la bruma */
          [[232, .18, mix('#cbb49c', '#9cc3dd', g)], [290, .34, mix('#b4946f', '#67a096', g)], [345, .6, mix('#a37f59', '#4d8c4f', g)]].forEach(([y, par, col], i) => {
            c.beginPath(); c.moveTo(-600, 900); for (let x = -600; x <= 1600; x += 30) { const u = x + cam * par; c.lineTo(x, y + Math.sin(u * .0062 + i * 2) * 42 + Math.sin(u * .019 + i) * 14); } c.lineTo(1600, 900); c.fillStyle = col; c.fill();
            const haze = c.createLinearGradient(0, y - 60, 0, y + 90); haze.addColorStop(0, 'rgba(255,255,255,0)'); haze.addColorStop(1, mix('#f2ddb8', '#d4eefc', g) + '80'); c.fillStyle = haze; c.fill();
          });
          c.save(); c.translate(-cam, 0);
          /* suelo */
          const soil = c.createLinearGradient(0, 380, 0, 600); soil.addColorStop(0, mix('#cfa873', '#7ab94a', g)); soil.addColorStop(1, mix('#8d6540', '#2f6427', g));
          c.fillStyle = soil; c.beginPath(); c.moveTo(cam - 600, 900); for (let x = cam - 600; x <= cam + 1600; x += 40) c.lineTo(x, 398 + Math.sin(x * .007) * 9); c.lineTo(cam + 1600, 900); c.fill();

          backstage(c, t, life, moving);

          /* estanque: barro seco que se llena y refleja el mundo de arriba */
          c.save(); c.beginPath(); c.ellipse(POND.x, POND.y, POND.rx, POND.ry, 0, 0, 7); c.clip();
          const mud = c.createLinearGradient(0, POND.y - POND.ry, 0, POND.y + POND.ry); mud.addColorStop(0, '#8a6543'); mud.addColorStop(1, '#b8926a'); c.fillStyle = mud; c.fillRect(POND.x - POND.rx, 470, POND.rx * 2, 130);
          if (w < .95) { seedR = 77; c.strokeStyle = 'rgba(80,52,30,' + (.8 * (1 - w)) + ')'; c.lineWidth = 2.5; for (let i = 0; i < 34; i++) { let x = POND.x - POND.rx + R() * POND.rx * 2, y = POND.y - POND.ry + R() * POND.ry * 2; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 3; k++) { x += R() * 44 - 22; y += R() * 18 - 9; c.lineTo(x, y); } c.stroke(); } }
          if (w > 0) {
            const lvl = POND.y + POND.ry - POND.ry * 2 * w; const wat = c.createLinearGradient(0, lvl, 0, POND.y + POND.ry); wat.addColorStop(0, '#bfe7ff'); wat.addColorStop(1, '#1d6793'); c.fillStyle = wat; c.fillRect(POND.x - POND.rx, lvl, POND.rx * 2, 130);
            c.save(); c.beginPath(); c.rect(POND.x - POND.rx, lvl, POND.rx * 2, 130); c.clip(); c.globalAlpha = .34 * w; c.translate(Math.sin(t * 1.7) * 1.5, (POND.y - POND.ry) * 2); c.scale(1, -1); c.translate(0, -8); backstage(c, t, life, moving); c.restore(); c.globalAlpha = 1;
            seedR = 5; c.lineWidth = 2; for (let i = 0; i < 30; i++) { const x = POND.x - POND.rx + R() * POND.rx * 2 + Math.sin(t + i) * 10, y = POND.y - POND.ry + R() * POND.ry * 2; if (y < lvl) continue; c.strokeStyle = 'rgba(255,255,255,' + (.12 + .25 * Math.abs(Math.sin(t * .8 + i))) + ')'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 + R() * 34, y); c.stroke(); }
          }
          c.restore(); c.lineWidth = 6; c.strokeStyle = mix('#a9825a', '#86a862', Math.max(w, g)); c.beginPath(); c.ellipse(POND.x, POND.y, POND.rx, POND.ry, 0, 0, 7); c.stroke();
          rock(c, 1010, 552, .9); rock(c, 1668, 548, 1); rock(c, 1700, 590, .6);

          /* manantial y cauce (corte del terreno: se ve qué está más alto) */
          const end = CX + CW * st.cells.length;
          c.fillStyle = '#6d4b31'; c.fillRect(CX - 140, top(D.h0), 140, 600 - top(D.h0));
          rock(c, CX - 120, top(D.h0) + 14, 1.5); rock(c, CX - 50, top(D.h0) + 4, .8);
          const flowTo = st.run ? Math.min(st.run.r.reach, Math.floor(st.run.at)) : st.pondW > 0 || st.phase === 'llenando' ? st.cells.length : 0;
          const surf = st.run ? st.run.r.surf : flow(D.h0, st.cells, D.water).surf;
          st.cells.forEach((h, i) => {
            const x = CX + i * CW, yy = top(h), gr = c.createLinearGradient(0, yy, 0, 600); gr.addColorStop(0, '#a5774c'); gr.addColorStop(1, '#5c3d27'); c.fillStyle = gr; c.fillRect(x, yy, CW + 1, 600 - yy);
            c.fillStyle = mix('#d3a86f', '#6fae45', g); c.beginPath(); c.roundRect(x + 2, yy - 3, CW - 4, 10, 5); c.fill();
            seedR = 100 + i; for (let k = 0; k < 7; k++) oval(c, x + 8 + R() * (CW - 16), yy + 18 + R() * Math.max(8, 580 - yy), 3 + R() * 4, 2 + R() * 3, 'rgba(230,205,170,.45)');
            if (i < flowTo) {
              const prev = i ? surf[i - 1] : D.h0, level = Math.max(surf[i], h), wy = top(level) - 9, fill = c.createLinearGradient(0, wy, 0, yy); fill.addColorStop(0, '#c9eeff'); fill.addColorStop(1, '#2f8fc4'); c.fillStyle = fill; c.fillRect(x, wy, CW + 1, yy - wy + 2);
              if (prev > level) { c.fillStyle = 'rgba(160,220,250,.85)'; c.fillRect(x, top(prev) - 9, 12, top(level) - top(prev) + 4); }
              c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; const u = (t * 90 + i * 30) % CW; c.beginPath(); c.moveTo(x + u, wy + 3); c.lineTo(x + Math.min(CW, u + 22), wy + 3); c.stroke();
            }
            if (st.m === 1 && st.phase === 'juego' && !st.run && st.tool) { c.setLineDash([7, 7]); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.strokeRect(x + 6, yy + 8, CW - 12, Math.min(60, 592 - yy - 8)); c.setLineDash([]); }
          });
          /* el nivel de la salida: el agua no puede subir más arriba de esta línea */
          if (st.m === 1 && L < 2) { c.setLineDash([10, 9]); c.strokeStyle = 'rgba(30,120,200,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(CX - 40, top(D.h0) - 9); c.lineTo(end, top(D.h0) - 9); c.stroke(); c.setLineDash([]); }
          { const drip = (t * 1.6) % 1; oval(c, CX - 26, top(D.h0) - 5, 30, 7, '#8fd3ff'); oval(c, CX - 30, top(D.h0) - 24 + drip * 18, 4, 6, '#8fd3ff'); }
          if (st.run && st.run.r.ok === false && st.run.at > st.run.r.reach) { c.font = '800 46px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('✋', cellX(Math.min(st.run.r.at, st.cells.length - 1)), top(st.cells[Math.min(st.run.r.at, st.cells.length - 1)]) - 30); }

          /* sitios para sembrar: cada tierra se ve distinta */
          S.spots.forEach((k, i) => {
            const x = SEEDX(i), y = 500;
            if (k === 'agua') { oval(c, x, y, 40, 15, '#2f86b8'); oval(c, x - 8, y - 4, 20, 4, 'rgba(255,255,255,.55)'); }
            else if (k === 'roca') rock(c, x, y + 12, .95);
            else { oval(c, x, y, 38, 14, k === 'seco' ? '#d9b27c' : '#5a3b25'); if (k === 'seco') { c.strokeStyle = '#8a6139'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 26, y - 4); c.lineTo(x - 6, y + 3); c.lineTo(x + 8, y - 6); c.lineTo(x + 24, y + 2); c.moveTo(x - 6, y + 3); c.lineTo(x - 10, y + 11); c.stroke(); } else { oval(c, x - 10, y - 3, 9, 3, 'rgba(190,225,255,.55)'); oval(c, x + 14, y + 4, 6, 2, 'rgba(190,225,255,.45)'); } }
            if (k === 'sombra') { soft(c, x, y - 14, 66, 46, 'rgba(10,10,30,.75)'); c.fillStyle = '#6b645c'; c.beginPath(); c.moveTo(x - 58, y - 70); c.quadraticCurveTo(x, y - 108, x + 52, y - 66); c.lineTo(x + 40, y - 54); c.quadraticCurveTo(x, y - 74, x - 46, y - 52); c.fill(); c.fillRect(x - 56, y - 68, 12, 74); }
            if (st.planted[i]) { ball(c, x, y - 7, 9, '#e8c27a', '#7a5224'); }
            const s = st.sprout[i]; if (s) { const sway = Math.sin(t * 1.6 + i) * 2; soft(c, x + 8, y + 3, 30 * s, 7 * s, 'rgba(0,0,0,.3)'); c.strokeStyle = '#2f8f3e'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - 30 * s, x + sway, y - 58 * s); c.stroke(); for (const d of [-1, 1]) { c.save(); c.translate(x + sway, y - 40 * s); c.rotate(d * -.55); oval(c, d * 17 * s, 0, 19 * s, 9 * s, d < 0 ? '#59c25a' : '#2f9a44'); c.restore(); } if (s > .8) flower(c, x + sway, y - 52, 1.1, ['#ff7eb6', '#ffffff', '#b28dff'][i % 3]); }
          });

          /* lugares para las casas de los animales */
          if (st.homes.orilla === 'tronco') { soft(c, SPOTX.orilla + 10, 530, 80, 15, 'rgba(0,0,0,.35)'); c.fillStyle = '#7a5232'; c.beginPath(); c.roundRect(SPOTX.orilla - 64, 498, 128, 32, 16); c.fill(); oval(c, SPOTX.orilla + 58, 514, 10, 16, '#c99a66'); frog(c, SPOTX.orilla - 10, 500, false, t); }
          if (st.homes.pradera === 'flores') { for (let i = 0; i < 9; i++) flower(c, SPOTX.pradera - 60 + i * 15, 462 + (i % 3) * 9, 1.1, ['#ff7eb6', '#ff5d5d', '#b28dff'][i % 3]); bee(c, SPOTX.pradera, 466, false, t); }
          if (st.m === 3 && st.phase === 'juego') {
            if (ITEMS[st.tool]) for (const [k, x] of Object.entries(SPOTX)) if (!st.homes[k]) { c.setLineDash([9, 8]); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, k === 'arbol' ? 290 : k === 'orilla' ? 514 : 466, 52, k === 'arbol' ? 44 : 24, 0, 0, 7); c.stroke(); c.setLineDash([]); }
            ANIMALS.forEach((a, i) => { if (st.homes[a.spot]) return; CRIT[a.id](c, WAITX(i), 462, true, t); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.roundRect(WAITX(i) - 26, 372, 52, 42, 14); c.fill(); c.font = '28px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L === 0 && st.asked[a.id] ? ITEMS[a.item][0] : '❓', WAITX(i), 394); });
          }

          /* pasto, flores y primer plano */
          c.lineCap = 'round';
          for (const b of GRASS) {
            if (b.x < cam - 30 || b.x > cam + 1030 || (b.x > CX - 150 && b.x < CX + CW * st.cells.length && b.y > 420) || (((b.x - POND.x) / (POND.rx + 14)) ** 2 + ((b.y - POND.y) / (POND.ry + 14)) ** 2 < 1)) continue;
            const k = .7 + (b.y - 400) / 260, sway = Math.sin(t * 1.8 + b.x * .03) * 3 * g;
            c.strokeStyle = mix(b.k > .5 ? '#c29a5c' : '#a9854e', b.k > .5 ? '#8fd455' : '#3f8a30', g); c.lineWidth = 2.2; c.beginPath(); c.moveTo(b.x, b.y); c.quadraticCurveTo(b.x + 2, b.y - b.h * k * .7, b.x + sway + (b.f - .5) * 10, b.y - b.h * k); c.stroke();
            if (g > .3 && b.f > .93) flower(c, b.x, b.y, .55 * g, ['#ffffff', '#ffd60a', '#ff7eb6'][Math.floor(b.k * 3)]);
          }
          if (st.m === 4) { for (let i = 0; i < 6; i++) { const x = 900 + i * 320 + Math.sin(t * .7 + i * 2) * 120, y = 280 + Math.sin(t * 1.3 + i) * 50, f = Math.abs(Math.sin(t * 9 + i)); oval(c, x - 8 * f, y, 9 * f + 2, 11, '#ff9f1c'); oval(c, x + 8 * f, y, 9 * f + 2, 11, '#ffbf69'); oval(c, x, y, 2.5, 9, INK); } }
          for (const p of st.fx) { p.t -= d; p.x += p.vx * d; p.y += p.vy * d; p.vy += 420 * d; if (p.t > 0) oval(c, p.x, p.y, 5, 5, p.col); } st.fx = st.fx.filter(p => p.t > 0);
          c.restore();

          /* arcoíris al final y la luz de la tarde sobre todo */
          if (st.m === 4) { c.lineWidth = 11; c.globalAlpha = .45; ['#ff5d5d', '#ff9f1c', '#ffd60a', '#59c25a', '#3f95dd', '#8a4fd0'].forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.arc(420, 430, 380 - i * 11, Math.PI, Math.PI * 1.9); c.stroke(); }); c.globalAlpha = 1; }
          const light = c.createRadialGradient(850, 80, 40, 850, 80, 1000); light.addColorStop(0, 'rgba(255,225,150,.20)'); light.addColorStop(1, 'rgba(30,30,80,.14)'); c.fillStyle = light; c.fillRect(-600, -300, 2200, 1200);
          /* las tres misiones, con dibujos */
          c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(18, 14, 220, 58, 18); c.fill();
          ['💧', '🌱', '🐸'].forEach((ic, i) => { const done = st.m > i + 1 || (st.m === i + 1 && st.phase === 'listo'); c.globalAlpha = done || st.m === i + 1 ? 1 : .35; c.font = '30px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ic, 55 + i * 70, 40); if (done) { c.font = '20px system-ui'; c.fillText('✅', 72 + i * 70, 58); } c.globalAlpha = 1; });
          if (st.m === 1 && st.phase === 'juego') { c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(250, 14, 150, 58, 18); c.fill(); c.font = '800 26px system-ui'; c.fillStyle = INK; c.fillText('Agua ' + '💧'.repeat(D.water), 325, 43); }
          if (st.m === 2 && st.phase === 'juego') { const left = S.need - Object.keys(st.planted).length - Object.keys(st.sprout).length; c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(250, 14, 170, 58, 18); c.fill(); c.font = '800 28px system-ui'; c.fillStyle = INK; c.fillText('🌰 × ' + Math.max(0, left), 335, 43); }
        }
      });
      sync(); briefing();
      return { destroy() { scene.destroy(); } };
    }
  });
})();
