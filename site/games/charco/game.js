/* Patrulla Charco — ¿Por qué se hunde el camión en el lodo?
   Modelo: cada tramo de lodo tiene una blandura (0 firme · 2 blando · 3 muy blando). Lo hondo que se hunde = peso × blandura ÷ apoyo.
   Peso = camión (2) + cajas (1 cada una). Apoyo = ruedas angostas 1 · ruedas anchas 2 · tabla 4. Si se hunde más de 6, se queda atascado.
   Es la idea de presión (peso repartido en una superficie), simplificada: sin tracción, inercia ni agua. Ver docs/scientific-sources.md */
(() => {
  /*SIM*/
  const LIMIT = 6, MAX = 4;
  const depth = (s, boxes, wide, plank) => (2 + boxes) * s / (plank ? 4 : wide ? 2 : 1);
  /* primer tramo donde se atasca, o -1 si cruza */
  const stuckAt = (seg, boxes, wide, planks) => seg.findIndex((s, i) => depth(s, boxes, wide, planks.includes(i)) > LIMIT);
  /*LEV*/
  const LEVELS = [
    /* 0 Ruedas: llevar las cajas pedidas de una vez */
    [{ seg: [0, 3, 3, 0], need: 1, p: 0 }, { seg: [2, 2, 2], need: 2, p: 0 }, { seg: [0, 3, 0, 3], need: 2, p: 0 }, { seg: [3, 3, 3], need: 1, p: 0 }, { seg: [2, 3, 2], need: 2, p: 0 }],
    /* 1 Tablas: pocas tablas, hay que ponerlas donde hacen falta */
    [{ seg: [0, 3, 0], need: 3, p: 1 }, { seg: [2, 3, 2], need: 3, p: 1 }, { seg: [3, 0, 3], need: 4, p: 2 }, { seg: [2, 3, 3, 2], need: 3, p: 2 }, { seg: [3, 2, 3, 2, 3], need: 4, p: 3 }],
    /* 2 Viajes: muchas cajas; repartir la carga en varios viajes */
    [{ seg: [3, 3], total: 4, p: 0 }, { seg: [2, 2, 2], total: 6, p: 0 }, { seg: [0, 3, 2, 0], total: 5, p: 0 }, { seg: [2, 3, 2], total: 8, p: 1 }, { seg: [3, 3, 3], total: 6, p: 2 }]
  ];
  /*MIS*/
  WE.register('charco', {
    mount(api) {
      const L = api.level, SET = LEVELS[L], A = api.art, INK = '#16264a', X0 = 200, W = 600, GY = 380;
      const st = { idx: Math.min(api.mark(), SET.length - 1), boxes: 0, wide: false, planks: [], phase: 'edit', x: 90, sink: 0, at: -1, left: 0, trips: 0, tried: false };
      const P = () => SET[st.idx], need = () => P().need || 0, sw = () => W / P().seg.length;
      const publish = () => { api.stage.dataset.c = JSON.stringify({ i: st.idx, phase: st.phase, boxes: st.boxes, wide: st.wide, planks: st.planks, left: st.left, trips: st.trips, seg: P().seg.length }); };   // para las pruebas automáticas
      function show() {
        const e = st.phase === 'edit';
        wheels.hidden = plus.hidden = minus.hidden = go.hidden = !e; wheels.setAttribute('aria-pressed', String(st.wide));
        back.hidden = st.phase !== 'stuck'; next.hidden = !(st.phase === 'done' && st.idx < SET.length - 1); done.hidden = !(st.phase === 'done' && st.idx === SET.length - 1);
        publish();
      }
      function load(i) {
        st.idx = i; st.boxes = 0; st.wide = false; st.planks = []; st.phase = 'edit'; st.x = 90; st.sink = 0; st.at = -1; st.left = P().total || 0; st.trips = 0; st.tried = false; show();
        api.intro(L === 2 ? 'Lleva todas las cajas al otro lado. Puedes hacer varios viajes.' : L === 1 ? 'Sube las cajas pedidas. Toca el lodo para poner una tabla.' : 'Sube las cajas pedidas y cruza el lodo. Puedes cambiar las ruedas.');
      }
      function go_() {
        if (st.phase !== 'edit') return;
        if (P().need && st.boxes < need()) { api.sfx('oops'); api.say('Faltan cajas. Mira cuántas pide la casa.'); return; }
        if (L === 2 && st.boxes === 0) { api.sfx('oops'); api.say('El camión va vacío. Sube al menos una caja.'); return; }
        st.phase = 'run'; st.x = 90; st.at = stuckAt(P().seg, st.boxes, st.wide, st.planks); api.sfx('go'); show();
      }
      function arrive() {
        api.sfx('good'); st.x = 910; st.sink = 0;
        const helpedWide = st.wide && stuckAt(P().seg, st.boxes, false, st.planks) >= 0, helpedPlank = st.planks.length && stuckAt(P().seg, st.boxes, st.wide, []) >= 0;
        if (L === 2) { st.left = Math.max(0, st.left - st.boxes); st.trips++; }
        if (L === 2 && st.left > 0) {
          api.say('¡Llegaron! Todavía faltan cajas. El camión vuelve a buscarlas.'); st.phase = 'arrived'; show();
          api.after(1800, () => { st.phase = 'edit'; st.boxes = 0; st.x = 90; show(); });
          return;
        }
        st.phase = 'done'; api.best(st.idx + 1); show(); api.say('¡Entrega hecha! La patrulla cruzó el charco.');
        api.after(1200, () => {
          const c = () => { if (L === 2 && st.trips > 1) api.discover('viajes', '🔁', 'Repartir la carga', 'Menos cajas en cada viaje es menos peso. Así el camión se hunde menos.'); };
          const b = () => helpedPlank ? api.discover('tablas', '🪵', 'La tabla reparte el peso', 'La tabla es grande: el peso se reparte en mucho espacio y el camión casi no se hunde.', c) : c();
          if (helpedWide) api.discover('anchas', '🛞', 'Ruedas anchas', 'Con ruedas anchas el mismo peso se apoya en más espacio. Por eso se hunde menos.', b); else b();
        });
      }

      const wheels = api.button('🛞', 'Ruedas anchas', () => { if (st.phase !== 'edit') return; st.wide = !st.wide; api.sfx('pop'); show(); });
      const plus = api.button('📦', 'Subir caja', () => { if (st.phase !== 'edit') return; if (st.boxes >= MAX || (L === 2 && st.boxes >= st.left)) { api.sfx('oops'); return; } st.boxes++; api.sfx('drop'); show(); });
      const minus = api.button('➖', 'Bajar caja', () => { if (st.phase !== 'edit' || !st.boxes) return; st.boxes--; api.sfx('tap'); show(); });
      const go = api.button('▶', 'Cruzar', go_, 'go');
      const back = api.button('⏪', 'Sacar el camión', () => { api.sfx('whoosh'); st.phase = 'edit'; st.x = 90; st.sink = 0; show(); api.say('Lo sacamos. Cambia una sola cosa y prueba otra vez.'); }, 'go');
      const next = api.button('➡️', 'Siguiente', () => { api.sfx('tap'); load(st.idx + 1); }, 'go');
      const done = api.button('🏠', 'Terminar', () => api.home());
      api.controls.append(wheels, plus, minus, go, back, next, done);

      const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
      const txt = (ctx, t, x, y, s, col) => { ctx.font = '800 ' + s + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y); };
      const box = (ctx, x, y, s) => { ctx.fillStyle = '#d9a05b'; line(ctx, 3); A.rr(ctx, x - s / 2, y - s, s, s, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x, y); ctx.stroke(); };
      const segAt = x => x < X0 || x >= X0 + W ? -1 : Math.floor((x - X0) / sw());

      const scene = api.scene({
        label: 'Un camión de reparto frente a un charco de lodo dividido en tramos. Sube cajas, elige ruedas anchas o angostas, toca un tramo para poner una tabla y luego Cruzar',
        down(x, y) {
          if (st.phase !== 'edit' || y < GY - 60) return;
          const i = segAt(x); if (i < 0 || !P().seg[i]) return;
          if (st.planks.includes(i)) { st.planks = st.planks.filter(k => k !== i); api.sfx('pop'); }
          else if (st.planks.length < P().p) { st.planks.push(i); api.sfx('drop'); }
          else { api.sfx('oops'); api.say(P().p ? 'No quedan tablas. Toca una tabla para quitarla.' : 'Aquí no hay tablas. Cambia las ruedas o la carga.'); }
          show();
        },
        draw(ctx, t, dt) {
          const p = P();
          if (st.phase === 'run') {
            st.x += 210 * Math.min(dt, .05);
            const i = segAt(st.x), d = i < 0 ? 0 : depth(p.seg[i], st.boxes, st.wide, st.planks.includes(i));
            st.sink += (Math.min(d, 9) * 3 - st.sink) * Math.min(1, dt * 8);
            if (st.at >= 0 && st.x >= X0 + (st.at + .5) * sw()) { st.phase = 'stuck'; st.tried = true; api.sfx('splash'); api.say('¡Se hundió! Mucho peso apoyado en poco espacio. Sácalo y cambia algo.'); show(); }
            else if (st.x >= 910) arrive();
          } else if (st.phase === 'stuck') st.sink += (34 - st.sink) * Math.min(1, dt * 4);
          ctx.fillStyle = '#cfeefc'; ctx.fillRect(-600, -300, 2200, 1200);
          A.hills(ctx, 1000, GY, '#b9e4a0');
          ctx.fillStyle = '#8fcf6e'; ctx.fillRect(-600, GY, 2200, 600); line(ctx, 5); ctx.beginPath(); ctx.moveTo(-600, GY); ctx.lineTo(1600, GY); ctx.stroke();
          /* tramos: más oscuro y con más gotas = más blando */
          p.seg.forEach((s, i) => { const x = X0 + i * sw(); ctx.fillStyle = s === 3 ? '#6b4a2e' : s === 2 ? '#a57a50' : '#c9b08a'; line(ctx, 3); ctx.fillRect(x, GY, sw(), 120); ctx.strokeRect(x, GY, sw(), 120);
            for (let k = 0; k < (s === 3 ? 3 : s === 2 ? 1 : 0); k++) txt(ctx, '💧', x + sw() * (k + 1) / (s === 3 ? 4 : 2), GY + 92, 28);
            if (!s) txt(ctx, 'firme', x + sw() / 2, GY + 92, 26); });
          /* la casa que espera las cajas */
          ctx.fillStyle = '#ffd166'; line(ctx); A.rr(ctx, 890, GY - 190, 90, 80, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(880, GY - 190); ctx.lineTo(935, GY - 240); ctx.lineTo(990, GY - 190); ctx.closePath(); ctx.fill(); ctx.stroke();
          const ask = L === 2 ? st.left : need(); for (let k = 0; k < ask; k++) box(ctx, 890 - (k % 4) * 30 + 70, 40 + Math.floor(k / 4) * 32 + 26, 26); txt(ctx, L === 2 ? 'Faltan' : 'Piden', 920, 20, 24);
          for (let k = 0; k < p.p - st.planks.length; k++) { ctx.fillStyle = '#c98f52'; line(ctx, 3); A.rr(ctx, 24, 30 + k * 26, 120, 18, 5); ctx.fill(); ctx.stroke(); }
          /* camión, cargado con las cajas; las ruedas anchas se ven más grandes */
          const y = GY + st.sink, tx = st.phase === 'edit' ? 100 : st.x, shake = st.phase === 'stuck' ? Math.sin(t * 30) * 2 : 0;
          A.truck(ctx, tx + shake, y, 1.15, '#2f7de1', st.phase === 'run' || st.phase === 'stuck' ? t * 9 : 0, 0);
          if (st.wide) for (const wx of [-28, 28]) { line(ctx, 12, '#22252e'); ctx.beginPath(); ctx.arc(tx + shake + wx * 1.15, y - 18, 23, 0, 7); ctx.stroke(); line(ctx, 3, '#c9d2e3'); ctx.beginPath(); ctx.arc(tx + shake + wx * 1.15, y - 18, 17, 0, 7); ctx.stroke(); }
          for (let k = 0; k < st.boxes; k++) box(ctx, tx + shake - 48 + (k % 2) * 30, y - 66 - Math.floor(k / 2) * 30, 28);
          /* el lodo tapa la parte hundida (encima del camión) */
          p.seg.forEach((s, i) => { if (!s) return; const x = X0 + i * sw(); ctx.fillStyle = s === 3 ? 'rgba(107,74,46,.93)' : 'rgba(165,122,80,.93)'; ctx.fillRect(x, GY + 2, sw(), Math.max(0, Math.min(44, st.sink + 2))); });
          st.planks.forEach(i => { ctx.fillStyle = '#c98f52'; line(ctx, 3); A.rr(ctx, X0 + i * sw() + 4, GY - 4, sw() - 8, 16, 5); ctx.fill(); ctx.stroke(); });
          if (st.phase === 'stuck') txt(ctx, '💦', tx + 90, GY - 20 - Math.abs(Math.sin(t * 6)) * 14, 40);
        }
      });
      load(st.idx);
      return { destroy() { scene.destroy(); } };
    }
  });
})();
