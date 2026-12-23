/* Fútbol: la revancha — ¿Cómo juego mejor la próxima vez?
   Partido corto visto desde arriba, de un toque. Atacas (tocar a un compañero = pase; tocar el arco = tiro) y defiendes (tocar dónde se tira el arquero).
   Modelo: la pelota va en línea recta a velocidad fija; un defensa la corta si llega a tocarla; el arquero llega o no llega según distancia, velocidad y tiempo.
   Nada se decide al azar: mismo toque en la misma situación, mismo resultado. Perder da una sola pista sacada de lo que pasó, y entrenar sube algo visible.
   Dos equipos propios (se elige uno): Los Cóndores, blanco y azul, estrella el 7; Los Volcanes, rojo y azul, estrella el 10. La estrella patea un poco más fuerte.
   Niveles: Explorador (1 defensa, líneas de pase visibles) · Inventor (2 defensas) · Científico (3 defensas, rivales más rápidos). Copa de tres partidos cada vez más difíciles por nivel. */
/*SIM*/
const FUT = (() => {
  const GOAL_X = 940, TOP = 190, BOT = 410, KEEP_X = 900, OWN_X = 60, OWN_KEEP = 100, THIRDS = [225, 300, 375];
  /* distancia de un punto al segmento a-b (para saber si una línea de pase está libre) */
  const segDist = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - a.x - u * dx, p.y - a.y - u * dy); };
  const free = (a, b, defs) => defs.every(d => segDist(d, a, b) > 48);
  /* dónde estarán los tres jugadores en cada jugada (se repiten en orden) */
  const PLAYS = [
    [{ x: 260, y: 300 }, { x: 560, y: 130 }, { x: 600, y: 460 }],
    [{ x: 240, y: 150 }, { x: 500, y: 420 }, { x: 640, y: 210 }],
    [{ x: 250, y: 450 }, { x: 540, y: 180 }, { x: 650, y: 400 }],
    [{ x: 300, y: 300 }, { x: 640, y: 120 }, { x: 560, y: 390 }],
    [{ x: 220, y: 220 }, { x: 520, y: 480 }, { x: 680, y: 250 }],
    [{ x: 280, y: 390 }, { x: 600, y: 110 }, { x: 610, y: 500 }]
  ];
  const DEFS = [{ x: 470, y: 300 }, { x: 690, y: 190 }, { x: 700, y: 420 }];
  return { GOAL_X, TOP, BOT, KEEP_X, OWN_X, OWN_KEEP, THIRDS, segDist, free, PLAYS, DEFS };
})();
/*MIS*/
WE.register('futbol', {
  mount(api) {
    const A = api.art, INK = '#16264a', L = api.level, F = FUT;
    const TEAMS = [{ name: 'Los Cóndores', star: 'el Rayo', num: 7, a: '#ffffff', b: '#2f7de1' }, { name: 'Los Volcanes', star: 'el Cometa', num: 10, a: '#e63946', b: '#1d4ed8' }];
    const data = Object.assign({ tiro: 0, pase: 0, ataja: 0, cup: [0, 0, 0], lost: false, team: 0 }, api.fresh ? null : api.keep());
    const save = () => api.keep(data);
    const rv = () => Math.min(data.cup[L], 2), US = () => TEAMS[data.team ? 1 : 0], THEM = () => TEAMS[data.team ? 0 : 1];
    const P = () => ({
      defs: L + 1, press: [34, 46, 56][L] + rv() * 6,
      pass: 470 + data.pase * 90, shot: 500 + data.tiro * 90, keep: [80, 100, 118][L] + rv() * 12,
      mine: 190 + data.ataja * 55, theirs: [260, 310, 360][L] + rv() * 20, wind: [2.2, 1.8, 1.5][L] - rv() * .12
    });
    const TOTAL = 4;
    const st = { mode: 'menu', phase: 'idle', us: 0, them: 0, att: 0, def: 0, play: 0, carrier: 0, men: [], defs: [], keeper: 300, ball: { x: 500, y: 300 }, fly: null, banner: null, why: {}, tries: 0, hits: 0, train: null, dive: 300, rivalY: 300, shotY: 300, wind: 0, clock: 0, confetti: [] };
    const publish = () => { api.stage.dataset.f = JSON.stringify({ why: st.why, mode: st.mode, phase: st.phase, train: st.train, us: st.us, them: st.them, att: st.att, def: st.def, tries: st.tries, hits: st.hits, carrier: st.carrier, men: st.men.map(m => [Math.round(m.x), Math.round(m.y)]), defs: st.defs.map(m => [Math.round(m.x), Math.round(m.y)]), keeper: Math.round(st.keeper), ball: [Math.round(st.ball.x), Math.round(st.ball.y)], shotY: st.shotY, skill: [data.tiro, data.pase, data.ataja], team: data.team, cup: data.cup[L] }); };   // para las pruebas automáticas
    const cardOpen = () => { const c = document.getElementById('card'); return !!c && !c.hidden; };

    /* ——— botones ——— */
    const bPlay = api.button('⚽', 'Jugar', () => { api.sfx('go'); startMatch(); }, 'go');
    const bTeam = api.button('👕', 'Cambiar equipo', () => { data.team = data.team ? 0 : 1; save(); api.sfx('pop'); menu(); api.say(data.team ? '¡Juegas con Los Volcanes! Su estrella lleva el diez.' : '¡Juegas con Los Cóndores! Su estrella lleva el siete.'); });
    const bTrain = api.button('🏋️', 'Entrenar', () => { api.sfx('tap'); trainMenu(); });
    const bShot = api.button('🎯', 'Puntería', () => startTraining('tiro'));
    const bPass = api.button('👟', 'Pases', () => startTraining('pase'));
    const bSave = api.button('🧤', 'Atajar', () => startTraining('ataja'));
    const bBack = api.button('↩️', 'Volver', () => { api.sfx('tap'); menu(); });
    const bFix = api.button('🏋️', 'Entrenar eso', () => startTraining(st.fix), 'go');
    api.controls.append(bPlay, bFix, bTeam, bTrain, bShot, bPass, bSave, bBack);
    const show = (...on) => { [bPlay, bFix, bTeam, bTrain, bShot, bPass, bSave, bBack].forEach(b => { b.hidden = !on.includes(b); }); };

    function banner(text, sub, dur, then) { st.phase = 'banner'; st.banner = { text, sub, t: 0, dur, then }; publish(); }
    function menu() {
      st.mode = 'menu'; st.phase = 'idle'; st.train = null; st.banner = null; st.fly = null; place(0, true); st.defs = [];
      show(bPlay, bTeam, bTrain); publish(); api.say(data.cup[L] >= 3 ? '¡Ya tienen la copa de este nivel! Pueden jugar otra vez.' : 'Toca Jugar para el partido, o Entrenar para mejorar.', true);
    }
    function trainMenu() { st.mode = 'menu'; st.phase = 'idle'; show(bShot, bPass, bSave, bBack); publish(); api.say('¿Qué quieres entrenar? Puntería, pases o atajar.'); }

    /* ——— colocar jugadores: se deslizan a su sitio durante el cartel ——— */
    function place(i, now) {
      const to = F.PLAYS[i % F.PLAYS.length];
      st.men = to.map((p, k) => { const m = st.men[k] || { x: p.x, y: p.y }; if (now) { m.x = p.x; m.y = p.y; } m.tx = p.x; m.ty = p.y; return m; });
      st.carrier = 0;
    }
    function setDefs(n) { st.defs = F.DEFS.slice(0, n).map((p, k) => { const m = st.defs[k] || { x: 960, y: p.y }; m.tx = p.x; m.ty = p.y; return m; }); }

    /* ——— partido ——— */
    function startMatch() {
      Object.assign(st, { mode: 'match', us: 0, them: 0, att: 0, def: 0, why: {}, train: null, half: false }); show();
      banner(US().name + ' vs ' + THEM().name, 'Partido ' + (rv() + 1) + ' de 3', 1.8, nextTurn);
    }
    function nextTurn() {
      if (st.att + st.def >= TOTAL * 2) return finish();
      const mine = st.att === st.def;
      if (st.att === 2 && st.def === 2 && !st.half) { st.half = true; api.sfx('honk'); return banner('Medio tiempo', st.us + ' - ' + st.them, 2, () => { nextTurn(); }); }
      if (mine) { st.play = st.att; startAttack(); } else startDefense();
    }
    function startAttack() {
      place(st.play); setDefs(P().defs); st.keeper = 300;
      if (st.train === 'tiro') st.carrier = st.men[1].tx > st.men[2].tx ? 1 : 2;   // para entrenar puntería se patea desde cerca
      st.ball = { x: st.men[st.carrier].tx + 26, y: st.men[st.carrier].ty };
      banner(st.mode === 'match' ? '¡Tu jugada!' : 'Otra vez', st.mode === 'match' ? 'Jugada ' + (st.att + 1) + ' de ' + TOTAL : 'Intento ' + (st.tries + 1) + ' de 5', 1.3, () => { st.phase = 'attack'; api.say(st.train === 'tiro' ? 'Toca el arco donde quieras que vaya la pelota.' : st.train === 'pase' ? 'Toca a un compañero cuando el camino esté libre.' : 'Toca a un compañero para pasar, o el arco para patear.', true); publish(); });
    }
    function startDefense() {
      st.defs = []; st.keeper = 300; st.dive = 300; st.shotY = F.THIRDS[(st.def * 2 + rv() + st.tries + (st.mode === 'match' ? 0 : 1)) % 3]; st.wind = 0; st.ball = { x: 372, y: 300 };
      banner(st.mode === 'match' ? '¡Ataja!' : 'Atajada', st.mode === 'match' ? 'Patean ellos' : 'Intento ' + (st.tries + 1) + ' de 5', 1.3, () => { st.phase = 'defend'; api.say('Mira hacia dónde apunta y toca ese lado del arco.', true); publish(); });
    }
    /* termina una jugada: ok = fue buena para nosotros */
    function end(ok, title, why) {
      st.fly = null; if (why) st.why[why] = (st.why[why] || 0) + 1;
      const attacking = st.train ? st.train !== 'ataja' : st.att === st.def;
      if (st.train) { st.tries++; if (ok) st.hits++; }
      else if (attacking) { st.att++; if (ok) st.us++; }
      else { st.def++; if (!ok) st.them++; }
      api.sfx(ok ? 'good' : 'oops'); if (ok && attacking && st.train !== 'pase') burst();
      banner(title, st.train ? '✔ ' + st.hits + ' de ' + st.tries : st.us + ' - ' + st.them, 1.6, () => {
        if (!st.train) nextTurn(); else if (st.tries >= 5) endTraining(); else if (st.train === 'ataja') startDefense(); else { st.play++; startAttack(); }
      });
    }
    function burst() { for (let i = 0; i < 70; i++) st.confetti.push({ x: 880, y: 300, vx: -Math.random() * 420, vy: (Math.random() - .6) * 420, c: ['#ffd60a', '#2fbf71', '#2f7de1', '#ff5d8f'][i % 4], t: 1.6 }); }

    const TIPS = {
      robo: ['Te quitaron la pelota. Pasa antes de que el rival llegue.', 'pase'],
      cortado: ['Cortaron el pase. Pasa cuando el camino esté libre.', 'pase'],
      parado: ['El arquero llegó. Patea a la esquina, lejos de él.', 'tiro'],
      lejos: ['Pateaste desde muy lejos. Pasa primero para acercarte al arco.', 'pase'],
      afuera: ['La pelota se fue afuera. Toca dentro del arco, entre los dos palos.', 'tiro'],
      gol: ['Te metieron gol. Mira hacia dónde apunta el pie antes de tocar.', 'ataja']
    };
    function finish() {
      st.phase = 'end'; st.half = false;
      const win = st.us > st.them, tie = st.us === st.them, top = Object.keys(st.why).sort((a, b) => st.why[b] - st.why[a])[0];
      st.result = win ? '¡Ganaron!' : tie ? 'Empate' : 'Esta vez no';
      st.fix = top ? TIPS[top][1] : 'tiro'; api.sfx(win ? 'star' : 'pop');
      if (win) { burst(); data.cup[L] = Math.min(3, data.cup[L] + 1); } else if (!tie) data.lost = true;
      save(); show(bPlay, bFix, bTrain); bPlay.lastChild.textContent = win ? 'Seguir' : 'Revancha';
      api.say(win ? (top ? '¡Ganaron! Y todavía se puede mejorar algo. Mira la pista.' : '¡Ganaron sin un solo error! Vamos con el siguiente.') : tie ? 'Empate. Con un poco de entrenamiento la próxima puede ser gol.' : 'Perder no es malo: así se aprende. Vamos a ver qué mejorar.');
      st.tip = top ? TIPS[top][0] : ''; publish();
      api.after(2200, () => {
        if (st.phase !== 'end') return;
        if (st.tip) api.say(st.tip);
        if (win && data.cup[L] === 3) api.discover('copa', '🏆', 'La copa', 'Ganaron a los tres equipos, jugada a jugada.');
        else if (win && data.lost) api.discover('revancha', '💪', 'La revancha', 'Antes perdieron y ahora ganaron. Lo que aprendiste al perder te ayudó.');
        else if (!win && !tie) api.discover('aprender', '🌱', 'Perder enseña', 'Perder muestra qué falta. Con esa pista se entrena y la próxima sale mejor.');
      });
    }
    function startTraining(kind) {
      api.sfx('tap'); Object.assign(st, { mode: 'train', train: kind, tries: 0, hits: 0, play: 0, why: {} }); show(bBack);
      banner(kind === 'tiro' ? 'Puntería' : kind === 'pase' ? 'Pases' : 'Atajar', 'Logra 3 de 5', 1.6, () => { if (kind === 'ataja') startDefense(); else startAttack(); });
      api.say(kind === 'tiro' ? 'Vamos a entrenar puntería.' : kind === 'pase' ? 'Vamos a entrenar pases.' : 'Vamos a entrenar al arquero.');
    }
    function endTraining() {
      const k = st.train, ok = st.hits >= 3, before = data[k];
      if (ok) data[k] = Math.min(3, data[k] + 1); save();
      st.phase = 'end'; st.result = ok ? '¡Mejoraste!' : 'Sigue practicando'; st.tip = ''; show(bPlay, bTrain); bPlay.lastChild.textContent = 'Jugar'; st.mode = 'result'; api.sfx(ok ? 'star' : 'pop'); if (ok) burst();
      api.say(!ok ? 'Todavía no salen tres. Cada intento enseña algo. ¿Probamos otra vez?' : before >= 3 ? '¡Muy bien! Eso ya lo tienes al máximo.' : k === 'tiro' ? '¡Entrenaste! Ahora tus tiros van más rápido.' : k === 'pase' ? '¡Entrenaste! Ahora tus pases van más rápido.' : '¡Entrenaste! Ahora tu arquero llega más lejos.');
      publish(); if (ok) api.after(1500, () => api.discover('entrenar', '🏋️', 'Entrenar sirve', 'Practicar varias veces hace que algo salga mejor en el partido.'));
    }

    /* ——— toques ——— */
    function kick(to, speed, kind, target) { st.fly = { kind, target, x: st.ball.x, y: st.ball.y, tx: to.x, ty: to.y, v: speed }; st.phase = 'flying'; api.sfx('boing'); publish(); }
    function tap(x, y) {
      if (cardOpen()) return;
      if (st.phase === 'defend' || st.phase === 'shot') { if (x > 320) return; st.dive = F.THIRDS[y < 262 ? 0 : y > 338 ? 2 : 1]; api.sfx('tap'); publish(); return; }
      if (st.phase !== 'attack') return;
      const k = st.men.findIndex((m, i) => i !== st.carrier && Math.hypot(x - m.x, y - m.y) < 78);
      if (k >= 0) { if (st.train === 'tiro') { st.carrier = k; st.ball = { x: st.men[k].x + 26, y: st.men[k].y }; api.sfx('tap'); publish(); return; } st.from = st.carrier; return kick(st.men[k], P().pass, 'pass', k); }
      if (x > 800 && st.train !== 'pase') { const ty = Math.max(120, Math.min(480, y)); kick({ x: F.GOAL_X + 14, y: ty }, P().shot + (st.carrier === 2 ? 70 : 0), 'shot'); }
    }

    /* ——— movimiento ——— */
    const step = (o, tx, ty, v, dt) => { const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy); if (d <= v * dt) { o.x = tx; o.y = ty; return true; } o.x += dx / d * v * dt; o.y += dy / d * v * dt; return false; };
    function update(dt) {
      const p = P();
      st.clock += dt;
      if (st.phase === 'banner') {
        const b = st.banner; b.t += dt;
        [...st.men, ...st.defs].forEach(m => step(m, m.tx, m.ty, 620, dt));
        if (b.t >= b.dur) { st.banner = null; b.then(); publish(); }
        return;
      }
      if (st.phase === 'attack' || st.phase === 'flying') {
        const me = st.men[st.carrier];
        /* los compañeros se desmarcan: suben y bajan alrededor de su sitio */
        st.men.forEach((m, i) => { if (i !== st.carrier) step(m, m.tx, Math.max(70, Math.min(530, m.ty + Math.sin(st.clock * .9 + i * 2.4) * 70)), 80, dt); });
        /* puntería: no hay quien te persiga; en los demás, el primer defensa presiona y los otros tapan líneas */
        const others = st.men.filter((m, i) => i !== st.carrier);
        st.defs.forEach((d, i) => {
          if (st.phase === 'flying' && st.fly.kind === 'pass') step(d, st.ball.x, st.ball.y, p.press * .5, dt);   // reaccionan despacio: un camino libre es un pase que llega
          else if (st.train === 'tiro') step(d, d.tx, d.ty, 40, dt);
          else if (i === 0) step(d, me.x, me.y, p.press, dt);
          else { const m = others[(i - 1) % others.length]; step(d, (me.x + m.x) / 2, (me.y + m.y) / 2, p.press * 1.3, dt); }
        });
        if (st.phase === 'attack') {
          st.ball.x = me.x + 26; st.ball.y = me.y;
          if (st.train !== 'tiro' && st.defs.some(d => Math.hypot(d.x - me.x, d.y - me.y) < 36)) return end(false, '¡Te la quitaron!', 'robo');
        }
        /* el arquero rival patrulla el arco: conviene mirar dónde está antes de patear */
        if (st.phase === 'attack') st.keeper = 300 + Math.sin(st.clock * p.keep / 95) * 80;
        else {
          const f = st.fly;
          if (f.kind === 'pass') { const m = st.men[f.target]; f.tx = m.x; f.ty = m.y; }
          const done = step(st.ball, f.tx, f.ty, f.v, dt);
          if (f.kind === 'pass') {
            if (st.defs.some(d => Math.hypot(d.x - st.ball.x, d.y - st.ball.y) < 28)) return end(false, '¡Pase cortado!', 'cortado');
            if (done) { st.carrier = f.target; st.fly = null; st.phase = 'attack'; st.passed = true; api.sfx('tap'); publish(); if (st.train === 'pase') return end(true, '¡Buen pase!'); api.discover('pase', '👟', 'Pasar a tiempo', 'Un pase llega si el camino está libre y sales antes de que el rival se acerque.'); }
          } else {
            const at = st.ball.x >= F.KEEP_X - 26;
            /* el arquero corre hacia donde va la pelota */
            const goalY = f.y + (f.ty - f.y) * (F.KEEP_X - f.x) / (f.tx - f.x || 1);
            moveKeeper(Math.max(F.TOP + 20, Math.min(F.BOT - 20, goalY)), p.keep, dt);
            if (at && !f.passedKeeper) { f.passedKeeper = true; if (Math.abs(st.keeper - st.ball.y) < 46) { return end(false, '¡La atajó!', f.x < 470 ? 'lejos' : 'parado'); } }
            if (done) {
              const inside = st.ball.y > F.TOP + 8 && st.ball.y < F.BOT - 8;
              if (!inside) return end(false, '¡Afuera!', 'afuera');
              const corner = st.ball.y < F.TOP + 62 || st.ball.y > F.BOT - 62; end(true, '¡GOOOL!'); if (corner) api.discover('esquina', '🥅', 'A la esquina', 'Cerca del palo el arquero tiene que correr más, y no siempre llega.');
              return;
            }
          }
        }
      }
      if (st.phase === 'defend') {
        st.wind += dt; step(st.ball, 372, 300, 400, dt);
        moveKeeper(st.dive, p.mine, dt);
        if (st.wind >= p.wind) { st.phase = 'shot'; api.sfx('boing'); publish(); }
      } else if (st.phase === 'shot') {
        moveKeeper(st.dive, p.mine, dt);
        step(st.ball, F.OWN_X - 14, st.shotY + (st.shotY - 300) * .08, p.theirs, dt);
        if (st.ball.x <= F.OWN_KEEP + 22) {
          if (Math.abs(st.keeper - st.ball.y) < 44) { end(true, '¡Atajada!'); api.discover('atajar', '🧤', 'Mirar antes', 'El pie del que patea apunta hacia donde va la pelota. Mirarlo ayuda a llegar.'); }
          else end(false, 'Gol de ellos', 'gol');
        }
      }
    }
    function moveKeeper(to, v, dt) { const o = { x: 0, y: st.keeper }; step(o, 0, to, v, dt); st.keeper = o.y; }

    /* ——— dibujo ——— */
    const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
    const txt = (ctx, t, x, y, s, col) => { ctx.font = '800 ' + s + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || INK; ctx.fillText(t, x, y); };
    /* kit: un equipo ({a, b}) o un color liso (arqueros). Camisetas propias: blanca con franja azul; roja con hombros azules. */
    function player(ctx, x, y, kit, t, moving, face, num, big) {
      ctx.save(); ctx.translate(x, y + (moving ? Math.abs(Math.sin(t * 11)) * -4 : 0)); const k = big || 1.3; ctx.scale(k, k);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 30, 24, 8, 0, 0, 7); ctx.fill();
      line(ctx, 6); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 9, 14); ctx.lineTo(s * 11 + (moving ? Math.sin(t * 11 + s) * 6 : 0), 28); ctx.stroke(); }
      const team = typeof kit === 'object'; line(ctx, 4); ctx.fillStyle = team ? kit.a : kit; A.rr(ctx, -19, -12, 38, 32, 11); ctx.fill();
      if (team) { ctx.fillStyle = kit.b; if (kit === TEAMS[0]) ctx.fillRect(-19, 1, 38, 11); else for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 15, -6, 8, 9, 0, 0, 7); ctx.fill(); } }
      A.rr(ctx, -19, -12, 38, 32, 11); ctx.stroke();
      if (num) { ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; line(ctx, 5, INK); ctx.strokeText(num, 0, 6); ctx.fillStyle = '#fff'; ctx.fillText(num, 0, 6); }
      line(ctx, 4); ctx.fillStyle = '#e8b48a'; ctx.beginPath(); ctx.arc(0, -25, 16, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 6 + face * 4, -26, 2.6, 0, 7); ctx.fill(); }
      if (num) txt(ctx, '★', 0, -52, 22, '#ffd60a');
      ctx.restore();
    }
    function ball(ctx, x, y, t, spin) { ctx.save(); ctx.translate(x, y); ctx.rotate(spin ? t * 14 : 0); line(ctx, 3); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 2.1) * 10, Math.sin(i * 2.1) * 10, 2.5, 0, 7); ctx.fill(); } ctx.restore(); }
    function stars(ctx, x, y, label, n) { ctx.textAlign = 'left'; ctx.font = '800 24px system-ui, sans-serif'; ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y); for (let i = 0; i < 3; i++) txt(ctx, i < n ? '★' : '☆', x + 150 + i * 34, y, 36, i < n ? '#e09b00' : '#7a86a8'); }
    const scene = api.scene({
      label: 'Una cancha de fútbol vista desde arriba. Para atacar, toca a un compañero para pasarle o toca el arco para patear. Para atajar, toca el lado del arco donde quieres que se tire tu arquero',
      down: tap,
      draw(ctx, t, rawDt) {
        const dt = Math.min(rawDt, .05);
        if (!cardOpen()) update(dt);
        /* cancha */
        ctx.fillStyle = '#5fb865'; ctx.fillRect(-600, -300, 2200, 1200);
        ctx.fillStyle = '#68c270'; for (let i = 0; i < 10; i += 2) ctx.fillRect(i * 100, -300, 100, 1200);
        line(ctx, 5, 'rgba(255,255,255,.85)'); ctx.strokeRect(60, 40, 880, 520); ctx.beginPath(); ctx.moveTo(500, 40); ctx.lineTo(500, 560); ctx.stroke(); ctx.beginPath(); ctx.arc(500, 300, 80, 0, 7); ctx.stroke(); ctx.strokeRect(60, 150, 130, 300); ctx.strokeRect(810, 150, 130, 300);
        for (const [x, d] of [[F.GOAL_X, 1], [F.OWN_X, -1]]) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(d > 0 ? x : x - 44, F.TOP, 44, F.BOT - F.TOP); line(ctx, 4, '#fff'); for (let y = F.TOP; y <= F.BOT; y += 22) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d * 44, y); ctx.stroke(); } line(ctx, 8); ctx.beginPath(); ctx.moveTo(x, F.TOP); ctx.lineTo(x, F.BOT); ctx.stroke(); }
        const mine = US(), theirs = THEM();
        const defending = st.phase === 'defend' || st.phase === 'shot' || st.phase === 'banner' && st.banner && !st.defs.length && st.mode !== 'menu';
        if (defending) {
          /* mi arquero, el que patea y hacia dónde apunta */
          if (st.phase !== 'banner') { for (const y of F.THIRDS) { ctx.setLineDash([8, 8]); line(ctx, 3, y === st.dive ? '#ffd60a' : 'rgba(255,255,255,.6)'); A.rr(ctx, 66, y - 36, 76, 72, 12); ctx.stroke(); ctx.setLineDash([]); } }
          player(ctx, F.OWN_KEEP, st.keeper, '#ffd60a', t, Math.abs(st.keeper - st.dive) > 4, 1);
          if (st.phase === 'defend') { const a = Math.atan2(st.shotY - 300, F.OWN_X - 372), grow = Math.min(1, st.wind / (P().wind * .6)); line(ctx, 8, 'rgba(255,214,10,' + (.35 + grow * .55) + ')'); ctx.setLineDash([16, 14]); ctx.beginPath(); ctx.moveTo(372, 300); ctx.lineTo(372 + Math.cos(a) * 150 * grow, 300 + Math.sin(a) * 150 * grow); ctx.stroke(); ctx.setLineDash([]); }
          player(ctx, st.phase === 'shot' ? 392 : 412 + (st.wind || 0) * 4, 300, theirs, t, false, -1, theirs.num);
          ball(ctx, st.ball.x, st.ball.y, t, st.phase === 'shot');
        } else {
          if (st.phase === 'attack' && L === 0 && st.train !== 'tiro') st.men.forEach((m, i) => { if (i === st.carrier) return; const c = st.men[st.carrier], ok = F.free(c, m, st.defs); ctx.setLineDash([14, 12]); line(ctx, 7, ok ? '#fff200' : 'rgba(230,57,70,.85)'); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(m.x, m.y); ctx.stroke(); ctx.setLineDash([]); });
          if (st.phase === 'attack' && st.train !== 'pase') { line(ctx, 5, '#ffd60a'); ctx.setLineDash([10, 10]); A.rr(ctx, 884, F.TOP - 8, 100, F.BOT - F.TOP + 16, 16); ctx.stroke(); ctx.setLineDash([]); }
          st.men.forEach((m, i) => { if (i === st.carrier && st.mode !== 'menu') { line(ctx, 5, '#ffd60a'); ctx.beginPath(); ctx.ellipse(m.x, m.y + 30, 34 + Math.sin(t * 5) * 3, 13, 0, 0, 7); ctx.stroke(); } player(ctx, m.x, m.y, mine, t + i, st.phase !== 'idle', 1, i === 2 ? mine.num : 0); });
          st.defs.forEach((d, i) => player(ctx, d.x, d.y, theirs, t + i * 2, st.phase === 'attack' || st.phase === 'flying', -1, i === 0 ? theirs.num : 0));
          if (st.mode !== 'menu' && st.train !== 'pase') player(ctx, F.KEEP_X, st.keeper, '#2fbf71', t, st.phase === 'flying', -1);
          if (st.mode !== 'menu') ball(ctx, st.ball.x, st.ball.y, t, st.phase === 'flying');
        }
        if (st.mode === 'match' && st.phase !== 'end') { ctx.fillStyle = 'rgba(255,255,255,.92)'; line(ctx, 4); A.rr(ctx, 410, 4, 180, 54, 16); ctx.fill(); ctx.stroke(); for (const [x, k] of [[436, mine], [564, theirs]]) { ctx.fillStyle = k.a; ctx.fillRect(x - 12, 18, 24, 26); ctx.fillStyle = k.b; if (k === TEAMS[0]) ctx.fillRect(x - 12, 28, 24, 8); else ctx.fillRect(x - 12, 18, 24, 9); line(ctx, 3); ctx.strokeRect(x - 12, 18, 24, 26); } txt(ctx, st.us + ' - ' + st.them, 500, 32, 32); }
        if (st.mode === 'train' && st.phase !== 'banner' && st.phase !== 'end') { ctx.fillStyle = 'rgba(255,255,255,.92)'; line(ctx, 4); A.rr(ctx, 380, 4, 240, 54, 16); ctx.fill(); ctx.stroke(); for (let i = 0; i < 5; i++) txt(ctx, i < st.hits ? '⚽' : i < st.tries ? '✖️' : '⚪', 412 + i * 44, 32, 28); }
        /* menú y resultado: el equipo y lo que ha mejorado */
        if ((st.phase === 'idle' || st.phase === 'end')) {
          ctx.fillStyle = 'rgba(255,255,255,.95)'; line(ctx, 5); A.rr(ctx, 260, 110, 480, 380, 28); ctx.fill(); ctx.stroke();
          txt(ctx, st.phase === 'end' ? st.result : US().name, 500, 156, 46);
          if (st.phase === 'idle') { player(ctx, 678, 340, US(), t, false, -1, US().num, 2.1); txt(ctx, US().star, 678, 432, 22); }
          if (st.phase === 'end' && st.mode === 'match') txt(ctx, st.us + ' - ' + st.them, 500, 212, 52);
          else for (let i = 0; i < 3; i++) { txt(ctx, data.cup[L] > i ? '🏆' : '⚪', 440 + i * 60, 212, 40); }
          stars(ctx, 296, 280, '🎯 Tiro', data.tiro); stars(ctx, 296, 326, '👟 Pase', data.pase); stars(ctx, 296, 372, '🧤 Arco', data.ataja);
          if (st.phase === 'end' && st.tip) { txt(ctx, '💡 Para la próxima', 500, 424, 26); txt(ctx, st.tip.split('. ')[1] || st.tip, 500, 458, 22); }
          else txt(ctx, data.cup[L] >= 3 ? '¡Copa ganada!' : 'Rival: ' + THEM().name, 450, 462, 26, THEM().a === '#ffffff' ? THEM().b : THEM().a);
        }
        /* cartel de transición: entra, se queda y sale */
        const b = st.banner;
        if (b) { const k = Math.min(1, b.t / .28), out = Math.max(0, (b.t - (b.dur - .25)) / .25), x = 500 - (1 - k) * (1 - k) * 900 + out * out * 900; ctx.fillStyle = 'rgba(22,38,74,.93)'; A.rr(ctx, x - 290, 224, 580, 150, 30); ctx.fill(); txt(ctx, b.text, x, 280, b.text.length > 14 ? 50 : 66, '#ffd60a'); txt(ctx, b.sub || '', x, 342, 34, '#fff'); }
        for (const c of st.confetti) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 420 * dt; ctx.fillStyle = c.c; ctx.fillRect(c.x, c.y, 10, 10); }
        st.confetti = st.confetti.filter(c => c.t > 0);
        if ((st.pub = (st.pub || 0) + dt) > .08) { st.pub = 0; publish(); }
      }
    });
    menu();
    if (L === 0) api.tip('how', 'Toca a un compañero para pasarle. Toca el arco para patear.');
    return { destroy() { scene.destroy(); } };
  }
});
