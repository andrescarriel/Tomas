/* El hotel de las criaturas que no duermen — prototipo en gris (en vivo desde 2026-12-18; arte final pendiente).
   Dos huéspedes: un dragón chico que solo duerme con luz y un murciélago que solo duerme a oscuras; además quieren estar juntos.
   Seis huecos fijos en fila y cuatro cosas: lámpara, biombo y las dos camas. Tocar una cosa y luego un hueco (sin arrastrar).
   Modelo de luz (lo que se ve es lo que decide): la lámpara ilumina un círculo alrededor de su bombilla; el biombo es más alto que la bombilla
   y deja en sombra todo lo que queda detrás. Una almohada está iluminada si cae dentro del círculo y no detrás del biombo.
   «Juntos» = camas pegadas o con una sola cosa en medio. Cuando los dos están cómodos se duermen (zzz, fondo más oscuro) y el juego NO termina.
   La habitación se guarda siempre, aunque esté hecha un desastre. Sin arte final, tercer huésped, música, medidores, monedas ni horarios. */
WE.register('hotel', {
  mount(api) {
    const A = api.art, INK = '#16264a', N = 6, FLOOR = 470, BULB = 250, RAD = 525, PILLOW = 430, GAP = 2, FAR = 3, L = api.level;
    /* tres noches (niveles): 0 lámpara y biombo · 1 además entra luz de luna por una claraboya sobre los huecos 5 y 6 · 2 llega la lagartija: quiere luz, pero lejos del dragón, que ronca */
    const NIGHT = [{ start: { dragon: 0, lamp: 1, bat: 2, screen: 4 } }, { moon: [4, 5], start: { lamp: 0, screen: 2, dragon: 4, bat: 5 } }, { liz: true, start: { lamp: 0, dragon: 1, liz: 2, bat: 3, screen: 5 } }][L];
    const hx = i => 125 + i * 150, GUESTS = NIGHT.liz ? ['dragon', 'bat', 'liz'] : ['dragon', 'bat'], THINGS = ['lamp', 'screen', ...GUESTS], MOON = NIGHT.moon || [];
    const all = api.keep() || {}, saved = api.fresh ? null : all[L];   // ↺ (api.fresh): esta noche vuelve a su desorden inicial
    const valid = saved && THINGS.every(k => Number.isInteger(saved[k]) && saved[k] >= 0 && saved[k] < N) && new Set(THINGS.map(k => saved[k])).size === THINGS.length;
    const pos = {}; THINGS.forEach(k => { pos[k] = (valid ? saved : NIGHT.start)[k]; });
    const st = { ways: [false, false], sel: null, sleep: false, dim: 0, wake: {}, cur: {}, moved: 0, v: null };
    THINGS.forEach(k => { st.cur[k] = hx(pos[k]); }); GUESTS.forEach(k => { st.wake[k] = 0; });
    /* ¿le llega la luz a la almohada del hueco i? Misma geometría que se dibuja: círculo de la lámpara menos la sombra del biombo, más la luna (que cae desde arriba) */
    const lampLit = i => { const l = pos.lamp, s = pos.screen; return Math.hypot(hx(i) - hx(l), PILLOW - BULB) < RAD && !((s - l) * (i - s) > 0 && (s - l) * (i - l) > 0); };
    const lit = i => lampLit(i) || MOON.includes(i);
    function look() {
      const near = Math.abs(pos.dragon - pos.bat) <= GAP, v = { lit: {}, ok: {}, near, quiet: true };
      GUESTS.forEach(k => { v.lit[k] = lit(pos[k]); });
      v.ok.dragon = v.lit.dragon && near; v.ok.bat = !v.lit.bat && near;
      if (NIGHT.liz) { v.quiet = Math.abs(pos.liz - pos.dragon) >= FAR; v.ok.liz = v.lit.liz && v.quiet; }
      v.sleep = GUESTS.every(k => v.ok[k]); return v;
    }
    const WOKE = { dragon: 'El dragón se despertó. ¿Qué le falta?', bat: 'El murciélago se despertó. ¿Qué le molesta?', liz: 'La lagartija se despertó. ¿Qué le molesta?' };
    function update(first) {
      const old = st.v, v = look(), was = st.sleep; st.sleep = v.sleep; st.v = v;
      all[L] = { ...pos }; api.keep(all);   // siempre, duerman o no
      api.stage.dataset.h = JSON.stringify({ night: L, pos, lit: v.lit, near: v.near, quiet: v.quiet, ok: v.ok, sleep: v.sleep, sel: st.sel, moved: st.moved });
      if (first) { if (v.sleep) show(); return; }
      /* cada huésped duerme cuando él está cómodo; el que deja de estarlo se despierta y lo dice */
      const woke = GUESTS.filter(k => old.ok[k] && !v.ok[k]), slept = GUESTS.filter(k => !old.ok[k] && v.ok[k]);
      woke.forEach(k => { st.wake[k] = 1; });
      if (v.sleep && !was) {
        api.sfx('star'); show();
        const byScreen = Math.hypot(hx(pos.bat) - hx(pos.lamp), PILLOW - BULB) < RAD;   // ¿sin el biombo le llegaría la lámpara al murciélago?
        if (L === 0) st.ways[byScreen ? 1 : 0] = true;
        api.say(L < 2 ? '¡Se durmieron! Despiértalos moviendo algo, o pasa a otra noche.' : '¡Se durmieron los tres! Despiértalos moviendo algo, si quieres.');
        api.after(1500, () => { if (!st.sleep) return;
          api.discover('luz', '💡', 'La luz llega hasta ahí', 'La lámpara alumbra a su alrededor, pero solo hasta cierta distancia. Más lejos queda oscuro.');
          if (byScreen) api.discover('sombra', '🌗', 'Lo que tapa hace sombra', 'La luz no atraviesa el biombo. Detrás queda una sombra donde se puede dormir a oscuras.');
          if (st.ways[0] && st.ways[1]) api.discover('dos', '🔀', 'Dos arreglos distintos', 'Para que no llegue la luz puedes alejar la lámpara o tapar la luz. Las dos formas funcionan.');
          if (L === 1) api.discover('luna', '🌙', 'Dos luces a la vez', 'La luna también alumbra. Un lugar queda oscuro solo si no le llega ninguna de las dos luces.');
          if (L === 2) api.discover('tres', '🦎', 'Una luz para dos', 'Una sola lámpara puede alumbrar a dos que están lejos entre sí, si queda en medio.'); });
      } else if (woke.length) { api.sfx('oops'); api.say(woke.length > 1 ? 'Se despertaron. ¿Qué les falta ahora?' : WOKE[woke[0]]); }
      else if (slept.length) { api.sfx('good'); api.say(slept.length > 1 ? 'Se durmieron dos. Falta uno.' : slept[0] === 'dragon' ? 'El dragón se durmió. ¿Y los demás?' : slept[0] === 'bat' ? 'El murciélago se durmió. ¿Y los demás?' : 'La lagartija se durmió. ¿Y los demás?'); }
    }
    const next = api.button('🌙', 'Otra noche', () => { api.sfx('tap'); api.setLevel(L + 1); }, 'go'), done = api.button('🏠', 'Terminar', () => api.home());
    next.hidden = done.hidden = true; api.controls.append(next, done);
    function show() { next.hidden = L >= 2; done.hidden = false; }
    const at = i => THINGS.find(k => pos[k] === i);
    function tap(i) {
      const k = at(i);
      if (!st.sel) { if (k) { st.sel = k; api.sfx('tap'); } }
      else if (k === st.sel) { st.sel = null; api.sfx('tap'); }
      else { const from = pos[st.sel]; pos[st.sel] = i; if (k) pos[k] = from; st.sel = null; st.moved++; api.sfx('drop'); update(); return; }   // hueco libre: mueve; ocupado: cambian de lugar
      api.stage.dataset.h = JSON.stringify({ ...JSON.parse(api.stage.dataset.h), sel: st.sel });
    }

    const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
    function bed(ctx, x) { line(ctx); ctx.fillStyle = '#9aa1ad'; A.rr(ctx, x - 62, FLOOR - 34, 124, 26, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8eaee'; A.rr(ctx, x - 26, PILLOW - 12, 52, 20, 9); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#7d8592'; for (const s of [-1, 1]) { ctx.fillRect(x + s * 52 - 4, FLOOR - 8, 8, 8); } }
    /* criatura acostada: mood = 'sleep' | 'ok' | 'bad' (dragón a oscuras / murciélago con luz) | 'far' (extraña al otro) */
    function guest(ctx, k, x, t, mood, dir) {
      const dragon = k === 'dragon', liz = k === 'liz', y = PILLOW - 34, shake = mood === 'bad' ? Math.sin(t * 40) * 2.5 : 0, hop = st.wake[k] > 0 ? -Math.abs(Math.sin(st.wake[k] * 12)) * 22 : 0;
      ctx.save(); ctx.translate(x + shake, y + hop + (mood === 'sleep' ? Math.sin(t * 1.6) * 2 : 0)); line(ctx);
      ctx.fillStyle = dragon ? '#86b592' : liz ? '#c9a27c' : '#9086b8';
      if (dragon) { for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 13 - 7, -26); ctx.lineTo(i * 13, -42); ctx.lineTo(i * 13 + 7, -26); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
      else if (liz) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 26, -24, 11, 0, 7); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-36, 10); ctx.quadraticCurveTo(-70, 16, -62, -12); ctx.stroke(); }
      else { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 12, -26); ctx.lineTo(s * 24, -52); ctx.lineTo(s * 32, -22); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
      ctx.beginPath(); ctx.ellipse(0, 0, 40, 32, 0, 0, 7); ctx.fill(); ctx.stroke();
      const cover = k === 'bat' && mood === 'bad';   // el murciélago se tapa los ojos con las alas
      for (const s of [-1, 1]) {
        if (mood === 'sleep') { line(ctx, 3); ctx.beginPath(); ctx.arc(s * 14, -4, 7, .1 * Math.PI, .9 * Math.PI); ctx.stroke(); line(ctx); }
        else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 14, -6, mood === 'bad' && !cover ? 10 : 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(s * 14 + (mood === 'far' ? dir * 4 : 0), -6, 3.5, 0, 7); ctx.fill(); }
      }
      if (cover) { ctx.fillStyle = '#6f659c'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 15, -6, 17, 11, s * .3, 0, 7); ctx.fill(); ctx.stroke(); } }
      line(ctx, 3); ctx.beginPath(); if (mood === 'ok' || mood === 'sleep') ctx.arc(0, 8, 9, .15 * Math.PI, .85 * Math.PI); else if (mood === 'far') { ctx.moveTo(-8, 16); ctx.lineTo(8, 16); } else ctx.arc(0, 20, 9, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      if (dragon) { ctx.fillStyle = '#86b592'; line(ctx); ctx.beginPath(); ctx.moveTo(34, 12); ctx.quadraticCurveTo(64, 20, 58, -6); ctx.stroke(); }
      ctx.restore();
    }

    const scene = api.scene({
      label: 'Una habitación gris con seis huecos en fila: una lámpara con su círculo de luz, un biombo que hace sombra y dos camas con un dragón y un murciélago. Toca una cosa y luego un hueco para moverla',
      down(x, y) { if (y < 130 || y > 580) return; for (let i = 0; i < N; i++) if (Math.abs(x - hx(i)) < 75) return tap(i); },
      draw(ctx, t, dt) {
        const v = st.v, lx = st.cur.lamp, sx = st.cur.screen;
        THINGS.forEach(k => { st.cur[k] += (hx(pos[k]) - st.cur[k]) * Math.min(1, dt * 12); });
        for (const k of GUESTS) st.wake[k] = Math.max(0, st.wake[k] - dt);
        st.dim += ((st.sleep ? 1 : 0) - st.dim) * Math.min(1, dt * 2);
        /* habitación gris a oscuras */
        ctx.fillStyle = '#3f4551'; ctx.fillRect(-600, -300, 2200, 1200); ctx.fillStyle = '#596070'; ctx.fillRect(40, 60, 920, FLOOR - 60); ctx.fillStyle = '#4a505c'; ctx.fillRect(40, FLOOR, 920, 80);
        /* círculo de luz de la lámpara (recortado a la habitación) y sombra del biombo: lo mismo que usa lit() */
        ctx.save(); ctx.beginPath(); ctx.rect(40, 60, 920, FLOOR + 80 - 60); ctx.clip();
        ctx.fillStyle = '#d9d3b4'; ctx.beginPath(); ctx.arc(lx, BULB, RAD, 0, 7); ctx.fill();
        ctx.fillStyle = '#ebe5c6'; ctx.beginPath(); ctx.arc(lx, BULB, RAD * .55, 0, 7); ctx.fill();
        { const d = sx > lx ? 1 : -1, top = 178, far = lx + d * 1400, yFar = BULB + (top - BULB) * (far - lx) / (sx - lx || 1);   // rayo que roza el borde alto del biombo
          ctx.fillStyle = '#596070'; ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(far, yFar); ctx.lineTo(far, FLOOR); ctx.lineTo(sx, FLOOR); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#4a505c'; ctx.fillRect(d > 0 ? sx : far, FLOOR, Math.abs(far - sx), 80); }
        if (MOON.length) { const a = hx(MOON[0]) - 75, w = MOON.length * 150; ctx.fillStyle = '#c9d6ea'; ctx.fillRect(a, 60, w, FLOOR + 80 - 60); line(ctx, 3, 'rgba(22,38,74,.45)'); ctx.setLineDash([12, 10]); ctx.strokeRect(a, 60, w, FLOOR + 80 - 60); ctx.setLineDash([]); }
        line(ctx, 3, 'rgba(22,38,74,.45)'); ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.arc(lx, BULB, RAD, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
        if (MOON.length) { const a = hx(MOON[0]) - 75, w = MOON.length * 150; ctx.fillStyle = '#0f1630'; A.rr(ctx, a + 20, 44, w - 40, 30, 8); ctx.fill(); ctx.font = '26px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌙', a + w / 2, 68); }
        line(ctx, 5); ctx.strokeRect(40, 60, 920, FLOOR + 80 - 60); ctx.beginPath(); ctx.moveTo(40, FLOOR); ctx.lineTo(960, FLOOR); ctx.stroke();
        /* huecos */
        for (let i = 0; i < N; i++) { const free = !at(i), pulse = st.sel ? .5 + Math.sin(t * 6) * .3 : .25; ctx.setLineDash([9, 8]); line(ctx, 4, 'rgba(255,255,255,' + (free || st.sel ? pulse + .25 : .25) + ')'); A.rr(ctx, hx(i) - 66, FLOOR + 14, 132, 50, 14); ctx.stroke(); ctx.setLineDash([]); }
        /* «juntos»: un lazo entre las camas; roto si están lejos */
        { const a = Math.min(st.cur.dragon, st.cur.bat), b = Math.max(st.cur.dragon, st.cur.bat); line(ctx, 5, v.near ? '#ff8fb1' : 'rgba(255,255,255,.5)'); if (!v.near) ctx.setLineDash([4, 14]); ctx.beginPath(); ctx.moveTo(a, 116); ctx.quadraticCurveTo((a + b) / 2, 80, b, 116); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '34px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(v.near ? '💗' : '💔', (a + b) / 2, 108); }
        /* cosas */
        for (const k of THINGS) {
          const x = st.cur[k], sel = st.sel === k, up = sel ? -10 - Math.sin(t * 8) * 4 : 0; ctx.save(); ctx.translate(0, up);
          if (k === 'lamp') { line(ctx, 6); ctx.beginPath(); ctx.moveTo(x, FLOOR - 4); ctx.lineTo(x, BULB + 18); ctx.stroke(); line(ctx); ctx.fillStyle = '#7d8592'; A.rr(ctx, x - 28, FLOOR - 12, 56, 12, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(x, BULB, 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9aa1ad'; ctx.beginPath(); ctx.moveTo(x - 34, BULB - 4); ctx.lineTo(x - 20, BULB - 40); ctx.lineTo(x + 20, BULB - 40); ctx.lineTo(x + 34, BULB - 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          else if (k === 'screen') { line(ctx); ctx.fillStyle = '#8b93a1'; for (let j = -1; j <= 1; j++) { A.rr(ctx, x - 14 + j * 22, 178 + Math.abs(j) * 8, 26, FLOOR - 178 - Math.abs(j) * 8, 6); ctx.fill(); ctx.stroke(); } }
          else { bed(ctx, x); const mood = v.ok[k] ? 'sleep' : (k === 'bat' ? v.lit.bat : !v.lit[k]) ? 'bad' : 'far'; guest(ctx, k, x, t, mood, Math.sign(pos[k === 'dragon' ? 'bat' : 'dragon'] - pos[k]));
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
    if (L === 0) api.tip('how', 'El dragón duerme con luz. El murciélago, a oscuras. Y quieren estar juntos. Toca una cosa y luego un hueco.') || api.say('Toca una cosa y luego un hueco.', true);
    else api.intro(L === 1 ? 'Esta noche entra luz de luna por el techo. ¿Dónde duerme ahora cada uno?' : 'Llegó la lagartija. Quiere luz, pero lejos del dragón, que ronca.');
    return { destroy() { scene.destroy(); } };
  }
});
