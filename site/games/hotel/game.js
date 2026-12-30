/* El hotel de las criaturas que no duermen (en vivo desde 2026-12-18; arte final pendiente).
   Seis huecos fijos en fila; tocar una cosa y luego un hueco (sin arrastrar). Tres pisos (niveles) de tres noches.
   Modelo de luz (lo que se ve es lo que decide): cada lámpara ilumina un círculo alrededor de su bombilla (la lamparita, uno chico); un biombo es más alto
   que la bombilla y deja en sombra todo lo que queda detrás; la luna cae desde arriba y los biombos no la tapan.
   Calor: solo se siente en el hueco de al lado de la lámpara grande (la zona naranja). La luz llega mucho más lejos que el calor.
   Huéspedes: dragón (luz), murciélago (oscuro), los dos quieren estar juntos (una cosa en medio como máximo); lagartija (luz, lejos del dragón);
   tortuga (calor); pingüino (luz pero sin calor). Cada noche tiene varios arreglos (tests/hotel.mjs lo comprueba).
   Camino de etapas: el hotel · el espejo (la lámpara está atornillada: un espejo que recibe su luz la manda un poco más lejos, por los dos lados;
   es una simplificación del rebote) · el camaleón (quiere luz; cuando todos duermen, a medianoche se vuelve azul y quiere oscuridad).
   Cuando todos están cómodos se duermen y el juego NO termina. La habitación se guarda siempre. Sin medidores, monedas ni horarios. */
/*SIM*/
const HOTEL = (() => {
  const N = 6, BULB = 250, PILLOW = 430, RAD = 525, RAD2 = 250, GAP = 2, FAR = 3, hx = i => 125 + i * 150;
  const PETS = ['dragon', 'bat', 'liz', 'turtle', 'penguin', 'cham'];
  const NIGHTS = [
    { start: { dragon: 0, lamp: 1, bat: 2, screen: 4 } },
    { moon: [4, 5], start: { lamp: 0, screen: 2, dragon: 4, bat: 5 } },
    { start: { lamp: 0, dragon: 1, liz: 2, bat: 3, screen: 5 } },
    { start: { dragon: 0, lamp: 1, bat: 2, liz: 3, screen: 4, lamp2: 5 } },
    { start: { turtle: 0, screen: 1, lamp: 3, bat: 4, dragon: 5 } },
    { start: { dragon: 0, penguin: 1, lamp: 2, bat: 3, screen: 4 } },
    { moon: [0], start: { bat: 0, lamp: 1, dragon: 2, screen: 3, liz: 4, screen2: 5 } },
    { moon: [0, 1], start: { penguin: 0, bat: 1, screen: 2, lamp: 4, turtle: 5 } },
    { moon: [5], start: { bat: 0, turtle: 1, penguin: 2, lamp: 3, dragon: 4, screen: 5 } },
    /* etapa del espejo: 9, 10 y 11 */
    { fixed: ['lamp'], start: { lamp: 0, liz: 1, dragon: 2, mirror: 5 } },
    { fixed: ['lamp'], start: { lamp: 0, penguin: 1, liz: 2, screen: 3, mirror: 4, dragon: 5 } },
    { fixed: ['lamp'], start: { lamp: 0, dragon: 1, bat: 2, liz: 3, mirror: 4, penguin: 5 } },
    /* etapa del camaleón: 12, 13 y 14 */
    { start: { cham: 0, screen: 1, lamp: 2, bat: 4 } },
    { start: { lamp: 0, screen: 1, cham: 2, dragon: 5 } },
    { start: { cham: 0, lamp: 1, bat: 2, screen: 4, dragon: 5 } }
  ];
  const screensOf = pos => ['screen', 'screen2'].filter(k => k in pos).map(k => pos[k]);
  const reach = (pos, l, r, i) => Math.hypot(hx(i) - hx(l), PILLOW - BULB) < r && !screensOf(pos).some(s => (s - l) * (i - s) > 0);
  const bounce = pos => 'mirror' in pos && reach(pos, pos.lamp, RAD, pos.mirror);
  const lit = (night, pos, i) => (night.moon || []).includes(i) || reach(pos, pos.lamp, RAD, i) || ('lamp2' in pos && reach(pos, pos.lamp2, RAD2, i)) || (bounce(pos) && i !== pos.mirror && reach(pos, pos.mirror, RAD2, i));
  function look(night, pos, flip) {   // flip: el camaleón ya cambió y quiere oscuridad
    const pets = PETS.filter(k => k in pos), both = 'dragon' in pos && 'bat' in pos, v = { lit: {}, ok: {}, warm: {}, near: !both || Math.abs(pos.dragon - pos.bat) <= GAP, quiet: true };
    if ('liz' in pos) v.quiet = Math.abs(pos.liz - pos.dragon) >= FAR;
    pets.forEach(k => {
      v.lit[k] = lit(night, pos, pos[k]); v.warm[k] = Math.abs(pos[k] - pos.lamp) === 1;
      v.ok[k] = k === 'dragon' ? v.lit[k] && v.near : k === 'bat' ? !v.lit[k] && v.near : k === 'liz' ? v.lit[k] && v.quiet : k === 'turtle' ? v.warm[k] : k === 'cham' ? v.lit[k] !== !!flip : v.lit[k] && !v.warm[k];
    });
    v.mirror = bounce(pos); v.sleep = pets.every(k => v.ok[k]); return v;
  }
  return { N, BULB, PILLOW, RAD, RAD2, PETS, NIGHTS, hx, look };
})();
/*MIS*/
WE.register('hotel', {
  mount(api) {
    const A = api.art, INK = '#16264a', { N, BULB, PILLOW, RAD, RAD2, PETS, NIGHTS, hx } = HOTEL, FLOOR = 470, L = api.level;
    const STAGES = [['🏨', 'El hotel'], ['🪞', 'El espejo'], ['🦎', 'El camaleón']], path = api.path(STAGES, () => api.setLevel(L)), at = path.at;
    const all = api.keep() || {}, KEY = at === 2 ? 'atc' : at ? 'atm' : 'at' + L, room = Math.min(all[KEY] || 0, 2), n = at ? 6 + at * 3 + room : L * 3 + room, NIGHT = NIGHTS[n], FIXED = NIGHT.fixed || [];
    const THINGS = Object.keys(NIGHT.start), GUESTS = PETS.filter(k => THINGS.includes(k)), LAMPS = ['lamp', 'lamp2'].filter(k => THINGS.includes(k)), SCREENS = ['screen', 'screen2'].filter(k => THINGS.includes(k)), MOON = NIGHT.moon || [];
    const HEAT = GUESTS.includes('turtle') || GUESTS.includes('penguin'), BOTH = GUESTS.includes('dragon') && GUESTS.includes('bat');
    const saved = api.fresh ? null : all[n];   // ↺ (api.fresh): esta noche vuelve a su desorden inicial
    const valid = saved && THINGS.every(k => Number.isInteger(saved[k]) && saved[k] >= 0 && saved[k] < N) && new Set(THINGS.map(k => saved[k])).size === THINGS.length;
    const pos = {}; THINGS.forEach(k => { pos[k] = (valid ? saved : NIGHT.start)[k]; });
    const CHAM = GUESTS.includes('cham');
    const st = { flip: false, ways: [false, false], sel: null, sleep: false, dim: 0, wake: {}, cur: {}, moved: 0, v: null };
    THINGS.forEach(k => { st.cur[k] = hx(pos[k]); }); GUESTS.forEach(k => { st.wake[k] = 0; });
    const look = () => HOTEL.look(NIGHT, pos, st.flip);
    const WOKE = { dragon: 'El dragón se despertó. ¿Qué le falta?', bat: 'El murciélago se despertó. ¿Qué le molesta?', liz: 'La lagartija se despertó. ¿Qué le molesta?', turtle: 'La tortuga se despertó. Tiene frío.', penguin: 'El pingüino se despertó. ¿Qué le molesta?', cham: 'El camaleón se despertó. Mira de qué color está.' };
    const SLEPT = { dragon: 'El dragón se durmió. ¿Y los demás?', bat: 'El murciélago se durmió. ¿Y los demás?', liz: 'La lagartija se durmió. ¿Y los demás?', turtle: 'La tortuga se durmió, calentita. ¿Y los demás?', penguin: 'El pingüino se durmió, fresquito. ¿Y los demás?', cham: 'El camaleón se durmió. ¿Y los demás?' };
    /* cuando todos duermen por primera vez, llega la medianoche y el camaleón cambia de gusto */
    function midnight() {
      api.say('Todos duermen. Espera: va a ser medianoche.');
      api.after(2400, () => { if (st.flip) return; st.flip = true; st.wake.cham = 1; api.sfx('whoosh'); update(); api.say('Medianoche. El camaleón se puso azul: ahora quiere oscuridad.'); });
    }
    function update(first) {
      const old = st.v, v = look(), was = st.sleep; st.sleep = v.sleep; st.v = v;
      all[n] = { ...pos }; api.keep(all);   // siempre, duerman o no
      api.stage.dataset.h = JSON.stringify({ night: n, pos, lit: v.lit, near: v.near, quiet: v.quiet, ok: v.ok, sleep: v.sleep, sel: st.sel, moved: st.moved, flip: st.flip });
      next.classList.toggle('go', v.sleep);
      if (first) { if (v.sleep) { if (CHAM) midnight(); else show(); } return; }
      /* cada huésped duerme cuando él está cómodo; el que deja de estarlo se despierta y lo dice */
      const woke = GUESTS.filter(k => old.ok[k] && !v.ok[k]), slept = GUESTS.filter(k => !old.ok[k] && v.ok[k]);
      woke.forEach(k => { st.wake[k] = 1; });
      if (v.sleep && !was && CHAM && !st.flip) { api.sfx('star'); midnight(); }
      else if (v.sleep && !was) {
        api.sfx('star'); show();
        const byScreen = 'bat' in pos && Math.hypot(hx(pos.bat) - hx(pos.lamp), PILLOW - BULB) < RAD;   // ¿sin el biombo le llegaría la lámpara al murciélago?
        if (n === 0) st.ways[byScreen ? 1 : 0] = true;
        api.say(n < 2 ? '¡Se durmieron! Despiértalos moviendo algo, o pasa a otra noche.' : GUESTS.length === 3 ? '¡Se durmieron los tres! Despiértalos moviendo algo, si quieres.' : '¡Todo el cuarto duerme! Puedes mover algo o pasar a otra noche.');
        if (room === 2 && (at || !path.isDone(0))) path.done(); onward.hidden = !(path.isDone(at) && room === 2 && path.more);
        api.after(1500, () => { if (!st.sleep) return;
          if (at === 2) { api.discover('cambia', '🦎', 'Cambió lo que hace falta', 'Cuando alguien necesita otra cosa, el arreglo de antes ya no sirve. Se mira de nuevo y se vuelve a probar.'); return; }
          if (at) { api.discover('espejo', '🪞', 'La luz rebota', 'Un espejo no hace luz: la que le llega la devuelve. Así la luz alcanza lugares más lejos.'); return; }
          api.discover('luz', '💡', 'La luz llega hasta ahí', 'La lámpara alumbra a su alrededor, pero solo hasta cierta distancia. Más lejos queda oscuro.');
          if (byScreen && SCREENS.length) api.discover('sombra', '🌗', 'Lo que tapa hace sombra', 'La luz no atraviesa el biombo. Detrás queda una sombra donde se puede dormir a oscuras.');
          if (st.ways[0] && st.ways[1]) api.discover('dos', '🔀', 'Dos arreglos distintos', 'Para que no llegue la luz puedes alejar la lámpara o tapar la luz. Las dos formas funcionan.');
          if (n === 1) api.discover('luna', '🌙', 'Dos luces a la vez', 'La luna también alumbra. Un lugar queda oscuro solo si no le llega ninguna de las dos luces.');
          if (n === 2) api.discover('tres', '🦎', 'Una luz para dos', 'Una sola lámpara puede alumbrar a dos que están lejos entre sí, si queda en medio.');
          if (n === 3) api.discover('lamparita', '🕯️', 'Luz grande y luz chiquita', 'La lamparita alumbra poquito: solo lo que tiene cerca. La grande llega mucho más lejos.');
          if (n === 4) api.discover('calor', '🐢', 'El calor está cerquita', 'Cerca de la lámpara se siente calor. Más lejos llega la luz, pero ya no calienta.');
          if (n === 5) api.discover('fresco', '🐧', 'Luz sin calor', 'Hay un lugar con luz y sin calor: ni muy cerca ni muy lejos de la lámpara.');
          if (n === 6) api.discover('tapar', '🧱', 'El biombo no tapa la luna', 'La luna alumbra desde arriba. Un biombo tapa la luz que llega de lado, no la que cae del techo.'); });
      } else if (woke.length) { api.sfx('oops'); api.say(woke.length > 1 ? 'Se despertaron. ¿Qué les falta ahora?' : WOKE[woke[0]]); }
      else if (slept.length) { api.sfx('good'); api.say(slept.length > 1 ? 'Se durmieron varios. ¿Quién falta?' : SLEPT[slept[0]]); }
    }
    const next = api.button('🌙', 'Otra noche', () => { api.sfx('tap'); if (at) { all[KEY] = (room + 1) % 3; api.keep(all); return api.setLevel(L); } const up = room === 2 && L < 2 ? L + 1 : L; all['at' + up] = up === L ? (room + 1) % 3 : 0; api.keep(all); api.setLevel(up); }), done = api.button('🏠', 'Terminar', () => api.home());
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    done.hidden = true; onward.hidden = true; api.controls.append(path.button, next, onward, done);
    function show() { done.hidden = false; }
    const who = i => THINGS.find(k => pos[k] === i);
    function tap(i) {
      const k = who(i);
      if (FIXED.includes(k)) { api.sfx('oops'); st.sel = null; api.say('La lámpara está atornillada. Mueve las otras cosas.'); api.stage.dataset.h = JSON.stringify({ ...JSON.parse(api.stage.dataset.h), sel: null }); return; }
      if (!st.sel) { if (k) { st.sel = k; api.sfx('tap'); } }
      else if (k === st.sel) { st.sel = null; api.sfx('tap'); }
      else { const from = pos[st.sel]; pos[st.sel] = i; if (k) pos[k] = from; st.sel = null; st.moved++; api.sfx('drop'); update(); return; }   // hueco libre: mueve; ocupado: cambian de lugar
      api.stage.dataset.h = JSON.stringify({ ...JSON.parse(api.stage.dataset.h), sel: st.sel });
    }

    const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
    function bed(ctx, x) { line(ctx); ctx.fillStyle = '#9aa1ad'; A.rr(ctx, x - 62, FLOOR - 34, 124, 26, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8eaee'; A.rr(ctx, x - 26, PILLOW - 12, 52, 20, 9); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#7d8592'; for (const s of [-1, 1]) { ctx.fillRect(x + s * 52 - 4, FLOOR - 8, 8, 8); } }
    /* criatura acostada: mood = 'sleep' | 'ok' | 'bad' (dragón a oscuras / murciélago con luz) | 'far' (extraña al otro) */
    function guest(ctx, k, x, t, mood, dir) {
      const cham = k === 'cham', dragon = k === 'dragon', liz = k === 'liz', turtle = k === 'turtle', penguin = k === 'penguin', y = PILLOW - 34, shake = mood === 'bad' ? Math.sin(t * 40) * 2.5 : 0, hop = st.wake[k] > 0 ? -Math.abs(Math.sin(st.wake[k] * 12)) * 22 : 0;
      ctx.save(); ctx.translate(x + shake, y + hop + (mood === 'sleep' ? Math.sin(t * 1.6) * 2 : 0)); line(ctx);
      ctx.fillStyle = cham ? (st.flip ? '#5d8fd6' : '#d9c94a') : dragon ? '#86b592' : liz ? '#c9a27c' : turtle ? '#9bbf6a' : penguin ? '#3d4a6b' : '#9086b8';
      if (dragon) { for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 13 - 7, -26); ctx.lineTo(i * 13, -42); ctx.lineTo(i * 13 + 7, -26); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
      else if (cham) { const c0 = ctx.fillStyle; ctx.beginPath(); ctx.moveTo(-18, -28); ctx.quadraticCurveTo(0, -56, 22, -28); ctx.closePath(); ctx.fill(); ctx.stroke(); line(ctx, 7, c0); ctx.beginPath(); ctx.moveTo(-36, 12); ctx.bezierCurveTo(-74, 18, -76, -26, -54, -20); ctx.bezierCurveTo(-42, -16, -50, 0, -60, -6); ctx.stroke(); line(ctx); }
      else if (liz) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 26, -24, 11, 0, 7); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-36, 10); ctx.quadraticCurveTo(-70, 16, -62, -12); ctx.stroke(); }
      else if (turtle) { ctx.fillStyle = '#8a6a43'; ctx.beginPath(); ctx.arc(0, -6, 46, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9bbf6a'; }
      else if (penguin) { ctx.fillStyle = '#ff9f1c'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 17, 31, 13, 6, 0, 0, 7); ctx.fill(); ctx.stroke(); } ctx.fillStyle = '#3d4a6b'; }
      else { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 12, -26); ctx.lineTo(s * 24, -52); ctx.lineTo(s * 32, -22); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
      ctx.beginPath(); ctx.ellipse(0, 0, 40, 32, 0, 0, 7); ctx.fill(); ctx.stroke();
      if (penguin) { ctx.fillStyle = '#eef2f7'; ctx.beginPath(); ctx.ellipse(0, 3, 30, 25, 0, 0, 7); ctx.fill(); }
      const cover = k === 'bat' && mood === 'bad';   // el murciélago se tapa los ojos con las alas
      for (const s of [-1, 1]) {
        if (mood === 'sleep') { line(ctx, 3); ctx.beginPath(); ctx.arc(s * 14, -4, 7, .1 * Math.PI, .9 * Math.PI); ctx.stroke(); line(ctx); }
        else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 14, -6, mood === 'bad' && !cover ? 10 : 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(s * 14 + (mood === 'far' ? dir * 4 : 0), -6, 3.5, 0, 7); ctx.fill(); }
      }
      if (cover) { ctx.fillStyle = '#6f659c'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 15, -6, 17, 11, s * .3, 0, 7); ctx.fill(); ctx.stroke(); } }
      line(ctx, 3); ctx.beginPath(); if (mood === 'ok' || mood === 'sleep') ctx.arc(0, 8, 9, .15 * Math.PI, .85 * Math.PI); else if (mood === 'far') { ctx.moveTo(-8, 16); ctx.lineTo(8, 16); } else ctx.arc(0, 20, 9, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      if (dragon) { ctx.fillStyle = '#86b592'; line(ctx); ctx.beginPath(); ctx.moveTo(34, 12); ctx.quadraticCurveTo(64, 20, 58, -6); ctx.stroke(); }
      if (penguin) { ctx.fillStyle = '#ff9f1c'; line(ctx, 3); ctx.beginPath(); ctx.moveTo(-7, 3); ctx.lineTo(7, 3); ctx.lineTo(0, 11); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }

    const scene = api.scene({
      label: 'Una habitación gris con seis huecos en fila: lámparas con su círculo de luz, biombos que hacen sombra y camas con criaturas que quieren dormir. Toca una cosa y luego un hueco para moverla',
      down(x, y) { if (y < 130 || y > 580) return; for (let i = 0; i < N; i++) if (Math.abs(x - hx(i)) < 75) return tap(i); },
      draw(ctx, t, dt) {
        const v = st.v, lx = st.cur.lamp;
        THINGS.forEach(k => { st.cur[k] += (hx(pos[k]) - st.cur[k]) * Math.min(1, dt * 12); });
        for (const k of GUESTS) st.wake[k] = Math.max(0, st.wake[k] - dt);
        st.dim += ((st.sleep ? 1 : 0) - st.dim) * Math.min(1, dt * 2);
        /* habitación gris a oscuras */
        ctx.fillStyle = '#3f4551'; ctx.fillRect(-600, -300, 2200, 1200); ctx.fillStyle = '#596070'; ctx.fillRect(40, 60, 920, FLOOR - 60); ctx.fillStyle = '#4a505c'; ctx.fillRect(40, FLOOR, 920, 80);
        /* círculo de luz de la lámpara (recortado a la habitación) y sombra del biombo: lo mismo que usa lit() */
        ctx.save(); ctx.beginPath(); ctx.rect(40, 60, 920, FLOOR + 80 - 60); ctx.clip();
        for (const lk of v.mirror ? [...LAMPS, 'mirror'] : LAMPS) {
          const x0 = st.cur[lk], r = lk === 'lamp' ? RAD : RAD2;
          ctx.save();
          for (const sk of SCREENS) {   // recorta lo que queda detrás de cada biombo: el rayo que roza su borde alto
            const sx = st.cur[sk], d = sx > x0 ? 1 : -1, top = 178, far = x0 + d * 1400, yFar = BULB + (top - BULB) * (far - x0) / (sx - x0 || 1);
            ctx.beginPath(); ctx.rect(-700, -900, 2600, 2400); ctx.moveTo(sx, top); ctx.lineTo(far, yFar); ctx.lineTo(far, 700); ctx.lineTo(sx, 700); ctx.closePath(); ctx.clip('evenodd');
          }
          ctx.fillStyle = '#d9d3b4'; ctx.beginPath(); ctx.arc(x0, BULB, r, 0, 7); ctx.fill();
          ctx.fillStyle = '#ebe5c6'; ctx.beginPath(); ctx.arc(x0, BULB, r * .55, 0, 7); ctx.fill();
          ctx.restore();
        }
        if (MOON.length) { const a = hx(MOON[0]) - 75, w = MOON.length * 150; ctx.fillStyle = '#c9d6ea'; ctx.fillRect(a, 60, w, FLOOR + 80 - 60); line(ctx, 3, 'rgba(22,38,74,.45)'); ctx.setLineDash([12, 10]); ctx.strokeRect(a, 60, w, FLOOR + 80 - 60); ctx.setLineDash([]); }
        if (v.mirror) { line(ctx, 8, 'rgba(255,246,194,.7)'); ctx.beginPath(); ctx.moveTo(st.cur.lamp, BULB); ctx.lineTo(st.cur.mirror, BULB); ctx.stroke(); }
        for (const lk of v.mirror ? [...LAMPS, 'mirror'] : LAMPS) { line(ctx, 3, 'rgba(22,38,74,.45)'); ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.arc(st.cur[lk], BULB, lk === 'lamp' ? RAD : RAD2, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
        /* zona de calor: el hueco de cada lado de la lámpara grande */
        if (HEAT) { const g = ctx.createRadialGradient(lx, 400, 20, lx, 400, 225); g.addColorStop(0, 'rgba(255,122,0,.6)'); g.addColorStop(.75, 'rgba(255,122,0,.42)'); g.addColorStop(1, 'rgba(255,122,0,0)'); ctx.fillStyle = g; ctx.fillRect(lx - 225, 290, 450, FLOOR - 290);
          ctx.font = '30px system-ui, sans-serif'; ctx.textAlign = 'center'; for (const s of [-1, 1]) ctx.fillText('♨️', lx + s * 110, 320 + Math.sin(t * 3 + s) * 5); }
        ctx.restore();
        if (MOON.length) { const a = hx(MOON[0]) - 75, w = MOON.length * 150; ctx.fillStyle = '#0f1630'; A.rr(ctx, a + 20, 44, w - 40, 30, 8); ctx.fill(); ctx.font = '26px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌙', a + w / 2, 68); }
        line(ctx, 5); ctx.strokeRect(40, 60, 920, FLOOR + 80 - 60); ctx.beginPath(); ctx.moveTo(40, FLOOR); ctx.lineTo(960, FLOOR); ctx.stroke();
        /* huecos */
        for (let i = 0; i < N; i++) { const free = !who(i), pulse = st.sel ? .5 + Math.sin(t * 6) * .3 : .25; ctx.setLineDash([9, 8]); line(ctx, 4, 'rgba(255,255,255,' + (free || st.sel ? pulse + .25 : .25) + ')'); A.rr(ctx, hx(i) - 66, FLOOR + 14, 132, 50, 14); ctx.stroke(); ctx.setLineDash([]); }
        /* «juntos»: un lazo entre las camas; roto si están lejos */
        if (BOTH) { const a = Math.min(st.cur.dragon, st.cur.bat), b = Math.max(st.cur.dragon, st.cur.bat); line(ctx, 5, v.near ? '#ff8fb1' : 'rgba(255,255,255,.5)'); if (!v.near) ctx.setLineDash([4, 14]); ctx.beginPath(); ctx.moveTo(a, 116); ctx.quadraticCurveTo((a + b) / 2, 80, b, 116); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '34px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(v.near ? '💗' : '💔', (a + b) / 2, 108); }
        /* cosas */
        for (const k of THINGS) {
          const x = st.cur[k], sel = st.sel === k, up = sel ? -10 - Math.sin(t * 8) * 4 : 0; ctx.save(); ctx.translate(0, up);
          if (k === 'mirror') { line(ctx, 5); ctx.beginPath(); ctx.moveTo(x, FLOOR - 4); ctx.lineTo(x, BULB + 44); ctx.stroke(); line(ctx); ctx.fillStyle = '#7d8592'; A.rr(ctx, x - 26, FLOOR - 12, 52, 12, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = v.mirror ? '#e8f6ff' : '#9fb6c9'; ctx.beginPath(); ctx.ellipse(x, BULB - 4, 30, 50, 0, 0, 7); ctx.fill(); ctx.stroke(); line(ctx, 5, '#fff'); ctx.beginPath(); ctx.moveTo(x - 14, BULB - 6); ctx.lineTo(x + 4, BULB - 34); ctx.moveTo(x - 4, BULB + 16); ctx.lineTo(x + 14, BULB - 12); ctx.stroke(); }
          else if (k === 'lamp2') { line(ctx, 4); ctx.beginPath(); ctx.moveTo(x, FLOOR - 4); ctx.lineTo(x, BULB + 12); ctx.stroke(); line(ctx); ctx.fillStyle = '#7d8592'; A.rr(ctx, x - 18, FLOOR - 10, 36, 10, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(x, BULB, 14, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff8fb1'; ctx.beginPath(); ctx.moveTo(x - 20, BULB - 2); ctx.lineTo(x - 12, BULB - 24); ctx.lineTo(x + 12, BULB - 24); ctx.lineTo(x + 20, BULB - 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          else if (k === 'lamp') { line(ctx, 6); ctx.beginPath(); ctx.moveTo(x, FLOOR - 4); ctx.lineTo(x, BULB + 18); ctx.stroke(); line(ctx); ctx.fillStyle = '#7d8592'; A.rr(ctx, x - 28, FLOOR - 12, 56, 12, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(x, BULB, 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9aa1ad'; ctx.beginPath(); ctx.moveTo(x - 34, BULB - 4); ctx.lineTo(x - 20, BULB - 40); ctx.lineTo(x + 20, BULB - 40); ctx.lineTo(x + 34, BULB - 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          else if (SCREENS.includes(k)) { line(ctx); ctx.fillStyle = '#8b93a1'; for (let j = -1; j <= 1; j++) { A.rr(ctx, x - 14 + j * 22, 178 + Math.abs(j) * 8, 26, FLOOR - 178 - Math.abs(j) * 8, 6); ctx.fill(); ctx.stroke(); } }
          else { bed(ctx, x); const bad = k === 'cham' ? !v.ok.cham : k === 'bat' ? v.lit.bat : k === 'turtle' ? !v.warm[k] : k === 'penguin' ? !v.lit[k] || v.warm[k] : !v.lit[k], mood = v.ok[k] ? 'sleep' : bad ? 'bad' : 'far', other = k === 'dragon' ? 'bat' : 'dragon';
            guest(ctx, k, x, t, mood, other in pos ? Math.sign(pos[other] - pos[k]) : 0);
            if (mood === 'bad' && (k === 'turtle' || k === 'penguin' && v.warm[k])) { ctx.font = '32px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(k === 'turtle' ? '🥶' : '🥵', x, PILLOW - 96); }
            if (k === 'cham' && !v.ok.cham) { ctx.font = '34px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(st.flip ? '🌙' : '💡', x, PILLOW - 96); }
            if (k === 'liz' && !v.quiet) { ctx.font = '30px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🙉', x, PILLOW - 96); ctx.fillText('💤', st.cur.dragon + 44, PILLOW - 84 + Math.sin(t * 8) * 4); } }
          if (sel) { line(ctx, 5, '#ffd60a'); ctx.setLineDash([10, 8]); A.rr(ctx, x - 70, 150, 140, FLOOR - 140, 18); ctx.stroke(); ctx.setLineDash([]); }
          ctx.restore();
        }
        /* dormidos: un poco más oscuro, sin borrar la luz ni la sombra */
        if (st.dim > .01) { ctx.fillStyle = 'rgba(16,20,40,' + st.dim * .3 + ')'; ctx.fillRect(40, 60, 920, FLOOR + 80 - 60); }
        { ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'center'; for (const k of GUESTS) if (v.ok[k]) for (let j = 0; j < 3; j++) { const p = (t * .5 + j / 3) % 1; ctx.fillStyle = 'rgba(255,255,255,' + (1 - p) + ')'; ctx.fillText('z', st.cur[k] + 34 + p * 26, PILLOW - 70 - p * 70); } }
      }
    });
    update(true);
    const HELLO = [null, 'Esta noche entra luz de luna por el techo. ¿Dónde duerme ahora cada uno?', 'Llegó la lagartija. Quiere luz, pero lejos del dragón, que ronca.',
      'Hay una lamparita nueva. Alumbra poquito. ¿Dónde la pones?', 'Llegó la tortuga. Tiene frío: quiere estar junto a la lámpara, donde se siente el calor.', 'Llegó el pingüino. Quiere luz, pero nada de calor.',
      'Ahora hay dos biombos, y la luna entra por una esquina.', 'Noche de luna. La tortuga quiere calor y el pingüino quiere fresco.', 'El hotel está lleno. ¿Puedes hacer que todos duerman?',
      'La lámpara está atornillada. Hay un espejo: ¿a dónde manda la luz?', 'Usa el espejo para que la luz llegue más lejos.', 'El hotel del espejo está lleno. ¿Puedes hacer que todos duerman?',
      'Llegó un camaleón. Ahora está amarillo: quiere luz.', 'El camaleón quiere luz. Más tarde puede cambiar.', 'El cuarto está lleno y el camaleón cambia a medianoche.'];
    if (n === 0) api.tip('how', 'El dragón duerme con luz. El murciélago, a oscuras. Y quieren estar juntos. Toca una cosa y luego un hueco.') || api.say('Toca una cosa y luego un hueco.', true);
    else api.intro(HELLO[n]);
    return { destroy() { scene.destroy(); } };
  }
});
