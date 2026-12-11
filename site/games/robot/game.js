/* El robot confundido — ¿Cómo se le dan instrucciones a un robot?
   Modelo: un programa es una lista ordenada de pasos; el robot los ejecuta uno por uno, literalmente, sin adivinar.
   Depurar = encontrar el paso que falla y cambiarlo. Repetir (×n) = un bucle. Ver docs/scientific-sources.md */
WE.register('robot', {
  mount(api) {
    const L = api.level, INK = '#16264a';   // 0 Explorador · 1 Inventor · 2 Científico
    const MAPS = [
      [['......', '......', 'R..*..', '......'], ['......', '...*..', '......', 'R.....'], ['......', '.#....', 'R#.*..', '......'], ['...#..', 'R..#.*', '......', '......'], ['....*.', '.##...', 'R.....', '......']],
      [['...*..', '.##...', 'R....*', '......'], ['*.#...', '..#.*.', 'R.#...', '......'], ['*....*', '......', 'R.....', '......'], ['..*...', '.#.#..', 'R...*.', '......'], ['.....*', '.###..', 'R..*..', '......']],
      [['......', '......', 'R....*', '......'], ['.....*', '......', '......', 'R.....'], ['..*...', '.##...', 'R##..*', '......'], ['......', '.....*', '......', 'R.....'], ['*.....', '......', '......', 'R....*']]
    ][L];
    const MAX = [10, 12, 4][L], REP = L === 2, C = 100, GX = 200, GY = 30, W = 6, H = 4, SY = 455, SW = Math.min(76, 900 / MAX), SX = 500 - MAX * SW / 2;
    const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const st = { m: 0, free: false, rock: new Set(), star: new Set(), got: new Set(), start: [0, 0], x: 0, y: 0, prog: [], run: null, bad: -1, cur: -1, face: 0, wob: 0 };
    const key = (x, y) => x + ',' + y, blocked = (x, y) => x < 0 || y < 0 || x >= W || y >= H || st.rock.has(key(x, y));

    function load(i) {
      st.m = i; st.rock.clear(); st.star.clear(); st.prog = []; st.bad = -1;
      const v = api.bag('m' + i, 3), rows = v === 1 ? MAPS[i].slice().reverse() : v === 2 ? MAPS[i].map(r => [...r].reverse().join('')) : MAPS[i];   // variante: mismo mapa volteado o en espejo
      rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') st.rock.add(key(x, y)); if (c === '*') st.star.add(key(x, y)); if (c === 'R') st.start = [x, y]; }));
      home();
    }
    function home() { st.x = st.start[0]; st.y = st.start[1]; st.got.clear(); st.run = null; st.cur = -1; st.face = 0; go.disabled = false; }
    const steps = () => st.prog.flatMap((p, slot) => Array(p.n).fill({ d: p.d, slot }));

    function add(d) {
      if (st.run) return; st.bad = -1;
      const last = st.prog[st.prog.length - 1];
      if (REP && last && last.d === d && last.n < 5) last.n++;
      else if (st.prog.length < MAX) st.prog.push({ d, n: 1 });
      else { api.sfx('oops'); api.say(REP ? 'Solo caben cuatro instrucciones. Toca la misma flecha varias veces para repetirla.' : 'No caben más instrucciones. Borra una para cambiarla.'); return; }
      api.sfx('tap');
    }
    function del() { if (st.run || !st.prog.length) return; const p = st.prog[st.prog.length - 1]; if (p.n > 1) p.n--; else st.prog.pop(); st.bad = -1; api.sfx('tap'); }

    function start() {
      if (st.run) return;
      if (!st.prog.length) { api.say('Primero dale instrucciones al robot con las flechas.'); return; }
      if (!st.star.size) { api.say('Pon al menos una estrella en el mapa.'); return; }
      home(); st.bad = -1; go.disabled = true; api.sfx('go'); st.run = { s: steps(), k: 0, t: 0, to: null }; next();
    }
    function next() {
      const r = st.run; if (r.k >= r.s.length) return end();
      const d = DIR[r.s[r.k].d], tx = st.x + d[0], ty = st.y + d[1]; st.cur = r.s[r.k].slot;
      if (blocked(tx, ty)) return crash(r.s[r.k].slot);
      r.to = [tx, ty]; r.from = [st.x, st.y]; r.t = 0;
    }
    function retry(text, slot) {
      st.run.to = null; st.run.wait = true; st.bad = slot; st.face = 1; st.wob = 1; api.sfx('oops'); api.say(text);
      api.discover('error', '🐞', 'Cazar el error', 'Cuando un programa falla, los programadores buscan el paso equivocado y lo cambian. Eso se llama depurar.');
      api.after(1700, home);
    }
    const crash = slot => retry('El robot chocó en este paso. Cambia esa instrucción y prueba otra vez.', slot);
    function end() {
      if (st.got.size < st.star.size) return retry('El robot hizo justo lo que le dijiste, pero no llegó a todas las estrellas. ¿Qué paso falta?', -1);
      st.run.to = null; st.run.wait = true; st.face = 2; st.cur = -1; api.sfx('good');
      const cont = () => api.after(1600, () => {
        if (st.free || st.m + 1 >= MAPS.length) { st.free = true; home(); st.prog = []; api.say('¡Completaste los mapas! Ahora inventa el tuyo: toca las casillas para poner rocas y estrellas.'); }
        else { load(st.m + 1); api.say('Mapa nuevo. ¿Qué camino tomará el robot?'); }
      });
      if (!api.has('orden')) api.discover('orden', '🤖', 'Paso a paso', 'Un programa es una lista de pasos en orden. El robot los sigue uno por uno, sin adivinar lo que querías.', cont);
      else if (L === 1 && !api.has('camino')) api.discover('camino', '🧭', 'Hay más de un camino', 'Tu camino funciona, y hay otros que también. Los programadores comparan caminos para elegir el más corto.', cont);
      else if (REP && st.prog.some(p => p.n > 1) && !api.has('repetir')) api.discover('repetir', '🔁', 'Repetir ahorra pasos', 'En vez de escribir la misma flecha muchas veces, le dices al robot cuántas veces repetirla. Eso es un bucle.', cont);
      else { api.say('¡Llegó! Tu programa funciona.'); cont(); }
    }

    function tap(x, y) {
      if (st.run) return;
      if (y >= SY && y <= SY + SW && x >= SX) { const i = Math.floor((x - SX) / SW); if (i < st.prog.length) { st.prog.splice(i, 1); st.bad = -1; api.sfx('tap'); } return; }
      if (!st.free) return;
      const cx = Math.floor((x - GX) / C), cy = Math.floor((y - GY) / C), k = key(cx, cy);
      if (cx < 0 || cy < 0 || cx >= W || cy >= H || (cx === st.start[0] && cy === st.start[1])) return;
      if (st.rock.has(k)) { st.rock.delete(k); st.star.add(k); } else if (st.star.has(k)) st.star.delete(k); else st.rock.add(k);
      api.sfx('pop');
    }

    /* ---------- dibujo ---------- */
    function arrow(ctx, x, y, d, s, col) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(d * Math.PI / 2); ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .8, -s * .1); ctx.lineTo(s * .32, -s * .1); ctx.lineTo(s * .32, s); ctx.lineTo(-s * .32, s); ctx.lineTo(-s * .32, -s * .1); ctx.lineTo(-s * .8, -s * .1); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    function starShape(ctx, x, y, r, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2) * .15); ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    function bot(ctx, x, y, t) {
      ctx.save(); ctx.translate(x + Math.sin(t * 50) * 5 * st.wob, y); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.fillStyle = INK; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 22, 32, 9, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -44); ctx.stroke(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(0, -46, 6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3aa0e8'; WE.art.rr(ctx, -32, -30, 64, 60, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#eaf6ff'; WE.art.rr(ctx, -24, -22, 48, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      if (st.face === 2) { ctx.lineWidth = 3; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 11, -5, 6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
      else for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 11, -8, st.face === 1 ? 6 : 4.5, 0, 7); ctx.fill(); }
      if (st.face === 1) { ctx.font = '700 34px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e63946'; ctx.fillText('?', 34, -40); }
      ctx.fillStyle = '#ffc93c'; WE.art.rr(ctx, -12, 14, 24, 8, 3); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    const cx = x => GX + x * C + C / 2, cy = y => GY + y * C + C / 2;

    const mk = (d, name) => { const b = api.button(['⬆️', '➡️', '⬇️', '⬅️'][d], '', () => add(d)); b.setAttribute('aria-label', name); return b; };
    const go = api.button('▶️', 'Probar', start, 'go'), bdel = api.button('⌫', 'Borrar', del);
    api.controls.append(mk(3, 'Izquierda'), mk(0, 'Arriba'), mk(2, 'Abajo'), mk(1, 'Derecha'), bdel, go);

    const scene = api.scene({
      label: 'Cuadrícula con un robot, rocas y estrellas. Abajo, la lista de instrucciones',
      down: tap,
      draw(ctx, t, dt) {
        const r = st.run; st.wob = Math.max(0, st.wob - dt * 1.5);
        if (r && r.to) {
          r.t += dt / .36;
          if (r.t >= 1) {
            st.x = r.to[0]; st.y = r.to[1]; r.to = null; const k = key(st.x, st.y);
            if (st.star.has(k) && !st.got.has(k)) { st.got.add(k); api.sfx('star'); }
            r.k++; next();
          }
        }
        ctx.fillStyle = '#dff3e4'; ctx.fillRect(0, 0, 1000, 600);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          ctx.fillStyle = (x + y) % 2 ? '#c9ecd2' : '#b5e3c1'; WE.art.rr(ctx, GX + x * C + 3, GY + y * C + 3, C - 6, C - 6, 12); ctx.fill();
          const k = key(x, y);
          if (st.rock.has(k)) { ctx.fillStyle = '#8d99ae'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx(x), cy(y) + 6, 36, 28, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#aab4c5'; ctx.beginPath(); ctx.ellipse(cx(x) - 10, cy(y) - 4, 12, 7, -.4, 0, 7); ctx.fill(); }
          if (st.star.has(k) && !st.got.has(k)) starShape(ctx, cx(x), cy(y), 28, t + x);
        }
        if (L === 0 && !r && st.prog.length) { // vista previa del camino (solo Explorador)
          let px = st.start[0], py = st.start[1]; ctx.strokeStyle = 'rgba(22,38,74,.45)'; ctx.lineWidth = 6; ctx.setLineDash([4, 14]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx(px), cy(py));
          for (const s of steps()) { const d = DIR[s.d]; if (blocked(px + d[0], py + d[1])) break; px += d[0]; py += d[1]; ctx.lineTo(cx(px), cy(py)); }
          ctx.stroke(); ctx.setLineDash([]);
        }
        let bx = cx(st.x), by = cy(st.y);
        if (r && r.to) { const e = r.t * r.t * (3 - 2 * r.t); bx = cx(r.from[0] + (r.to[0] - r.from[0]) * e); by = cy(r.from[1] + (r.to[1] - r.from[1]) * e); }
        bot(ctx, bx, by, t);
        /* tira del programa */
        for (let i = 0; i < MAX; i++) {
          const x = SX + i * SW, p = st.prog[i], s = SW - 8;
          ctx.lineWidth = 4; ctx.strokeStyle = i === st.bad ? '#e63946' : INK; ctx.fillStyle = !p ? 'rgba(255,255,255,.55)' : i === st.bad ? '#ffd0d0' : i === st.cur ? '#fff3b0' : '#fff';
          if (!p) ctx.setLineDash([6, 8]); WE.art.rr(ctx, x + 4, SY + (i === st.bad ? Math.sin(t * 12) * 3 : 0), s, s, 12); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
          if (!p) continue;
          arrow(ctx, x + SW / 2, SY + s / 2 - (p.n > 1 ? 8 : 0), p.d, s * (p.n > 1 ? .26 : .32), '#3aa0e8');
          if (p.n > 1) { ctx.fillStyle = INK; ctx.font = '800 22px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('×' + p.n, x + SW / 2, SY + s - 6); }
        }
      }
    });

    load(0);
    api.say(L === 0 ? 'El robot solo hace lo que tú le dices. Usa las flechas para llevarlo a la estrella y toca probar.'
      : L === 1 ? 'Ahora hay rocas y dos estrellas. Piensa el camino completo antes de tocar probar.'
        : 'Solo caben cuatro instrucciones. Toca la misma flecha varias veces para repetirla.');
    return { destroy() { scene.destroy(); } };
  }
});
