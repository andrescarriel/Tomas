/* Carreritas locas — juego de pura diversión visto desde arriba: el auto sigue al dedo, da trompos y se mete en lugares.
   Camino de etapas: a correr (según el nivel) · pista de hielo (sobre el hielo el auto casi no puede doblar ni frenar).
   Sin vidas ni reloj. En la pista, chocar con otro auto pierde la carrera: las vueltas vuelven a cero. No pretende enseñar física. */
WE.register('carreritas', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';   // 0 Pista · 1 Ciudad · 2 Noche
    const COLS = ['#e63946', '#3aa0e8', '#2fbf71', '#ffb703', '#b388eb', '#ff8fb1'], CX = 500, CY = 310;
    const path = api.path([['🏎️', 'A correr'], ['🧊', 'Pista de hielo']], () => api.setLevel(L)), ICY = path.at === 1, TRACK = L === 0 || ICY;
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go'); onward.hidden = true;
    function pass() { if (path.at || !path.isDone(0)) path.done(); onward.hidden = !path.more; }
    const ICE = ICY ? [{ x: 840, y: 310, r: 80 }, { x: 410, y: 138, r: 74 }, { x: 250, y: 450, r: 74 }] : [];
    const st = { x: 500, y: !TRACK ? 240 : 500, ang: 0, sp: 0, col: 0, tx: null, ty: 0, spin: 0, mud: 0, shine: 0, turbo: 0, hide: 0, cool: 0, in: null, seen: new Set(), laps: 0, acc: 0, pa: 0, fx: [], said: 0, trompos: 0 };
    const PLACES = TRACK ? [
      { k: 'trompo', x: 500, y: 310, r: 46 }, { k: 'lodo', x: 760, y: 470, r: 40 }
    ] : [
      { k: 'lavadero', x: 200, y: 130, r: 52 }, { k: 'pintura', x: 800, y: 130, r: 52 }, { k: 'garaje', x: 500, y: 100, r: 50 },
      { k: 'lodo', x: 500, y: 350, r: 54 }, { k: 'tunel', x: 90, y: 480, r: 44, to: [850, 480] }, { k: 'tunel', x: 910, y: 480, r: 44, to: [150, 480] },
      { k: 'trompo', x: 300, y: 420, r: 44 }, { k: 'trompo', x: 720, y: 300, r: 44 }
    ];
    const rivals = TRACK ? [{ a: 1, v: .55, col: '#3aa0e8', spin: 0, lane: .9 }, { a: 3.4, v: .42, col: '#2fbf71', spin: 0, lane: 1.08 }] : [];
    const rpos = r => [CX + Math.cos(r.a) * 340 * r.lane, CY + Math.sin(r.a) * 170 * r.lane];
    const onTrack = (x, y) => { const o = ((x - CX) / 440) ** 2 + ((y - CY) / 255) ** 2, i = ((x - CX) / 240) ** 2 + ((y - CY) / 95) ** 2; return o <= 1 && i >= 1; };
    function puff(x, y, col, n, v) { for (let i = 0; i < n; i++) st.fx.push({ x, y, vx: (Math.random() - .5) * v, vy: (Math.random() - .5) * v, col, life: .5 + Math.random() * .7, r: 4 + Math.random() * 7 }); }
    const say1 = (k, t) => api.tip(k, t) || api.say(t, true);   // el comentario de cada lugar se oye solo la primera vez; después solo se muestra
    function trompo() { if (st.spin > 0) return; st.spin = 2; st.trompos++; api.sfx('go'); puff(st.x, st.y, 'rgba(255,255,255,.8)', 14, 300); if (st.trompos === 3) api.after(1200, () => api.discover('trompo', '🌀', '¡Trompo!', 'Tocar el auto o pasar por una espiral lo hace girar como un trompo.')); }

    function enter(p) {
      if (p.k === 'trompo') return trompo();
      st.seen.add(p.k);
      if (p.k === 'lavadero') { st.mud = 0; st.shine = 4; api.sfx('splash'); puff(p.x, p.y, '#d9f2ff', 30, 360); say1('lav', '¡Lavadero! El auto quedó brillante.'); }
      else if (p.k === 'pintura') { st.own = false; st.col = (st.col + 1) % COLS.length; api.sfx('pop'); puff(p.x, p.y, COLS[st.col], 24, 320); say1('pin', '¡Taller de pintura! Color nuevo.'); }
      else if (p.k === 'garaje') { st.turbo = 4; api.sfx('whoosh'); say1('gar', '¡Garaje turbo! A toda velocidad.'); }
      else if (p.k === 'lodo') { st.mud = 1; st.shine = 0; api.sfx('splash'); puff(p.x, p.y, '#7a5230', 26, 380); say1('lod', '¡Lodo! Quedó todo sucio. ¿Dónde se puede lavar?'); }
      else if (p.k === 'tunel' && st.cool <= 0) { st.hide = .7; st.cool = 2; st.out = p.to; api.sfx('drop'); say1('tun', '¡Al túnel! ¿Por dónde saldrá?'); }
      if (!TRACK && st.seen.size >= 5 && !st.said) { st.said = 1; pass(); api.after(1600, () => api.discover('lugares', '🗺️', 'Explorador de la ciudad', 'Entraste al lavadero, al taller, al garaje, al lodo y al túnel. ¡Conoces toda la ciudad!')); }
    }

    const bolt = (ctx, x, y, k) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); [[6, -26], [-14, 4], [-2, 4], [-8, 26], [14, -6], [2, -6]].forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); };
    const BOLTS = (TRACK ? [[500, 135], [500, 485]] : [[350, 250], [650, 470]]).map(q => ({ x: q[0], y: q[1], off: 0 }));   // rayos de turbo: vuelven a aparecer
    function step(dt) {
      for (const b of BOLTS) { b.off -= dt; if (b.off <= 0 && Math.hypot(b.x - st.x, b.y - st.y) < 46) { b.off = 6; st.turbo = 3; api.sfx('whoosh'); } }
      st.cool -= dt; st.turbo = Math.max(0, st.turbo - dt); st.shine = Math.max(0, st.shine - dt);
      if (st.hide > 0) { st.hide -= dt; if (st.hide <= 0) { st.x = st.out[0]; st.y = st.out[1]; st.sp = 260; api.sfx('pop'); puff(st.x, st.y, '#fff', 14, 300); } return; }
      const MAX = (st.turbo > 0 ? 520 : 340) * (TRACK && !onTrack(st.x, st.y) ? .6 : 1);
      const ice = ICE.some(p => Math.hypot(p.x - st.x, p.y - st.y) < p.r);
      if (ice && st.sp > 60) {   // en el hielo sigue derecho: casi no dobla ni frena
        if (!st.slid) { st.slid = 1; api.sfx('whoosh'); api.discover('hielo', '🧊', 'En el hielo se sigue derecho', 'Las ruedas necesitan agarrarse al suelo para doblar y para frenar. Sobre el hielo agarran muy poco.'); }
        if (st.tx !== null) { let da = Math.atan2(st.ty - st.y, st.tx - st.x) - st.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); st.ang += Math.max(-.7 * dt, Math.min(.7 * dt, da)); }
      } else if (st.tx !== null) {
        const dx = st.tx - st.x, dy = st.ty - st.y, d = Math.hypot(dx, dy);
        if (d > 26) { let da = Math.atan2(dy, dx) - st.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); st.ang += Math.max(-6 * dt, Math.min(6 * dt, da)); st.sp += (Math.min(MAX, d * 3.2) - st.sp) * Math.min(1, dt * 5); }
        else st.sp *= 1 - Math.min(1, dt * 8);
      } else st.sp *= 1 - Math.min(1, dt * 2.2);
      st.x = Math.max(40, Math.min(960, st.x + Math.cos(st.ang) * st.sp * dt)); st.y = Math.max(40, Math.min(560, st.y + Math.sin(st.ang) * st.sp * dt));
      if (st.spin > 0) st.spin = Math.max(0, st.spin - dt * 2.2);
      if (st.sp > 120 && Math.random() < dt * 20) st.fx.push({ x: st.x - Math.cos(st.ang) * 34, y: st.y - Math.sin(st.ang) * 34, vx: 0, vy: 0, col: st.turbo > 0 ? '#ffb703' : st.mud ? '#7a5230' : 'rgba(255,255,255,.6)', life: .5, r: st.turbo > 0 ? 8 : 5 });
      let now = null; for (const p of PLACES) if (Math.hypot(p.x - st.x, p.y - st.y) < p.r) now = p;
      if (now && now !== st.in) enter(now); st.in = now;
      st.safe = Math.max(0, (st.safe || 0) - dt);
      for (const r of rivals) {
        r.a += r.v * dt * (r.spin > 0 ? .3 : 1); r.spin = Math.max(0, r.spin - dt * 2);
        const [rx, ry] = rpos(r);
        if (r.spin <= 0 && !(st.safe > 0) && Math.hypot(rx - st.x, ry - st.y) < 56) {   // perder: chocar con otro auto borra las vueltas y se empieza la carrera otra vez
          r.spin = 2; st.spin = Math.max(st.spin, 1); st.safe = 3; st.laps = 0; st.acc = 0; api.sfx('crash'); puff((rx + st.x) / 2, (ry + st.y) / 2, '#ffc93c', 16, 360);
          api.say('¡Choque! Perdiste la carrera. Empieza otra vez y esquiva a los otros autos.');
        }
      }
      if (TRACK) { // vueltas: ángulo acumulado alrededor del centro de la pista
        const a = Math.atan2(st.y - CY, st.x - CX); let d = a - st.pa; d = Math.atan2(Math.sin(d), Math.cos(d)); st.pa = a; if (onTrack(st.x, st.y)) st.acc += d;
        if (Math.abs(st.acc) >= Math.PI * 2) {
          st.acc = 0; st.laps++; api.sfx('star');
          if (st.laps % 3 === 0) { pass(); api.sfx('good'); for (let i = 0; i < 50; i++) st.fx.push({ x: Math.random() * 1000, y: Math.random() * 300, vx: (Math.random() - .5) * 200, vy: 100 + Math.random() * 100, col: COLS[i % 6], life: 2 + Math.random(), r: 6 + Math.random() * 5 }); api.say('¡Tres vueltas completas! ¿Sigues corriendo?'); api.after(1200, () => api.discover('vueltas', '🏁', 'Tres vueltas', 'Diste tres vueltas enteras a la pista. También puedes correr al revés.')); }
        }
      }
      for (const p of st.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      st.fx = st.fx.filter(p => p.life > 0);
    }

    const MINE = WE.garage.get(WE.garage.sel()); st.own = true;   // el carro del garaje, con su pintura y calcomanías, hasta que elija otro color aquí
    function car(ctx, x, y, ang, col, mud, shine, t, skin) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      if (skin) A.car(ctx, 0, 0, skin, .8, 0); else {
      ctx.fillStyle = INK; for (const [wx, wy] of [[-22, -24], [20, -24], [-22, 24], [20, 24]]) { A.rr(ctx, wx - 9, wy - 5, 18, 10, 4); ctx.fill(); }
      ctx.fillStyle = col; A.rr(ctx, -36, -22, 72, 44, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d8f3ff'; A.rr(ctx, 0, -15, 18, 30, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; A.rr(ctx, -24, -6, 16, 12, 3); ctx.fill();
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(33, -13, 4, 0, 7); ctx.arc(33, 13, 4, 0, 7); ctx.fill();
      }
      if (mud) { ctx.fillStyle = '#7a5230'; for (const [mx, my, r] of [[-20, -10, 8], [10, 12, 7], [-6, 14, 5], [24, -12, 5], [-28, 8, 6]]) { ctx.beginPath(); ctx.arc(mx, my, r, 0, 7); ctx.fill(); } }
      if (shine > 0) { ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const s = 4 + 4 * Math.abs(Math.sin(t * 6 + i * 2)); ctx.beginPath(); ctx.arc(-20 + i * 22, -14 + (i % 2) * 24, s, 0, 7); ctx.fill(); } }
      ctx.restore();
    }
    function label(ctx, icon, x, y) { ctx.font = '40px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(icon, x, y); }
    function place(ctx, p, t) {
      ctx.strokeStyle = INK; ctx.lineWidth = 5;
      if (p.k === 'trompo') { ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#ff7b00'; ctx.lineWidth = 6; ctx.beginPath(); for (let a = 0; a < 12; a += .3) ctx.lineTo(p.x + Math.cos(a + t * 3) * a * 3.2, p.y + Math.sin(a + t * 3) * a * 3.2); ctx.stroke(); }
      else if (p.k === 'lodo') { ctx.fillStyle = '#7a5230'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 1.3, p.r * .8, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#946a44'; ctx.beginPath(); ctx.ellipse(p.x - 14, p.y - 8, 16, 8, 0, 0, 7); ctx.fill(); }
      else if (p.k === 'tunel') { ctx.fillStyle = '#8d99ae'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 10, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#10142c'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 6, 0, 7); ctx.fill(); }
      else {
        const c = { lavadero: '#8fd3ff', pintura: '#ff8fb1', garaje: '#ffc93c' }[p.k], ic = { lavadero: '🫧', pintura: '🎨', garaje: '⚡' }[p.k];
        ctx.fillStyle = 'rgba(255,255,255,.55)'; A.rr(ctx, p.x - 62, p.y - 46, 124, 92, 14); ctx.fill();
        ctx.fillStyle = c; A.rr(ctx, p.x - 70, p.y - 58, 140, 24, 8); ctx.fill(); ctx.stroke(); A.rr(ctx, p.x - 70, p.y + 34, 140, 24, 8); ctx.fill(); ctx.stroke();
        label(ctx, ic, p.x, p.y - 2);
      }
    }

    const reset = () => { st.tx = null; };
    const color = api.choice('Color', COLS.slice(0, 4).map(() => ({ icon: '■', label: '' })), 0, i => { st.own = false; st.col = i; });
    [...color.el.querySelectorAll('button')].forEach((b, i) => { b.style.color = COLS[i]; b.setAttribute('aria-label', 'Color ' + (i + 1)); });
    api.controls.append(path.button, color.el, api.button('🌀', 'Trompo', trompo, 'go'), api.button('📯', 'Bocina', () => api.sfx('honk')), onward);

    const scene = api.scene({
      label: 'Un auto visto desde arriba que sigue a tu dedo. Hay espirales para girar y lugares donde entrar',
      down(x, y) { if (Math.hypot(x - st.x, y - st.y) < 50) trompo(); st.tx = x; st.ty = y; },
      move(x, y) { if (st.tx !== null) { st.tx = x; st.ty = y; } },
      up: reset,
      draw(ctx, t, dt) {
        step(Math.min(dt, .05));
        ctx.fillStyle = TRACK ? '#7cc46a' : '#b9c2d0'; ctx.fillRect(0, 0, 1000, 600);
        if (TRACK) {
          ctx.fillStyle = '#5a6478'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(CX, CY, 440, 255, 0, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#8fd67c'; ctx.beginPath(); ctx.ellipse(CX, CY, 240, 95, 0, 0, 7); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 5; ctx.setLineDash([26, 26]); ctx.beginPath(); ctx.ellipse(CX, CY, 340, 175, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : INK; ctx.fillRect(CX - 10 + j * 14, CY + 95 + i * 20, 14, 20); }
          ctx.fillStyle = INK; ctx.font = '800 36px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('🏁 ' + st.laps, 24, 40);
        } else {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.setLineDash([24, 24]); ctx.beginPath(); ctx.moveTo(40, 230); ctx.lineTo(960, 230); ctx.moveTo(40, 480); ctx.lineTo(960, 480); ctx.moveTo(500, 150); ctx.lineTo(500, 560); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#7cc46a'; for (const [x, y, w, h] of [[290, 60, 120, 100], [590, 60, 120, 100], [120, 270, 110, 120], [840, 270, 110, 120]]) { A.rr(ctx, x, y, w, h, 16); ctx.fill(); }
          ctx.fillStyle = '#2f9e5b'; for (const [x, y] of [[350, 110], [650, 110], [175, 330], [895, 330]]) { ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill(); }
        }
        for (const p of ICE) { ctx.fillStyle = 'rgba(200,240,255,.85)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * .62, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p.x - 30, p.y + 8); ctx.lineTo(p.x - 6, p.y - 18); ctx.moveTo(p.x + 6, p.y + 14); ctx.lineTo(p.x + 26, p.y - 8); ctx.stroke(); }
        for (const p of PLACES) place(ctx, p, t);
        for (const b of BOLTS) if (b.off <= 0) bolt(ctx, b.x, b.y + Math.sin(t * 5 + b.x) * 3, 1);
        for (const p of st.fx) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        for (const r of rivals) { const [rx, ry] = rpos(r); car(ctx, rx, ry, r.a + Math.PI / 2 + r.spin * Math.PI * 2, r.col, 0, 0, t); }
        if (st.hide <= 0) car(ctx, st.x, st.y, st.ang + st.spin * Math.PI * 2, COLS[st.col], st.mud, st.shine, t, st.own ? MINE : Object.assign({}, MINE, { col: COLS[st.col] }));
        if (L === 2) { // noche: todo oscuro salvo las luces del auto
          ctx.save(); ctx.fillStyle = 'rgba(8,10,40,.78)'; ctx.beginPath(); ctx.rect(0, 0, 1000, 600);
          if (st.hide <= 0) { const a = st.ang + st.spin * Math.PI * 2; ctx.moveTo(st.x, st.y); ctx.arc(st.x, st.y, 330, a + .55, a - .55, true); ctx.closePath(); ctx.moveTo(st.x + 70, st.y); ctx.arc(st.x, st.y, 70, 0, 7, true); }
          ctx.fill('evenodd'); ctx.restore();
        }
        if (st.tx === null && st.sp < 20) { ctx.font = '44px serif'; ctx.textAlign = 'center'; ctx.fillText('👆', st.x + 120, st.y - 40 + Math.sin(t * 4) * 8); }
      }
    });

    api.intro(ICY ? 'Hay manchas de hielo. Sobre el hielo el auto casi no dobla: prepárate antes de llegar.' : L === 0 ? 'Pon el dedo en la pista y el auto lo sigue. ¡Da vueltas y toca el auto para hacer un trompo!'
      : L === 1 ? 'El auto sigue a tu dedo. Métete al túnel, al lavadero, al taller y al garaje. ¿Qué pasa en cada uno?'
        : 'Es de noche. Usa las luces del auto para encontrar los lugares escondidos.');
    return { destroy() { scene.destroy(); } };
  }
});
