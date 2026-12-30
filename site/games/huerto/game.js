/* El huerto — ¿Qué necesita una planta para crecer?
   Los días pasan con un botón (nada de tiempo real). Antes de pasar el día se riega, o se mueve la maceta entre el sol y la sombra; «Deshacer» devuelve el día.
   Modelo: la tierra guarda agua (0 a 6). El sol la seca más que la sombra; la lluvia agrega. Cada planta tiene cuánta agua y qué luz le sienta.
   Día bueno: crece una etapa (de semilla a cosecha son 5). Día malo: se nota en las hojas; tres males seguidos sin recuperarse y se pierde, con una sola pista.
   Camino de etapas: el huerto · abono (ni falta ni sobra) · estaciones (en verano la tierra se seca más, en invierno menos) ·
   polinización (el tomate da fruto cuando las flores traen abejas, y las abejas salen con sol).
   Niveles: Explorador (solo el agua) · Inventor (agua y sol o sombra) · Científico (además el clima de hoy: sol, nubes o lluvia). Ver docs/scientific-sources.md */
(() => {
  /*SIM*/
  const GOAL = 5, DIE = 3, MAXW = 6;
  /* lo, hi: agua que le sienta · sun: quiere sol · dry: días con la tierra seca que aguanta antes de sufrir */
  const PLANTS = {
    girasol: { name: 'Girasol', lo: 2, hi: 3, sun: true, dry: 0 },
    tomate: { name: 'Tomate', lo: 3, hi: 4, sun: true, dry: 0 },
    cactus: { name: 'Cactus', lo: 0, hi: 2, sun: true, dry: 3 },
    lechuga: { name: 'Lechuga', lo: 2, hi: 4, sun: false, dry: 0 },
    helecho: { name: 'Helecho', lo: 3, hi: 5, sun: false, dry: 0 }
  };
  const newPot = (kind, sun) => ({ kind, sun, water: 1, grow: 0, stress: 0, dryDays: 0, why: null, dead: false });
  /* pasa un día con el clima w: 'sol' | 'nube' | 'lluvia' */
  function day(p, w, x = {}) {
    const k = PLANTS[p.kind];
    if (p.dead || p.grow >= GOAL) return p;
    let water = Math.min(MAXW, p.water + (w === 'lluvia' ? 2 : 0));
    let dryDays = water === 0 ? p.dryDays + 1 : 0, why = null;
    if (water < k.lo || (water === 0 && k.dry && dryDays > k.dry)) why = 'seca';
    else if (water > k.hi) why = 'ahogada';
    else if (k.sun && !p.sun) why = 'sinluz';
    else if (!k.sun && p.sun && w === 'sol') why = 'quemada';
    let food = p.food || 0, polli = !!p.polli;
    if (x.feed) { if (food > 2) why = why || 'pasada'; else if (!food) why = why || 'hambre'; if (!why || why === 'pasada') food = Math.max(0, food - 1); }
    /* con flores, en un día de sol llegan abejas y la flor del tomate queda polinizada */
    if (x.bees && p.kind === 'tomate' && !polli && p.grow >= 3) { if (x.flowers && w === 'sol') polli = true; else if (!why) why = 'sinabeja'; }
    const dry = x.season === 'verano' ? (p.sun ? 3 : 2) : x.season === 'invierno' ? (w === 'sol' && p.sun ? 1 : 0) : (w === 'sol' && p.sun ? 2 : 1);
    if (why === 'sinabeja') return { ...p, water: Math.max(0, water - dry), dryDays, why, food };   // espera: no crece, pero no enferma
    const stress = why ? p.stress + 1 : Math.max(0, p.stress - 1);
    water = Math.max(0, water - dry);
    return { ...p, food, polli, water, dryDays, stress, why, grow: why ? p.grow : p.grow + 1, dead: stress >= DIE };
  }
  /* L0: solo agua · L1: además sol o sombra · L2: además clima */
  const ROUNDS = [
    [{ pots: [['girasol', true]] }, { pots: [['tomate', true]] }, { pots: [['cactus', true]] }],
    [{ pots: [['lechuga', true]] }, { pots: [['cactus', false], ['lechuga', true]] }, { pots: [['girasol', false], ['helecho', true]] }],
    [{ pots: [['girasol', true], ['cactus', true]], sky: ['sol', 'lluvia', 'sol', 'nube', 'sol', 'lluvia'] },
      { pots: [['tomate', true], ['lechuga', false]], sky: ['nube', 'sol', 'lluvia', 'lluvia', 'sol', 'nube'] },
      { pots: [['cactus', true], ['helecho', false], ['tomate', true]], sky: ['lluvia', 'sol', 'sol', 'nube', 'lluvia', 'sol'] }]
  ];
  /* etapas: las mismas macetas con una regla más */
  const STAGED = [null,
    [{ feed: 1, pots: [['girasol', true]] }, { feed: 1, pots: [['tomate', true], ['lechuga', false]] }],
    [{ season: 'verano', pots: [['tomate', true]] }, { season: 'invierno', pots: [['lechuga', false]], sky: ['nube', 'lluvia', 'nube', 'sol', 'nube', 'lluvia'] }],
    [{ bees: 1, pots: [['tomate', true]], sky: ['sol', 'sol', 'sol', 'nube', 'sol', 'lluvia'] }, { bees: 1, pots: [['tomate', true], ['girasol', true]], sky: ['nube', 'sol', 'sol', 'lluvia', 'sol', 'sol'] }]];
  /*MIS*/
  WE.register('huerto', {
    mount(api) {
      const A = api.art, INK = '#16264a', L = api.level;
      const STAGES = [['🌱', 'El huerto'], ['🪱', 'Abono'], ['🍂', 'Estaciones'], ['🐝', 'Abejas']];
      let path = null, SET = ROUNDS[L];
      const at = () => path ? path.at : 0;
      const st = { idx: 0, day: 0, pots: [], tool: 'water', phase: 'edit', t: 0, flowers: false, undo: null, drops: [], show: [], warned: {} };
      const R = () => SET[st.idx], rules = () => ({ ...R(), flowers: st.flowers }), sky = () => R().sky ? R().sky[st.day % R().sky.length] : 'sol';
      const publish = () => { api.stage.dataset.g = JSON.stringify({ stage: at(), flowers: st.flowers, i: st.idx, day: st.day, phase: st.phase, tool: st.tool, sky: sky(), pots: st.pots.map(p => ({ kind: p.kind, sun: p.sun, water: p.water, dryDays: p.dryDays, food: p.food || 0, polli: !!p.polli, grow: p.grow, stress: p.stress, why: p.why, dead: p.dead })) }); };   // para las pruebas automáticas
      /* dónde va cada maceta: a la izquierda la sombra, a la derecha el sol */
      const px = i => { const p = st.pots[i], n = st.pots.length; return (p.sun ? 715 : 235) + (i - (n - 1) / 2) * 165; };

      const TIPS = {
        seca: 'Se secó. Mira la tierra: clara y partida es que pide agua.',
        ahogada: 'Se ahogó. Con charco encima, a las raíces les falta aire: riega menos.',
        sinluz: 'Le faltó luz. Esta planta quiere estar al sol.',
        quemada: 'El sol fuerte la quemó. Esta planta prefiere la sombra.',
        hambre: 'A la tierra le faltó alimento. Ponle abono cuando no le queden puntos.',
        pasada: 'Demasiado abono también hace daño. Espera a que la tierra lo use.'
      };
      const HELLO = {
        girasol: 'Sembraste un girasol. Riégalo, pasa el día y mira la tierra y las hojas.',
        tomate: 'Ahora un tomate. Toma más agua que el girasol. Fíjate en sus hojas.',
        cactus: 'Un cactus viene del desierto. ¿Cuánta agua querrá?',
        lechuga: 'Una lechuga. No le gusta el calor fuerte. ¿La dejas al sol o a la sombra?'
      };
      function buttons() {
        const e = st.phase === 'edit';
        tWater.hidden = tMove.hidden = !e || L === 0; pass.hidden = undo.hidden = !e; undo.disabled = !st.undo;
        tFeed.hidden = !e || !R().feed; tFlow.hidden = !e || !R().bees; if (R().feed) tWater.hidden = !e;
        tWater.setAttribute('aria-pressed', String(st.tool === 'water')); tFeed.setAttribute('aria-pressed', String(st.tool === 'feed')); tFlow.setAttribute('aria-pressed', String(st.flowers)); tMove.setAttribute('aria-pressed', String(st.tool === 'move'));
        onward.hidden = !(st.phase === 'won' && st.idx === SET.length - 1 && path.more);
        retry.hidden = st.phase !== 'lost'; next.hidden = !(st.phase === 'won' && st.idx < SET.length - 1); done.hidden = !(st.phase === 'won' && st.idx === SET.length - 1);
        publish();
      }
      function load(i) {
        st.idx = i; st.day = 0; st.pots = R().pots.map(([k, sun]) => newPot(k, sun)); st.tool = 'water'; st.flowers = false; st.phase = 'edit'; st.undo = null; st.drops = []; st.warned = {}; st.show = st.pots.map(() => ({ x: 0, grow: 0, set: false }));
        buttons();
        if (at()) return api.say(R().feed ? 'La tierra también se alimenta. Pon abono cuando no le queden puntos, y no de más.' : R().season === 'verano' ? 'Es verano. El sol seca mucho la tierra.' : R().season === 'invierno' ? 'Es invierno. La tierra tarda en secarse.' : 'El tomate hace flores. Para que den fruto, siembra flores que traigan abejas. Salen con sol.');
        api.intro(L === 2 ? 'Mira el cielo antes de regar. Si va a llover, el agua llega sola.' : st.pots.length > 1 ? 'Cada planta es distinta. Elige dónde va cada una y cuánta agua.' : HELLO[st.pots[0].kind]);
      }
      /* guarda el día antes de tocar algo, para poder deshacer */
      const keepDay = () => { if (!st.undo) st.undo = st.pots.map(p => ({ ...p })); };
      function tapPot(i) {
        if (st.phase !== 'edit') return;
        const p = st.pots[i];
        if (st.tool === 'feed') { keepDay(); p.food = Math.min(4, (p.food || 0) + 2); api.sfx('pop'); api.say(p.food > 2 ? 'Eso es mucho abono.' : 'Abono en la tierra.', true); }
        else if (st.tool === 'move' && L > 0) { keepDay(); p.sun = !p.sun; api.sfx('pop'); }
        else { if (p.water >= MAXW) { api.sfx('oops'); api.say('Ya no le cabe más agua.'); return; } keepDay(); p.water++; api.sfx('drop'); for (let k = 0; k < 8; k++) st.drops.push({ i, x: (Math.random() - .5) * 60, y: -Math.random() * 60, t: .5 }); }
        buttons();
      }
      function passDay() {
        if (st.phase !== 'edit') return;
        st.phase = 'night'; st.t = 0; st.undo = null; api.sfx('whoosh'); buttons();
      }
      function morning() {
        const w = sky(), before = st.pots;
        st.pots = before.map(p => day(p, w, rules())); st.day++; st.phase = 'edit';
        const dead = st.pots.find(p => p.dead), sick = st.pots.find(p => p.why);
        if (st.pots.some((p, i) => before[i].stress > 0 && !p.why)) api.discover('recuperar', '💚', 'Se puede recuperar', 'La planta estaba mal, cambiaste algo a tiempo y volvió a crecer.');
        if (dead) { st.phase = 'lost'; st.cause = dead.why; api.sfx('oops'); buttons(); api.say(TIPS[dead.why]); if (dead.why === 'ahogada') api.discover('raices', '🫧', 'Las raíces respiran', 'Demasiada agua llena los huecos de la tierra y a las raíces les falta aire.'); return; }
        if (st.pots.every(p => p.grow >= GOAL)) return harvest();
        if (sick && sick.why === 'sinabeja') { api.sfx('tap'); api.say('La flor espera a las abejas. ¿Hay flores que las llamen? ¿Salió el sol?'); }
        else if (sick) { api.sfx('tap'); const key = sick.kind + sick.why; api.say(st.warned[key] ? 'Sigue igual. Prueba cambiar una sola cosa.' : 'Mira las hojas y la tierra. ¿Qué le estará pasando?'); st.warned[key] = true; }
        else { api.sfx('good'); api.say('¡Creció! Sigue cuidándola.', true); }
        buttons();
      }
      function harvest() {
        st.phase = 'won'; if (!at()) api.best(st.idx + 1); api.sfx('star');
        if (st.idx === SET.length - 1 && (at() || !path.isDone(0))) path.done();
        buttons(); api.say('¡Cosecha! Lo lograste mirando lo que cada planta pedía.');
        if (at()) return api.after(1400, () => {
          if (at() === 1) api.discover('abono', '🪱', 'La tierra alimenta', 'Las plantas sacan alimento de la tierra. El abono lo repone, pero demasiado también hace daño.');
          if (at() === 2) api.discover('estaciones', '🍂', 'Cada estación', 'Con calor la tierra se seca rápido y con frío despacio. El riego cambia con la estación.');
          if (at() === 3) api.discover('polen', '🐝', 'Abejas y frutos', 'Muchas plantas dan fruto cuando el polen pasa de flor en flor. Las abejas ayudan a llevarlo.');
        });
        const kinds = st.pots.map(p => p.kind);
        api.after(1400, () => {
          const d = () => { if (R().sky) api.discover('lluvia', '🌧️', 'La lluvia también riega', 'Si va a llover, hay que regar menos o nada. El agua del cielo cuenta.'); };
          const c = () => kinds.some(k => !PLANTS[k].sun) ? api.discover('sombra', '⛱️', 'No todas quieren sol', 'Algunas plantas, como la lechuga y el helecho, crecen mejor con menos sol fuerte.', d) : d();
          const b = () => kinds.includes('cactus') ? api.discover('cactus', '🌵', 'Guarda su agua', 'El cactus guarda agua por dentro. Necesita poca y aguanta varios días.', c) : c();
          api.discover('crecer', '🌱', 'De semilla a cosecha', 'Una planta crece poco a poco cuando tiene el agua y la luz que le sientan.', b);
        });
      }

      const tWater = api.button('🚿', 'Regar', () => { st.tool = 'water'; api.sfx('tap'); buttons(); });
      const tMove = api.button('↔️', 'Sol o sombra', () => { st.tool = 'move'; api.sfx('tap'); buttons(); api.say('Toca una maceta para pasarla al sol o a la sombra.', true); });
      const tFeed = api.button('🪱', 'Abono', () => { st.tool = 'feed'; api.sfx('tap'); buttons(); api.say('Toca una maceta para ponerle abono.', true); });
      const tFlow = api.button('🌼', 'Flores', () => { keepDay(); st.flowers = !st.flowers; api.sfx('pop'); buttons(); api.say(st.flowers ? 'Sembraste flores junto a las macetas.' : 'Quitaste las flores.', true); });
      const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
      const undo = api.button('↩️', 'Deshacer', () => { if (st.phase !== 'edit' || !st.undo) return; st.pots = st.undo; st.undo = null; api.sfx('tap'); buttons(); });
      const pass = api.button('🌙', 'Pasar el día', passDay, 'go');
      const retry = api.button('🌱', 'Sembrar otra vez', () => { api.sfx('tap'); load(st.idx); }, 'go');
      const next = api.button('➡️', 'Otra semilla', () => { api.sfx('tap'); load(st.idx + 1); }, 'go');
      const done = api.button('🏠', 'Terminar', () => api.home());
      path = api.path(STAGES, () => { SET = STAGED[at()] || ROUNDS[L]; st.warned = {}; load(at() ? 0 : Math.min(api.mark(), SET.length - 1)); });
      api.controls.append(path.button, tWater, tFeed, tFlow, tMove, undo, pass, retry, next, onward, done);

      /* ——— dibujo ——— */
      const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
      const txt = (ctx, t, x, y, s, col) => { ctx.font = '800 ' + s + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y); };
      const GY = 480, SOIL = ['#d9b98a', '#c09a6a', '#96704a', '#74502f', '#5b3b20', '#4a2f18', '#4a2f18'];
      const leaf = (ctx, x, y, len, ang, col) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = col; line(ctx, 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * .5, -len * .42, len, 0); ctx.quadraticCurveTo(len * .5, len * .42, 0, 0); ctx.fill(); ctx.stroke(); ctx.restore(); };
      /* la planta: g = etapa (0 semilla … 5 cosecha); why = qué le pasa hoy */
      function plant(ctx, p, g, t) {
        const why = p.dead ? p.why : p.why, sad = p.stress / DIE, droop = why === 'seca' || why === 'ahogada' ? .35 + sad * .9 : p.dead ? 1.2 : 0;
        const green = why === 'ahogada' ? '#d8cf3a' : why === 'sinluz' ? '#cfe6a8' : why === 'seca' ? '#a9b86a' : why === 'quemada' ? '#b8a23a' : '#3faa4e', col = p.dead ? '#9b7a4a' : green;
        const sway = p.dead ? 0 : Math.sin(t * 1.6) * 2, lean = why === 'sinluz' ? 26 : 0;
        if (g < .5) { ctx.fillStyle = '#c9a05b'; line(ctx, 3); ctx.beginPath(); ctx.ellipse(0, -4, 9, 6, -.5, 0, 7); ctx.fill(); ctx.stroke(); return; }
        const h = Math.min(g, 5) / 5;
        if (p.kind === 'cactus') {
          const hh = 40 + h * 120, fat = why === 'ahogada' ? 1.25 : why === 'seca' ? .7 : 1;
          ctx.save(); ctx.rotate(p.dead ? .5 : 0); ctx.fillStyle = col; line(ctx, 4); A.rr(ctx, -22 * fat, -hh, 44 * fat, hh, 22); ctx.fill(); ctx.stroke();
          if (g >= 2) for (const [s, y] of [[-1, .55], [1, .72]]) { A.rr(ctx, s > 0 ? 20 * fat : -46 * fat, -hh * y - 26, 26 * fat, 40, 13); ctx.fill(); ctx.stroke(); }
          line(ctx, 2); for (let k = 0; k < 7; k++) { const y = -hh + 14 + k * (hh - 24) / 7; ctx.beginPath(); ctx.moveTo((k % 2 ? 10 : -10), y); ctx.lineTo((k % 2 ? 17 : -17), y - 6); ctx.stroke(); }
          if (g >= 5) txt(ctx, '🌸', 0, -hh - 14, 38); ctx.restore(); return;
        }
        if (p.kind === 'lechuga') {
          const r = 16 + h * 58; for (let k = 0; k < 9; k++) { const a = -Math.PI + k * Math.PI / 8 + (k % 2 ? .08 : -.08), d = droop * (Math.abs(a + Math.PI / 2) / 1.5) * .9 * (a < -Math.PI / 2 ? -1 : 1); leaf(ctx, 0, -4, r * (k % 2 ? .8 : 1), a + d, k % 2 && !why && !p.dead ? '#7fcf5a' : col); }
          if (why === 'quemada') for (let k = 0; k < 4; k++) { ctx.fillStyle = '#7a4a20'; ctx.beginPath(); ctx.arc(-r * .6 + k * r * .4, -r * .45 - (k % 2) * 12, 5, 0, 7); ctx.fill(); }
          return;
        }
        if (p.kind === 'helecho') {
          const n = 3 + Math.round(h * 4); for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k - (n - 1) / 2) * .42, len = 40 + h * 110, d = droop * (a < -Math.PI / 2 ? -1 : 1), ex = Math.cos(a + d) * len + sway, ey = Math.sin(a + d) * len; line(ctx, 5, col); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(ex * .3, ey * .9, ex, ey); ctx.stroke(); for (let j = 2; j <= 6; j++) { const u = j / 7, x = 2 * (1 - u) * u * ex * .3 + u * u * ex, y = 2 * (1 - u) * u * ey * .9 + u * u * ey; for (const s of [-1, 1]) leaf(ctx, x, y, 18 * (1 - u * .5), a + d + s * 1.1, col); } }
          return;
        }
        /* girasol y tomate: tallo con hojas; al final flor o frutos */
        const hh = 30 + h * 170, tx = lean + sway + (p.dead ? 70 : droop * 30), ty = -hh * (p.dead ? .5 : 1 - droop * .12);
        line(ctx, 8, p.dead ? '#8a6a3a' : why === 'sinluz' ? '#a9cf8a' : '#2e8b57'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0, ty * .7, tx, ty); ctx.stroke();
        for (let k = 1; k <= Math.min(4, Math.ceil(g)); k++) { const u = k / 5, x = tx * u * u, y = ty * (1.4 * u - .4 * u * u), s = k % 2 ? -1 : 1, a = (s < 0 ? Math.PI : 0) - s * (.5 - droop); leaf(ctx, x, y, 26 + h * 22, a, col); }
        if (p.kind === 'girasol' && g >= 3) { const r = g >= 5 ? 34 : g >= 4 ? 22 : 12; for (let k = 0; k < 12; k++) leaf(ctx, tx, ty, r * 1.35, k * Math.PI / 6 + Math.sin(t) * .03, p.dead ? '#b59a62' : g >= 4 ? '#ffd60a' : '#9ccc45'); ctx.fillStyle = '#6b4a2e'; line(ctx, 3); ctx.beginPath(); ctx.arc(tx, ty, r * .65, 0, 7); ctx.fill(); ctx.stroke(); }
        if (p.kind === 'tomate' && g >= 3) for (let k = 0; k < (g >= 5 ? 4 : 2); k++) { const u = .45 + k * .14, s = k % 2 ? 1 : -1; ctx.fillStyle = p.dead ? '#8a6a3a' : g >= 4 ? '#e63946' : '#8cc63f'; line(ctx, 3); ctx.beginPath(); ctx.arc(tx * u * u + s * 20, ty * (1.4 * u - .4 * u * u) + 8, g >= 5 ? 15 : 10, 0, 7); ctx.fill(); ctx.stroke(); }
      }
      function pot(ctx, p, x, g, t) {
        ctx.save(); ctx.translate(x, GY); ctx.scale(1.25, 1.25);
        ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(0, 62, 66, 12, 0, 0, 7); ctx.fill();
        line(ctx, 4); ctx.fillStyle = '#d9713f'; ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(58, 0); ctx.lineTo(44, 62); ctx.lineTo(-44, 62); ctx.closePath(); ctx.fill(); ctx.stroke(); A.rr(ctx, -64, -12, 128, 18, 7); ctx.fill(); ctx.stroke();
        /* la tierra: su color y lo que tiene encima dicen cuánta agua hay */
        ctx.fillStyle = SOIL[p.water]; A.rr(ctx, -56, -18, 112, 14, 6); ctx.fill(); ctx.stroke();
        if (p.water === 0) { line(ctx, 2, '#7a5a36'); for (const cx of [-34, -4, 28]) { ctx.beginPath(); ctx.moveTo(cx, -17); ctx.lineTo(cx + 6, -10); ctx.lineTo(cx + 2, -5); ctx.stroke(); } }
        if (p.water >= 5) { ctx.fillStyle = 'rgba(93,170,230,.85)'; ctx.beginPath(); ctx.ellipse(0, -18, 46, 6, 0, 0, 7); ctx.fill(); }
        ctx.translate(0, -16); plant(ctx, p, p.why || p.stress ? Math.max(1.2, g) : g, t); ctx.restore();   // una semilla con problemas asoma y lo muestra
        /* cuánta agua tiene, en gotas, y cuánto ha crecido */
        for (let k = 0; k < MAXW; k++) { ctx.globalAlpha = k < p.water ? 1 : .22; txt(ctx, '💧', x - 55 + k * 22, GY + 100, 20); } ctx.globalAlpha = 1;
        txt(ctx, PLANTS[p.kind].name, x, GY + 46, 25, '#fff');
        for (let k = 0; k < GOAL; k++) { ctx.fillStyle = k < p.grow ? '#2fbf71' : '#fff'; line(ctx, 3); ctx.beginPath(); ctx.arc(x - 40 + k * 20, GY - 292, 8, 0, 7); ctx.fill(); ctx.stroke(); }
      }
      const scene = api.scene({
        label: 'Un huerto con sombra a la izquierda y sol a la derecha, y macetas con plantas. Toca una maceta para regarla, o para pasarla al sol o a la sombra; luego pasa el día',
        down(x, y) { if (y < 200 || y > 595) return; const i = st.pots.findIndex((p, k) => Math.abs(x - px(k)) < 82); if (i >= 0) tapPot(i); },
        draw(ctx, t, rawDt) {
          const dt = Math.min(rawDt, .05);
          if (st.phase === 'night') { st.t += dt; if (st.t >= 1.5) morning(); }
          const w = sky(), n = st.phase === 'night' ? Math.sin(Math.min(1, st.t / 1.5) * Math.PI) : 0;
          ctx.fillStyle = w === 'sol' ? '#bfe8ff' : w === 'nube' ? '#c8d5e0' : '#a9b8cc'; ctx.fillRect(-600, -300, 2200, 1200);
          /* el cielo de hoy */
          if (w !== 'lluvia') txt(ctx, w === 'sol' ? '☀️' : '⛅', 870, 80, 84); else { txt(ctx, '🌧️', 870, 80, 84); line(ctx, 3, 'rgba(70,120,200,.55)'); for (let i = 0; i < 46; i++) { const x = (i * 83) % 1000, y = 90 + (i * 57 + t * 420) % 380; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); ctx.stroke(); } }
          ctx.fillStyle = '#8fcf6e'; ctx.fillRect(-600, GY + 56, 2200, 500);
          /* la sombra: un toldo sobre la mitad izquierda */
          ctx.fillStyle = 'rgba(22,38,74,.2)'; ctx.fillRect(-600, 150, 1070, 900);
          line(ctx, 10, '#8a5a32'); ctx.beginPath(); ctx.moveTo(30, 150); ctx.lineTo(30, GY + 50); ctx.moveTo(455, 150); ctx.lineTo(455, GY + 50); ctx.stroke();
          for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#ff8a5c' : '#fff'; line(ctx, 3); ctx.beginPath(); ctx.moveTo(16 + i * 50, 112); ctx.lineTo(66 + i * 50, 112); ctx.lineTo(66 + i * 50, 150); ctx.arc(41 + i * 50, 150, 25, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          txt(ctx, 'Sombra', 235, 90, 30); txt(ctx, 'Sol', 715, 90, 30); txt(ctx, 'Día ' + (st.day + 1), 500, 50, 34);
          if (R().season) txt(ctx, R().season === 'verano' ? 'Verano' : 'Invierno', 500, 92, 30);
          if (st.flowers) { for (const x of [495, 550, 605, 850, 905, 960]) txt(ctx, '🌼', x, GY + 68, 38); if (w === 'sol') txt(ctx, '🐝', 715 + Math.sin(t * 1.7) * 200, 250 + Math.sin(t * 3.1) * 40, 44); }
          st.pots.forEach((p, i) => {
            const s = st.show[i]; if (!s.set) { s.x = px(i); s.grow = p.grow; s.set = true; }
            s.x += (px(i) - s.x) * Math.min(1, dt * 9); s.grow += (p.grow - s.grow) * Math.min(1, dt * 4);
            pot(ctx, p, s.x, s.grow, t + i);
            if (R().feed) for (let k = 0; k < 4; k++) { ctx.fillStyle = k < (p.food || 0) ? '#8a5a32' : '#fff'; line(ctx, 3); ctx.beginPath(); ctx.arc(s.x - 36 + k * 24, GY - 262, 9, 0, 7); ctx.fill(); ctx.stroke(); } if (R().feed) txt(ctx, '🪱', s.x - 66, GY - 262, 24);
            if (p.polli && s.grow < 4.5) txt(ctx, '✔️', s.x - 60, GY - 230, 30);
            if (st.phase === 'won') txt(ctx, '✨', s.x + 50, GY - 230 - Math.abs(Math.sin(t * 4 + i)) * 18, 40);
          });
          for (const d of st.drops) { d.t -= dt; d.y += 260 * dt; txt(ctx, '💧', st.show[d.i].x + d.x, GY - 120 + d.y, 22); }
          st.drops = st.drops.filter(d => d.t > 0);
          if (n > .01) { ctx.fillStyle = 'rgba(16,20,50,' + n * .8 + ')'; ctx.fillRect(-600, -300, 2200, 1200); txt(ctx, '🌙', 250 + st.t * 320, 150 - n * 60, 70); for (let i = 0; i < 20; i++) txt(ctx, '·', (i * 137) % 1000, 40 + (i * 61) % 220, 40, 'rgba(255,255,255,' + n + ')'); }
        }
      });
      SET = STAGED[at()] || ROUNDS[L]; load(at() ? 0 : Math.min(api.mark(), SET.length - 1));
      return { destroy() { scene.destroy(); } };
    }
  });
})();
