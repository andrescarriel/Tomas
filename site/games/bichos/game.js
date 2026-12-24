/* Guardianes del huerto — ¿Cómo protejo mis plantas de los insectos?
   Filas de casillas: los bichos llegan por la derecha. Delante se ponen defensas que los entretienen; atrás, plantas que dan semillas.
   Se gana al tener a la vez, ya crecidas, todas las plantas distintas que pide el huerto. Se pierde si un bicho llega al fondo.
   Un bicho come hasta llenarse y se va. La menta los frena, la atrapamoscas atrapa uno y descansa, la mariquita come pulgones,
   y el espantapájaros de paja los entretiene y además espanta al pájaro que roba semillas (su uso real).
   Niveles: una fila (orugas) · dos filas (saltamontes) · tres filas (pulgones y pájaro). Hay pausa para pensar. Ver docs/scientific-sources.md */
(() => {
  /*SIM*/
  const COLS = 6, X0 = 120, CW = 130, START = 950, END = 112;
  /* cost: semillas · hp: segundos de mordiscos que aguanta · seeds: cada cuántos segundos da una semilla (ya crecida) */
  const KINDS = {
    girasol: { grow: 8, name: 'Girasol', icon: '🌻', cost: 2, hp: 5, crop: true, seeds: 6 },
    fresa: { grow: 32, name: 'Fresa', icon: '🍓', cost: 3, hp: 5, crop: true, seeds: 11 },
    zanahoria: { grow: 22, name: 'Zanahoria', icon: '🥕', cost: 3, hp: 5, crop: true, seeds: 11 },
    tomate: { grow: 24, name: 'Tomate', icon: '🍅', cost: 4, hp: 5, crop: true, seeds: 11 },
    espanta: { name: 'Espantapájaros', icon: '🧑‍🌾', cost: 2, hp: 18 },
    menta: { name: 'Menta', icon: '🌿', cost: 2, hp: 9 },
    trampa: { name: 'Atrapamoscas', icon: '🪤', cost: 3, hp: 7 },
    mariquita: { name: 'Mariquita', icon: '🐞', cost: 2, hp: 30 }
  };
  const BUGS = { oruga: { icon: '🐛', speed: 24, food: 9 }, salta: { icon: '🦗', speed: 36, food: 7 }, pulgon: { icon: '🪲', speed: 19, food: 6 } };
  const LEVELS = [
    { rows: 1, cards: ['girasol', 'fresa', 'espanta'], goal: ['girasol', 'fresa'], bugs: ['oruga'], seeds: 4, first: 3, gap: [10, 9, 8] },
    { rows: 2, cards: ['girasol', 'fresa', 'zanahoria', 'espanta', 'menta', 'trampa'], goal: ['girasol', 'fresa', 'zanahoria'], bugs: ['oruga', 'oruga', 'salta'], seeds: 5, first: 6, gap: [9, 8, 7] },
    { rows: 3, cards: ['girasol', 'fresa', 'zanahoria', 'tomate', 'espanta', 'menta', 'trampa', 'mariquita'], goal: ['girasol', 'fresa', 'zanahoria', 'tomate'], bugs: ['oruga', 'pulgon', 'salta', 'oruga'], seeds: 6, first: 7, gap: [8, 7, 6], bird: 22 }
  ];
  const cx = c => X0 + CW * (c + .5);
  const newGame = (l, round) => ({ l, round, t: 0, seeds: LEVELS[l].seeds, plants: [], bugs: [], n: 0, next: LEVELS[l].first, bird: LEVELS[l].bird || 0, state: 'play', why: null, started: false, events: [], defended: {} });
  const at = (g, row, col) => g.plants.find(p => p.row === row && p.col === col);
  function plant(g, kind, row, col) {
    const k = KINDS[kind];
    if (g.state !== 'play' || at(g, row, col) || g.seeds < k.cost) return false;
    g.seeds -= k.cost; g.plants.push({ kind, row, col, hp: k.hp, age: 0, clock: 0, rest: 0 }); g.started = true; if (!k.crop) g.defended[row] = true; return true;
  }
  function pull(g, row, col) { const p = at(g, row, col); if (!p) return false; g.plants = g.plants.filter(q => q !== p); g.seeds += Math.floor(KINDS[p.kind].cost / 2); return true; }
  /* avanza el huerto dt segundos */
  function step(g, dt) {
    if (g.state !== 'play' || !g.started) return g;
    const L = LEVELS[g.l]; g.t += dt;
    for (const p of g.plants) {
      p.age += dt; p.rest = Math.max(0, p.rest - dt);
      const k = KINDS[p.kind];
      if (k.crop && p.age >= k.grow) { p.clock += dt; if (p.clock >= k.seeds) { p.clock -= k.seeds; g.seeds++; g.events.push(['semilla', p.row, p.col]); } }
    }
    g.next -= dt;
    if (g.next <= 0) {
      const type = L.bugs[g.n % L.bugs.length], row = (g.n * 2 + g.round) % L.rows;
      g.bugs.push({ type, row, x: START, food: BUGS[type].food, eating: null }); g.n++; g.next = L.gap[g.round]; g.events.push(['llega', row]);
    }
    if (L.bird) { g.bird -= dt; if (g.bird <= 0) { g.bird = L.bird; if (g.plants.some(p => p.kind === 'espanta')) g.events.push(['pajaro-huye']); else { g.seeds = Math.max(0, g.seeds - 2); g.events.push(['pajaro-roba']); } } }
    for (const b of g.bugs) {
      /* mariquita cercana: se come al pulgón */
      if (b.type === 'pulgon' && g.plants.some(p => p.kind === 'mariquita' && p.row === b.row && Math.abs(cx(p.col) - b.x) < CW * 1.2)) { b.food = 0; g.events.push(['mariquita', b.row]); continue; }
      /* lo que tiene delante (los pulgones son tan chicos que pasan por los huecos del espantapájaros) */
      const p = g.plants.filter(q => q.row === b.row && q.hp > 0 && q.kind !== 'mariquita' && !(b.type === 'pulgon' && q.kind === 'espanta') && b.x - cx(q.col) < CW * .42 && b.x - cx(q.col) > -CW * .3).sort((a, c) => c.col - a.col)[0];
      b.eating = p || null;
      if (p && p.kind === 'trampa' && !p.rest) { b.food = 0; p.rest = 14; g.events.push(['trampa', p.row, p.col]); continue; }
      if (p) { p.hp -= dt; b.food -= dt; if (b.food <= 0) g.events.push([KINDS[p.kind].crop ? 'lleno-planta' : 'lleno', b.row]); if (p.hp <= 0) g.events.push(['comida', p.row, p.col, p.kind]); }
      else { const slow = g.plants.some(q => q.kind === 'menta' && q.row === b.row && Math.abs(cx(q.col) - b.x) < CW * 1.5) ? .45 : 1; b.x -= BUGS[b.type].speed * slow * dt; }
    }
    const lost = g.bugs.find(b => b.x <= END && b.food > 0);
    g.plants = g.plants.filter(p => p.hp > 0); g.bugs = g.bugs.filter(b => b.food > 0);
    if (lost) {
      g.state = 'lost';
      g.why = lost.type === 'pulgon' ? 'pulgon' : !g.defended[lost.row] ? 'fila' : g.seeds < 2 && !g.plants.some(p => p.kind === 'girasol') ? 'semillas' : 'tarde';
      return g;
    }
    if (L.goal.every(kind => g.plants.some(p => p.kind === kind && p.age >= KINDS[kind].grow))) g.state = 'won';
    return g;
  }
  /*MIS*/
  WE.register('bichos', {
    mount(api) {
      const A = api.art, INK = '#16264a', L = api.level, C = LEVELS[L], ROWY = [[330], [260, 430], [190, 330, 470]][L];
      const st = { round: Math.min(api.mark(), 2), g: null, sel: C.cards[0], paused: false, flash: [], birdT: 0, told: {} };
      const publish = () => { const g = st.g; api.stage.dataset.b = JSON.stringify({ round: st.round, state: g.state, seeds: g.seeds, sel: st.sel, paused: st.paused, why: g.why, plants: g.plants.map(p => [p.kind, p.row, p.col]), bugs: g.bugs.map(b => [b.type, b.row, Math.round(b.x)]) }); };   // para las pruebas automáticas
      const cardOpen = () => { const c = document.getElementById('card'); return !!c && !c.hidden; };
      const TIPS = {
        semillas: 'Te quedaste sin girasoles. Siembra uno temprano: da las semillas para todo.',
        fila: 'Por esa fila no había nada que los entretuviera. Pon una defensa delante.',
        tarde: 'Se comieron tu defensa. Pon otra antes de que se acabe.',
        pulgon: 'Los pulgones pasan por los huecos. A ellos se los come la mariquita.'
      };
      const bs = {};
      C.cards.forEach(k => { bs[k] = api.button(KINDS[k].icon, KINDS[k].name + ' ' + KINDS[k].cost, () => { st.sel = k; api.sfx('tap'); sync(); }); api.controls.append(bs[k]); });
      const bPull = api.button('✋', 'Quitar', () => { st.sel = 'quitar'; api.sfx('tap'); sync(); });
      const bPause = api.button('⏸️', 'Pausa', () => { st.paused = !st.paused; api.sfx('tap'); sync(); });
      const retry = api.button('🌱', 'Intentar otra vez', () => { api.sfx('tap'); load(st.round); }, 'go');
      const next = api.button('➡️', 'Otro huerto', () => { api.sfx('tap'); load(st.round + 1); }, 'go');
      const done = api.button('🏠', 'Terminar', () => api.home());
      api.controls.append(bPull, bPause, retry, next, done);
      function sync() {
        const g = st.g, play = g.state === 'play';
        C.cards.forEach(k => { bs[k].hidden = !play; bs[k].setAttribute('aria-pressed', String(st.sel === k)); bs[k].style.opacity = g.seeds >= KINDS[k].cost ? '' : '.5'; });
        bPull.hidden = bPause.hidden = !play; bPull.setAttribute('aria-pressed', String(st.sel === 'quitar')); bPause.setAttribute('aria-pressed', String(st.paused));
        retry.hidden = g.state !== 'lost'; next.hidden = !(g.state === 'won' && st.round < 2); done.hidden = !(g.state === 'won' && st.round === 2);
        publish();
      }
      function load(round) {
        st.round = round; st.g = newGame(L, round); st.sel = C.cards[0]; st.paused = false; st.flash = []; st.told = {}; sync();
        api.intro(L === 0 ? 'Toca una planta y luego una casilla. Pon girasol y fresa, y un espantapájaros delante.' : L === 1 ? 'Ahora son dos filas. Junta las tres plantas distintas que pide el huerto.' : 'Tres filas. Vienen pulgones y un pájaro que roba semillas.');
      }
      function tapCell(row, col) {
        const g = st.g; if (g.state !== 'play') return;
        if (st.sel === 'quitar') { if (pull(g, row, col)) api.sfx('pop'); }
        else if (at(g, row, col)) { api.sfx('oops'); api.say('Ahí ya hay algo. Elige otra casilla.'); }
        else if (plant(g, st.sel, row, col)) api.sfx('drop');
        else { api.sfx('oops'); api.say('Faltan semillas. Los girasoles crecidos te dan más.'); }
        sync();
      }
      function events() {
        const g = st.g;
        for (const [e, row, col, kind] of g.events.splice(0)) {
          if (e === 'semilla') { api.sfx('coin'); st.flash.push({ x: cx(col), y: ROWY[row] - 40, t: 1, s: '+🌰' }); if (!st.told.semilla) { st.told.semilla = true; api.discover('semillas', '🌰', 'Las plantas dan semillas', 'Una planta crecida da semillas. Con ellas puedes sembrar más.'); } }
          else if (e === 'llega') { api.sfx('tap'); if (!st.told.llega) { st.told.llega = true; api.say('¡Vienen bichos! Pon algo delante para entretenerlos.'); } }
          else if (e === 'lleno') { api.sfx('pop'); st.flash.push({ x: 560, y: ROWY[row] - 50, t: 1.2, s: '😋' }); api.discover('cebo', '🧺', 'Entretenidos', 'Un bicho que come tu defensa se llena y se va. Las plantas de atrás quedan a salvo.'); }
          else if (e === 'lleno-planta') { api.sfx('oops'); api.say('Ese bicho se comió una planta y se fue lleno.'); }
          else if (e === 'trampa') { api.sfx('good'); api.discover('atrapa', '🪤', 'Planta que atrapa', 'La atrapamoscas cierra sus hojas y atrapa insectos. Luego tarda en hacer otro.'); }
          else if (e === 'mariquita') { api.sfx('good'); api.discover('mariquita', '🐞', 'Bichos que ayudan', 'La mariquita come pulgones. No todos los insectos hacen daño.'); }
          else if (e === 'pajaro-huye') { st.birdT = 1.6; st.birdOk = true; api.sfx('whoosh'); api.discover('pajaro', '🐦', 'Para los pájaros', 'El espantapájaros sirve sobre todo para asustar pájaros que se llevan semillas.'); }
          else if (e === 'pajaro-roba') { st.birdT = 1.6; st.birdOk = false; api.sfx('oops'); api.say('Un pájaro se llevó semillas. ¿Qué los asusta?'); }
          else if (e === 'comida') { api.sfx('crash'); st.flash.push({ x: cx(col), y: ROWY[row], t: .8, s: '💨' }); }
        }
      }
      function finish() {
        const g = st.g; st.ended = true; sync();
        if (g.state === 'lost') { api.sfx('oops'); api.say(TIPS[g.why]); return; }
        api.sfx('star'); api.best(st.round + 1); api.say('¡Lo lograste! Tienes todas las plantas distintas creciendo juntas.');
        api.after(1400, () => api.discover('variedad', '🌈', 'Un huerto variado', 'En un huerto con plantas distintas hay comida y refugio para muchos seres.'));
      }

      const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
      const txt = (ctx, t, x, y, s, col, al) => { ctx.font = '800 ' + s + 'px system-ui, sans-serif'; ctx.textAlign = al || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y); };
      function drawPlant(ctx, p, x, y, t) {
        const grow = KINDS[p.kind].crop ? Math.min(1, p.age / KINDS[p.kind].grow) : 1, s = .55 + grow * .45;
        ctx.save(); ctx.translate(x, y + 40); ctx.scale(s, s);
        const stem = () => { line(ctx, 7, '#2e8b57'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke(); ctx.fillStyle = '#3faa4e'; line(ctx, 3); for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(d * 20, -20, 22, 10, d * -.5, 0, 7); ctx.fill(); ctx.stroke(); } };
        if (p.kind === 'girasol') { stem(); ctx.fillStyle = '#ffd60a'; line(ctx, 3); for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.ellipse(Math.cos(i * .63) * 24, -58 + Math.sin(i * .63) * 24, 14, 8, i * .63, 0, 7); ctx.fill(); ctx.stroke(); } ctx.fillStyle = '#6b4a2e'; ctx.beginPath(); ctx.arc(0, -58, 18, 0, 7); ctx.fill(); ctx.stroke(); }
        else if (KINDS[p.kind].crop) { stem(); txt(ctx, grow < 1 ? '🌱' : KINDS[p.kind].icon, 0, -56, 52); }
        else if (p.kind === 'espanta') { line(ctx, 9, '#8a5a32'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -70); ctx.moveTo(-36, -52); ctx.lineTo(36, -52); ctx.stroke(); line(ctx, 3); ctx.fillStyle = '#e63946'; A.rr(ctx, -22, -58, 44, 38, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#f2d16b'; ctx.beginPath(); ctx.arc(0, -76, 17, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c99a3a'; ctx.beginPath(); ctx.moveTo(-28, -88); ctx.lineTo(28, -88); ctx.lineTo(0, -112); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; for (const d of [-6, 6]) { ctx.beginPath(); ctx.arc(d, -77, 2.5, 0, 7); ctx.fill(); } }
        else if (p.kind === 'menta') { ctx.fillStyle = '#5fd39a'; line(ctx, 3); for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse((i - 3) * 13, -18 - (i % 2) * 18, 13, 20, (i - 3) * .25, 0, 7); ctx.fill(); ctx.stroke(); } for (let i = 0; i < 3; i++) { const u = (t * .5 + i / 3) % 1; txt(ctx, '〰️', (i - 1) * 24, -56 - u * 34, 22); } }
        else if (p.kind === 'trampa') { stem(); const open = p.rest ? 0 : 1; ctx.fillStyle = '#c0395b'; line(ctx, 4); ctx.beginPath(); ctx.arc(0, -58, 30, Math.PI * (.15 * open), Math.PI * (2 - .15 * open), false); ctx.lineTo(0, -58); ctx.closePath(); ctx.save(); ctx.translate(0, -58); ctx.rotate(-Math.PI / 2); ctx.translate(0, 58); ctx.fill(); ctx.stroke(); ctx.restore(); if (p.rest) txt(ctx, '😴', 30, -84, 26); }
        else txt(ctx, '🐞', 0, -36 + Math.sin(t * 3) * 5, 54);
        ctx.restore();
        /* cuánto le queda antes de que se la coman */
        const k = KINDS[p.kind]; if (p.hp < k.hp - .3) { ctx.fillStyle = '#fff'; A.rr(ctx, x - 34, y + 48, 68, 10, 4); ctx.fill(); ctx.fillStyle = p.hp / k.hp > .4 ? '#2fbf71' : '#e63946'; A.rr(ctx, x - 34, y + 48, Math.max(6, 68 * p.hp / k.hp), 10, 4); ctx.fill(); }
      }
      const scene = api.scene({
        label: 'Un huerto visto de lado con filas de casillas. Los insectos entran por la derecha. Elige una planta o defensa y toca una casilla para ponerla',
        down(x, y) { if (cardOpen()) return; const row = ROWY.findIndex(r => Math.abs(y - r) < (L === 2 ? 70 : 80)), col = Math.floor((x - X0) / CW); if (row >= 0 && col >= 0 && col < COLS) tapCell(row, col); },
        draw(ctx, t, rawDt) {
          const g = st.g, speed = Number(window.WE_SPEED) || 1;   // WE_SPEED solo lo usan las pruebas automáticas
          if (!cardOpen() && !st.paused && g.state === 'play') { for (let k = 0; k < speed; k++) step(g, Math.min(rawDt, .05)); events(); if (g.state !== 'play') finish(); else if ((st.pub = (st.pub || 0) + rawDt) > .1) { st.pub = 0; sync(); } }
          ctx.fillStyle = '#bfe8ff'; ctx.fillRect(-600, -300, 2200, 1200); ctx.fillStyle = '#8fcf6e'; ctx.fillRect(-600, 112, 2200, 800);
          /* el fondo que hay que proteger: la casita de herramientas */
          ctx.fillStyle = '#ffd166'; line(ctx, 4); ctx.fillRect(-10, 170, 112, 380); ctx.strokeRect(-10, 170, 112, 380); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(-20, 172); ctx.lineTo(45, 112); ctx.lineTo(114, 172); ctx.closePath(); ctx.fill(); ctx.stroke(); txt(ctx, '🏡', 48, 360, 62);
          ROWY.forEach((y, r) => { for (let c = 0; c < COLS; c++) { ctx.fillStyle = (c + r) % 2 ? '#a57a50' : '#b58a5c'; A.rr(ctx, X0 + c * CW + 4, y - (L === 2 ? 62 : 70), CW - 8, L === 2 ? 124 : 140, 14); ctx.fill(); if (!at(g, r, c) && g.state === 'play' && st.sel !== 'quitar') { ctx.setLineDash([8, 9]); line(ctx, 3, 'rgba(255,255,255,.55)'); ctx.stroke(); ctx.setLineDash([]); } } });
          for (const p of g.plants) drawPlant(ctx, p, cx(p.col), ROWY[p.row], t + p.col);
          for (const b of g.bugs) { const bob = b.eating ? Math.sin(t * 22) * 4 : Math.abs(Math.sin(t * 6 + b.x * .05)) * -5; txt(ctx, BUGS[b.type].icon, b.x + (b.eating ? 26 : 0), ROWY[b.row] + 12 + bob, b.type === 'pulgon' ? 40 : 58); }
          for (const f of st.flash) { f.t -= rawDt; f.y -= 40 * rawDt; txt(ctx, f.s, f.x, f.y, 34); } st.flash = st.flash.filter(f => f.t > 0);
          if (st.birdT > 0) { st.birdT -= rawDt; const u = 1 - st.birdT / 1.6, x = st.birdOk ? 1000 - Math.sin(u * Math.PI) * 300 : 1000 - u * 1050; txt(ctx, '🐦', x, 130 + Math.sin(u * Math.PI) * 50, 60); }
          /* arriba: semillas y lo que pide el huerto */
          ctx.fillStyle = 'rgba(255,255,255,.95)'; line(ctx, 4); A.rr(ctx, 150, 12, 200, 82, 20); ctx.fill(); ctx.stroke(); txt(ctx, '🌰 ' + g.seeds, 250, 54, 44);
          const goal = C.goal, w = 130 + goal.length * 84; A.rr(ctx, 400, 12, w, 82, 20); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill(); ctx.stroke(); txt(ctx, 'Meta:', 455, 54, 30);
          goal.forEach((kind, i) => { const x = 530 + i * 84, p = g.plants.filter(q => q.kind === kind).sort((a, b) => b.age - a.age)[0], ok = p && p.age >= KINDS[kind].grow; txt(ctx, KINDS[kind].icon, x, 48, 46); txt(ctx, ok ? '✅' : p ? '⏳' : '⬜', x + 8, 80, 20); });
          if (!g.started && g.state === 'play') { ctx.fillStyle = 'rgba(22,38,74,.85)'; A.rr(ctx, 300, 530, 500, 56, 18); ctx.fill(); txt(ctx, 'Los bichos esperan tu primera planta', 550, 559, 26, '#fff'); }
          if (st.paused) { ctx.fillStyle = 'rgba(16,20,50,.3)'; ctx.fillRect(-600, 112, 2200, 800); txt(ctx, '⏸️ Pausa: piensa y siembra', 550, 140, 32, '#fff'); }
          if (g.state !== 'play') { ctx.fillStyle = 'rgba(22,38,74,.92)'; A.rr(ctx, 260, 250, 480, 120, 28); ctx.fill(); txt(ctx, g.state === 'won' ? '¡Huerto a salvo!' : 'Llegaron los bichos', 500, 312, 44, '#ffd60a'); }
        }
      });
      load(st.round);
      return { destroy() { scene.destroy(); } };
    }
  });
})();
