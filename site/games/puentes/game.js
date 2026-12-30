/* Constructor de puentes — ¿Cómo cruza el camión el río?
   Modelo: una tabla aguanta si tiene apoyo propio (pilar, orilla o triángulo anclado) o está junto a una que lo tiene.
   Camino de etapas: puentes · colgante (cables desde torres en las orillas, pocos) · con presupuesto (pilar 3 monedas, cable 2; el cable
   solo llega cerca de las orillas) · arco (piedra por piedra desde las orillas; solo aguanta completo) · viento (colgante que además
   necesita triángulos que lo vuelvan rígido).
   Es una simplificación de "cuanto más largo el tramo sin apoyo, más se dobla". Ver docs/scientific-sources.md */
WE.register('puentes', {
  mount(api) {
    const L = api.level, A = api.art;
    const N = [5, 7, 9][L];
    let MAXP = [99, 2, 3][L], TRUSS = L === 2, CH = L === 2 ? [3, 4, 5] : [];
    const CABLES = [2, 3, 3][L], COINS = [4, 7, 7][L], REACH = i => i <= 2 || i >= N - 3;
    const STAGES = [['🌉', 'Puentes'], ['🪢', 'Colgante'], ['🪙', 'Presupuesto'], ['🌈', 'Arco'], ['🌬️', 'Viento']];
    const BRACES = [2, 3, 3][L];
    let path = null;
    const at = () => path ? path.at : 0;
    const X1 = 220, X2 = 780, SW = (X2 - X1) / N, DY = 300, WY = 430;
    const COLS = ['#e9a04b', '#e63946', '#3aa0e8', '#2fbf71'];
    const st = { plank: Array(N).fill(false), pillar: Array(N).fill(false), cable: Array(N).fill(false), truss: Array(N).fill(false), arch: Array(N).fill(false), brace: Array(N).fill(false), col: 0, phase: 'build', x: 110, y: DY, vy: 0, ang: 0, rot: 0, sag: 0, fail: -1, t: 0, guess: null, splashed: false };

    const whole = () => at() === 3 && st.arch.every(Boolean);
    const direct = i => i < 0 || i >= N || (st.plank[i] && (st.pillar[i] || st.cable[i] || whole()));
    const braced = i => at() !== 4 || [i - 1, i, i + 1].some(c => c >= 0 && c < N && st.brace[c]);
    const nBraces = () => st.brace.filter(Boolean).length, nStones = () => st.arch.filter(Boolean).length;
    const arcY = i => { const u = ((i + .5) * SW + X1 - 500) / 280; return DY + 52 + 150 * u * u; };
    const trussed = i => [i - 1, i, i + 1].some(c => c >= 1 && c <= N - 2 && st.truss[c] && st.plank[c - 1] && st.plank[c] && st.plank[c + 1] && direct(c - 2) && direct(c + 2));
    const strong = i => direct(i) || trussed(i);
    const ok = i => st.plank[i] && (strong(i) || strong(i - 1) || strong(i + 1)) && braced(i);
    const nPillars = () => st.pillar.filter(Boolean).length, nCables = () => st.cable.filter(Boolean).length;
    const spent = () => 3 * nPillars() + 2 * nCables();
    const publish = () => { api.stage.dataset.p = JSON.stringify({ stage: at(), phase: st.phase, n: N, plank: st.plank, pillar: st.pillar, cable: st.cable, arch: st.arch, brace: st.brace }); };
    const counter = () => { pills.hidden = at() === 0 && MAXP > 90; pills.textContent = at() === 3 ? 'Piedras: ' + nStones() + ' de ' + N : at() === 4 ? 'Cables: ' + (CABLES - nCables()) + ' · Triángulos: ' + (BRACES - nBraces()) : at() === 1 ? 'Cables: ' + '▮'.repeat(CABLES - nCables()) + '▯'.repeat(nCables()) : at() === 2 ? '🪙 ' + (COINS - spent()) : MAXP < 99 ? 'Pilares: ' + '▮'.repeat(MAXP - nPillars()) + '▯'.repeat(nPillars()) : ''; publish(); };
    /* en las etapas, por encima de las tablas se ponen cables */
    function cableTap(i) {
      if (at() === 2 && !REACH(i) && !st.cable[i]) { api.sfx('oops'); api.say('El cable no llega tan lejos de la torre.'); return; }
      if (!st.cable[i] && (at() === 1 || at() === 4) && nCables() >= CABLES) { api.sfx('oops'); api.say('No quedan cables. Toca uno para quitarlo.'); return; }
      if (!st.cable[i] && at() === 2 && spent() + 2 > COINS) { api.sfx('oops'); api.say('No alcanzan las monedas. Quita algo.'); return; }
      st.cable[i] = !st.cable[i]; api.sfx(st.cable[i] ? 'pop' : 'tap');
    }

    /* arco: cada piedra se apoya en la orilla o en la piedra de al lado */
    function stoneTap(i) {
      if (!st.arch[i] && !(i === 0 || i === N - 1 || st.arch[i - 1] || st.arch[i + 1])) { api.sfx('oops'); api.say('Esa piedra quedaría en el aire. Empieza desde una orilla.'); return; }
      st.arch[i] = !st.arch[i]; api.sfx(st.arch[i] ? 'drop' : 'tap');
    }
    function braceTap(i) {
      const c = st.brace[i] ? i : Math.max(1, Math.min(N - 2, i));
      if (!st.brace[c] && nBraces() >= BRACES) { api.sfx('oops'); api.say('No quedan triángulos. Toca uno para quitarlo.'); return; }
      st.brace[c] = !st.brace[c]; api.sfx(st.brace[c] ? 'pop' : 'tap');
    }

    function intro() {
      if (at() === 3) return api.say('Arma un arco de piedra debajo del puente, desde las dos orillas. Después pon las tablas.');
      if (at() === 4) return api.say('Hay mucho viento. Cuelga las tablas con cables y pon triángulos debajo para que no se muevan.');
      if (at()) return api.say(at() === 1 ? 'Ahora no hay pilares. Toca arriba de una tabla para colgarla con un cable.' : 'Cada pilar cuesta tres monedas y cada cable dos. Los cables solo llegan cerca de las orillas.');
      api.say(L === 0 ? 'El camión quiere cruzar el río. Toca para poner tablas y pilares.'
        : L === 1 ? 'El río es más ancho y solo tienes 2 pilares. ¿Dónde los pones?'
          : 'Los barcos pasan por el centro: ahí no caben pilares. Prueba un triángulo arriba.');
    }

    function tap(x, y) {
      if (st.phase !== 'build' || x < X1 || x >= X2) return;
      const i = Math.floor((x - X1) / SW); st.fail = -1;
      if (at() && at() !== 3 && y < DY - 34) cableTap(i);
      else if (at() === 3 && y >= DY + 30) stoneTap(i);
      else if (at() === 4 && y >= DY + 30) braceTap(i);
      else if (TRUSS && y < DY - 34) {
        const c = Math.max(1, Math.min(N - 2, i)), on = !st.truss[c];
        st.truss.fill(false); st.truss[c] = on; api.sfx(on ? 'pop' : 'tap');
      } else if (y < DY + 44) { st.plank[i] = !st.plank[i]; api.sfx(st.plank[i] ? 'pop' : 'tap'); }
      else if (CH.includes(i)) { api.sfx('oops'); api.say('Por aquí pasan los barcos. No cabe un pilar. ¿Qué otra cosa puede sostener el puente?'); }
      else if (at() === 1) { api.sfx('oops'); api.say('Aquí no hay pilares. Usa los cables.'); }
      else if (at() === 2 && !st.pillar[i] && spent() + 3 > COINS) { api.sfx('oops'); api.say('No alcanzan las monedas. Quita algo.'); }
      else if (!st.pillar[i] && nPillars() >= MAXP) { api.sfx('oops'); api.say('Solo tienes ' + MAXP + ' pilares. Toca uno para quitarlo y ponerlo en otro lugar.'); }
      else { st.pillar[i] = !st.pillar[i]; api.sfx(st.pillar[i] ? 'pop' : 'tap'); }
      counter();
    }

    function cross() {
      if (st.phase !== 'build') return;
      go.disabled = true;
      api.ask('¿Aguantará el puente?', [{ icon: '👍', label: 'Sí', value: true }, { icon: '👎', label: 'No', value: false }]).then(v => {
        st.guess = v; st.phase = 'run'; st.x = 110; st.y = DY; st.ang = 0; st.sag = 0; st.fail = -1; st.splashed = false; publish(); api.sfx('go'); api.say('¡Allá va!', true);
      });
    }
    function rebuild() { st.phase = 'build'; st.x = 110; st.y = DY; st.vy = 0; st.ang = 0; st.sag = 0; go.disabled = false; publish(); }

    function fail(i) {
      st.phase = 'fall'; st.fail = i; st.vy = 0; st.t = 0; publish();
      const missing = !st.plank[i];
      const why = missing ? 'Aquí falta una tabla.' : at() === 3 ? 'Al arco le falta una piedra. Las piedras se sostienen unas a otras.' : at() === 4 && !braced(i) ? 'El viento mece esta parte. Un triángulo debajo la pone firme.' : 'Esta tabla está muy lejos de un apoyo. ¿Qué podemos agregar?';
      api.after(2300, () => {
        rebuild();
        api.say((st.guess === false ? 'Lo pensaste bien: no aguantó. ' : '¡Splash! ') + why);
        api.discover('caida', '💦', 'Probar y mejorar', 'Los ingenieros también prueban, miran dónde falla y lo arreglan. ¡Cada caída da una pista!');
      });
    }
    function win() {
      st.phase = 'win'; publish(); api.sfx('honk'); api.sfx('good');
      api.say((st.guess ? '¡Como pensaste! ' : '¡Sorpresa! ') + '¡El puente aguantó!');
      if (at() || !path.isDone(0)) path.done(); onward.hidden = !path.more;
      const next = () => api.say('¿Puedes hacer otro puente diferente que también aguante?');
      api.after(1500, () => {
        if (at() === 3) api.discover('arco', '🌈', 'El arco se sostiene completo', 'En un arco las piedras se empujan unas a otras y llevan el peso a las orillas. Si falta una sola, no aguanta.', next);
        else if (at() === 4) api.discover('rigido', '🌬️', 'Firme contra el viento', 'El viento puede mecer un puente colgante. Los triángulos lo vuelven rígido.', next);
        else if (at() === 1) api.discover('colgante', '🪢', 'Sostener desde arriba', 'Un puente colgante sujeta las tablas con cables desde torres. Así no hacen falta pilares en el agua.', next);
        else if (at() === 2) api.discover('ahorro', '🪙', 'Construir con poco', 'Los ingenieros buscan que el puente aguante gastando lo menos posible.', next);
        else if (st.truss.some(Boolean) && L === 2) api.discover('triangulo', '🔺', 'El poder del triángulo', 'Un triángulo no se deforma: reparte el peso hacia los pilares. Por eso tantos puentes tienen triángulos.', next);
        else if (L === 1) api.discover('pocos', '🧠', 'Pocos pilares, bien puestos', 'Repartiste los pilares para que ninguna tabla quedara lejos de un apoyo. ¡Así se ahorra material!', next);
        else api.discover('apoyo', '🌉', 'Los pilares sostienen', 'Una tabla larga sin apoyo se dobla. Los pilares llevan el peso hasta el suelo del río.', next);
        api.after(2500, rebuild);
      });
    }

    /* ---- controles ---- */
    const color = api.choice('Color', COLS.map(() => ({ icon: '■', label: '' })), 0, i => { st.col = i; });
    [...color.el.querySelectorAll('button')].forEach((b, i) => { b.style.color = COLS[i]; b.setAttribute('aria-label', 'Color ' + (i + 1)); });
    const go = api.button('🚚', '¡Cruzar!', cross, 'go');
    const pills = api.el('div', { cls: 'ctl', 'aria-live': 'polite' }, '');
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    function setStage() {
      const a = at(); MAXP = a ? 99 : [99, 2, 3][L]; TRUSS = !a && L === 2; CH = !a && L === 2 ? [3, 4, 5] : [];
      st.plank.fill(false); st.pillar.fill(false); st.cable.fill(false); st.truss.fill(false); st.arch.fill(false); st.brace.fill(false); st.fail = -1; onward.hidden = true; rebuild(); counter(); intro();
    }
    path = api.path(STAGES, () => setStage());
    api.controls.append(path.button, color.el, go, pills, onward);

    const scene = api.scene({
      label: 'Río entre dos orillas con huecos para tablas, pilares y triángulos',
      down: tap,
      draw(ctx, t, dt) {
        /* movimiento */
        if (st.phase === 'run') {
          const px = st.x; st.x += 190 * dt; st.rot += (st.x - px) / 12; st.sag = 0;
          if (st.x >= X1 && st.x < X2) {
            const i = Math.floor((st.x - X1) / SW), f = (st.x - X1) / SW - i;
            if (!st.plank[i]) { if (f > 0.25) fail(i); }
            else if (!ok(i)) { st.sag = f * 30; st.fail = i; if (f > 0.55) fail(i); }
          }
          st.y = DY + st.sag;
          if (st.x >= 890) win();
        } else if (st.phase === 'fall') {
          st.t += dt;
          if (st.y < WY) { st.vy += 900 * dt; st.y += st.vy * dt; st.ang += 1.6 * dt; }
          else { if (!st.splashed) { st.splashed = true; api.sfx('splash'); } st.y = WY + 6 * Math.sin(t * 5); st.ang *= 0.9; st.x -= 30 * dt; }
        }
        /* fondo */
        const sky = ctx.createLinearGradient(0, 0, 0, 420); sky.addColorStop(0, '#8fd3ff'); sky.addColorStop(1, '#e6f7ff');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 600);
        A.cloud(ctx, 200 + 18 * Math.sin(t / 6), 80, 0.8, '#fff'); A.cloud(ctx, 760 + 14 * Math.sin(t / 8), 110, 0.6, '#fff');
        A.hills(ctx, 1000, 400, '#c5e8b0');
        /* agua */
        ctx.fillStyle = '#2f8fdd'; ctx.beginPath(); ctx.moveTo(0, 600); ctx.lineTo(0, WY);
        for (let x = 0; x <= 1000; x += 20) ctx.lineTo(x, WY + 5 * Math.sin(x / 40 + t * 2));
        ctx.lineTo(1000, 600); ctx.closePath(); ctx.fill();
        /* pilares */
        ctx.lineWidth = 4; ctx.strokeStyle = '#16264a';
        for (let i = 0; i < N; i++) {
          const cx = X1 + (i + 0.5) * SW;
          if (st.pillar[i]) { ctx.fillStyle = '#aab3c5'; A.rr(ctx, cx - 16, DY + 18, 32, 260, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#8b95aa'; ctx.fillRect(cx - 22, DY + 14, 44, 12); ctx.strokeRect(cx - 22, DY + 14, 44, 12); }
          else if (st.phase === 'build' && !CH.includes(i) && (at() === 0 || at() === 2)) { ctx.setLineDash([7, 7]); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeRect(cx - 16, DY + 60, 32, 150); ctx.setLineDash([]); ctx.strokeStyle = '#16264a'; A.text(ctx, '+', cx, DY + 135, 30, '#fff'); }
        }
        /* barco en el canal */
        if (CH.length) {
          const bx = X1 + (CH[1] + 0.5) * SW + 30 * Math.sin(t / 2), by = WY + 4 * Math.sin(t * 2);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(bx, by - 70); ctx.lineTo(bx + 34, by - 14); ctx.lineTo(bx, by - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(bx - 44, by - 10); ctx.lineTo(bx + 44, by - 10); ctx.lineTo(bx + 30, by + 12); ctx.lineTo(bx - 30, by + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        /* cables y sus torres */
        if (at() && at() !== 3) {
          ctx.strokeStyle = '#16264a'; ctx.lineWidth = 3;
          for (const tx of [X1 - 20, X2 + 20]) { ctx.fillStyle = '#aab3c5'; A.rr(ctx, tx - 12, 90, 24, DY - 90, 6); ctx.fill(); ctx.stroke(); }
          for (let i = 0; i < N; i++) { const cx = X1 + (i + .5) * SW; if (st.cable[i]) { ctx.beginPath(); ctx.moveTo(cx < 500 ? X1 - 20 : X2 + 20, 96); ctx.lineTo(cx, DY); ctx.stroke(); } else if (st.phase === 'build' && (at() !== 2 || REACH(i))) A.text(ctx, '○', cx, DY - 62, 30, 'rgba(22,38,74,.55)'); }
          ctx.lineWidth = 4;
        }
        /* orillas */
        for (const [a, b] of [[-10, X1], [X2, 1010]]) { ctx.fillStyle = '#8a6a48'; ctx.fillRect(a, DY + 8, b - a, 300); ctx.fillStyle = '#69c24c'; ctx.fillRect(a, DY, b - a, 18); ctx.strokeRect(a, DY, b - a, 310); }
        /* arco de piedra y sus postes */
        if (at() === 3) for (let i = 0; i < N; i++) {
          const x = X1 + i * SW, cx = x + SW / 2, ya = arcY(i - .5), yb = arcY(i + .5), on = st.arch[i];
          if (on && whole() && st.plank[i]) { ctx.fillStyle = '#aab3c5'; ctx.fillRect(cx - 6, DY + 18, 12, arcY(i) - DY - 30); }
          if (on || st.phase === 'build') { ctx.beginPath(); ctx.moveTo(x + 2, ya - 18); ctx.lineTo(x + SW - 2, yb - 18); ctx.lineTo(x + SW - 2, yb + 18); ctx.lineTo(x + 2, ya + 18); ctx.closePath();
            if (on) { ctx.fillStyle = whole() ? '#9aa3b8' : '#c3b59a'; ctx.fill(); ctx.stroke(); } else { ctx.setLineDash([7, 7]); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = '#16264a'; A.text(ctx, '+', cx, arcY(i), 30, '#fff'); } }
        }
        /* viento y triángulos que dan rigidez */
        if (at() === 4) {
          ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          for (let k = 0; k < 6; k++) { const wx = (t * 260 + k * 190) % 1160 - 90, wy = 160 + (k * 67) % 250; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 40, wy - 12, wx + 80, wy); ctx.stroke(); }
          ctx.lineCap = 'butt';
          for (let c = 0; c < N; c++) {
            const xa = X1 + Math.max(0, c - 1) * SW + 6, xb = X1 + Math.min(N, c + 2) * SW - 6, xm = X1 + (c + .5) * SW;
            if (st.brace[c]) { ctx.strokeStyle = '#16264a'; ctx.lineWidth = 11; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(xa, DY + 18); ctx.lineTo(xm, DY + 92); ctx.lineTo(xb, DY + 18); ctx.moveTo(xm, DY + 18); ctx.lineTo(xm, DY + 92); ctx.stroke(); ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 5; ctx.stroke(); }
            else if (st.phase === 'build' && c > 0 && c < N - 1) A.text(ctx, '△', xm, DY + 66, 30, 'rgba(255,255,255,.9)');
          }
          ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4;
        }
        /* triángulo */
        for (let c = 1; c <= N - 2; c++) {
          const xa = X1 + (c - 1) * SW, xb = X1 + (c + 2) * SW, xm = (xa + xb) / 2;
          if (st.truss[c]) {
            ctx.strokeStyle = '#16264a'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(xa, DY); ctx.lineTo(xm, DY - 110); ctx.lineTo(xb, DY); ctx.moveTo(xm, DY - 110); ctx.lineTo(xm, DY); ctx.stroke();
            ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4;
          }
        }
        if (TRUSS && st.phase === 'build' && !st.truss.some(Boolean)) {
          const xm = X1 + (CH[1] + 0.5) * SW; ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(22,38,74,.55)'; ctx.beginPath(); ctx.moveTo(xm - 1.5 * SW, DY - 6); ctx.lineTo(xm, DY - 110); ctx.lineTo(xm + 1.5 * SW, DY - 6); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = '#16264a';
          A.text(ctx, '+', xm, DY - 60, 34, 'rgba(22,38,74,.6)');
        }
        /* tablas */
        for (let i = 0; i < N; i++) {
          const x = X1 + i * SW, weak = st.fail === i;
          if (st.plank[i] && !(weak && st.phase === 'fall' && st.plank[i])) {
            const sag = weak && st.phase === 'run' ? st.sag : at() === 4 && st.plank[i] && !braced(i) ? 4 * Math.sin(t * 7 + i) : 0;
            ctx.fillStyle = COLS[st.col]; ctx.beginPath(); ctx.moveTo(x + 1, DY); ctx.quadraticCurveTo(x + SW / 2, DY + sag * 2, x + SW - 1, DY); ctx.lineTo(x + SW - 1, DY + 18); ctx.quadraticCurveTo(x + SW / 2, DY + 18 + sag * 2, x + 1, DY + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (!st.plank[i] && st.phase === 'build') {
            ctx.setLineDash([8, 7]); ctx.strokeStyle = 'rgba(22,38,74,.6)'; ctx.strokeRect(x + 4, DY, SW - 8, 18); ctx.setLineDash([]); ctx.strokeStyle = '#16264a'; A.text(ctx, '+', x + SW / 2, DY + 10, 26, 'rgba(22,38,74,.6)');
          }
          if (weak && st.phase === 'build') { ctx.strokeStyle = '#ff6b3d'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x + SW / 2, DY + 9, 30 + 5 * Math.sin(t * 5), 0, 7); ctx.stroke(); ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4; }
        }
        /* meta y camión */
        ctx.fillStyle = '#16264a'; ctx.fillRect(930, DY - 70, 5, 70); ctx.fillStyle = '#2fbf71'; ctx.beginPath(); ctx.moveTo(935, DY - 70); ctx.lineTo(975, DY - 55); ctx.lineTo(935, DY - 40); ctx.closePath(); ctx.fill(); ctx.stroke();
        A.truck(ctx, st.x, st.y, 0.9, '#e63946', st.rot, st.ang);
      }
    });

    setStage();
    return { destroy() { scene.destroy(); } };
  }
});
