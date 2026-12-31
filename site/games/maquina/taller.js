/* La máquina loca — «Taller de reacciones» (WE.taller). Diseño del adulto: docs/taller-de-reacciones.md.
   Cada etapa es una máquina con una o dos decisiones. Antes de arrancar se elige; al arrancar la máquina corre sola.
   Si falla, queda en pausa en la falla, da una pista y «Rebobinar» vuelve a las piezas. Sin reloj ni puntos.
   Cada etapa = { id, icon, name, say, picks, sim(p), draw(ctx, t, p, R) }:
     sim(p) es puro: dice si funciona, por qué no (why) y a qué segundo pasa cada cosa; draw solo lo dibuja en el segundo t.
   Las cantidades se ven y se cuentan: bloques de altura, vueltas, segundos en la regla de arriba.
   Biblioteca de elementos (se reutilizan entre etapas): regla de segundos, canica, rampa, tijera, hilo, globo, campana,
   base de rebote, muro, vidrio, cesta, cinta, electroimán, rampa que se retira, cajas, pistas, espiral, puerta,
   depósitos y tanque de agua por litros, corcho, grifo, balde, polea y pesos por cuadros. */
(() => {
  const WE = window.WE, INK = '#16264a';
  /* ---------- elementos: dibujo ---------- */
  const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
  const rr = (ctx, x, y, w, h, r, fill) => { WE.art.rr(ctx, x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.stroke(); };
  const txt = (ctx, s, x, y, size, col) => { ctx.font = '800 ' + size + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || INK; ctx.fillText(s, x, y); ctx.textBaseline = 'alphabetic'; };
  const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function wall(ctx) {
    ctx.fillStyle = '#f6edd9'; ctx.fillRect(0, 0, 1000, 600); ctx.fillStyle = '#e3d6ba';
    for (let y = 100; y < 540; y += 55) for (let x = 40; x < 1000; x += 55) { ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
    line(ctx); ctx.fillStyle = '#b98a5a'; ctx.fillRect(0, 540, 1000, 60); ctx.beginPath(); ctx.moveTo(0, 540); ctx.lineTo(1000, 540); ctx.stroke();
  }
  function ball(ctx, x, y, r, col, steel) {
    line(ctx); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(x - r * .35, y - r * .35, r * .28, 0, 7); ctx.fill();
    if (steel) { line(ctx, 3, '#5a6785'); ctx.beginPath(); ctx.arc(x, y, r * .55, .4, 2); ctx.stroke(); }
  }
  /* hueco sin decidir */
  function slot(ctx, x, y, w, h) { ctx.save(); line(ctx, 4, '#7d6a4a'); ctx.setLineDash([10, 9]); ctx.fillStyle = 'rgba(255,255,255,.5)'; WE.art.rr(ctx, x - w / 2, y - h / 2, w, h, 12); ctx.fill(); ctx.stroke(); ctx.restore(); txt(ctx, '?', x, y + 2, Math.min(w, h) * .6, '#7d6a4a'); }
  /* regla de segundos: n bolitas numeradas que se llenan; marks = [[segundo, dibujo]] */
  const CX0 = 130, CX1 = 870, clockX = (s, n) => lerp(CX0, CX1, s / n);
  function clock(ctx, t, n, marks) {
    line(ctx, 8, '#cbb994'); ctx.beginPath(); ctx.moveTo(CX0, 46); ctx.lineTo(CX1, 46); ctx.stroke();
    if (t > 0) { line(ctx, 8, '#ffb703'); ctx.beginPath(); ctx.moveTo(CX0, 46); ctx.lineTo(clockX(Math.min(t, n), n), 46); ctx.stroke(); }
    for (let i = 0; i <= n; i++) { line(ctx, 3); ctx.fillStyle = t >= i ? '#ffd166' : '#fff'; ctx.beginPath(); ctx.arc(clockX(i, n), 46, 15, 0, 7); ctx.fill(); ctx.stroke(); txt(ctx, String(i), clockX(i, n), 47, 17); }
    for (const [s, e, row] of marks || []) { ctx.font = '24px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(e, clockX(s, n), 92 + (row || 0) * 28); line(ctx, 3, '#7d6a4a'); ctx.beginPath(); ctx.moveTo(clockX(s, n), 62); ctx.lineTo(clockX(s, n), 70); ctx.stroke(); }
  }
  function ramp(ctx, x, y, dir) { line(ctx); ctx.fillStyle = '#4fb0e8'; ctx.beginPath(); ctx.moveTo(x - 62, y + 34); ctx.lineTo(x + 62, y + 34); ctx.lineTo(x - dir * 62, y - 34); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  /* tijera horizontal: pivote en (x,y); mango hacia el lado `side` (-1 izquierda), hojas hacia el otro; shut 0..1 */
  function scissors(ctx, x, y, side, shut) {
    const a = lerp(.42, .04, shut);
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(x, y); ctx.rotate(s * a * side); line(ctx, 9, '#8d99ae'); ctx.beginPath(); ctx.moveTo(side * 6, 0); ctx.lineTo(-side * 74, 0); ctx.stroke(); line(ctx, 3); ctx.beginPath(); ctx.moveTo(side * 6, -4); ctx.lineTo(-side * 74, -1); ctx.stroke();
      line(ctx, 7, '#e63946'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(side * 52, 0); ctx.stroke(); ctx.beginPath(); ctx.ellipse(side * 78, 0, 28, 17, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    line(ctx); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.stroke();
  }
  function balloon(ctx, x, y, col) { line(ctx); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, 38, 48, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 8, y + 56); ctx.lineTo(x, y + 47); ctx.lineTo(x + 8, y + 56); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(x - 14, y - 18, 8, 13, -.4, 0, 7); ctx.fill(); }
  function bell(ctx, x, y, swing) { ctx.save(); ctx.translate(x, y - 34); ctx.rotate(swing); line(ctx); ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.moveTo(-34, 44); ctx.quadraticCurveTo(-30, -8, 0, -8); ctx.quadraticCurveTo(30, -8, 34, 44); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(0, 52, 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); line(ctx, 5); ctx.beginPath(); ctx.moveTo(x, y - 62); ctx.lineTo(x, y - 42); ctx.stroke(); }
  function blocks(ctx, x, n, col, B) { for (let i = 0; i < n; i++) { line(ctx, 3); rr(ctx, x - 24, 540 - (i + 1) * B + 2, 48, B - 4, 8, col); } }
  const sparks = (ctx, x, y, t) => { line(ctx, 4, '#ff7f50'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + t * 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); ctx.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); ctx.stroke(); } };
  /* posición por tramos: keys = [[t, x, y, 'f' si cae (acelera)]] */
  function along(keys, t) {
    if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; const u = (t - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], b[3] === 'f' ? u * u : u)]; }
    const z = keys[keys.length - 1]; return [z[1], z[2]];
  }

  const STAGES = [];
  /* ===== 1 · El hilo del timbre: cortar y ascender ===== */
  STAGES.push({
    id: 'hilo', icon: '🔔', name: 'El hilo del timbre', n: 1, secs: 4,
    say: 'Haz sonar la campana con el globo. El globo está atado. La tijera solo corta si algo le pega al mango rojo.',
    picks: [{ k: 'rampa', label: 'Rampa', opts: [['↙️', '', 'izq', 'Rampa que baja a la izquierda'], ['↘️', '', 'der', 'Rampa que baja a la derecha']] }, { k: 'mango', label: 'Mango de la tijera', opts: [['🔴✂️', '', 'izq', 'Mango a la izquierda'], ['✂️🔴', '', 'der', 'Mango a la derecha']] }],
    sim(p) {
      const keys = [[0, 200, 120], [.5, 200, 258, 'f']];
      if (p.rampa === 'izq') { keys.push([.9, 132, 318], [1.2, 100, 522, 'f'], [2.2, -40, 522]); return { ok: false, why: 'lado', at: 2.2, keys, hint: 'La canica rodó para el otro lado. La tijera está a la derecha.' }; }
      keys.push([.9, 268, 318], [1.2, 300, 522, 'f']);
      if (p.mango === 'der') { keys.push([2.3, 548, 522]); return { ok: false, why: 'hojas', at: 2.3, keys, hint: 'La canica tocó las hojas. La tijera solo se cierra si le pegan al mango.' }; }
      keys.push([2, 498, 522]); return { ok: true, at: 3.4, cut: 2, keys };
    },
    draw(ctx, t, p, R) {
      wall(ctx); clock(ctx, t, 4);
      const X = 640, cut = R && R.cut != null && t >= R.cut, up = cut ? clamp((t - R.cut - .1) / 1.3, 0, 1) : 0, by = lerp(390, 236, up * up * (3 - 2 * up)), rung = R && R.ok && t >= R.at;
      bell(ctx, X, 150, rung ? Math.sin(t * 22) * .28 : 0); if (rung) sparks(ctx, X, 130, t);
      line(ctx, 3, '#7d6a4a'); ctx.beginPath(); ctx.moveTo(X, by + 56); ctx.lineTo(X + (cut ? Math.sin(t * 9) * 6 : 0), cut ? by + 120 : 540); ctx.stroke(); if (cut) { ctx.beginPath(); ctx.moveTo(X, 540); ctx.lineTo(X, 500); ctx.stroke(); }
      balloon(ctx, X, by, '#ff7f50'); line(ctx); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(X, 540, 8, 0, 7); ctx.fill(); ctx.stroke();
      rr(ctx, 110, 352, 180, 18, 6, '#c98f52');
      if (p.rampa) ramp(ctx, 200, 318, p.rampa === 'der' ? 1 : -1); else slot(ctx, 200, 318, 130, 70);
      if (p.mango) scissors(ctx, p.mango === 'izq' ? X - 30 : X + 30, 512, p.mango === 'izq' ? -1 : 1, cut ? 1 : 0); else slot(ctx, X, 512, 230, 50);
      const m = R ? along(R.keys, t) : [200, 120]; ball(ctx, m[0], m[1], 18, '#3aa0e8');
    }
  });
  /* ===== 4 · Ni piso ni techo: rebotar y apuntar. Alturas en bloques: muro 3, vidrio a 5; las bases llegan a 2, 4 y 6 ===== */
  const B = 62, FLY = 1.6;
  STAGES.push({
    id: 'rebote', icon: '🏀', name: 'Ni piso ni techo', n: 4, secs: 3,
    say: 'Encesta la pelota sin tocar el muro ni el vidrio. Cuenta los bloques: ¿hasta dónde sube cada base?',
    picks: [{ k: 'base', label: 'Base', opts: [['🟩', '2', 2, 'Base blanda: sube 2 bloques'], ['🟨', '4', 4, 'Base media: sube 4 bloques'], ['🟥', '6', 6, 'Base dura: sube 6 bloques']] }, { k: 'lado', label: 'Apunta', opts: [['⬅️', '', 'izq', 'Apunta a la izquierda'], ['➡️', '', 'der', 'Apunta a la derecha']] }],
    pos(p, t) { if (t <= .5) return [200, lerp(120, 500, (t / .5) * (t / .5))]; const u = (t - .5) / FLY, h = p.base * B - 40; return [200 + (p.lado === 'der' ? 1 : -1) * 640 * u, 500 - 4 * h * u * (1 - u)]; },
    sim(p) {
      const h = p.base * B - 40, T = u => .5 + u * FLY;
      if (p.lado === 'izq') return { ok: false, why: 'lado', at: T(.36), hint: 'La pelota salió para el otro lado. La cesta está a la derecha.' };
      if (p.base === 2) return { ok: false, why: 'muro', at: T(282 / 640), hint: 'Subió 2 bloques y el muro mide 3. No alcanzó a pasar.' };
      if (p.base === 6) { const u = (1 - Math.sqrt(1 - (500 - 258) / h)) / 2; return { ok: false, why: 'vidrio', at: T(u), hint: 'Subió 6 bloques y el vidrio está a 5. ¡Chocó con el vidrio!' }; }
      return { ok: true, at: T(1) };
    },
    draw(ctx, t, p, R) {
      wall(ctx);
      for (let i = 1; i <= 6; i++) { line(ctx, 2, '#cbb994'); ctx.beginPath(); ctx.moveTo(60, 540 - i * B); ctx.lineTo(940, 540 - i * B); ctx.stroke(); txt(ctx, String(i), 34, 540 - i * B, 22, '#7d6a4a'); }
      const broke = R && R.why === 'vidrio' && t >= R.at;
      line(ctx, 5); ctx.beginPath(); ctx.moveTo(330, 540 - 5 * B); ctx.lineTo(330, 100); ctx.moveTo(710, 540 - 5 * B); ctx.lineTo(710, 100); ctx.stroke();
      ctx.fillStyle = 'rgba(190,235,255,.8)'; line(ctx, 3); rr(ctx, 330, 540 - 5 * B - 10, 380, 10, 4, 'rgba(190,235,255,.85)');
      if (broke) { line(ctx, 3); ctx.beginPath(); for (const [a, b] of [[-30, -22], [26, -26], [-12, 20], [34, 14]]) { ctx.moveTo(353, 540 - 5 * B - 5); ctx.lineTo(353 + a, 540 - 5 * B - 5 + b); } ctx.stroke(); }
      blocks(ctx, 520, 3, '#9fb7c9', B);
      line(ctx); ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.moveTo(785, 450); ctx.lineTo(795, 540); ctx.lineTo(885, 540); ctx.lineTo(895, 450); ctx.stroke(); ctx.globalAlpha = .35; ctx.fill(); ctx.globalAlpha = 1;
      if (p.base) { const n = p.base, col = { 2: '#7ed492', 4: '#ffd166', 6: '#f28482' }[n], dir = p.lado === 'izq' ? -1 : p.lado === 'der' ? 1 : 0;
        ctx.save(); ctx.translate(200, 530); ctx.rotate(dir * -.12); line(ctx, 4, '#5a6785'); ctx.beginPath(); for (let i = 0; i <= n; i++) ctx.lineTo((i % 2 ? 26 : -26) * (i && i < n ? 1 : 0), 10 - 16 * i / n); ctx.stroke(); line(ctx); rr(ctx, -52, -22, 104, 16, 7, col); ctx.restore();
        ctx.globalAlpha = .55; for (let i = 0; i < n; i++) { line(ctx, 2); rr(ctx, 86, 540 - (i + 1) * B + 6, 36, B - 12, 7, col); } ctx.globalAlpha = 1;
        if (dir) { txt(ctx, dir > 0 ? '➡' : '⬅', 200 + dir * 92, 500, 34, '#7d6a4a'); } else slot(ctx, 200, 440, 90, 60);
      } else slot(ctx, 200, 520, 130, 44);
      const stop = R && !R.ok ? Math.min(t, R.at) : R && t > R.at ? R.at : t, q = R ? this.pos(p, Math.max(0, stop)) : [200, 120];
      let y = q[1]; if (R && R.ok && t > R.at) y = Math.min(505, 500 + (t - R.at) * 60); if (R && !R.ok && t > R.at && R.why !== 'lado') y = Math.min(522, q[1] + (t - R.at) * (t - R.at) * 900);
      ball(ctx, q[0], y, 18, '#ff7f50');
    }
  });
  /* ===== 5 · La aduana magnética: atraer y separar ===== */
  STAGES.push({
    id: 'aduana', icon: '🧲', name: 'La aduana magnética', n: 5, secs: 7,
    say: 'Guarda la bola de acero en la caja gris y la de madera en la amarilla. El imán sostiene el acero hasta que cortes la corriente. Mira la regla: ¿cuándo se va la rampa?',
    picks: [{ k: 'corte', label: 'Cortar la corriente', opts: [['⚡', '2½', 2.5, 'Cortar la corriente a los 2 segundos y medio'], ['⚡', '3', 3, 'Cortar la corriente a los 3 segundos'], ['⚡', '6', 6, 'Cortar la corriente a los 6 segundos']] }],
    sim(p) { return p.corte < 5 ? { ok: false, why: 'rampa', at: p.corte + .9, hint: 'El acero cayó cuando la rampa todavía estaba, y rodó a la caja amarilla. La rampa se va a los 5.' } : { ok: true, at: p.corte + .6 }; },
    draw(ctx, t, p, R) {
      wall(ctx); clock(ctx, t, 7, [[2, '🔘'], [4, '🟤'], [5, '📐'], ...(p.corte ? [[p.corte, '⚡', 1]] : [])]);
      const EDGE = 560, V = 110, tt = Math.max(0, t), on = !p.corte || t < p.corte;
      line(ctx); rr(ctx, 100, 318, 470, 30, 15, '#8fb7c9'); for (let x = 120; x < 540; x += 44) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + ((tt * V) % 44), 333, 7, 0, 7); ctx.fill(); ctx.stroke(); }
      /* rampa amarilla: del borde de la cinta a la caja amarilla; a los 5 se descuelga */
      const gone = clamp((t - 5) / .4, 0, 1); ctx.save(); ctx.translate(772, 446); ctx.rotate(.43 + gone * 1.1); line(ctx); rr(ctx, -218, -9, 218, 18, 8, '#ffc93c'); ctx.restore(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(772, 446, 7, 0, 7); ctx.fill(); ctx.stroke();
      rr(ctx, 555, 130, 110, 44, 10, on ? '#ff7f50' : '#b9b2a4'); rr(ctx, 555, 174, 26, 26, 5, '#8fb7c9'); rr(ctx, 639, 174, 26, 26, 5, '#8fb7c9'); if (on) { line(ctx, 3, '#ff7f50'); for (const r of [34, 52]) { ctx.beginPath(); ctx.arc(610, 205, r, .5, 2.64); ctx.stroke(); } }
      if (!p.corte) slot(ctx, 720, 152, 60, 44);
      /* madera: llega al borde a los 4 y baja por la rampa */
      const w = along([[0, EDGE - 4 * V, 300], [4, EDGE, 300], [4.15, 590, 340, 'f'], [4.75, 760, 418], [4.95, 835, 464, 'f']], tt); ball(ctx, w[0], w[1], 18, '#e0a458');
      /* acero: llega a los 2 y el imán lo sube; al cortar cae: por la rampa (antes de los 5) o recto */
      let q = [Math.min(EDGE, EDGE - 2 * V + tt * V), 300];
      if (t > 2) { const up = clamp((t - 2) / .3, 0, 1); q = [lerp(EDGE, 610, up), lerp(300, 218, up)]; }
      if (p.corte && t > p.corte) { const d = t - p.corte; q = p.corte < 5 ? along([[0, 610, 218], [.25, 612, 345, 'f'], [.75, 760, 418], [.9, 820, 464, 'f']], d) : along([[0, 610, 218], [.6, 625, 464, 'f']], d); }
      ball(ctx, q[0], q[1], 18, '#b8c4d6', true);
      /* cajas por delante: lo que cae queda dentro */
      line(ctx); rr(ctx, 560, 470, 130, 70, 6, '#9fb7c9'); ball(ctx, 625, 506, 12, '#b8c4d6', true); rr(ctx, 770, 470, 130, 70, 6, '#ffd166'); ball(ctx, 835, 506, 12, '#e0a458');
    }
  });
  /* ===== 10 · La puerta impaciente: retrasar y sincronizar ===== */
  STAGES.push({
    id: 'puerta', icon: '🚪', name: 'La puerta impaciente', n: 10, secs: 7,
    say: 'Primero tiene que pasar la bola roja y después la azul. La roja abre la puerta a los 4 y se cierra a los 6. Pon la espiral: cada vuelta tarda un segundo más.',
    picks: [{ k: 'bola', label: 'Espiral para', opts: [['🔴', '', 'roja', 'Espiral para la bola roja'], ['🔵', '', 'azul', 'Espiral para la bola azul']] }, { k: 'vueltas', label: 'Vueltas', opts: [['🌀', '1', 1, 'Una vuelta'], ['🌀', '2', 2, 'Dos vueltas'], ['🌀', '3', 3, 'Tres vueltas']] }],
    sim(p) {
      const red = 4 + (p.bola === 'roja' ? p.vueltas : 0), blue = 2 + (p.bola === 'azul' ? p.vueltas : 0);
      if (blue < red) return { ok: false, why: 'antes', at: blue + .5, red, blue, hint: 'La azul llegó a los ' + blue + ' y la puerta seguía cerrada: rebotó. La roja la abre a los ' + red + '.' };
      if (blue === red) return { ok: false, why: 'juntas', at: red + .3, red, blue, hint: 'Llegaron las dos a los ' + red + ' y se atascaron. La azul tiene que llegar después.' };
      return { ok: true, at: blue + .9, red, blue };
    },
    draw(ctx, t, p, R) {
      const red = 4 + (p.bola === 'roja' ? p.vueltas || 0 : 0), blue = 2 + (p.bola === 'azul' ? p.vueltas || 0 : 0), tt = Math.max(0, t);
      wall(ctx); clock(ctx, t, 7, [[red, '🔴'], [6, '🔒'], [blue, '🔵', 1]]);
      const DX = 720, DY = 310, open = R ? tt >= R.red && tt < 6 && R.why !== 'juntas' : false;
      const lane = (y0, col, n, me) => { line(ctx, 14, '#cbb994'); ctx.beginPath(); ctx.moveTo(130, y0); ctx.lineTo(DX - 20, DY); ctx.stroke(); line(ctx, 3); if (me && n) { const mx = lerp(130, DX - 20, .5), my = lerp(y0, DY, .5) + (y0 < DY ? -52 : 52); for (let i = 0; i < n; i++) { line(ctx, 9, col); ctx.beginPath(); ctx.arc(mx, my, 20 + i * 13, 0, 7); ctx.stroke(); } } };
      lane(200, '#f28482', p.vueltas, p.bola === 'roja'); lane(420, '#7fb4ef', p.vueltas, p.bola === 'azul');
      if (!p.bola || !p.vueltas) slot(ctx, 425, 310, 70, 60);
      line(ctx, 14, '#cbb994'); ctx.beginPath(); ctx.moveTo(DX + 30, DY); ctx.lineTo(980, DY); ctx.stroke();
      line(ctx); rr(ctx, DX - 14, DY - 78, 28, 46, 6, '#8d99ae'); rr(ctx, DX - 14, DY + 32, 28, 46, 6, '#8d99ae');
      ctx.save(); ctx.translate(DX, DY - 32); ctx.rotate(open ? -1.25 : 0); rr(ctx, -9, 0, 18, 64, 6, open ? '#7ed492' : '#ffc93c'); ctx.restore();
      /* una bola: base segundos de viaje, n vueltas a mitad de camino */
      const run = (y0, base, n, me, col, arrive) => {
        const half = base / 2, loops = me ? n || 0 : 0, mx = lerp(130, DX - 20, .5), my0 = lerp(y0, DY, .5), sgn = y0 < DY ? -1 : 1; let x, y;
        if (tt <= half) { const u = tt / base; x = lerp(130, DX - 20, u); y = lerp(y0, DY, u); }
        else if (tt <= half + loops) { const a = (tt - half) * 6.283, r = 20 + Math.floor(tt - half) * 13; x = mx + Math.sin(a) * r; y = my0 + sgn * 52 - sgn * Math.cos(a) * r - sgn * (52 - r) ; }
        else { const u = Math.min(1, (tt - loops) / base); x = lerp(130, DX - 20, u); y = lerp(y0, DY, u); }
        if (tt > arrive) { const d = tt - arrive;
          if (R && R.why === 'juntas') { x = DX - 38; y = DY + sgn * 18; }
          else if (R && R.why === 'antes' && col === '#3aa0e8') { x = DX - 38 - d * 150; y = DY + 18 + d * d * 700; }
          else if (R && (R.ok || col === '#e63946') && (col === '#e63946' ? !(R.why === 'antes' && arrive > R.at) : true)) { x = DX - 20 + d * 190; y = DY; }
        }
        ball(ctx, x, Math.min(y, 522) - 20 * (y < 522 ? 1 : 0), 18, col);
      };
      const stopT = R && !R.ok ? R.at : 99; if (tt <= stopT + 5) { run(200, 4, p.vueltas, p.bola === 'roja', '#e63946', red); run(420, 2, p.vueltas, p.bola === 'azul', '#3aa0e8', blue); }
    }
  });

  /* ===== 2 · El ascensor de corcho: flotar y medir. Cada cuadro azul es un litro ===== */
  const LIT = 44, drop = (ctx, x, y) => { ctx.fillStyle = '#4fb0e8'; line(ctx, 3); ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.quadraticCurveTo(x + 11, y + 4, x, y + 10); ctx.quadraticCurveTo(x - 11, y + 4, x, y - 12); ctx.fill(); ctx.stroke(); };
  STAGES.push({
    id: 'corcho', icon: '🛟', name: 'El ascensor de corcho', n: 2, secs: 4,
    say: 'Sube el corcho hasta la marca verde sin que el agua se salga. Hay que conectar dos depósitos, y cada uno se vacía entero. Cuenta los litros.',
    picks: [{ k: 'tubos', label: 'Depósitos conectados', opts: [['💧', '1 y 2', '12', 'Conectar los depósitos de 1 y 2 litros'], ['💧', '1 y 3', '13', 'Conectar los depósitos de 1 y 3 litros'], ['💧', '2 y 3', '23', 'Conectar los depósitos de 2 y 3 litros']] }],
    sim(p) { const n = +p.tubos[0] + +p.tubos[1]; return n > 3 ? { ok: false, why: 'desborde', at: 4 * .7 + .2, n, hint: 'Entraron más de 3 litros y el agua se salió. Suma los dos depósitos antes de arrancar.' } : { ok: true, at: n * .7 + .5, n }; },
    draw(ctx, t, p, R) {
      wall(ctx);
      const tt = Math.max(0, t), on = p.tubos ? [+p.tubos[0], +p.tubos[1]] : [], lit = R ? Math.min(R.n, R.ok ? 3 : 4, tt / .7) : 0, Y0 = 452, top = Y0 - lit * LIT, spill = R && !R.ok && tt >= 3 * .7;
      /* tanque: el borde está justo sobre el litro 3 */
      ctx.fillStyle = '#bfe6ff'; ctx.fillRect(254, top, 492, 540 - top); line(ctx, 3, '#4fb0e8'); ctx.beginPath(); for (let x = 254; x <= 746; x += 41) ctx.lineTo(x, top + Math.sin(x * .3 + tt * 5) * (R && t < R.at ? 3 : 1)); ctx.stroke();
      line(ctx, 7); ctx.beginPath(); ctx.moveTo(250, Y0 - 3 * LIT - 26); ctx.lineTo(250, 540); ctx.lineTo(750, 540); ctx.lineTo(750, Y0 - 3 * LIT - 26); ctx.stroke();
      for (let i = 1; i <= 3; i++) { line(ctx, 4); ctx.beginPath(); ctx.moveTo(750, Y0 - i * LIT); ctx.lineTo(790, Y0 - i * LIT); ctx.stroke(); txt(ctx, String(i), 812, Y0 - i * LIT, 26); }
      line(ctx, 7, '#2fbf71'); ctx.beginPath(); ctx.moveTo(190, Y0 - 3 * LIT); ctx.lineTo(250, Y0 - 3 * LIT); ctx.stroke(); ctx.fillStyle = '#2fbf71'; ctx.beginPath(); ctx.moveTo(190, Y0 - 3 * LIT); ctx.lineTo(160, Y0 - 3 * LIT - 16); ctx.lineTo(160, Y0 - 3 * LIT + 16); ctx.fill();
      if (spill) { for (const sx of [236, 764]) for (let i = 0; i < 3; i++) drop(ctx, sx + (sx < 500 ? -1 : 1) * i * 9, Y0 - 3 * LIT + ((tt * 240 + i * 60) % 190)); }
      line(ctx); rr(ctx, 440, top - 14, 120, 22, 9, '#ffd166'); rr(ctx, 484, top - 40, 32, 28, 7, '#ff7f50');
      /* depósitos: 1, 2 y 3 litros. Se vacían en orden, un litro cada 0,7 s */
      let before = 0;
      [1, 2, 3].forEach((n, i) => {
        const x = 330 + i * 170, used = on.includes(n), mine = used ? clamp(lit - before, 0, n) : 0; if (used) before += n;
        line(ctx); rr(ctx, x - 40, 70, 80, 3 * 30 + 16, 8, '#fff');
        for (let k = 0; k < n; k++) { const left = clamp(n - mine - k, 0, 1); if (left > 0) { ctx.fillStyle = '#7cc4f2'; line(ctx, 3); WE.art.rr(ctx, x - 30, 70 + 3 * 30 + 8 - (k + 1) * 30 + (1 - left) * 28, 60, 28 * left, 5); ctx.fill(); ctx.stroke(); } }
        if (used) { line(ctx, 12, '#8d99ae'); ctx.beginPath(); ctx.moveTo(x, 178); ctx.lineTo(x, 236); ctx.stroke(); line(ctx, 3); if (R && mine > 0 && mine < n) drop(ctx, x, 250 + ((tt * 300) % (top - 262))); }
        else if (!p.tubos) slot(ctx, x, 212, 44, 44);
      });
    }
  });
  /* ===== 11 · El balde manda: equilibrar y frenar. Cada cuadro pesa 1 ===== */
  STAGES.push({
    id: 'balde', icon: '🪣', name: 'El balde manda', n: 11, secs: 6,
    say: 'Sube el ascensor antes de que llegue el freno. El ascensor pesa 4. El balde pesa 1 y cada segundo le cae un litro, que pesa 1 más. Ojo: el cable aguanta hasta 5.',
    picks: [{ k: 'litros', label: 'Cerrar el agua después de', opts: [['🚰', '3', 3, 'Cerrar el agua después de 3 litros'], ['🚰', '4', 4, 'Cerrar el agua después de 4 litros'], ['🚰', '5', 5, 'Cerrar el agua después de 5 litros']] }],
    sim(p) { const L = p.litros; return L === 3 ? { ok: false, why: 'empate', at: 5.5, hint: 'El balde pesa 4 y el ascensor también 4. Empatados, nada se mueve, y llegó el freno.' } : L === 5 ? { ok: false, why: 'cable', at: 5.25, hint: 'Con el quinto litro el balde pesó 6 y el cable aguanta 5. ¡Se soltó!' } : { ok: true, at: 5.3 }; },
    draw(ctx, t, p, R) {
      const tt = Math.max(0, t), L = p.litros || 0, kg = 1 + (R ? Math.min(L, Math.floor(tt + .001)) : 0), rise = R && L >= 4 ? clamp(tt - 4, 0, 1) : 0, e = rise * rise * (3 - 2 * rise), snap = R && R.why === 'cable' && tt >= 5, d = snap ? tt - 5 : 0;
      wall(ctx); clock(ctx, t, 6, [[5.5, '🛑'], ...(L ? [[L, '🚰', 1]] : [])]);
      const by = lerp(250, 430, e) + (snap ? Math.min(60, d * d * 900) : 0), ey = lerp(450, 270, e) + (snap ? Math.min(180, d * d * 1400) : 0);
      line(ctx, 8, '#2fbf71'); ctx.beginPath(); ctx.moveTo(790, 334); ctx.lineTo(960, 334); ctx.stroke(); txt(ctx, '🏁', 930, 306, 34);
      line(ctx, 5, '#7d6a4a'); ctx.beginPath(); ctx.moveTo(300, by - 40); ctx.lineTo(300, 150); if (!snap) { ctx.lineTo(700, 150); ctx.lineTo(700, ey - 64); } else { ctx.lineTo(430, 150); } ctx.stroke();
      for (const x of [300, 700]) { line(ctx); ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(x, 150, 26, 0, 7); ctx.fill(); ctx.stroke(); ctx.save(); ctx.translate(x, 150); ctx.rotate((x < 500 ? 1 : 1) * e * 5); ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * 2.094) * 24, Math.sin(i * 2.094) * 24); } ctx.stroke(); ctx.restore(); }
      /* grifo y gota */
      line(ctx); rr(ctx, 150, 196, 70, 30, 8, '#8fb7c9'); rr(ctx, 210, 204, 58, 14, 6, '#8fb7c9'); rr(ctx, 254, 204, 14, 30, 5, '#8fb7c9');
      if (R && tt < L && rise === 0) drop(ctx, 261, 246 + ((tt % 1) * (by - 250 + 20)));
      if (!L) slot(ctx, 185, 160, 60, 44);
      /* balde: su cuadro gris + un cuadro azul por litro */
      line(ctx); ctx.beginPath(); ctx.moveTo(300, by - 40); ctx.lineTo(244, by); ctx.moveTo(300, by - 40); ctx.lineTo(356, by); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(238, by); ctx.lineTo(362, by); ctx.lineTo(350, by + 104); ctx.lineTo(250, by + 104); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let i = 0; i < kg; i++) { line(ctx, 3); rr(ctx, 256 + (i % 3) * 30, by + 72 - Math.floor(i / 3) * 30, 28, 28, 6, i ? '#7cc4f2' : '#b8c4d6'); }
      txt(ctx, String(kg), 300, by + 130, 34, kg > 5 ? '#e63946' : INK);
      /* ascensor: 4 cuadros */
      line(ctx); rr(ctx, 640, ey - 64, 120, 128, 12, '#ffd166'); for (let i = 0; i < 4; i++) { line(ctx, 3); rr(ctx, 670 + (i % 2) * 32, ey + 4 - Math.floor(i / 2) * 32, 28, 28, 6, '#b8c4d6'); } txt(ctx, '4', 700, ey + 88, 34);
      if (R && R.why === 'empate' && tt >= 5.5) txt(ctx, '🛑', 500, 150, 54);
    }
  });
  STAGES.sort((a, b) => a.n - b.n);

  /* ---------- montaje ---------- */
  function mount(api, hooks) {
    const keep = () => Object.assign({ at: 0, done: [] }, (api.keep() || {}).taller), save = v => api.keep(Object.assign({}, api.keep() || {}, { taller: v }));
    const K = keep(); let S = STAGES[Math.min(K.at, STAGES.length - 1)], p = {}, R = null, t = -1, state = 'edit', gone = false;
    const menuB = api.button('🧪', 'Etapas', () => { api.sfx('tap'); menu(); });
    const box = api.el('div', { style: 'display:contents' });
    const go = api.button('▶', 'Arrancar', start, 'go'), rew = api.button('⏪', 'Rebobinar', rewind, 'go'), next = api.button('▶', 'Siguiente', () => { api.sfx('tap'); load((STAGES.indexOf(S) + 1) % STAGES.length); }, 'go');
    api.controls.append(menuB, box, go, rew, next);
    const publish = () => { api.stage.dataset.t = JSON.stringify({ id: S.id, state, p, why: R && !R.ok ? R.why : '', done: K.done }); };
    function load(i) {
      S = STAGES[i]; K.at = i; save(K); p = {}; R = null; t = -1; state = 'edit'; box.textContent = '';
      for (const g of S.picks) { const c = api.choice(g.label, g.opts.map(o => ({ icon: o[0], label: o[1] })), -1, j => { if (state !== 'edit') rewind(true); p[g.k] = g.opts[j][2]; publish(); }).el; c.querySelector('label').remove(); c.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-label', g.opts[j][3])); box.append(c); }
      go.hidden = false; rew.hidden = next.hidden = true; publish(); api.intro(S.say);
    }
    function start() {
      if (state !== 'edit') return;
      const miss = S.picks.find(g => p[g.k] == null); if (miss) { api.sfx('oops'); api.say('Antes de arrancar, elige: ' + miss.label.toLowerCase() + '.'); return; }
      R = S.sim(p); t = 0; state = 'run'; go.hidden = true; api.sfx('go'); publish();
    }
    function rewind(quiet) { R = null; t = -1; state = 'edit'; go.hidden = false; rew.hidden = next.hidden = true; if (quiet !== true) { api.sfx('tap'); api.say('Cambia una pieza y vuelve a arrancar.'); } publish(); }
    function menu() {
      api.stage.querySelectorAll('.path').forEach(n => n.remove());
      const panel = api.el('div', { cls: 'path', role: 'dialog', 'aria-label': 'Etapas del taller de reacciones' });
      STAGES.forEach((s, i) => panel.append(api.el('button', { cls: 'stop' + (s === S ? ' here' : '') + (K.done.includes(s.id) ? ' done' : ''), 'aria-label': s.name, 'data-stage': s.id, on: { click() { if (!api.alive()) return; api.sfx('pop'); panel.remove(); load(i); } } }, api.el('i', null, s.icon), api.el('b', null, String(s.n)))));
      panel.append(api.el('button', { cls: 'btn', on: { click() { api.sfx('tap'); panel.remove(); } } }, 'Volver')); api.stage.append(panel);
    }
    const scene = api.scene({
      label: 'Taller de reacciones: una máquina con piezas por decidir. Elige las piezas con los botones de abajo y toca Arrancar',
      draw(ctx, now, dt) {
        if (state === 'run') { t += Math.min(dt, .05) * (window.WE_SPEED || 1);
          if (!R.ok && t >= R.at) { t = R.at; state = 'fail'; rew.hidden = false; api.sfx('oops'); api.say(R.hint); publish(); }
          else if (R.ok && t >= R.at) { state = 'won'; api.sfx('good'); if (!K.done.includes(S.id)) { K.done.push(S.id); save(K); } next.hidden = STAGES.length < 2; publish(); api.say('¡Funcionó! La máquina terminó sola.'); const id = S.id; api.after(1400, () => { if (!gone && hooks && hooks.won) hooks.won(id, K.done.length, STAGES.length); }); } }
        else if (state === 'won') t += Math.min(dt, .05);
        S.draw(ctx, t, p, R);
      }
    });
    load(STAGES.indexOf(S));
    return { destroy() { gone = true; scene.destroy(); delete api.stage.dataset.t; } };
  }
  WE.taller = { STAGES, mount };
})();
