/* Sílabas sonoras — armar la palabra del dibujo tocando sílabas que suenan.
   Modelo: en español una palabra se puede partir en sílabas (golpes de voz); cada ficha es una sílaba escrita y suena al tocarla.
   Al llenar las casillas, el juego LEE lo que quedó armado, sílaba por sílaba: si no es la palabra, se oye por qué (el error es la pista).
   Sin reloj ni puntos. Tres intentos fallidos = se pierde esa palabra, se muestra cómo se arma y viene otra.
   Camino de etapas (cada una una idea): armar la palabra · cambiar el orden para hallar la palabra escondida · tren de rimas (suenan igual al
   final) · frase de tres partes (las palabras también tienen orden).
   Niveles: 0 dos sílabas (solo importa el orden) · 1 dos sílabas con dos intrusas · 2 tres sílabas con dos intrusas. */
WE.register('silabas', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a', AUTO = navigator.webdriver;
    const W2 = [['🦆', 'pa', 'to'], ['🍲', 'so', 'pa'], ['🐺', 'lo', 'bo'], ['🏠', 'ca', 'sa'], ['🌙', 'lu', 'na'], ['🐈', 'ga', 'to'], ['🐄', 'va', 'ca'], ['🎲', 'da', 'do'], ['✋', 'ma', 'no'], ['👄', 'bo', 'ca'],
      ['🐒', 'mo', 'no'], ['🛏️', 'ca', 'ma'], ['🥾', 'bo', 'ta'], ['🌲', 'pi', 'no'], ['🍐', 'pe', 'ra'], ['🐸', 'ra', 'na'], ['🧀', 'que', 'so'], ['☁️', 'nu', 'be'], ['🍇', 'u', 'va']];
    const W3 = [['👞', 'za', 'pa', 'to'], ['⚽', 'pe', 'lo', 'ta'], ['🐇', 'co', 'ne', 'jo'], ['🍅', 'to', 'ma', 'te'], ['👕', 'ca', 'mi', 'sa'], ['🕊️', 'pa', 'lo', 'ma'], ['🍦', 'he', 'la', 'do'], ['🐔', 'ga', 'lli', 'na'],
      ['🐢', 'tor', 'tu', 'ga'], ['🐎', 'ca', 'ba', 'llo'], ['🧳', 'ma', 'le', 'ta'], ['👑', 'co', 'ro', 'na']];
    const REV = { sopa: ['👣', 'paso'], lobo: ['🎳', 'bolo'] };   // al revés también es una palabra
    const LIST = L === 2 ? W3 : W2, POOL = [...new Set(LIST.flatMap(w => w.slice(1)))], COL = ['#ffd166', '#8fd3ff', '#ffadc6', '#b8e986', '#d4b5ff'];
    /*SONIDOS*/
    /* [dibujo, sílaba, sílaba, dibujo de la palabra que sale al cambiar el orden, esa palabra] */
    const ESC = [['🍲', 'so', 'pa', '👣', 'paso'], ['🐺', 'lo', 'bo', '🎳', 'bolo'], ['🐈', 'ga', 'to', '🎓', 'toga'], ['🫙', 'ta', 'pa', '🐾', 'pata'],
      ['👣', 'pa', 'so', '🍲', 'sopa'], ['🎳', 'bo', 'lo', '🐺', 'lobo'], ['🐾', 'pa', 'ta', '🫙', 'tapa'], ['🎓', 'to', 'ga', '🐈', 'gato']];
    /* familias que terminan igual */
    const RIMAS = [[['🐈', 'gato'], ['🦆', 'pato'], ['👞', 'zapato'], ['🍽️', 'plato']], [['🐭', 'ratón'], ['🍋', 'limón'], ['✈️', 'avión'], ['🚚', 'camión']],
      [['🐸', 'rana'], ['🍎', 'manzana'], ['🔔', 'campana'], ['🍌', 'banana']], [['🥾', 'bota'], ['⚽', 'pelota'], ['💧', 'gota'], ['🐶', 'mascota']]];
    const FRASES = [['🐈', 'El gato', 'toma', 'leche'], ['🐸', 'La rana', 'salta', 'alto'], ['☀️', 'El sol', 'brilla', 'mucho'], ['🐶', 'Mi perro', 'corre', 'rápido'], ['🐟', 'El pez', 'nada', 'en el agua'], ['👧', 'La niña', 'lee', 'un cuento']];
    /*FIN*/
    const STAGES = [['🧩', 'Armar'], ['🔄', 'Escondida'], ['🎵', 'Rimas'], ['💬', 'Frase']];
    let path = null;
    const at = () => path ? path.at : 0;
    const rnd = n => Math.floor(Math.random() * n), shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const order = AUTO ? LIST.map((w, i) => i) : [0, ...shuffle(LIST.map((w, i) => i).slice(1))];
    const st = { k: -1, pic: '', syl: [], word: '', tiles: [], slots: [], phase: 'build', miss: 0, count: 0, hot: -1, join: 0, swapped: false, tok: 0, bounce: 0, shake: 0, fx: [] };
    const sound = s => s + '.';
    const publish = () => { api.stage.dataset.w = JSON.stringify({ stage: at(), word: st.word, syl: st.syl, phase: st.phase, miss: st.miss, count: st.count, rev: !!REV[st.word], tiles: st.tiles.map(t => ({ t: t.t, x: Math.round(t.hx), y: 490, slot: t.slot })) }); };
    const later = (ms, f) => { const tok = st.tok; api.after(ms, () => { if (tok === st.tok) f(); }); };
    const slotX = (j, n) => 500 + (j - (n - 1) / 2) * (150 + 20 * (1 - st.join));

    /* las etapas usan las mismas casillas y fichas */
    function newStage() {
      st.tok++; st.k++; const a = at(); st.miss = 0; st.hot = -1; st.join = 0; st.swapped = false; st.phase = 'build';
      let ts, pre = null;
      const pickOf = list => list[AUTO ? st.k % list.length : (st.k * 5 + st.seed) % list.length];
      if (a === 1) { const w = pickOf(ESC); st.pic = w[3]; st.syl = [w[2], w[1]]; st.word = w[4]; ts = [w[1], w[2]]; pre = 2; if (L >= 1) ts.push(POOL.find(x => !ts.includes(x))); }
      else if (a === 2) {
        const f = st.k % RIMAS.length, fam = RIMAS[f].slice(), lead = fam.splice(st.k % fam.length, 1)[0], good = fam.slice(0, L === 0 ? 2 : 3), others = [1, 2, 3].slice(0, L === 2 ? 3 : 2).map(d => RIMAS[(f + d) % RIMAS.length][(st.k + d) % 4]);
        st.pic = lead[0]; st.word = lead[1]; st.syl = good.map(g => g[1]); ts = good.concat(others); if (!AUTO) shuffle(ts);
      } else { const w = pickOf(FRASES); st.pic = w[0]; st.syl = w.slice(1); st.word = st.syl.join(''); ts = st.syl.slice(); if (AUTO) ts.reverse(); else do shuffle(ts); while (ts.join('') === st.word); }
      const gap = Math.min(160, 940 / ts.length);
      st.tiles = ts.map((t, i) => { const hx = 500 + (i - (ts.length - 1) / 2) * gap, e = Array.isArray(t) ? t[0] : ''; return { t: e ? t[1] : t, e, hx, x: hx, y: 640, slot: -1, c: COL[i % COL.length] }; });
      st.slots = st.syl.map(() => -1); if (pre) for (let j = 0; j < pre; j++) { st.slots[j] = j; st.tiles[j].slot = j; }
      next.hidden = true; flip.hidden = true; done.hidden = true; onward.hidden = true; publish();
      const hello = () => { api.say(a === 1 ? 'Aquí dice otra palabra. Cambia el orden de las sílabas para armar el dibujo.' : a === 2 ? 'Sube al tren las que terminan igual que la primera.' : 'Arma la frase. Escucha cómo suena.', true); if (a === 2) later(3200, () => api.hear(sound(st.word))); };
      later(500, hello);
    }
    function rhyme(i) {
      const tl = st.tiles[i]; api.hear(sound(tl.t));
      if (st.syl.includes(tl.t)) { const j = st.slots.indexOf(-1); st.slots[j] = i; tl.slot = j; api.sfx('drop'); publish(); if (!st.slots.includes(-1)) { st.phase = 'read'; publish(); later(900, () => { st.word2 = st.word; win(); }); } return; }
      st.miss++; st.shake = .45; api.sfx('oops'); publish();
      if (st.miss >= 3) { st.phase = 'show'; publish(); api.say('Mira cuáles terminan igual. Vamos con otra.'); st.syl.forEach((w, j) => { if (st.slots.includes(-1)) { const k = st.tiles.findIndex(x => x.t === w && x.slot < 0); const e = st.slots.indexOf(-1); if (k >= 0) { st.slots[e] = k; st.tiles[k].slot = e; } } }); return later(3600, newStage); }
      later(900, () => api.say('Esa termina distinto. Escucha el final.'));
    }
    function stageWin() {
      const a = at();
      later(900, () => {
        if (a === 1) api.discover('reves', '🔄', 'Palabra escondida', 'Algunas palabras esconden otra si cambias el orden: sopa y paso, lobo y bolo.');
        if (a === 2) api.discover('rima', '🎵', 'Terminan igual', 'Cuando dos palabras suenan igual al final, riman: gato y pato.');
        if (a === 3) api.discover('frase', '💬', 'Las palabras también tienen orden', 'Una frase se entiende cuando cada palabra está en su lugar.');
        next.hidden = false; done.hidden = false;
        if (st.count >= 3) { path.done(); onward.hidden = !path.more; }
      });
    }

    function newWord() {
      if (at()) return newStage();
      st.tok++; st.k = (st.k + 1) % order.length; const w = LIST[order[st.k]];
      st.pic = w[0]; st.syl = w.slice(1); st.word = st.syl.join(''); st.miss = 0; st.hot = -1; st.join = 0; st.swapped = false; st.phase = 'build';
      let ts = st.syl.slice();
      if (L >= 1) { const extra = POOL.filter(s => !st.syl.includes(s)); if (!AUTO) shuffle(extra); ts.push(extra[0], extra[1]); }
      if (AUTO) ts.reverse(); else do shuffle(ts); while (L === 0 && rnd(2) && ts.join('') === st.word);
      st.tiles = ts.map((t, i) => { const hx = 500 + (i - (ts.length - 1) / 2) * 160; return { t, hx, x: hx, y: 640, slot: -1, c: COL[i % COL.length] }; });
      st.slots = st.syl.map(() => -1); next.hidden = true; flip.hidden = true; done.hidden = true; onward.hidden = true; publish();
      const hello = () => { api.say('¿Qué dice el dibujo? Toca las sílabas para armarlo.', true); api.hear(sound(st.word)); };
      if (api.tip('how', 'Escucha la palabra. Toca las sílabas en orden para armarla.')) later(4300, hello); else later(500, hello);
    }
    function place(i) {
      const j = st.slots.indexOf(-1); if (j < 0) return;
      st.slots[j] = i; st.tiles[i].slot = j; api.sfx('tap'); api.hear(sound(st.tiles[i].t)); publish();
      if (!st.slots.includes(-1)) { st.phase = 'read'; publish(); later(750, check); }
    }
    function lift(j) { const i = st.slots[j]; if (i < 0) return; st.slots[j] = -1; st.tiles[i].slot = -1; api.sfx('pop'); publish(); }
    function clear() { st.slots = st.slots.map(() => -1); st.tiles.forEach(t => { t.slot = -1; }); st.hot = -1; }
    function read(extra) {   // lee en voz alta lo armado, iluminando cada casilla
      const b = st.slots.map(i => st.tiles[i].t);
      b.forEach((s, j) => later(j * 620, () => { st.hot = j; api.hear(sound(s)); }));
      later(b.length * 620 + 150, () => { st.hot = extra ? 99 : -1; if (extra) api.hear(sound(extra)); });
      return b.length * 620 + (extra ? 1250 : 300);
    }
    function check() {
      const b = st.slots.map(i => st.tiles[i].t), made = b.join('');
      const whole = at() === 3 ? '' : st.word;
      if (made === st.word) { api.say(b.map(sound).join(' ') + (whole ? ' ' + sound(whole) : ''), true); return later(read(whole), win); }
      const other = !at() && REV[st.word] && made === REV[st.word][1];
      if (other) {   // armó la palabra escondida: no cuenta como fallo
        const old = st.pic; st.pic = REV[st.word][0]; st.bounce = .6; api.sfx('star');
        return later(read(made), () => { api.say('¡Esa es otra palabra! Ahora arma la del dibujo.'); api.discover('reves', '🔄', 'Palabra escondida', 'Algunas palabras esconden otra si cambias el orden: sopa y paso, lobo y bolo.', () => { st.pic = old; clear(); st.phase = 'build'; publish(); }); });
      }
      api.say(b.map(sound).join(' '), true);
      later(read(), () => {
        st.miss++; st.shake = .45; api.sfx('oops');
        const same = b.slice().sort().join() === st.syl.slice().sort().join(); if (same) st.swapped = true;
        if (st.miss >= 3) return lose();
        if (at() === 3) { api.say('Suena raro. Prueba otro orden.'); clear(); st.phase = 'build'; return publish(); }
        api.say(same ? 'Son esas sílabas, pero en otro orden. Prueba otra vez.' : 'Hay una sílaba que no va. Toca el dibujo para oír la palabra.');
        clear(); st.phase = 'build'; publish();
      });
    }
    function win() {
      st.phase = 'won'; st.count++; st.join = .001; st.bounce = .8; api.sfx('good'); publish();
      for (let i = 0; i < 26; i++) st.fx.push({ x: 500 + (Math.random() - .5) * 300, y: 300, vx: (Math.random() - .5) * 420, vy: -160 - Math.random() * 320, c: COL[i % COL.length], life: 1 + Math.random() * .8 });
      if (at()) { api.say(at() === 2 ? '¡Todas riman!' : at() === 3 ? '¡Esa frase se entiende!' : '¡Encontraste la escondida!'); return stageWin(); }
      api.say(st.count === 5 ? '¡Cinco palabras armadas! Puedes seguir o terminar.' : '¡La armaste!');
      later(900, () => {
        api.discover('primera', '🧩', 'Sílabas que se juntan', 'Las palabras se arman con pedacitos que suenan: las sílabas.');
        if (st.swapped) api.discover('orden', '🔀', 'El orden importa', 'Las mismas sílabas en otro orden suenan distinto y ya no dicen lo mismo.');
        if (st.syl.length === 3) api.discover('tres', '👏', 'Palabras largas', 'Hay palabras de dos sílabas y de tres. Puedes contarlas con palmadas.');
        if (L >= 1 && st.count >= 3) api.discover('intrusa', '🕵️', 'La sílaba intrusa', 'Escuchar bien cada sílaba ayuda a dejar fuera la que no va.');
        if (st.count >= 5) api.discover('cinco', '⭐', 'Cinco palabras', 'Armaste cinco palabras escuchando sus sílabas.');
        if (st.count >= 3 && !path.isDone(0)) path.done();
        onward.hidden = !(st.count >= 3 && path.more);
        next.hidden = false; done.hidden = false; flip.hidden = !REV[st.word];
      });
    }
    function lose() {
      st.phase = 'show'; clear(); publish(); api.sfx('crash'); api.say('Tres intentos. Perdiste esta palabra. Mira cómo se arma.');
      later(3600, () => {
        clear(); st.syl.forEach((s, j) => { const i = st.tiles.findIndex(t => t.t === s && t.slot < 0); st.slots[j] = i; st.tiles[i].slot = j; });
        later(read(st.word) + 900, newWord);
      });
    }
    const next = api.button('➡️', 'Otra palabra', () => { api.sfx('tap'); newWord(); }, 'go');
    const flip = api.button('🔄', 'Al revés', () => {
      flip.hidden = true; st.slots.reverse(); st.slots.forEach((i, j) => { st.tiles[i].slot = j; }); st.pic = REV[st.word][0]; st.bounce = .6; api.sfx('whoosh');
      const t = read(REV[st.word][1]); api.say(st.slots.map(i => sound(st.tiles[i].t)).join(' ') + ' ' + sound(REV[st.word][1]), true);
      later(t, () => api.discover('reves', '🔄', 'Palabra escondida', 'Algunas palabras esconden otra si cambias el orden: sopa y paso, lobo y bolo.'));
    });
    const done = api.button('🏠', 'Terminar', () => api.home());
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    path = api.path(STAGES, () => { st.k = -1; st.count = 0; newWord(); });
    next.hidden = flip.hidden = done.hidden = onward.hidden = true; api.controls.append(path.button, next, flip, onward, done);
    st.seed = AUTO ? 0 : rnd(8);

    const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
    const emo = (ctx, e, x, y, s) => { ctx.font = s + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(e, x, y + s * .35); };
    const txt = (ctx, t, x, y, s, col) => { ctx.font = '800 ' + s + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y + s * .35); };

    const scene = api.scene({
      label: 'Un dibujo arriba, casillas vacías en el centro y fichas con sílabas abajo. Toca el dibujo para oír la palabra y las fichas para armarla',
      down(x, y) {
        if (y < 235 && Math.abs(x - 500) < 150) { st.bounce = .4; if (at() === 3) return; return api.hear(sound(at() ? st.word : st.phase === 'won' && st.pic !== LIST[order[st.k]][0] ? REV[st.word][1] : st.word)); }
        if (st.phase !== 'build') return;
        if (y > 430) { const i = st.tiles.findIndex(t => t.slot < 0 && Math.abs(x - t.hx) < 76); if (i >= 0) (at() === 2 ? rhyme : place)(i); return; }
        if (at() === 2) return;
        if (y > 250 && y < 385) { const n = st.slots.length; for (let j = 0; j < n; j++) if (Math.abs(x - slotX(j, n)) < 80) return lift(j); }
      },
      draw(ctx, t, dt) {
        st.bounce = Math.max(0, st.bounce - dt); st.shake = Math.max(0, st.shake - dt); if (st.join > 0) st.join = Math.min(1, st.join + dt * 2.5);
        const g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#e8f6ff'); g.addColorStop(1, '#fff3d6'); ctx.fillStyle = g; ctx.fillRect(-600, -300, 2200, 1200);
        ctx.fillStyle = '#f7e3bd'; ctx.fillRect(-600, 420, 2200, 600); line(ctx, 3, 'rgba(22,38,74,.25)'); ctx.beginPath(); ctx.moveTo(-600, 420); ctx.lineTo(1600, 420); ctx.stroke();
        /* dibujo de la palabra (tocarlo la repite) */
        const by = Math.sin(st.bounce * 14) * st.bounce * 26;
        line(ctx); ctx.fillStyle = '#fff'; A.rr(ctx, 370, 22, 260, 206, 26); ctx.fill(); ctx.stroke();
        emo(ctx, st.pic, 500, 118 - Math.abs(by), 128); emo(ctx, '🔊', 600, 196, 26);
        /* casillas */
        const n = st.slots.length, sh = st.shake > 0 ? Math.sin(t * 60) * 7 : 0;
        for (let j = 0; j < n; j++) if (st.slots[j] < 0) { const x = slotX(j, n) + sh; ctx.setLineDash([10, 8]); ctx.fillStyle = 'rgba(255,255,255,.7)'; line(ctx, 4, '#8d99ae'); A.rr(ctx, x - 70, 262, 140, 110, 18); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); }
        for (let i = 0; i < 3; i++) if (i < st.miss) emo(ctx, '❌', 860 + i * 40, 318, 26);
        /* fichas: vuelan a su casilla o a la bandeja */
        st.tiles.forEach((tl, i) => {
          const tx = tl.slot >= 0 ? slotX(tl.slot, n) + sh : tl.hx, ty = tl.slot >= 0 ? 317 : 490 + Math.sin(t * 2.4 + i) * 3, k = Math.min(1, dt * 14);
          tl.x += (tx - tl.x) * k; tl.y += (ty - tl.y) * k;
          const hot = tl.slot >= 0 && (st.hot === tl.slot || st.hot === 99), s = hot ? 1.12 : 1;
          ctx.save(); ctx.translate(tl.x, tl.y); ctx.scale(s, s);
          ctx.fillStyle = 'rgba(22,38,74,.18)'; A.rr(ctx, -66, -46, 140, 104, 18); ctx.fill();
          ctx.fillStyle = hot ? '#fff' : tl.c; line(ctx, hot ? 6 : 4, hot ? '#ff7a00' : INK); A.rr(ctx, -70, -52, 140, 104, 18); ctx.fill(); ctx.stroke();
          if (tl.e) { emo(ctx, tl.e, 0, -10, 56); txt(ctx, tl.t, 0, 34, 26); }
          else { let px = tl.t.length > 2 ? 52 : 62; ctx.font = '800 ' + px + 'px system-ui, sans-serif'; px = Math.min(px, px * 126 / Math.max(126, ctx.measureText(tl.t).width)); txt(ctx, tl.t, 0, 0, Math.round(px)); }
          ctx.restore();
        });
        /* progreso de la sesión: cinco palabras */
        for (let i = 0; i < 5; i++) { ctx.fillStyle = i < st.count ? '#2fbf71' : '#fff'; line(ctx, 3); ctx.beginPath(); ctx.arc(34 + i * 30, 34, 10, 0, 7); ctx.fill(); ctx.stroke(); }
        st.fx = st.fx.filter(p => (p.life -= dt) > 0); for (const p of st.fx) { p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      }
    });
    newWord();
    return { destroy() { st.tok++; scene.destroy(); } };
  }
});
