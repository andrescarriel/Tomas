/* Guardianes del huerto — ¿Cómo protejo mis plantas de los insectos?
   Filas de casillas: los bichos llegan por la derecha. Delante se ponen defensas que los entretienen; atrás, plantas que dan semillas.
   Se gana al tener a la vez, ya crecidas, todas las plantas distintas que pide el huerto. Se pierde si un bicho llega al fondo.
   Un bicho come hasta llenarse y se va. La menta los frena, la atrapamoscas atrapa uno y descansa, la mariquita come pulgones,
   y el espantapájaros de paja los entretiene y además espanta al pájaro que roba semillas (su uso real).
   Niveles: una fila (orugas) · dos filas (saltamontes) · tres filas (pulgones y pájaro). Hay pausa para pensar. Ver docs/scientific-sources.md
   Camino de etapas (cada una una idea): el huerto de siempre · saltones (brincan la primera defensa: hacen falta dos) · lluvia (las plantas crecen
   más, salen caracoles y las piedritas ásperas los devuelven) · noche (sin sol no se hacen semillas) · abejas (fresa y tomate solo dan fruto si una
   flor cercana atrae abejas que los polinizan). Modelos simplificados. */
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
    mariquita: { name: 'Mariquita', icon: '🐞', cost: 2, hp: 30 },
    piedras: { name: 'Piedritas', icon: '🪨', cost: 1, hp: 99 }
  };
  const BUGS = { oruga: { icon: '🐛', speed: 24, food: 9 }, salta: { icon: '🦗', speed: 36, food: 7 }, pulgon: { icon: '🪲', speed: 19, food: 6 }, brinca: { icon: '🦘', speed: 30, food: 7 }, caracol: { icon: '🐌', speed: 15, food: 12 } };
  const DAY = 24, NIGHT = 14, RAIN_EVERY = 26, RAIN = 8, FRUIT = ['fresa', 'tomate'];
  /* lo que cambia en cada etapa (la 0 es el huerto de siempre y no cambia nada) */
  function rules(l, stage) {
    const L = LEVELS[l];
    if (!stage) return L;
    const two = l > 0, base = ['girasol', 'fresa', 'espanta'].concat(two ? ['zanahoria', 'menta', 'trampa'] : []), goal = two ? ['girasol', 'fresa', 'zanahoria'] : ['girasol', 'fresa'];
    /* ajuste por etapa y nivel [semillas, primer bicho, pausa entre bichos], medido con un jugador automático: sin defender se pierde, defendiendo se gana */
    const [ds, df, dg] = [[[3, 2, 0], [0, 4, 0], [0, 0, 2]], [[0, 0, -2], [-1, 0, 0], [-1, -3, -3]], [[3, 0, 0], [0, 4, 2], [0, 0, 2]], [[2, 4, -1], [2, 2, 2], [1, 2, 0]]][stage - 1][l];
    const common = { rows: L.rows, seeds: L.seeds + ds, first: Math.max(2, L.first + df), gap: L.gap.map(g => g + dg), cards: base, goal };
    if (stage === 1) return Object.assign(common, { bugs: two ? ['brinca', 'oruga'] : ['brinca'] });
    if (stage === 2) return Object.assign(common, { bugs: ['caracol', 'oruga'], cards: base.concat('piedras'), rain: true });
    if (stage === 3) return Object.assign(common, { bugs: two ? ['oruga', 'salta'] : ['oruga'], night: true });
    return Object.assign(common, { bugs: ['oruga'], cards: base.filter(k => k !== 'zanahoria').concat('tomate'), goal: ['girasol', 'fresa', 'tomate'], bees: true });
  }
  const isNight = g => !!g.L.night && g.t % (DAY + NIGHT) >= DAY, isRain = g => !!g.L.rain && g.t > 4 && (g.t - 4) % RAIN_EVERY < RAIN;
  /* una fruta está polinizada si en su fila hay un girasol crecido a dos casillas o menos */
  const pollinated = (g, p) => g.plants.some(q => q.kind === 'girasol' && q.row === p.row && Math.abs(q.col - p.col) <= 2 && q.age >= KINDS.girasol.grow);
  const LEVELS = [
    { rows: 1, cards: ['girasol', 'fresa', 'espanta'], goal: ['girasol', 'fresa'], bugs: ['oruga'], seeds: 4, first: 3, gap: [10, 9, 8] },
    { rows: 2, cards: ['girasol', 'fresa', 'zanahoria', 'espanta', 'menta', 'trampa'], goal: ['girasol', 'fresa', 'zanahoria'], bugs: ['oruga', 'oruga', 'salta'], seeds: 5, first: 6, gap: [9, 8, 7] },
    { rows: 3, cards: ['girasol', 'fresa', 'zanahoria', 'tomate', 'espanta', 'menta', 'trampa', 'mariquita'], goal: ['girasol', 'fresa', 'zanahoria', 'tomate'], bugs: ['oruga', 'pulgon', 'salta', 'oruga'], seeds: 6, first: 7, gap: [8, 7, 6], bird: 22 }
  ];
  const cx = c => X0 + CW * (c + .5);
  const newGame = (l, round, stage) => ({ l, round, stage: stage || 0, L: rules(l, stage), t: 0, seeds: rules(l, stage).seeds, plants: [], bugs: [], n: 0, next: rules(l, stage).first, bird: rules(l, stage).bird || 0, state: 'play', why: null, started: false, events: [], defended: {} });
  const at = (g, row, col) => g.plants.find(p => p.row === row && p.col === col);
  function plant(g, kind, row, col) {
    const k = KINDS[kind];
    if (g.state !== 'play' || at(g, row, col) || g.seeds < k.cost) return false;
    g.seeds -= k.cost; g.plants.push({ kind, row, col, hp: k.hp, age: 0, clock: 0, rest: 0 }); g.started = true; if (!k.crop && kind !== 'mariquita') g.defended[row] = true; return true;
  }
  function pull(g, row, col) { const p = at(g, row, col); if (!p) return false; g.plants = g.plants.filter(q => q !== p); g.seeds += Math.floor(KINDS[p.kind].cost / 2); return true; }
  /* avanza el huerto dt segundos */
  function step(g, dt) {
    if (g.state !== 'play' || !g.started) return g;
    const L = g.L, wet = isRain(g); g.t += dt; if (isRain(g) && !wet) g.events.push(['lluvia']); if (L.night && isNight(g) !== !!g.wasNight) { g.wasNight = isNight(g); g.events.push([g.wasNight ? 'noche' : 'dia']); }
    for (const p of g.plants) {
      p.age += dt * (KINDS[p.kind].crop && isRain(g) ? 1.6 : 1); p.rest = Math.max(0, p.rest - dt);
      const k = KINDS[p.kind];
      if (k.crop && p.age >= k.grow && !isNight(g)) { p.clock += dt; if (p.clock >= k.seeds) { p.clock -= k.seeds; g.seeds++; g.events.push(['semilla', p.row, p.col]); } }
    }
    g.next -= dt;
    if (g.next <= 0) {
      const type = L.bugs[g.n % L.bugs.length], row = (g.n * 2 + g.round) % L.rows;
      g.bugs.push({ type, row, x: START, food: BUGS[type].food, eating: null }); g.n++; g.next = L.gap[g.round] * (isNight(g) ? .7 : 1); g.events.push(['llega', row]);
    }
    if (L.bird) { g.bird -= dt; if (g.bird <= 0) { g.bird = L.bird; if (g.plants.some(p => p.kind === 'espanta')) g.events.push(['pajaro-huye']); else { g.seeds = Math.max(0, g.seeds - 2); g.events.push(['pajaro-roba']); } } }
    for (const b of g.bugs) {
      /* mariquita cercana: se come al pulgón */
      if (b.type === 'pulgon' && g.plants.some(p => p.kind === 'mariquita' && p.row === b.row && Math.abs(cx(p.col) - b.x) < CW * 1.2)) { b.food = 0; g.events.push(['mariquita', b.row]); continue; }
      /* lo que tiene delante (los pulgones son tan chicos que pasan por los huecos del espantapájaros) */
      let p = g.plants.filter(q => q.row === b.row && q.hp > 0 && q.kind !== 'mariquita' && !(q.kind === 'piedras' && b.type !== 'caracol') && !(b.type === 'pulgon' && q.kind === 'espanta') && b.x - cx(q.col) < CW * .42 && b.x - cx(q.col) > -CW * .3).sort((a, c) => c.col - a.col)[0];
      /* el saltón brinca lo primero que encuentra (una sola vez) */
      if (p && b.type === 'brinca' && !b.jumped) { b.jumped = cx(p.col) - CW * .5; g.events.push(['brinco', p.row, p.col]); }
      if (b.jumped && b.x > b.jumped) { b.x -= 190 * dt; b.eating = null; continue; }
      if (p && p.kind === 'piedras') { b.food = 0; g.events.push(['piedras', p.row, p.col]); continue; }
      b.eating = p || null;
      if (p && p.kind === 'trampa' && !p.rest) { b.food = 0; p.rest = 14; g.events.push(['trampa', p.row, p.col]); continue; }
      if (p) { p.hp -= dt; b.food -= dt; if (b.food <= 0) g.events.push([KINDS[p.kind].crop ? 'lleno-planta' : 'lleno', b.row]); if (p.hp <= 0) g.events.push(['comida', p.row, p.col, p.kind]); }
      else { const slow = g.plants.some(q => q.kind === 'menta' && q.row === b.row && Math.abs(cx(q.col) - b.x) < CW * 1.5) ? .45 : 1; b.x -= BUGS[b.type].speed * slow * dt; }
    }
    const lost = g.bugs.find(b => b.x <= END && b.food > 0);
    g.plants = g.plants.filter(p => p.hp > 0); g.bugs = g.bugs.filter(b => b.food > 0);
    if (lost) {
      g.state = 'lost';
      g.why = lost.type === 'pulgon' || lost.type === 'brinca' || lost.type === 'caracol' ? lost.type : !g.defended[lost.row] ? 'fila' : g.seeds < 2 && !g.plants.some(p => p.kind === 'girasol') ? 'semillas' : 'tarde';
      return g;
    }
    if (L.goal.every(kind => g.plants.some(p => p.kind === kind && p.age >= KINDS[kind].grow && (!L.bees || !FRUIT.includes(kind) || pollinated(g, p))))) g.state = 'won';
    return g;
  }
  /*MIS*/
  WE.register('bichos', {
    mount(api) {
      const A = api.art, INK = '#16264a', L = api.level, ROWY = [[330], [260, 430], [190, 330, 470]][L];
      let C = LEVELS[L], path = null;
      const STAGES = [['🌻', 'Huerto'], ['🦗', 'Saltones'], ['🌧️', 'Lluvia'], ['🌙', 'Noche'], ['🐝', 'Abejas']];
      const st = { round: Math.min(api.mark(), 2), g: null, sel: C.cards[0], paused: false, flash: [], birdT: 0, told: {} };
      const publish = () => { const g = st.g; api.stage.dataset.b = JSON.stringify({ stage: g.stage, night: isNight(g), rain: isRain(g), round: st.round, state: g.state, seeds: g.seeds, sel: st.sel, paused: st.paused, why: g.why, plants: g.plants.map(p => [p.kind, p.row, p.col]), bugs: g.bugs.map(b => [b.type, b.row, Math.round(b.x)]) }); };   // para las pruebas automáticas
      const cardOpen = () => { const c = document.getElementById('card'); return !!c && !c.hidden; };
      const TIPS = {
        semillas: 'Te quedaste sin girasoles. Siembra uno temprano: da las semillas para todo.',
        fila: 'Por esa fila no había nada que los entretuviera. Pon una defensa delante.',
        tarde: 'Se comieron tu defensa. Pon otra antes de que se acabe.',
        pulgon: 'Los pulgones pasan por los huecos. A ellos se los come la mariquita.',
        brinca: 'El saltón brincó tu defensa. Pon dos, una detrás de otra.',
        caracol: 'Llegó un caracol. Ponle piedritas en el camino: las piedritas lo devuelven.'
      };
      const bs = {};
      Object.keys(KINDS).forEach(k => { bs[k] = api.button(KINDS[k].icon, KINDS[k].name + ' ' + KINDS[k].cost, () => { st.sel = k; api.sfx('tap'); sync(); }); api.controls.append(bs[k]); });
      const bPull = api.button('✋', 'Quitar', () => { st.sel = 'quitar'; api.sfx('tap'); sync(); });
      const bPause = api.button('⏸️', 'Pausa', () => { st.paused = !st.paused; api.sfx('tap'); sync(); });
      const retry = api.button('🌱', 'Intentar otra vez', () => { api.sfx('tap'); load(st.round); }, 'go');
      const next = api.button('➡️', 'Otro huerto', () => { api.sfx('tap'); load(st.round + 1); }, 'go');
      const done = api.button('🏠', 'Terminar', () => api.home());
      const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
      path = api.path(STAGES, () => load(path.at ? 0 : Math.min(api.mark(), 2))); if (api.mark() >= 1 && !path.isDone(0)) path.done();
      api.controls.append(path.button, bPull, bPause, retry, next, onward, done);
      function sync() {
        const g = st.g, play = g.state === 'play';
        Object.keys(KINDS).forEach(k => { bs[k].hidden = !play || !C.cards.includes(k); bs[k].setAttribute('aria-pressed', String(st.sel === k)); bs[k].style.opacity = g.seeds >= KINDS[k].cost ? '' : '.5'; });
        bPull.hidden = bPause.hidden = !play; bPull.setAttribute('aria-pressed', String(st.sel === 'quitar')); bPause.setAttribute('aria-pressed', String(st.paused));
        retry.hidden = g.state !== 'lost'; onward.hidden = !(g.state === 'won' && path.more); next.hidden = !(g.state === 'won' && st.round < 2); done.hidden = !(g.state === 'won' && st.round === 2);
        publish();
      }
      function load(round) {
        st.round = round; st.g = newGame(L, round, path.at); C = st.g.L; st.sel = C.cards[0]; st.paused = false; st.flash = []; st.told = {}; sync();
        if (path.at) return api.intro(['', 'Llegan saltones: brincan lo primero que encuentran. Piensa cómo frenarlos.', 'Cuando llueve las plantas crecen más, pero salen caracoles. Las piedritas los devuelven.', 'Se hace de noche. Sin sol no salen semillas: junta antes de que oscurezca.', 'Aquí la fresa y el tomate dan fruto cuando las visitan las abejas. Ponles cerca un girasol, en la misma fila.'][path.at]);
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
          else if (e === 'brinco') { api.sfx('boing'); api.discover('brinco', '🦗', 'Dos defensas', 'Algunos insectos saltan. Poner una defensa detrás de otra protege mejor que una sola.'); }
          else if (e === 'piedras') { api.sfx('good'); api.discover('caracol', '🐌', 'Caracoles y piedritas', 'Los caracoles salen cuando hay humedad. En este juego, las piedritas los hacen dar la vuelta.'); }
          else if (e === 'lluvia') { api.sfx('whoosh'); if (!st.told.lluvia) { st.told.lluvia = true; api.say('¡Llueve! Las plantas crecen más rápido.'); } }
          else if (e === 'noche') { api.say('Se hizo de noche. Las plantas no hacen semillas sin sol.'); api.discover('noche', '🌙', 'Las plantas necesitan sol', 'Las plantas fabrican su alimento con la luz. De noche descansan de ese trabajo.'); }
          else if (e === 'dia') { api.sfx('coin'); api.say('¡Salió el sol! Otra vez hay semillas.'); }
          else if (e === 'comida') { api.sfx('crash'); st.flash.push({ x: cx(col), y: ROWY[row], t: .8, s: '💨' }); }
        }
      }
      function finish() {
        const g = st.g; st.ended = true; sync();
        if (g.state === 'lost') { api.sfx('oops'); api.say(TIPS[g.why]); return; }
        api.sfx('star'); if (!g.stage) api.best(st.round + 1); path.done(); sync();
        if (g.L.bees) return api.after(900, () => api.discover('polen', '🐝', 'Las abejas ayudan', 'La abeja lleva polen de flor en flor. Gracias a eso muchas plantas dan fruto.'));
        api.say('¡Lo lograste! Tienes todas las plantas distintas creciendo juntas.');
        api.after(1400, () => api.discover('variedad', '🌈', 'Un huerto variado', 'En un huerto con plantas distintas hay comida y refugio para muchos seres.'));
      }

      const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
      const txt = (ctx, t, x, y, s, col, al) => { ctx.font = '800 ' + s + 'px system-ui, sans-serif'; ctx.textAlign = al || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y); };
      /* ---------- dibujos propios, con luz desde arriba a la izquierda ---------- */
      const GREEN = '#3faa4e';
      const leaf = (ctx, x, y, rx, ry, rot, col) => A.blob(ctx, x, y, rx, ry, col || GREEN, 1, rot);
      const eyes = (ctx, x, y, r, gap) => { for (const d of [-gap, gap]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + d, y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + d - r * .25, y, r * .5, 0, 7); ctx.fill(); } };
      function strawberry(ctx, x, y, s) {
        line(ctx, 3); ctx.beginPath(); ctx.moveTo(x, y + 17 * s); ctx.bezierCurveTo(x - 22 * s, y + 2 * s, x - 16 * s, y - 16 * s, x, y - 9 * s); ctx.bezierCurveTo(x + 16 * s, y - 16 * s, x + 22 * s, y + 2 * s, x, y + 17 * s); ctx.fillStyle = A.vol(ctx, x, y, 19 * s, '#e8334a'); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffe9a0'; for (const [dx, dy] of [[-8, -1], [7, -2], [0, 6], [-4, -6], [8, 6]]) ctx.fillRect(x + dx * s - 1, y + dy * s, 2.5 * s, 3 * s);
        leaf(ctx, x - 7 * s, y - 11 * s, 9 * s, 4 * s, .4); leaf(ctx, x + 7 * s, y - 11 * s, 9 * s, 4 * s, -.4);
      }
      function carrot(ctx, x, y, s) {
        line(ctx, 3); for (const d of [-1, 0, 1]) leaf(ctx, x + d * 8 * s, y - 19 * s, 5 * s, 13 * s, d * .5, '#35a04a');
        ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 8 * s); ctx.quadraticCurveTo(x, y - 14 * s, x + 12 * s, y - 8 * s); ctx.quadraticCurveTo(x + 6 * s, y + 8 * s, x, y + 24 * s); ctx.quadraticCurveTo(x - 6 * s, y + 8 * s, x - 12 * s, y - 8 * s); ctx.fillStyle = A.lin(ctx, x - 12 * s, y, x + 12 * s, y, '#ffab4d', '#d9601a'); ctx.fill(); ctx.stroke();
        line(ctx, 2, 'rgba(120,50,10,.55)'); for (const [dx, dy] of [[-7, -2], [2, 5], [-3, 11]]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y + dy * s); ctx.lineTo(x + (dx + 7) * s, y + (dy + 1) * s); ctx.stroke(); }
      }
      function tomato(ctx, x, y, s) {
        line(ctx, 3); A.blob(ctx, x, y + 2 * s, 17 * s, 15 * s, '#e23b2e');
        ctx.fillStyle = '#2e8b57'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = (i % 2 ? 4 : 12) * s; ctx.lineTo(x + Math.cos(a) * q, y - 11 * s + Math.sin(a) * q * .55); } ctx.fill(); ctx.stroke();
      }
      function sunflower(ctx, x, y, s) {
        line(ctx, 3); for (let i = 0; i < 14; i++) leaf(ctx, x + Math.cos(i * .449) * 25 * s, y + Math.sin(i * .449) * 25 * s, 14 * s, 7 * s, i * .449, i % 2 ? '#ffc61a' : '#ffdd2e');
        A.blob(ctx, x, y, 18 * s, 18 * s, '#7a5030'); ctx.fillStyle = '#4a2f1c'; for (let i = 0; i < 12; i++) { const r = Math.sqrt(i / 12) * 13 * s, a = i * 2.4; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.8 * s, 0, 7); ctx.fill(); }
      }
      function snail(ctx, x, y, t) {
        line(ctx, 3); A.blob(ctx, x + 2, y + 18, 34, 9, '#e8c39e'); A.blob(ctx, x - 26, y + 4, 13, 14, '#e8c39e');
        for (const d of [-5, 7]) { ctx.beginPath(); ctx.moveTo(x - 28 + d, y - 6); ctx.lineTo(x - 36 + d, y - 24 + Math.sin(t * 4 + d) * 3); ctx.stroke(); A.blob(ctx, x - 36 + d, y - 25 + Math.sin(t * 4 + d) * 3, 4, 4, '#e8c39e'); }
        A.blob(ctx, x + 10, y - 2, 25, 24, '#b5651d'); ctx.beginPath(); for (let a = 0; a < 11; a += .3) ctx.lineTo(x + 10 + Math.cos(a) * a * 1.9, y - 2 + Math.sin(a) * a * 1.9); ctx.stroke(); eyes(ctx, x - 30, y + 2, 3, 3);
      }
      const pebbles = (ctx) => { line(ctx, 3); for (const [x, y, r, col] of [[-22, -6, 17, '#aab4c5'], [14, -4, 19, '#8d99ae'], [-2, -18, 14, '#c5cddd'], [30, -16, 11, '#a3adc2'], [-32, -22, 10, '#9aa5bb']]) A.blob(ctx, x, y, r, r * .7, col); };
      function bee(ctx, x, y, t) { line(ctx, 2); ctx.fillStyle = 'rgba(255,255,255,.85)'; for (const d of [-6, 6]) { ctx.beginPath(); ctx.ellipse(x + d, y - 9 - Math.abs(Math.sin(t * 30)) * 3, 6, 9, d * .08, 0, 7); ctx.fill(); ctx.stroke(); } A.blob(ctx, x, y, 13, 10, '#ffc93c'); ctx.fillStyle = INK; ctx.fillRect(x - 2, y - 9, 3, 18); ctx.fillRect(x + 5, y - 8, 3, 16); ctx.beginPath(); ctx.arc(x - 9, y - 2, 2.2, 0, 7); ctx.fill(); }
      const CROP = { girasol: (c, x, y, s) => sunflower(c, x, y, s * .62), fresa: strawberry, zanahoria: carrot, tomate: tomato };
      function ladybug(ctx, x, y, s) {
        line(ctx, 3); for (const d of [-1, 1]) for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(x + k * 12 * s, y + 8 * s); ctx.lineTo(x + (k * 17 + d * 3) * s, y + 20 * s); ctx.stroke(); }
        A.blob(ctx, x - 21 * s, y + 3 * s, 11 * s, 11 * s, '#2b2f45'); A.blob(ctx, x + 2 * s, y - 2 * s, 24 * s, 19 * s, '#e8334a');
        line(ctx, 2); ctx.beginPath(); ctx.moveTo(x - 20 * s, y - 4 * s); ctx.quadraticCurveTo(x + 4 * s, y - 14 * s, x + 25 * s, y - 2 * s); ctx.stroke();
        ctx.fillStyle = INK; for (const [dx, dy, r] of [[-7, -10, 4], [11, -8, 4.5], [1, 5, 4], [17, 5, 3]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill(); }
        line(ctx, 2); eyes(ctx, x - 24 * s, y, 3.5 * s, 4 * s);
      }
      function bug(ctx, type, x, y, t, eating) {
        if (type === 'caracol') { A.shadow(ctx, x, y + 27, 44); return snail(ctx, x, y, t); }
        A.shadow(ctx, x, y + 27, type === 'pulgon' ? 30 : 46);
        if (type === 'oruga') {
          for (let i = 3; i >= 1; i--) { line(ctx, 3); const bx = x + i * 17 - 24, by = y + 4 - (eating ? 0 : Math.max(0, Math.sin(t * 7 - i * 1.2)) * 8); ctx.beginPath(); ctx.moveTo(bx - 5, by + 12); ctx.lineTo(bx - 7, y + 24); ctx.moveTo(bx + 5, by + 12); ctx.lineTo(bx + 7, y + 24); ctx.stroke(); A.blob(ctx, bx, by, 16, 16, i % 2 ? '#8ac926' : '#a7d93a'); }
          const hy = y - 4 + (eating ? Math.sin(t * 22) * 3 : 0); line(ctx, 3); for (const d of [-8, 6]) { ctx.beginPath(); ctx.moveTo(x - 24 + d, hy - 14); ctx.quadraticCurveTo(x - 30 + d, hy - 30, x - 34 + d, hy - 30); ctx.stroke(); }
          A.blob(ctx, x - 24, hy, 19, 19, '#9ed23c'); line(ctx, 2); eyes(ctx, x - 28, hy - 3, 5, 6); ctx.beginPath(); ctx.arc(x - 28, hy + 7, eating ? 4 : 5, .2, Math.PI - .2); ctx.stroke();
        } else if (type === 'salta' || type === 'brinca') {
          const b2 = type === 'brinca'; line(ctx, 5, b2 ? '#8a4a12' : '#2f7d3a'); ctx.beginPath(); ctx.moveTo(x + 8, y + 6); ctx.lineTo(x + 30, y - 24); ctx.lineTo(x + 36, y + 24); ctx.moveTo(x - 6, y + 8); ctx.lineTo(x - 14, y + 24); ctx.moveTo(x - 20, y + 6); ctx.lineTo(x - 30, y + 24); ctx.stroke();
          line(ctx, 3); A.blob(ctx, x + 4, y + 2, 30, 14, b2 ? '#e08a2e' : '#57b84a', 1, -.12); A.blob(ctx, x + 14, y - 6, 24, 7, b2 ? '#ffc061' : '#8fd46a', 1, -.2);
          for (const d of [0, 10]) { ctx.beginPath(); ctx.moveTo(x - 28 + d, y - 18); ctx.quadraticCurveTo(x - 30 + d, y - 40, x - 6 + d, y - 44); ctx.stroke(); }
          A.blob(ctx, x - 27, y - 6, 16, 17, b2 ? '#f0a045' : '#66c555'); line(ctx, 2); eyes(ctx, x - 31, y - 10, 5.5, 5);
        } else {
          for (const [dx, dy, r, k] of [[14, 10, 11, 1], [20, -8, 9, 2], [-6, 6, 15, 0]]) { const by = y + dy + (eating ? Math.sin(t * 20 + k) * 2 : Math.sin(t * 8 + k * 2) * 2); line(ctx, 2.5); ctx.beginPath(); for (const d of [-1, 0, 1]) { ctx.moveTo(x + dx + d * r * .5, by + r * .6); ctx.lineTo(x + dx + d * r * .8, by + r * 1.3); } ctx.stroke(); A.blob(ctx, x + dx, by, r, r * .85, '#c6e86b'); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + dx - r * .55, by - 2, 2.4, 0, 7); ctx.arc(x + dx - r * .05, by - 3, 2.4, 0, 7); ctx.fill(); }
        }
      }
      function bird(ctx, x, y, t, flee) {
        ctx.save(); ctx.translate(x, y); ctx.scale(flee ? -1 : 1, 1); const f = Math.sin(t * 18) * 16; line(ctx, 3);
        ctx.fillStyle = '#2b4a8a'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(44, -12); ctx.lineTo(40, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
        A.blob(ctx, 0, 0, 27, 20, '#4a7bd1'); A.blob(ctx, -20, -10, 15, 15, '#5b8de0'); A.blob(ctx, 6, -2 - f * .4, 18, 8 + Math.abs(f) * .25, '#2f5fb0', 1, -f * .02);
        ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.moveTo(-33, -13); ctx.lineTo(-49, -8); ctx.lineTo(-33, -4); ctx.closePath(); ctx.fill(); ctx.stroke(); line(ctx, 2); eyes(ctx, -24, -13, 4, 1); ctx.restore();
      }
      function drawPlant(ctx, p, x, y, t) {
        const grow = KINDS[p.kind].crop ? Math.min(1, p.age / KINDS[p.kind].grow) : 1, s = .55 + grow * .45, sway = Math.sin(t * 1.6) * .03;
        A.shadow(ctx, x + 6, y + 42, 44 * s);
        ctx.save(); ctx.translate(x, y + 40); ctx.scale(s, s);
        const stem = () => { line(ctx, 8, '#1f6b3f'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke(); line(ctx, 4, '#4bbd68'); ctx.beginPath(); ctx.moveTo(-1.5, -2); ctx.lineTo(-1.5, -44); ctx.stroke(); line(ctx, 3); for (const d of [-1, 1]) { leaf(ctx, d * 20, -18, 22, 10, d * -.45); ctx.beginPath(); ctx.moveTo(d * 4, -10); ctx.lineTo(d * 36, -26); ctx.stroke(); } };
        if (p.kind === 'piedras') pebbles(ctx);
        else if (p.kind === 'espanta') {
          line(ctx, 11, '#6d4526'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -70); ctx.moveTo(-38, -52); ctx.lineTo(38, -52); ctx.stroke(); line(ctx, 4, '#b07a48'); ctx.beginPath(); ctx.moveTo(-2, -3); ctx.lineTo(-2, -66); ctx.stroke();
          line(ctx, 3, '#c99a3a'); for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(d * 36, -52); ctx.lineTo(d * (46 + i % 2 * 5), -60 + i * 6 + sway * 60); ctx.stroke(); }
          line(ctx, 3); ctx.fillStyle = A.lin(ctx, -22, -58, 22, -20, '#f0565f', '#a81f33'); A.rr(ctx, -22, -58, 44, 38, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd166'; ctx.fillRect(-14, -34, 12, 11); ctx.strokeRect(-14, -34, 12, 11);
          ctx.save(); ctx.translate(0, -74); ctx.rotate(sway * 3); A.blob(ctx, 0, -2, 18, 18, '#f2d16b'); ctx.fillStyle = INK; for (const d of [-6, 6]) { ctx.beginPath(); ctx.arc(d, -3, 2.8, 0, 7); ctx.fill(); } line(ctx, 2); ctx.beginPath(); ctx.arc(0, 3, 6, .3, Math.PI - .3); ctx.stroke();
          line(ctx, 3); A.blob(ctx, 0, -15, 31, 8, '#c99a3a'); ctx.fillStyle = A.lin(ctx, -18, -40, 18, -14, '#e0b552', '#a97c22'); ctx.beginPath(); ctx.moveTo(-18, -15); ctx.quadraticCurveTo(0, -52, 18, -15); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        }
        else if (p.kind === 'menta') { line(ctx, 3); for (const [lx, ly, r] of [[-30, -16, -.9], [30, -18, .9], [-20, -36, -.5], [20, -38, .5], [-12, -14, -.3], [13, -16, .3], [0, -46, 0]]) { leaf(ctx, lx, ly + sway * lx, 13, 19, r, '#3fc184'); line(ctx, 2, 'rgba(10,80,50,.6)'); ctx.beginPath(); ctx.moveTo(lx - Math.sin(r) * 14, ly + Math.cos(r) * 14); ctx.lineTo(lx + Math.sin(r) * 14, ly - Math.cos(r) * 14); ctx.stroke(); line(ctx, 3); } line(ctx, 3, 'rgba(60,200,140,.75)'); for (let i = 0; i < 3; i++) { const u = (t * .5 + i / 3) % 1, wx = (i - 1) * 26, wy = -62 - u * 34; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.moveTo(wx - 11, wy); ctx.quadraticCurveTo(wx - 4, wy - 9, wx, wy); ctx.quadraticCurveTo(wx + 5, wy + 9, wx + 11, wy); ctx.stroke(); ctx.globalAlpha = 1; } }
        else if (p.kind === 'trampa') {
          stem(); const open = p.rest ? 0 : .38 + Math.sin(t * 2) * .05; ctx.translate(0, -58);
          for (const d of [-1, 1]) { ctx.save(); ctx.rotate(d * open); line(ctx, 3); ctx.beginPath(); ctx.moveTo(0, 14); ctx.bezierCurveTo(d * 40, 8, d * 36, -34, 0, -32); ctx.closePath(); ctx.fillStyle = A.vol(ctx, d * 12, -10, 30, '#4bb45a'); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 8); ctx.bezierCurveTo(d * 27, 4, d * 25, -26, 0, -26); ctx.closePath(); ctx.fillStyle = A.vol(ctx, d * 8, -10, 22, '#d6336c'); ctx.fill(); ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(d * 2, -28 + i * 8); ctx.lineTo(d * -8, -25 + i * 8); ctx.lineTo(d * 2, -22 + i * 8); ctx.fill(); } ctx.restore(); }
          if (p.rest) txt(ctx, 'z z', 34, -34, 24);
        }
        else if (p.kind === 'mariquita') ladybug(ctx, 0, -36 + Math.sin(t * 3) * 5, 1.1);
        else {
          ctx.rotate(sway);
          if (grow < .34) { line(ctx, 6, '#2e8b57'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke(); line(ctx, 3); leaf(ctx, -15, -34, 17, 9, .5, '#6fd06a'); leaf(ctx, 15, -34, 17, 9, -.5, '#6fd06a'); }
          else if (p.kind === 'girasol') { stem(); sunflower(ctx, 0, -60, grow < 1 ? .72 : 1); }
          else if (p.kind === 'zanahoria') { stem(); if (grow < 1) { line(ctx, 3); for (const d of [-1, 1]) leaf(ctx, d * 9, -52, 7, 17, d * .5, '#35a04a'); } else carrot(ctx, 0, -44, 1.45); }
          else { stem(); line(ctx, 3); leaf(ctx, -14, -46, 20, 12, .45); leaf(ctx, 15, -48, 20, 12, -.45); leaf(ctx, 0, -60, 16, 20, 0); if (grow < 1) { for (const [bx, by] of [[-13, -46], [14, -54]]) A.blob(ctx, bx, by, 6, 6, p.kind === 'fresa' ? '#fdf3d0' : '#c6e86b'); } else for (const [bx, by, k] of [[-19, -40, .95], [19, -46, .95], [1, -68, .85]]) (p.kind === 'fresa' ? strawberry : tomato)(ctx, bx, by, k); }
        }
        ctx.restore();
        /* cuánto le queda antes de que se la coman */
        const k = KINDS[p.kind]; if (p.hp < k.hp - .3) { ctx.fillStyle = '#fff'; A.rr(ctx, x - 34, y + 48, 68, 10, 4); ctx.fill(); ctx.fillStyle = p.hp / k.hp > .4 ? '#2fbf71' : '#e63946'; A.rr(ctx, x - 34, y + 48, Math.max(6, 68 * p.hp / k.hp), 10, 4); ctx.fill(); }
      }

      /* ---------- el fondo no cambia: se pinta una vez y se copia ---------- */
      const back = document.createElement('canvas'); let backKey = '';
      function paintBack(ctx) {
        let r = 7; const R = () => (r = r * 16807 % 2147483647) / 2147483647, q = A.q;
        ctx.fillStyle = A.lin(ctx, 0, 0, 0, 130, '#86cdf7', '#e3f6ff'); ctx.fillRect(0, 0, 1000, 130);
        if (q > 1) { const g = ctx.createRadialGradient(910, 36, 8, 910, 36, 110); g.addColorStop(0, 'rgba(255,244,180,1)'); g.addColorStop(.25, 'rgba(255,230,130,.7)'); g.addColorStop(1, 'rgba(255,230,130,0)'); ctx.fillStyle = g; ctx.fillRect(780, 0, 220, 150); }
        for (const [hy, col, amp] of [[104, '#a9dc9a', 26], [122, '#7fc46c', 16]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 140); for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, hy - amp * Math.sin(x / 90 + hy) - amp * .4 * Math.sin(x / 31)); ctx.lineTo(1000, 140); ctx.fill(); }
        ctx.beginPath(); ctx.rect(0, 118, 1000, 482); ctx.fillStyle = A.lin(ctx, 0, 118, 0, 600, '#86c862', '#5da646'); ctx.fill(); A.grain(ctx, .12);
        if (q) for (let i = 0; i < 260; i++) { const x = R() * 1000, y = 125 + R() * 470; line(ctx, 2.5, R() < .5 ? '#4f9a3c' : '#a8dd7e'); ctx.beginPath(); ctx.moveTo(x - 5, y - 8); ctx.lineTo(x, y); ctx.lineTo(x + 4, y - 9); ctx.stroke(); if (i % 23 === 0) { ctx.fillStyle = i % 2 ? '#fff' : '#ffd6e0'; ctx.beginPath(); ctx.arc(x + 10, y - 6, 4, 0, 7); ctx.fill(); } }
        const h = L === 2 ? 124 : 140;
        ROWY.forEach((y, row) => { for (let c = 0; c < COLS; c++) {
          const x = X0 + c * CW + 4, top = y - h / 2, w = CW - 8;
          ctx.fillStyle = 'rgba(30,50,20,.28)'; A.rr(ctx, x + 6, top + 10, w, h, 16); ctx.fill();
          line(ctx, 3, '#5a3a20'); ctx.fillStyle = A.lin(ctx, x, top, x, top + h, '#c08a52', '#8a5c32'); A.rr(ctx, x, top, w, h, 14); ctx.fill(); ctx.stroke();
          ctx.fillStyle = A.lin(ctx, x, top, x + w, top + h, (c + row) % 2 ? '#8d6038' : '#9a6b40', (c + row) % 2 ? '#6b4527' : '#76502f'); A.rr(ctx, x + 8, top + 8, w - 16, h - 18, 9); ctx.fill(); A.grain(ctx, .28);
          if (q) { line(ctx, 5, 'rgba(50,28,12,.35)'); for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + 14, top + k * h / 4); ctx.quadraticCurveTo(x + w / 2, top + k * h / 4 + 6, x + w - 14, top + k * h / 4); ctx.stroke(); } for (let k = 0; k < 7; k++) { ctx.fillStyle = k % 2 ? '#b98a5e' : '#54361e'; ctx.beginPath(); ctx.ellipse(x + 16 + R() * (w - 32), top + 16 + R() * (h - 34), 3 + R() * 4, 2 + R() * 2, R() * 3, 0, 7); ctx.fill(); } }
        } });
        /* la casita de herramientas que hay que proteger */
        A.shadow(ctx, 62, 552, 92, .4);
        line(ctx, 4); ctx.beginPath(); ctx.rect(-10, 170, 112, 380); ctx.fillStyle = A.lin(ctx, -10, 0, 102, 0, '#ffdc85', '#e0a43f'); ctx.fill(); A.grain(ctx, .15); ctx.stroke();
        line(ctx, 3, 'rgba(120,70,20,.45)'); for (let x = 12; x < 100; x += 22) { ctx.beginPath(); ctx.moveTo(x, 176); ctx.lineTo(x, 546); ctx.stroke(); }
        line(ctx, 4); ctx.fillStyle = A.lin(ctx, 20, 112, 90, 175, '#f26a6f', '#a5202f'); ctx.beginPath(); ctx.moveTo(-20, 176); ctx.lineTo(45, 108); ctx.lineTo(118, 176); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = A.lin(ctx, 20, 440, 74, 550, '#9a6a3f', '#5f3c1f'); A.rr(ctx, 18, 438, 56, 112, 8); ctx.fill(); ctx.stroke(); A.blob(ctx, 62, 496, 5, 5, '#ffd166');
        ctx.fillStyle = A.lin(ctx, 18, 240, 74, 300, '#e8f8ff', '#7db8dc'); A.rr(ctx, 16, 240, 60, 60, 8); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(46, 240); ctx.lineTo(46, 300); ctx.moveTo(16, 270); ctx.lineTo(76, 270); ctx.stroke();
      }
      function drawBack(ctx) {
        const k = ctx.getTransform().a, key = Math.round(k * 100) + '/' + A.q;
        if (key !== backKey) { backKey = key; back.width = Math.round(1000 * k); back.height = Math.round(600 * k); const b = back.getContext('2d'); b.scale(k, k); paintBack(b); }
        ctx.drawImage(back, 0, 0, 1000, 600);
      }
      const meter = A.meter();
      const scene = api.scene({
        label: 'Un huerto visto de lado con filas de casillas. Los insectos entran por la derecha. Elige una planta o defensa y toca una casilla para ponerla',
        down(x, y) { if (cardOpen()) return; const row = ROWY.findIndex(r => Math.abs(y - r) < (L === 2 ? 70 : 80)), col = Math.floor((x - X0) / CW); if (row >= 0 && col >= 0 && col < COLS) tapCell(row, col); },
        draw(ctx, t, rawDt) {
          const g = st.g, speed = Number(window.WE_SPEED) || 1;   // WE_SPEED solo lo usan las pruebas automáticas
          if (!cardOpen() && !st.paused && g.state === 'play') { for (let k = 0; k < speed; k++) step(g, Math.min(rawDt, .05)); events(); if (g.state !== 'play') finish(); else if ((st.pub = (st.pub || 0) + rawDt) > .1) { st.pub = 0; sync(); } }
          meter(rawDt); drawBack(ctx);
          if (g.state === 'play' && st.sel !== 'quitar') ROWY.forEach((y, r) => { for (let c = 0; c < COLS; c++) if (!at(g, r, c)) { ctx.setLineDash([8, 9]); line(ctx, 3, 'rgba(255,255,255,.55)'); A.rr(ctx, X0 + c * CW + 12, y - (L === 2 ? 54 : 62), CW - 24, L === 2 ? 106 : 122, 10); ctx.stroke(); ctx.setLineDash([]); } });
          for (const p of g.plants) drawPlant(ctx, p, cx(p.col), ROWY[p.row], t + p.col);
          for (const b of g.bugs) { const bob = b.eating ? Math.sin(t * 22) * 3 : Math.abs(Math.sin(t * 6 + b.x * .05)) * (b.type === 'salta' ? -12 : -3); bug(ctx, b.type, b.x + (b.eating ? 26 : 0), ROWY[b.row] + 12 + bob, t + b.x * .01, b.eating); }
          if (g.L.bees) for (const p of g.plants) if (FRUIT.includes(p.kind) && p.age >= KINDS[p.kind].grow) { if (pollinated(g, p)) bee(ctx, cx(p.col) + Math.cos(t * 2 + p.col) * 40, ROWY[p.row] - 40 + Math.sin(t * 3 + p.col) * 14, t); else txt(ctx, '🐝?', cx(p.col) + 30, ROWY[p.row] - 46, 30); }
          if (isNight(g)) { ctx.fillStyle = 'rgba(18,24,70,.45)'; ctx.fillRect(0, 0, 1000, 600); A.blob(ctx, 900, 58, 30, 30, '#f4f1c9', 0); ctx.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { ctx.globalAlpha = .5 + .5 * Math.abs(Math.sin(t + i)); ctx.fillRect((i * 173) % 1000, (i * 61) % 120, 3, 3); } ctx.globalAlpha = 1; }
          if (isRain(g)) { ctx.fillStyle = 'rgba(70,100,150,.18)'; ctx.fillRect(0, 0, 1000, 600); line(ctx, 3, 'rgba(225,240,255,.85)'); ctx.beginPath(); for (let i = 0; i < (A.q > 1 ? 110 : 45); i++) { const x = (i * 137 + t * 90) % 1040 - 20, y = (i * 89 + t * 620) % 620 - 20; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 16); } ctx.stroke(); }
          for (const f of st.flash) { f.t -= rawDt; f.y -= 40 * rawDt; txt(ctx, f.s, f.x, f.y, 34); } st.flash = st.flash.filter(f => f.t > 0);
          if (st.birdT > 0) { st.birdT -= rawDt; const u = 1 - st.birdT / 1.6, x = st.birdOk ? 1000 - Math.sin(u * Math.PI) * 300 : 1000 - u * 1050; bird(ctx, x, 130 + Math.sin(u * Math.PI) * 50, t, st.birdOk && u > .5); }
          /* arriba: semillas y lo que pide el huerto */
          ctx.fillStyle = 'rgba(255,255,255,.95)'; line(ctx, 4); A.rr(ctx, 150, 12, 200, 82, 20); ctx.fill(); ctx.stroke(); txt(ctx, '🌰 ' + g.seeds, 250, 54, 44);
          const goal = C.goal, w = 130 + goal.length * 84; A.rr(ctx, 400, 12, w, 82, 20); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill(); ctx.stroke(); txt(ctx, 'Meta:', 455, 54, 30);
          goal.forEach((kind, i) => { const x = 530 + i * 84, p = g.plants.filter(q => q.kind === kind).sort((a, b) => b.age - a.age)[0], ok = p && p.age >= KINDS[kind].grow; line(ctx, 3); if (kind === 'girasol') CROP.girasol(ctx, x, 46, 1); else CROP[kind](ctx, x, 46, 1); txt(ctx, ok ? '✅' : p ? '⏳' : '⬜', x + 8, 80, 20); });
          if (!g.started && g.state === 'play') { ctx.fillStyle = 'rgba(22,38,74,.85)'; A.rr(ctx, 300, 530, 500, 56, 18); ctx.fill(); txt(ctx, 'Los bichos esperan tu primera planta', 550, 559, 26, '#fff'); }
          if (st.paused) { ctx.fillStyle = 'rgba(16,20,50,.3)'; ctx.fillRect(-600, 112, 2200, 800); txt(ctx, '⏸️ Pausa: piensa y siembra', 550, 140, 32, '#fff'); }
          if (g.state !== 'play') { ctx.fillStyle = 'rgba(22,38,74,.92)'; A.rr(ctx, 260, 250, 480, 120, 28); ctx.fill(); txt(ctx, g.state === 'won' ? '¡Huerto a salvo!' : 'Llegaron los bichos', 500, 312, 44, '#ffd60a'); }
        }
      });
      load(path.at ? 0 : st.round);
      return { destroy() { scene.destroy(); } };
    }
  });
})();
