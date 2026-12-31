/* La máquina loca — «Taller de reacciones» (WE.taller). Diseño del adulto: docs/taller-de-reacciones.md.
   Cada etapa es una máquina con una o dos decisiones. Antes de arrancar se elige; al arrancar la máquina corre sola.
   Si falla, queda en pausa en la falla, da una pista y «Rebobinar» vuelve a las piezas. Sin reloj ni puntos.
   Cada etapa = { id, icon, name, say, picks, sim(p), draw(ctx, t, p, R) }:
     sim(p) es puro: dice si funciona, por qué no (why) y a qué segundo pasa cada cosa; draw solo lo dibuja en el segundo t.
   Las cantidades se ven y se cuentan: bloques de altura, vueltas, segundos en la regla de arriba.
   Biblioteca de elementos (se reutilizan entre etapas): regla de segundos, canica, rampa, tijera, hilo, globo, campana,
   base de rebote, muro, vidrio, cesta, cinta, electroimán, rampa que se retira, cajas, pistas, espiral, puerta,
   depósitos y tanque de agua por litros, corcho, grifo, balde, polea y pesos por cuadros, mecha que se quema, pinza, traba,
   tapa con resorte, emisor de luz, espejos que giran, panel y alarma, engranajes y correa, telón, hielo, bandeja y rejilla,
   fuelle, burbujas de aire, pistón, esclusa, compuerta y barco. */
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
  /* ===== 3 · ¡Que no se tueste!: quemar e interrumpir ===== */
  /* mecha: una línea por puntos; se quema a 190 px por segundo. polyAt da el punto a cierta distancia */
  const BURN = 190, plen = pts => pts.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
  function polyAt(pts, d) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) return [lerp(a[0], b[0], d / l), lerp(a[1], b[1], d / l), i]; d -= l; } const z = pts[pts.length - 1]; return [z[0], z[1], pts.length - 1]; }
  /* dibuja la mecha: lo quemado en ceniza, lo que falta en rojo, y la llama si sigue encendida */
  function fuse(ctx, pts, burnt, lit, t) {
    line(ctx, 9, '#c9432f'); ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
    if (burnt > 0) { const h = polyAt(pts, burnt); line(ctx, 9, '#b9b2a4'); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < h[2]; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(h[0], h[1]); ctx.stroke(); if (lit) flame(ctx, h[0], h[1], t); }
  }
  function flame(ctx, x, y, t) { const k = 1 + Math.sin(t * 30) * .12; line(ctx, 3); ctx.fillStyle = '#ff7f50'; ctx.beginPath(); ctx.moveTo(x, y - 30 * k); ctx.quadraticCurveTo(x + 20, y - 4, x, y + 10); ctx.quadraticCurveTo(x - 20, y - 4, x, y - 30 * k); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y - 2, 7, 0, 7); ctx.fill(); }
  const clampTool = (ctx, x, y) => { line(ctx); rr(ctx, x - 9, y - 34, 18, 68, 6, '#8d99ae'); rr(ctx, x - 22, y - 44, 44, 16, 6, '#3aa0e8'); rr(ctx, x - 22, y + 28, 44, 16, 6, '#3aa0e8'); };
  const F = { trunk: [[130, 300], [400, 300]], A: [[400, 300], [560, 190], [752, 190]], B: [[400, 300], [560, 420], [700, 420], [752, 456]], cut: { tronco: [265, 300], A: [660, 190], B: [640, 420] } };
  STAGES.push({
    id: 'pastel', icon: '🎂', name: '¡Que no se tueste!', n: 3, secs: 5,
    say: 'Levanta la tapa del pastel sin que el fuego lo alcance. La mecha se parte en dos caminos. La pinza corta la mecha en un solo lugar.',
    picks: [{ k: 'corte', label: 'Pinza', opts: [['✂️', '1', 'tronco', 'Cortar antes de que la mecha se divida'], ['✂️', '2', 'A', 'Cortar el camino de arriba'], ['✂️', '3', 'B', 'Cortar el camino de abajo']] }],
    sim(p) {
      const fork = plen(F.trunk) / BURN, tA = fork + plen(F.A) / BURN, tB = fork + plen(F.B) / BURN;
      if (p.corte === 'tronco') return { ok: false, why: 'tapa', at: 135 / BURN + .7, fork, tA, tB, hint: 'El fuego se apagó antes de dividirse. El pastel está a salvo, pero la tapa no se levantó.' };
      if (p.corte === 'A') return { ok: false, why: 'pastel', at: tB + .3, fork, tA, tB, hint: 'Cortaste el camino de la tapa, y el fuego siguió hasta el pastel. ¡Se tostó!' };
      return { ok: true, at: tA + .8, fork, tA, tB };
    },
    draw(ctx, t, p, R) {
      wall(ctx); clock(ctx, t, 5);
      const tt = Math.max(0, t), c = p.corte, d = R ? tt * BURN : 0, stopT = c === 'tronco' ? 135 : 1e9, stopA = c === 'A' ? 294 : 1e9, stopB = c === 'B' ? 280 : 1e9, f = R ? Math.max(0, tt - R.fork) * BURN : 0;
      const lift = R && R.ok ? clamp((tt - R.tA) / .5, 0, 1) : 0, toast = R && R.why === 'pastel' && tt >= R.tB;
      /* traba, varilla, tapa con resorte y pastel */
      line(ctx, 5); ctx.beginPath(); ctx.moveTo(800, 190); ctx.lineTo(880, 190); ctx.lineTo(880, 412 - lift * 110); ctx.stroke();
      line(ctx); rr(ctx, 752, 164, 64, 52, 10, lift ? '#b9b2a4' : '#ffc93c'); txt(ctx, lift ? '💨' : '🔒', 784, 192, 26);
      rr(ctx, 730, 412 - lift * 110, 190, 18, 8, '#8fb7c9'); line(ctx, 4, '#5a6785'); ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(905 + (i % 2 ? 12 : -12) * (i && i < 6 ? 1 : 0), 430 - lift * 110 + (110 + lift * 110) * i / 6); ctx.stroke();
      line(ctx); rr(ctx, 750, 478, 130, 62, 10, toast ? '#5b4636' : '#f7c8a0'); rr(ctx, 750, 462, 130, 24, 10, toast ? '#3a2c22' : '#ff8fb1'); ball(ctx, 815, 452, 10, toast ? '#3a2c22' : '#e63946'); if (toast) txt(ctx, '💨', 815, 400, 34);
      fuse(ctx, F.trunk, Math.min(d, stopT), d < stopT && d < 270, tt);
      fuse(ctx, F.A, Math.min(f, stopA), f > 0 && f < stopA && f < plen(F.A), tt); fuse(ctx, F.B, Math.min(f, stopB), f > 0 && f < stopB && f < plen(F.B), tt);
      line(ctx); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(400, 300, 11, 0, 7); ctx.fill(); ctx.stroke();
      if (!R) flame(ctx, 122, 300, performance.now() / 1000);
      for (const k of ['tronco', 'A', 'B']) { const q = F.cut[k]; if (c === k) clampTool(ctx, q[0], q[1]); else if (!c) { slot(ctx, q[0], q[1] - 52, 44, 40); } }
      if (!c) ['1', '2', '3'].forEach((n, i) => { const q = F.cut[['tronco', 'A', 'B'][i]]; ctx.fillStyle = '#f6edd9'; ctx.fillRect(q[0] - 14, q[1] - 68, 28, 32); txt(ctx, n, q[0], q[1] - 51, 26, '#7d6a4a'); });
    }
  });
  /* ===== 6 · La esquina de luz: reflejar y activar. Rejilla de 5 × 3: emisor (0,1), A (1,1), B (1,0), muro (2,1), C (3,0), D (3,1), panel (4,0), alarma (3,2) ===== */
  const LX = c => 200 + c * 150, LY = r => 200 + r * 170, SUP = { A: [1, 1], B: [1, 0], C: [3, 0], D: [3, 1] };
  const TURN = { '/': { '1,0': [0, -1], '0,-1': [1, 0], '-1,0': [0, 1], '0,1': [-1, 0] }, '\\': { '1,0': [0, 1], '0,1': [1, 0], '-1,0': [0, -1], '0,-1': [-1, 0] } };
  const mirrors = p => 'ABCD'.split('').filter(k => p[k]).length;
  STAGES.push({
    id: 'luz', icon: '🔦', name: 'La esquina de luz', n: 6, secs: 3,
    say: 'Lleva la luz hasta el panel verde sin tocar la alarma. Tienes dos espejos. Toca un soporte para poner un espejo y vuelve a tocarlo para girarlo.',
    picks: 'ABCD'.split('').map(k => ({ k, label: 'Soporte ' + k, cycle: true, opts: [['⚪', k, '', 'Soporte ' + k + ': vacío'], ['╱', k, '/', 'Soporte ' + k + ': espejo que sube hacia la derecha'], ['╲', k, '\\', 'Soporte ' + k + ': espejo que baja hacia la derecha']] })),
    spots: Object.fromEntries(Object.entries(SUP).map(([k, [c, r]]) => [k, [LX(c), LY(r)]])),
    limit: p => mirrors(p) > 2 ? 'Solo hay dos espejos. Quita uno antes de poner otro.' : null,
    sim(p) {
      const path = [[0, 1]]; let c = 0, r = 1, d = [1, 0];
      const end = (ok, why, hint) => ({ ok, why, hint, path, at: (path.length - 1) / 3 + (ok ? .6 : .3) });
      if (mirrors(p) > 2) return end(false, 'sobran', 'Solo hay dos espejos.');
      for (let i = 0; i < 12; i++) {
        c += d[0]; r += d[1]; path.push([c, r]);
        if (c === 4 && r === 0) return end(true);
        if (c === 2 && r === 1) return end(false, 'muro', 'La luz chocó con el muro. Hay que desviarla antes de llegar.');
        if (c === 3 && r === 2) return end(false, 'alarma', '¡La luz tocó la alarma! Está justo debajo de D.');
        if (c < 0 || c > 4 || r < 0 || r > 1) return end(false, 'fuera', 'La luz se fue por otro lado y no llegó al panel.');
        const k = Object.keys(SUP).find(k => SUP[k][0] === c && SUP[k][1] === r); if (k && p[k]) d = TURN[p[k]][d.join()];
      }
      return end(false, 'fuera', 'La luz se quedó dando vueltas.');
    },
    draw(ctx, t, p, R) {
      wall(ctx);
      const tt = Math.max(0, t), lit = R && R.ok && tt >= (R.path.length - 1) / 3, alarm = R && R.why === 'alarma' && tt >= (R.path.length - 1) / 3;
      line(ctx); rr(ctx, LX(2) - 45, LY(1) - 110, 90, 250, 10, '#8fb7c9');
      rr(ctx, LX(4) - 46, LY(0) - 46, 92, 92, 10, lit ? '#7ed492' : '#1f8a70'); line(ctx, 3, '#fff'); ctx.beginPath(); ctx.moveTo(LX(4), LY(0) - 46); ctx.lineTo(LX(4), LY(0) + 46); ctx.moveTo(LX(4) - 46, LY(0)); ctx.lineTo(LX(4) + 46, LY(0)); ctx.stroke(); if (lit) sparks(ctx, LX(4), LY(0), tt);
      line(ctx); rr(ctx, LX(3) - 44, 508, 88, 26, 10, alarm && Math.sin(tt * 30) > 0 ? '#ffd166' : '#ff7f50'); if (alarm) txt(ctx, '🚨', LX(3), 470, 40);
      rr(ctx, LX(0) - 80, LY(1) - 26, 96, 52, 10, '#ffc93c'); txt(ctx, '🔦', LX(0) - 32, LY(1) + 2, 30);
      /* haz: avanza 3 casillas por segundo */
      if (R) { const n = Math.min(R.path.length - 1, tt * 3); for (const [w, col] of [[16, 'rgba(255,214,10,.35)'], [6, '#ffb703']]) { line(ctx, w, col); ctx.beginPath(); ctx.moveTo(LX(0) + 16, LY(1)); for (let i = 1; i <= Math.floor(n); i++) ctx.lineTo(LX(R.path[i][0]), Math.min(LY(R.path[i][1]), 520)); const i = Math.floor(n); if (i < R.path.length - 1) { const a = R.path[i], b = R.path[i + 1], u = n - i; ctx.lineTo(lerp(i ? LX(a[0]) : LX(0) + 16, LX(b[0]), u), Math.min(520, lerp(LY(a[1]), LY(b[1]), u))); } ctx.stroke(); } }
      else { line(ctx, 5, '#ffb703'); ctx.setLineDash([4, 12]); ctx.beginPath(); ctx.moveTo(LX(0) + 20, LY(1)); ctx.lineTo(LX(1) - 44, LY(1)); ctx.stroke(); ctx.setLineDash([]); }
      for (const k of 'ABCD') { const [c, r] = SUP[k], x = LX(c), y = LY(r); line(ctx); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(x, y, 38, 0, 7); ctx.fill(); ctx.stroke();
        if (p[k]) { const s = p[k] === '/' ? -1 : 1; line(ctx, 12, '#5a6785'); ctx.beginPath(); ctx.moveTo(x - 30, y - 30 * s); ctx.lineTo(x + 30, y + 30 * s); ctx.stroke(); line(ctx, 5, '#d9f2ff'); ctx.beginPath(); ctx.moveTo(x - 27, y - 27 * s); ctx.lineTo(x + 27, y + 27 * s); ctx.stroke(); }
        else txt(ctx, k, x, y + 2, 30, '#7d6a4a'); }
    }
  });
  /* ===== 7 · Arriba el telón: transmitir y girar. La rueda del ventilador (12 dientes) da 6 vueltas, una por segundo ===== */
  function gear(ctx, x, y, teeth, a, col) {
    const R0 = teeth * 3.1; line(ctx); ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < teeth; i++) { const b = a + i / teeth * 6.2832, w = 3.1416 / teeth; ctx.lineTo(x + Math.cos(b - w * .55) * R0, y + Math.sin(b - w * .55) * R0); ctx.lineTo(x + Math.cos(b - w * .3) * (R0 + 11), y + Math.sin(b - w * .3) * (R0 + 11)); ctx.lineTo(x + Math.cos(b + w * .3) * (R0 + 11), y + Math.sin(b + w * .3) * (R0 + 11)); ctx.lineTo(x + Math.cos(b + w * .55) * R0, y + Math.sin(b + w * .55) * R0); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * (R0 - 12), y + Math.sin(a) * (R0 - 12), 6, 0, 7); ctx.fill();   // marca para contar vueltas
  }
  STAGES.push({
    id: 'telon', icon: '🎭', name: 'Arriba el telón', n: 7, secs: 6,
    say: 'Abre el telón justo hasta el tope. El eje tiene que dar 3 vueltas al revés que la rueda amarilla, que da 6. Una rueda más grande gira más despacio. La correa no cambia el sentido.',
    picks: [{ k: 'dientes', label: 'Rueda del eje', opts: [['⚙️', '12', 12, 'Rueda de 12 dientes'], ['⚙️', '24', 24, 'Rueda de 24 dientes'], ['⚙️', '36', 36, 'Rueda de 36 dientes']] }, { k: 'union', label: 'Unión', opts: [['🦷', '', 'directo', 'Ruedas en contacto: cambia el sentido'], ['➰', '', 'correa', 'Con correa: mantiene el sentido']] }],
    sim(p) {
      const turns = 72 / p.dientes;
      if (p.union === 'correa') return { ok: false, why: 'sentido', at: 1.2, turns, hint: 'Con la correa, el eje gira para el mismo lado que la rueda amarilla, y el cordón se desenrolla. Tiene que girar al revés.' };
      if (turns > 3) return { ok: false, why: 'rompe', at: 3 / (turns / 6) + .25, turns, hint: 'La rueda chica dio más de 3 vueltas, llegó al tope y siguió tirando. ¡Se rompió el cordón!' };
      if (turns < 3) return { ok: false, why: 'corto', at: 6.3, turns, hint: 'La rueda grande solo dio ' + turns + ' vueltas. El telón quedó a medio abrir.' };
      return { ok: true, at: 6.3, turns };
    },
    draw(ctx, t, p, R) {
      wall(ctx); clock(ctx, t, 6);
      const tt = clamp(t, 0, 6), n = p.dientes || 0, belt = p.union === 'correa', gx = belt ? 560 : 330 + 37.2 + 11 + n * 3.1, done = R ? (R.why === 'rompe' ? Math.min(tt, R.at - .25) : R.why === 'sentido' ? Math.min(tt, 1.2) : tt) : 0;
      const turnsNow = R ? done * R.turns / 6 : 0, up = belt ? 0 : clamp(turnsNow / 3, 0, 1), broke = R && R.why === 'rompe' && tt >= R.at - .25;
      /* ventilador y rueda amarilla */
      line(ctx); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(150, 330, 54, 0, 7); ctx.fill(); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(150, 330); ctx.rotate(tt * 6.2832 + i * 1.5708); ctx.fillStyle = '#8fb7c9'; ctx.beginPath(); ctx.ellipse(24, 0, 24, 11, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
      line(ctx, 8, '#8d99ae'); ctx.beginPath(); ctx.moveTo(204, 330); ctx.lineTo(300, 330); ctx.stroke();
      if (belt && n) { line(ctx, 7, '#5b4636'); const r1 = 37, r2 = n * 3.1; ctx.beginPath(); ctx.moveTo(330, 330 - r1); ctx.lineTo(gx, 330 - r2); ctx.moveTo(330, 330 + r1); ctx.lineTo(gx, 330 + r2); ctx.stroke(); }
      gear(ctx, 330, 330, 12, tt * 6.2832, '#ffc93c');
      if (n) gear(ctx, gx, 330, n, (belt ? 1 : -1) * turnsNow * 6.2832 + (belt ? 0 : 3.1416 + 3.1416 / n), '#7fb4ef'); else slot(ctx, 470, 330, 110, 110);
      if (n && !p.union) slot(ctx, 400, 440, 60, 44);
      /* cuenta de vueltas del eje: 3 casillas y el tope */
      for (let i = 0; i < 3; i++) { line(ctx, 3); ctx.fillStyle = turnsNow >= i + 1 - .02 && !belt ? '#7fb4ef' : '#fff'; ctx.beginPath(); ctx.arc(520 + i * 46, 150, 17, 0, 7); ctx.fill(); ctx.stroke(); txt(ctx, String(i + 1), 520 + i * 46, 151, 18); } txt(ctx, '🛑', 520 + 3 * 46, 151, 30);
      for (let i = 0; i < 6; i++) { line(ctx, 3); ctx.fillStyle = tt >= i + 1 ? '#ffc93c' : '#fff'; ctx.beginPath(); ctx.arc(215 + i * 40, 150, 14, 0, 7); ctx.fill(); ctx.stroke(); }
      /* telón: sube con las vueltas; el tope está arriba */
      const top = 150, full = 380, h = full * (1 - up * .82) + (belt && R ? Math.min(30, done * 25) : 0);
      line(ctx); rr(ctx, 770, top - 26, 190, 26, 8, '#8fb7c9'); ctx.fillStyle = '#ffc93c'; ctx.fillRect(784, top, 162, h); ctx.strokeRect(784, top, 162, h); line(ctx, 4, '#e63946'); for (let x = 811; x < 946; x += 27) { ctx.beginPath(); ctx.moveTo(x, top + 4); ctx.lineTo(x, top + h - 4); ctx.stroke(); }
      line(ctx, 4, '#7d6a4a'); ctx.beginPath(); if (n) { ctx.moveTo(gx, 330); ctx.lineTo(broke ? gx + 70 : 760, broke ? 380 : 330); if (!broke) ctx.lineTo(770, top - 13); } ctx.stroke(); if (broke) txt(ctx, '💥', 760, 300, 44);
    }
  });
  /* ===== 8 · La llave de hielo: derretir y filtrar ===== */
  STAGES.push({
    id: 'llave', icon: '🗝️', name: 'La llave de hielo', n: 8, secs: 5,
    say: 'La lámpara derrite el hielo: caen el agua y la llave. Haz que la llave apriete el botón sin mojarlo. El botón está a la derecha y el desagüe abajo.',
    picks: [{ k: 'tipo', label: 'Bandeja', opts: [['▬', '', 'lisa', 'Bandeja lisa'], ['▦', '', 'rejilla', 'Rejilla con huecos chicos']] }, { k: 'baja', label: 'Inclinada', opts: [['↙️', '', 'izq', 'Baja hacia la izquierda'], ['↘️', '', 'der', 'Baja hacia la derecha']] }],
    sim(p) {
      if (p.baja === 'izq') return { ok: false, why: 'lado', at: 4.2, hint: 'La llave resbaló hacia la izquierda. El botón está a la derecha.' };
      if (p.tipo === 'lisa') return { ok: false, why: 'mojado', at: 4.2, hint: 'En la bandeja lisa, el agua resbaló junto con la llave. ¡Se mojó el botón!' };
      return { ok: true, at: 4.4 };
    },
    draw(ctx, t, p, R) {
      wall(ctx); clock(ctx, t, 5);
      const tt = Math.max(0, t), melt = R ? clamp(tt / 2, 0, 1) : 0, dir = p.baja === 'izq' ? -1 : 1, grid = p.tipo === 'rejilla', ang = p.baja ? dir * .2 : 0, TY = 360;
      const trayY = x => TY + (x - 470) * Math.tan(ang);
      /* lámpara y hielo */
      txt(ctx, '💡', 140, 190, 64); if (R && melt < 1) { line(ctx, 5, '#ffb703'); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(190 + ((tt * 120 + i * 50) % 150), 172 + i * 18); ctx.lineTo(214 + ((tt * 120 + i * 50) % 150), 172 + i * 18); ctx.stroke(); } }
      const s = 1 - melt; if (s > 0.02) { ctx.globalAlpha = .85; line(ctx); rr(ctx, 470 - 80 * s, 190 - 62 * s, 160 * s, 124 * s, 14, '#d9f2ff'); ctx.globalAlpha = 1; }
      /* desagüe y botón */
      line(ctx); rr(ctx, 380, 500, 180, 34, 8, '#8fb7c9'); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(404 + i * 44, 508); ctx.lineTo(404 + i * 44, 526); ctx.stroke(); }
      const pressed = R && R.ok && tt >= 4, wet = R && R.why === 'mojado' && tt >= 3.9; rr(ctx, 740, 520, 110, 20, 8, '#8fb7c9'); rr(ctx, 765, pressed ? 512 : 500, 60, 20, 8, wet ? '#7cc4f2' : '#ff7f50'); if (pressed) sparks(ctx, 795, 480, tt); if (wet) txt(ctx, '💦', 795, 462, 40);
      /* bandeja */
      if (p.tipo) { ctx.save(); ctx.translate(470, TY); ctx.rotate(ang); line(ctx); if (grid) { for (let x = -250; x < 250; x += 36) rr(ctx, x, -8, 22, 16, 5, '#c98f52'); } else rr(ctx, -250, -8, 500, 16, 7, '#c98f52'); ctx.restore(); } else slot(ctx, 470, TY, 380, 46);
      if (p.tipo && !p.baja) slot(ctx, 470, TY + 64, 60, 44);
      /* agua: gotas que caen del hielo; en la rejilla pasan; en la lisa resbalan con la llave */
      if (R) for (let i = 0; i < 7; i++) { const t0 = .3 + i * .28, d = tt - t0; if (d < 0 || d > 3.2) continue; const x0 = 420 + i * 17, fallT = .45; let x = x0, y = lerp(250, trayY(x0) - 16, Math.min(1, d / fallT) ** 2);
        if (d > fallT) { const e = d - fallT; if (grid) { y = trayY(x0) + e * e * 500; if (y > 505) continue; } else { x = x0 + dir * e * 150; y = trayY(x) - 16; if (Math.abs(x - 470) > 250) { const o = Math.abs(x - 470) - 250; x = 470 + dir * (250 + o * .5); y = trayY(470 + dir * 250) + o * 3; if (y > 505) continue; } } }
        drop(ctx, x, y); }
      /* llave: cae al derretirse y resbala hacia el lado bajo; al final cae sobre el botón (o fuera) */
      let kx = 470, ky = 190, ka = 0;
      if (R && tt > 1.6) { const d = tt - 1.6; if (d < .45) ky = lerp(190, TY - 22, (d / .45) ** 2); else { const e = d - .45; kx = 470 + dir * Math.min(270, e * 170); ky = trayY(kx) - 22; ka = ang; if (e * 170 > 270) { const f = e - 270 / 170; kx = 470 + dir * (270 + f * 110); ky = Math.min(dir > 0 ? 488 : 520, trayY(470 + dir * 270) - 22 + f * f * 900); } } }
      ctx.save(); ctx.translate(kx, ky); ctx.rotate(ka); line(ctx, 6, '#b8860b'); ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(-26, 0, 20, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#f6edd9'; ctx.beginPath(); ctx.arc(-26, 0, 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(48, 0); ctx.moveTo(30, 0); ctx.lineTo(30, 14); ctx.moveTo(44, 0); ctx.lineTo(44, 14); ctx.stroke(); ctx.restore();
    }
  });
  /* ===== 9 · Un soplo de precisión: comprimir y elevar. El aire son 12 burbujas (60 ml); el escape suelta 3 antes.
     Cada pistón gasta 1, 2 o 3 burbujas por escalón (5, 10 o 15 ml por centímetro). Salida en el escalón 6; techo en el 8 ===== */
  const STEP = 44;
  STAGES.push({
    id: 'soplo', icon: '🎈', name: 'Un soplo de precisión', n: 9, secs: 4,
    say: 'Sube la pelota justo hasta la salida, en el escalón 6. Hay 12 burbujas de aire. Cada pistón gasta 1, 2 o 3 burbujas por escalón. El escape deja salir 3 antes.',
    picks: [{ k: 'gasta', label: 'Pistón', opts: [['🫧', '1', 1, 'Pistón que gasta 1 burbuja por escalón'], ['🫧', '2', 2, 'Pistón que gasta 2 burbujas por escalón'], ['🫧', '3', 3, 'Pistón que gasta 3 burbujas por escalón']] }, { k: 'escape', label: 'Escape', opts: [['🔒', '', 'no', 'Escape cerrado'], ['💨', '', 'si', 'Escape abierto: salen 3 burbujas']] }],
    sim(p) {
      const air = p.escape === 'si' ? 9 : 12, up = air / p.gasta, T = s => .9 + s * .35;
      if (up >= 8) return { ok: false, why: 'techo', at: T(8) + .1, up, air, hint: 'Con ' + air + ' burbujas y ' + p.gasta + ' por escalón, quería subir ' + up + ' escalones. ¡Chocó con el techo!' };
      if (up !== 6) return { ok: false, why: 'corto', at: T(up) + .5, up, air, hint: 'Con ' + air + ' burbujas y ' + p.gasta + ' por escalón, subió ' + String(up).replace('.', ',') + ' escalones. La salida está en el 6.' };
      return { ok: true, at: T(6) + 1.1, up, air };
    },
    draw(ctx, t, p, R) {
      wall(ctx);
      const tt = Math.max(0, t), esc = p.escape === 'si', air = esc ? 9 : 12, rate = p.gasta || 0, Y0 = 500, PX = 560;
      const lim = R ? Math.min(R.up, 8) : 0, h = R ? clamp((tt - .9) / .35, 0, lim) : 0, used = Math.min(air, Math.ceil(h * rate - .001)), py = Y0 - h * STEP, crash = R && R.why === 'techo' && h >= 8;
      /* regla de escalones, salida y techo */
      for (let i = 1; i <= 8; i++) { line(ctx, 2, '#cbb994'); ctx.beginPath(); ctx.moveTo(430, Y0 - i * STEP); ctx.lineTo(700, Y0 - i * STEP); ctx.stroke(); txt(ctx, String(i), 410, Y0 - i * STEP, 22, i === 6 ? '#2fbf71' : '#7d6a4a'); }
      line(ctx); rr(ctx, 470, Y0 - 8 * STEP - 40, 190, 18, 8, '#ff7f50'); rr(ctx, 640, Y0 - 6 * STEP, 250, 16, 7, '#7ed492'); txt(ctx, '🏁', 860, Y0 - 6 * STEP - 30, 34);
      /* fuelle con la pesa, tubo y pistón */
      const sq = R ? clamp(tt / .8, 0, 1) : 0; line(ctx); rr(ctx, 110, 380 + sq * 70, 180, 160 - sq * 70, 12, '#d9f2ff'); rr(ctx, 100, 364 + sq * 70, 200, 18, 8, '#ffc93c'); rr(ctx, 140, 294 + sq * 70 - (R ? 0 : 60), 120, 70, 10, '#8d99ae'); txt(ctx, '⬇', 200, 250 + sq * 70 - (R ? 0 : 60), 34, '#7d6a4a');
      line(ctx, 14, '#8d99ae'); ctx.beginPath(); ctx.moveTo(290, 520); ctx.lineTo(PX, 520); ctx.stroke(); line(ctx);
      if (esc) { rr(ctx, 325, 478, 30, 36, 6, '#8d99ae'); if (R && tt < .9) for (let i = 0; i < 3; i++) { ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.arc(340 + Math.sin(tt * 9 + i) * 10, 470 - ((tt * 150 + i * 40) % 120), 9, 0, 7); ctx.fill(); ctx.stroke(); } }
      if (rate) { const w = 26 + rate * 22; rr(ctx, PX - w / 2, py + 14, w, 540 - py - 14, 8, '#bfe6ff'); } else slot(ctx, PX, 522, 90, 30); rr(ctx, PX - 70, py, 140, 16, 7, '#ffc93c');
      if (!p.escape) slot(ctx, 340, 452, 50, 44);
      /* pelota: sube con la plataforma; en la salida rueda a la derecha */
      let bx = PX, by = py - 18; if (R && R.ok && tt > .9 + 6 * .35) { const d = tt - (.9 + 6 * .35); bx = PX + Math.min(260, d * 260); } if (crash) by = py - 18 + 6;
      ball(ctx, bx, by, 18, '#ff7f50'); if (crash) txt(ctx, '💥', PX, Y0 - 8 * STEP - 4, 44);
      /* burbujas de aire: 12; las del escape se van primero; se gastan al subir */
      for (let i = 0; i < 12; i++) { const x = 130 + (i % 6) * 44, y = 120 + Math.floor(i / 6) * 44, lost = esc && i >= 9, spent = R && i < used; line(ctx, 3); ctx.fillStyle = lost ? 'rgba(255,255,255,.25)' : spent ? '#fff' : '#7cc4f2'; ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fill(); if (lost) ctx.setLineDash([5, 6]); ctx.stroke(); ctx.setLineDash([]); if (lost) txt(ctx, '💨', x, y, 18); }
    }
  });
  /* ===== 12 · Rumbo al Pacífico: combinar cuatro mecanismos (agua, globo, mecha y viento) ===== */
  STAGES.push({
    id: 'esclusa', icon: '⛵', name: 'Rumbo al Pacífico', n: 12, secs: 6,
    say: 'Saca el barco de la esclusa. El agua sube un escalón por segundo, hasta 3. El globo tarda 1 segundo en encender la mecha. Cuando la mecha se acaba, se abre la compuerta y sopla el ventilador. Si abres antes de que el agua esté igual, entra una ola. A los 4, la compuerta se traba.',
    picks: [{ k: 'mecha', label: 'Mecha', opts: [['🧨', '1', 1, 'Mecha de 1 segundo'], ['🧨', '2', 2, 'Mecha de 2 segundos'], ['🧨', '4', 4, 'Mecha de 4 segundos']] }, { k: 'viento', label: 'Ventilador', opts: [['⬅️', '', 'izq', 'El ventilador sopla a la izquierda'], ['➡️', '', 'der', 'El ventilador sopla a la derecha']] }],
    sim(p) {
      const open = 1 + p.mecha;
      if (open < 3) return { ok: false, why: 'ola', at: open + .9, open, hint: 'La compuerta se abrió a los ' + open + ' y el agua todavía no estaba igual. ¡Entró una ola y devolvió el barco!' };
      if (open > 4) return { ok: false, why: 'trabada', at: 4.4, open, hint: 'A los 4 la compuerta se trabó, y la mecha todavía no se había acabado.' };
      if (p.viento === 'izq') return { ok: false, why: 'viento', at: open + 1.2, open, hint: 'La compuerta se abrió bien, pero el ventilador empujó el barco para atrás.' };
      return { ok: true, at: open + 2.2, open };
    },
    draw(ctx, t, p, R) {
      const tt = Math.max(0, t), n = p.mecha || 0, open = 1 + n, W0 = 490, U = 40, lvl = R ? Math.min(3, tt) : 0, GX = 660, X0 = 170, isOpen = R && tt >= open && R.why !== 'trabada', dir = p.viento === 'izq' ? -1 : 1, after = R ? Math.max(0, tt - open) : 0;
      wall(ctx); clock(ctx, t, 6, [[3, '🌊'], [4, '🔒'], ...(n ? [[open, '🔥', 1]] : [])]);
      const wy = W0 - lvl * U + (R && R.why === 'ola' && after > 0 ? Math.sin(after * 9) * 10 : 0), hy = W0 - 3 * U;
      /* agua de la esclusa (izquierda) y canal alto (derecha) */
      ctx.fillStyle = '#bfe6ff'; ctx.fillRect(X0, wy, GX - X0, 540 - wy); ctx.fillRect(GX, hy, 400, 540 - hy);
      line(ctx, 3, '#4fb0e8'); for (const [x0, x1, y] of [[X0, GX, wy], [GX, 1000, hy]]) { ctx.beginPath(); for (let x = x0; x <= x1; x += 35) ctx.lineTo(x, y + Math.sin(x * .3 + tt * 4) * 2); ctx.stroke(); }
      for (let i = 1; i <= 3; i++) { line(ctx, 4); ctx.beginPath(); ctx.moveTo(X0, W0 - i * U); ctx.lineTo(X0 + 30, W0 - i * U); ctx.stroke(); txt(ctx, String(i), X0 + 48, W0 - i * U, 24); }
      line(ctx, 7); ctx.beginPath(); ctx.moveTo(X0, 250); ctx.lineTo(X0, 540); ctx.stroke();
      /* grifo */
      line(ctx); rr(ctx, X0 + 8, 262, 60, 26, 8, '#8fb7c9'); if (R && tt < 3) drop(ctx, X0 + 58, 300 + ((tt * 260) % Math.max(20, wy - 310)));
      /* compuerta: sube al abrirse */
      const gy = isOpen ? clamp(after / .4, 0, 1) * 170 : 0; rr(ctx, GX - 11, 300 - gy, 22, 240, 6, R && R.why === 'trabada' && tt >= 4 ? '#e63946' : '#8d99ae'); if (R && R.why === 'trabada' && tt >= 4) txt(ctx, '🔒', GX, 280, 34);
      /* globo: sube 1 segundo hasta la palanca; palanca y mecha hasta la compuerta */
      const bu = R ? clamp(tt, 0, 1) : 0, bly = lerp(400, 232, bu * bu * (3 - 2 * bu)); line(ctx, 3, '#7d6a4a'); if (!R) { ctx.beginPath(); ctx.moveTo(400, bly + 56); ctx.lineTo(400, wy); ctx.stroke(); }
      balloon(ctx, 400, bly, '#ff7f50'); if (!R) txt(ctx, '✂️', 436, 470, 30);
      line(ctx); ctx.save(); ctx.translate(400, 168); ctx.rotate(R && tt >= 1 ? -.3 : 0); rr(ctx, -50, -9, 100, 18, 8, '#ffc93c'); ctx.restore();
      const FP = [[450, 168], [GX, 168], [GX, 290]], L = plen(FP);
      if (n) { const burnt = R && tt > 1 ? Math.min(L, (tt - 1) / n * L) : 0; fuse(ctx, FP, burnt, R && tt > 1 && tt < open && !(R.why === 'trabada' && tt > 4.4), tt); for (let i = 1; i < n; i++) { const q = polyAt(FP, L * i / n); line(ctx, 3); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, 7); ctx.fill(); ctx.stroke(); } } else slot(ctx, 555, 168, 150, 40);
      /* ventilador */
      const fx = 84, fy = 500; if (p.viento) { line(ctx); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx, fy - 130, 40, 0, 7); ctx.fill(); ctx.stroke(); for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(fx, fy - 130); ctx.rotate((isOpen ? tt * 14 : 0) + i * 2.094); ctx.fillStyle = '#8fb7c9'; ctx.beginPath(); ctx.ellipse(18, 0, 18, 9, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); } txt(ctx, dir > 0 ? '➡' : '⬅', fx + dir * 62, fy - 130, 30, '#7d6a4a');
        if (isOpen) { line(ctx, 4, '#8fb7c9'); for (let i = 0; i < 3; i++) { const x = fx + dir * (60 + ((tt * 260 + i * 70) % 200)); ctx.beginPath(); ctx.moveTo(x, fy - 142 + i * 12); ctx.lineTo(x + dir * 30, fy - 142 + i * 12); ctx.stroke(); } } } else slot(ctx, fx, fy - 130, 70, 60);
      /* barco */
      let bx = 540, by = wy; if (R && R.ok) { bx = 540 + Math.min(380, after * 190); } else if (R && R.why === 'ola' && after > 0) { bx = 540 - Math.min(240, after * 300); by = wy - Math.sin(Math.min(1, after) * 3.14) * 26; } else if (R && R.why === 'viento' && after > 0) bx = 540 - Math.min(250, after * 210);
      if (R && R.ok && bx > GX) by = hy;
      line(ctx); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(bx - 56, by - 18); ctx.lineTo(bx + 60, by - 18); ctx.lineTo(bx + 40, by + 8); ctx.lineTo(bx - 42, by + 8); ctx.closePath(); ctx.fill(); ctx.stroke(); rr(ctx, bx - 24, by - 44, 44, 26, 6, '#fff'); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(bx - 10, by - 31, 4, 0, 7); ctx.arc(bx + 8, by - 31, 4, 0, 7); ctx.fill();
      if (R && R.why === 'ola' && after > 0) txt(ctx, '🌊', GX - 60 - after * 120, hy + 10, 54);
    }
  });
  STAGES.sort((a, b) => a.n - b.n);

  /* ---------- montaje ---------- */
  function mount(api, hooks) {
    const keep = () => Object.assign({ at: 0, done: [] }, (api.keep() || {}).taller), save = v => api.keep(Object.assign({}, api.keep() || {}, { taller: v }));
    const K = keep(); let S = STAGES[Math.min(K.at, STAGES.length - 1)], cyc = {}, p = {}, R = null, t = -1, state = 'edit', gone = false;
    const menuB = api.button('🧪', 'Etapas', () => { api.sfx('tap'); menu(); });
    const box = api.el('div', { style: 'display:contents' });
    const go = api.button('▶', 'Arrancar', start, 'go'), rew = api.button('⏪', 'Rebobinar', rewind, 'go'), next = api.button('▶', 'Siguiente', () => { api.sfx('tap'); load((STAGES.indexOf(S) + 1) % STAGES.length); }, 'go');
    api.controls.append(menuB, box, go, rew, next);
    const publish = () => { api.stage.dataset.t = JSON.stringify({ id: S.id, state, p, why: R && !R.ok ? R.why : '', done: K.done }); };
    function load(i) {
      S = STAGES[i]; K.at = i; save(K); p = {}; R = null; t = -1; state = 'edit'; box.textContent = '';
      cyc = {};
      for (const g of S.picks) { if (g.cycle) { p[g.k] = g.opts[0][2]; const b = api.button(g.opts[0][0], g.opts[0][1], () => turn(g)), show = () => { const o = g.opts.find(o => o[2] === p[g.k]); b.firstChild.textContent = o[0]; b.setAttribute('aria-label', o[3]); b.setAttribute('aria-pressed', String(!!p[g.k])); }; cyc[g.k] = show; show(); box.append(b); continue; }
        const c = api.choice(g.label, g.opts.map(o => ({ icon: o[0], label: o[1] })), -1, j => { if (state !== 'edit') rewind(true); p[g.k] = g.opts[j][2]; publish(); }).el; c.querySelector('label').remove(); c.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-label', g.opts[j][3])); box.append(c); }
      go.hidden = false; rew.hidden = next.hidden = true; publish(); api.intro(S.say);
    }
    /* pieza que cambia al tocarla (botón o lugar en la escena): vacío → una posición → otra → vacío */
    function turn(g) {
      if (state !== 'edit') rewind(true);
      const i = g.opts.findIndex(o => o[2] === p[g.k]); let v = g.opts[(i + 1) % g.opts.length][2];
      const bad = S.limit && S.limit(Object.assign({}, p, { [g.k]: v })); if (bad) { if (i === 0) { api.sfx('oops'); api.say(bad); return; } v = g.opts[0][2]; }
      p[g.k] = v; api.sfx('pop'); cyc[g.k](); publish();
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
      down(x, y) { if (!S.spots) return; for (const k in S.spots) if (Math.hypot(x - S.spots[k][0], y - S.spots[k][1]) < 62) return turn(S.picks.find(g => g.k === k)); },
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
