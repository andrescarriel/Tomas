/* Fútbol: la revancha — ¿Cómo juego mejor la próxima vez?
   Partido corto visto desde arriba, de un toque. Atacas (tocar a un compañero = pase; tocar el arco = tiro) y defiendes (tocar dónde se tira el arquero).
   Modelo: la pelota va en línea recta a velocidad fija; un defensa la corta si llega a tocarla; el arquero llega o no llega según distancia, velocidad y tiempo.
   En el partido nada se decide al azar: mismo toque en la misma situación, mismo resultado. Perder da una sola pista sacada de lo que pasó, y entrenar sube algo visible.
   Dos equipos propios (se elige uno): Los Cóndores, blanco y azul, estrella el 7; Los Volcanes, rojo y azul, estrella el 10. La estrella patea un poco más fuerte.
   Penales: vista de frente desde el punto de penal, cinco por equipo y muerte súbita; cada turno patea otro número. Aquí sí hay azar (hay que adivinar),
   pero el arquero rival aprende si repites lado. Barrio: 3 zonas y el que patea da pistas con el cuerpo · Liga: 6 zonas, solo los ojos · Copa: sin pistas.
   Camino de etapas (cada una una idea): el partido de siempre · barrera en el tiro libre (por arriba pasa, pero va más lenta) · pase al hueco
   (la pelota va adonde el compañero va a estar) · cansancio y cambios · el rival cambia de táctica y hay que notarlo · torneo con tabla.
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
  /* números de camiseta por equipo; la estrella patea la quinta */
  const NUMS = [[4, 9, 11, 5, 7], [3, 8, 6, 2, 10]];
  /* ¿atajada? zona = { c: 0|1|2 (columna), r: 0 arriba | 1 abajo }. Barrio: solo cuenta el lado. Liga: lado y altura. Copa: el lado basta, salvo en las esquinas de arriba. */
  const saved = (level, shot, dive) => shot.c === dive.c && (level === 0 || (level === 2 && !(shot.r === 0 && shot.c !== 1)) || shot.r === dive.r);
  /* el arquero rival aprende: si de tus últimos tres tiros dos fueron al mismo lado, se tira ahí */
  const habit = cols => { const last = cols.slice(-3); for (let c = 0; c < 3; c++) if (last.filter(x => x === c).length >= 2) return c; return -1; };
  /* ¿terminó la tanda? mine/theirs = goles (1) y fallos (0) */
  const over = (mine, theirs) => { const a = mine.reduce((x, y) => x + y, 0), b = theirs.reduce((x, y) => x + y, 0); if (mine.length <= 5 && theirs.length <= 5) { if (a > b + 5 - theirs.length || b > a + 5 - mine.length) return true; } return mine.length >= 5 && mine.length === theirs.length && a !== b; };
  /* ——— etapas ——— */
  /* tiros libres: dónde está la pelota, qué parte del arco tapa la barrera (gy) y dónde espera el arquero (k) */
  const KICKS = [{ x: 700, y: 200, gy: 380, k: 360 }, { x: 680, y: 130, gy: 300, k: 340 }, { x: 700, y: 400, gy: 220, k: 240 }, { x: 640, y: 300, gy: 220, k: 360 }, { x: 600, y: 470, gy: 220, k: 240 }];
  const wall = (kick, n) => { const x = kick.x + 140, cy = kick.y + (kick.gy - kick.y) * 140 / (954 - kick.x); return Array.from({ length: n }, (_, i) => ({ x, y: cy + (i - (n - 1) / 2) * 44 })); };
  /* qué pasa si se patea a la altura aimY: la barrera corta los tiros directos; por arriba la pasa, pero va más lenta y el arquero tiene más tiempo */
  const freeKick = (speed, keep, kick, n, aimY, lob) => {
    if (!lob && wall(kick, n).some(w => segDist(w, kick, { x: 954, y: aimY }) < 30)) return 'muro';
    const f = (KEEP_X - 26 - kick.x) / (954 - kick.x), by = kick.y + (aimY - kick.y) * f, time = f * Math.hypot(954 - kick.x, aimY - kick.y) / (speed * (lob ? .62 : 1));
    keep *= .7;   // en el tiro libre el arquero arranca parado y corre menos
    const goalY = Math.max(TOP + 20, Math.min(BOT - 20, kick.y + (aimY - kick.y) * (KEEP_X - kick.x) / (954 - kick.x))), k = kick.k + Math.sign(goalY - kick.k) * Math.min(Math.abs(goalY - kick.k), keep * time);
    if (Math.abs(k - by) < 46) return 'parado';
    return aimY > TOP + 8 && aimY < BOT - 8 ? 'gol' : 'afuera';
  };
  /* pase al hueco: quién pasa (p), dónde arranca el que corre (r), hacia dónde (v) y dónde esperan los defensas (d) */
  const HOLES = [
    { p: [260, 320], r: [430, 130], v: [1, .1], d: [[480, 270], [660, 330], [330, 180]] },
    { p: [280, 200], r: [440, 480], v: [1, -.15], d: [[470, 310], [640, 260], [420, 140]] },
    { p: [250, 420], r: [640, 90], v: [.1, 1], d: [[460, 330], [500, 180], [760, 420]] },
    { p: [320, 300], r: [500, 520], v: [.75, -.65], d: [[500, 270], [650, 190], [420, 420]] },
    { p: [270, 140], r: [520, 100], v: [.6, .8], d: [[430, 260], [720, 180], [400, 400]] }
  ];
  const runner = (h, speed, t) => { const n = Math.hypot(h.v[0], h.v[1]), u = (t * speed) % 440; return { x: h.r[0] + h.v[0] / n * u, y: h.r[1] + h.v[1] / n * u }; };
  const TACTICS = ['presion', 'marca', 'atras'];
  return { GOAL_X, TOP, BOT, KEEP_X, OWN_X, OWN_KEEP, THIRDS, segDist, free, PLAYS, DEFS, NUMS, saved, habit, over, KICKS, wall, freeKick, HOLES, runner, TACTICS };
})();
/*MIS*/
WE.register('futbol', {
  mount(api) {
    const A = api.art, INK = '#16264a', L = api.level, F = FUT;
    const TEAMS = [{ name: 'Los Cóndores', star: 'el Rayo', num: 7, a: '#ffffff', b: '#2f7de1' }, { name: 'Los Volcanes', star: 'el Cometa', num: 10, a: '#e63946', b: '#1d4ed8' }];
    const data = Object.assign({ tiro: 0, pase: 0, ataja: 0, cup: [0, 0, 0], lost: false, team: 0 }, api.fresh ? null : api.keep());
    const save = () => api.keep(data);
    const STAGES = [['⚽', 'Partido'], ['🧱', 'Barrera'], ['🎯', 'Al hueco'], ['🔋', 'Cambios'], ['🧠', 'Táctica'], ['🏆', 'Torneo']];
    const OTHERS = [{ name: 'Los Pumas', num: 9, a: '#2f9e57', b: '#14532d' }, { name: 'Las Olas', num: 8, a: '#17b3c9', b: '#0e7490' }];
    let path = null;
    const stageN = () => path ? path.at : 0;
    /* en el torneo los rivales cambian de partido en partido; la dificultad sube con cada uno */
    const rivals = () => [OTHERS[0], OTHERS[1], TEAMS[data.team ? 0 : 1]];
    const rv = () => stageN() === 5 ? Math.min(tour().day, 2) : Math.min(data.cup[L], 2), US = () => TEAMS[data.team ? 1 : 0], THEM = () => stageN() === 5 ? rivals()[Math.min(tour().day, 2)] : TEAMS[data.team ? 0 : 1];
    const tour = () => { if (!data.tour || data.tour.level !== L) data.tour = { level: L, day: 0, pts: [0, 0, 0, 0] }; return data.tour; };
    const P = () => ({
      defs: L + 1, press: [34, 46, 56][L] + rv() * 6,
      pass: 470 + data.pase * 90, shot: 500 + data.tiro * 90, keep: [80, 100, 118][L] + rv() * 12,
      mine: 190 + data.ataja * 55, theirs: [260, 310, 360][L] + rv() * 20, wind: [2.2, 1.8, 1.5][L] - rv() * .12
    });
    const TOTAL = 4;
    /* como en un partido real, los números que no son la estrella van cambiando de jugada en jugada */
    const num = (kit, i) => st.stage === 3 && kit === US() ? st.nums[i] : F.NUMS[kit === TEAMS[0] ? 0 : 1][(i + st.att * 2 + st.def) % 4];
    const st = { stage: 0, lob: false, energy: [1, 1, 1], nums: [9, 11, 7], subs: 0, tactic: '', runT: 0, mode: 'menu', phase: 'idle', us: 0, them: 0, att: 0, def: 0, play: 0, carrier: 0, men: [], defs: [], keeper: 300, ball: { x: 500, y: 300 }, fly: null, banner: null, why: {}, tries: 0, hits: 0, train: null, dive: 300, rivalY: 300, shotY: 300, wind: 0, clock: 0, confetti: [] };
    const publish = () => { api.stage.dataset.f = JSON.stringify({ stage: st.stage, lob: st.lob, energy: st.energy, subs: st.subs, tactic: st.tactic, runT: st.runT, tour: data.tour, why: st.why, mode: st.mode, phase: st.phase, train: st.train, us: st.us, them: st.them, att: st.att, def: st.def, tries: st.tries, hits: st.hits, carrier: st.carrier, men: st.men.map(m => [Math.round(m.x), Math.round(m.y)]), defs: st.defs.map(m => [Math.round(m.x), Math.round(m.y)]), keeper: Math.round(st.keeper), ball: [Math.round(st.ball.x), Math.round(st.ball.y)], shotY: st.shotY, skill: [data.tiro, data.pase, data.ataja], team: data.team, cup: data.cup[L], pen: st.pen && { phase: st.pen.phase, mine: st.pen.mine, theirs: st.pen.theirs, num: st.pen.num, zone: st.pen.zone, hint: st.pen.shot && st.pen.shot.c, result: st.pen.result } }); };   // para las pruebas automáticas
    const cardOpen = () => { const c = document.getElementById('card'); return !!c && !c.hidden; };

    /* ——— botones ——— */
    const bPlay = api.button('⚽', 'Jugar', () => { api.sfx('go'); const n = stageN(); if (n === 1) startTraining('muro'); else if (n === 2) startTraining('hueco'); else startMatch(); }, 'go');
    const bTeam = api.button('👕', 'Cambiar equipo', () => { data.team = data.team ? 0 : 1; save(); api.sfx('pop'); menu(); api.say(data.team ? '¡Juegas con Los Volcanes! Su estrella lleva el diez.' : '¡Juegas con Los Cóndores! Su estrella lleva el siete.'); });
    const bTrain = api.button('🏋️', 'Entrenar', () => { api.sfx('tap'); trainMenu(); });
    const bShot = api.button('🎯', 'Puntería', () => startTraining('tiro'));
    const bPass = api.button('👟', 'Pases', () => startTraining('pase'));
    const bSave = api.button('🧤', 'Atajar', () => startTraining('ataja'));
    const bBack = api.button('↩️', 'Volver', () => { api.sfx('tap'); menu(); });
    const bFix = api.button('🏋️', 'Entrenar eso', () => startTraining(st.fix), 'go');
    const bPen = api.button('🥅', 'Penales', () => { api.sfx('go'); startPens(); });
    const bLob = api.button('➡️', 'Directo', () => { st.lob = !st.lob; api.sfx('pop'); lobLabel(); publish(); api.say(st.lob ? 'Por arriba: pasa la barrera, pero va más lenta.' : 'Directo: va rápido, pero la barrera lo puede tapar.'); });
    const lobLabel = () => { bLob.firstChild.textContent = st.lob ? '⤴️' : '➡️'; bLob.lastChild.textContent = st.lob ? 'Por arriba' : 'Directo'; };
    const bSub = api.button('🔄', 'Cambio', () => substitute());
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    path = api.path(STAGES, () => { bPlay.lastChild.textContent = 'Jugar'; menu(); });
    if (data.cup[L] > 0 && !path.isDone(0)) path.done();
    api.controls.append(path.button, bPlay, onward, bPen, bFix, bTeam, bTrain, bShot, bPass, bSave, bLob, bSub, bBack);
    const show = (...on) => { [bPlay, onward, bPen, bFix, bTeam, bTrain, bShot, bPass, bSave, bLob, bSub, bBack].forEach(b => { b.hidden = !on.includes(b); }); path.button.hidden = !(on.includes(bPlay) || on.includes(bPen)); };

    function banner(text, sub, dur, then) { st.phase = 'banner'; st.banner = { text, sub, t: 0, dur, then }; publish(); }
    function menu() {
      st.mode = 'menu'; st.phase = 'idle'; st.train = null; st.banner = null; st.fly = null; st.stage = stageN(); st.tactic = ''; st.confetti = []; place(0, true); st.defs = [];
      if (st.stage) { show(bPlay, bTeam); publish(); return api.say(ABOUT[st.stage], true); }
      show(bPlay, bPen, bTeam, bTrain); publish(); api.say(data.cup[L] >= 3 ? '¡Ya tienen la copa de este nivel! Pueden jugar otra vez.' : 'Toca Jugar para el partido, o Entrenar para mejorar.', true);
    }
    function trainMenu() { st.mode = 'menu'; st.phase = 'idle'; show(bShot, bPass, bSave, bBack); publish(); api.say('¿Qué quieres entrenar? Puntería, pases o atajar.'); }

    const ABOUT = ['', 'Tiro libre con barrera. Puedes patear directo o por arriba.', 'Pase al hueco: toca adonde va a llegar tu compañero.', 'Tus jugadores se cansan. Cambia al que ya no tiene energía.', 'El rival cambia su forma de jugar. Míralo antes de pasar.', 'Torneo de tres partidos. Mira la tabla: el empate también suma.'];
    function substitute() {
      if (st.stage !== 3 || st.subs <= 0 || st.phase === 'flying') return;
      const k = st.energy.indexOf(Math.min(...st.energy));
      if (st.energy[k] > .75) return api.say('Todavía tienen energía. Guarda el cambio para después.');
      st.subs--; st.energy[k] = 1; st.nums[k] = [4, 5, 8][st.subs]; api.sfx('star'); api.say('¡Entra uno descansado!'); publish();
      api.discover('cambio', '🔄', 'Cambios a tiempo', 'El que corre mucho se cansa. Cambiarlo a tiempo ayuda a todo el equipo.');
    }
    const tired = () => st.stage === 3 ? .45 + .55 * st.energy[st.carrier] : 1;

    /* ——— colocar jugadores: se deslizan a su sitio durante el cartel ——— */
    function place(i, now) {
      const to = F.PLAYS[i % F.PLAYS.length];
      st.men = to.map((p, k) => { const m = st.men[k] || { x: p.x, y: p.y }; if (now) { m.x = p.x; m.y = p.y; } m.tx = p.x; m.ty = p.y; return m; });
      st.carrier = 0;
    }
    function setDefs(n) { st.defs = F.DEFS.slice(0, n).map((p, k) => { const m = st.defs[k] || { x: 960, y: p.y }; m.tx = p.x; m.ty = p.y; return m; }); }

    /* ——— partido ——— */
    function startMatch() {
      Object.assign(st, { mode: 'match', stage: stageN(), us: 0, them: 0, att: 0, def: 0, why: {}, train: null, half: false, tactic: '', energy: [.8, .6, .7], nums: [9, 11, US().num], subs: 3 }); show(...(st.stage === 3 ? [bSub] : []));
      banner(US().name + ' vs ' + THEM().name, st.stage === 5 ? 'Torneo · fecha ' + (rv() + 1) : st.stage ? STAGES[st.stage][1] : 'Partido ' + (rv() + 1) + ' de 3', 1.8, nextTurn);
    }
    function nextTurn() {
      if (st.att + st.def >= TOTAL * 2) return finish();
      const mine = st.att === st.def;
      if (st.att === 2 && st.def === 2 && !st.half) { st.half = true; api.sfx('honk'); return banner('Medio tiempo', st.us + ' - ' + st.them, 2, () => { nextTurn(); }); }
      if (mine) { st.play = st.att; startAttack(); } else startDefense();
    }
    function startAttack() {
      if (st.train === 'muro') return startKick();
      if (st.train === 'hueco') return startHole();
      place(st.play); setDefs(st.stage === 4 ? Math.max(2, P().defs) : P().defs); st.keeper = 300;
      st.tactic = st.stage === 4 ? F.TACTICS[(st.att + rv()) % 3] : '';
      if (st.tactic === 'atras') st.defs.forEach((d, i) => { d.tx = 730 + i * 20; d.ty = 300 + (i % 2 ? 80 : i ? -80 : 0); });
      if (st.train === 'tiro') st.carrier = st.men[1].tx > st.men[2].tx ? 1 : 2;   // para entrenar puntería se patea desde cerca
      st.ball = { x: st.men[st.carrier].tx + 26, y: st.men[st.carrier].ty };
      banner(st.mode === 'match' ? '¡Tu jugada!' : 'Otra vez', st.mode === 'match' ? 'Jugada ' + (st.att + 1) + ' de ' + TOTAL : 'Intento ' + (st.tries + 1) + ' de 5', 1.3, () => { st.phase = 'attack'; api.say(st.train === 'tiro' ? 'Toca el arco donde quieras que vaya la pelota.' : st.train === 'pase' ? 'Toca a un compañero cuando el camino esté libre.' : 'Toca a un compañero para pasar, o el arco para patear.', true); publish(); });
    }
    function still(list) { list.forEach((m, i) => { const o = st.men[i] || { x: m[0], y: m[1] }; o.tx = m[0]; o.ty = m[1]; st.men[i] = o; }); st.carrier = 0; }
    function startKick() {
      const k = F.KICKS[st.tries % 5]; st.men.length = 3; still([[k.x - 26, k.y], [k.x - 140, k.y < 300 ? k.y + 150 : k.y - 150], [k.x - 200, k.y]]);
      st.defs = F.wall(k, L + 2).map((w, i) => { const m = st.defs[i] || { x: w.x, y: 620 }; m.tx = w.x; m.ty = w.y; return m; });
      st.keeper = k.k; st.lob = false; lobLabel(); st.ball = { x: k.x, y: k.y };
      banner('Tiro libre', 'Intento ' + (st.tries + 1) + ' de 5', 1.3, () => { st.phase = 'attack'; show(bLob, bBack); api.say('Toca el arco. Directo o por arriba, tú decides.', true); publish(); });
    }
    function startHole() {
      const h = F.HOLES[st.tries % 5]; still([h.p, h.r, [h.p[0] - 130, h.p[1] < 300 ? h.p[1] + 140 : h.p[1] - 140]]); st.runT = 0;
      st.defs = h.d.slice(0, L + 1).map((p, i) => { const m = st.defs[i] || { x: p[0], y: 620 }; m.tx = p[0]; m.ty = p[1]; return m; });
      st.ball = { x: h.p[0] + 26, y: h.p[1] };
      banner('Al hueco', 'Intento ' + (st.tries + 1) + ' de 5', 1.3, () => { st.phase = 'attack'; api.say('Tu compañero corre. Toca adonde va a llegar.', true); publish(); });
    }
    function startDefense() {
      st.defs = []; st.keeper = 300; st.dive = 300; st.shotY = F.THIRDS[(st.def * 2 + rv() + st.tries + (st.mode === 'match' ? 0 : 1)) % 3]; st.wind = 0; st.ball = { x: 372, y: 300 };
      banner(st.mode === 'match' ? '¡Ataja!' : 'Atajada', st.mode === 'match' ? 'Patean ellos' : 'Intento ' + (st.tries + 1) + ' de 5', 1.3, () => { st.phase = 'defend'; api.say('Mira hacia dónde apunta y toca ese lado del arco.', true); publish(); });
    }
    /* termina una jugada: ok = fue buena para nosotros */
    function end(ok, title, why) {
      st.fly = null; if (why) st.why[why] = (st.why[why] || 0) + 1;
      if (st.stage === 4 && st.att === st.def && ok) api.discover('tactica', '🧠', 'Mirar cómo juega el otro', 'El rival cambió su forma de jugar y ustedes también. Primero se mira, luego se decide.');
      const attacking = st.train ? st.train !== 'ataja' : st.att === st.def;
      if (st.train) { st.tries++; if (ok) st.hits++; }
      else if (attacking) { st.att++; if (ok) st.us++; }
      else { st.def++; if (!ok) st.them++; }
      api.sfx(ok ? 'good' : 'oops'); if (ok && attacking && st.train !== 'pase') burst();
      banner(title, st.train ? '✔ ' + st.hits + ' de ' + st.tries : st.us + ' - ' + st.them, 1.6, () => {
        if (!st.train) nextTurn(); else if (st.tries >= 5) endTraining(); else if (st.train === 'ataja') startDefense(); else { st.play++; show(bBack); startAttack(); }
      });
    }
    function burst() { for (let i = 0; i < 70; i++) st.confetti.push({ x: 880, y: 300, vx: -Math.random() * 420, vy: (Math.random() - .6) * 420, c: ['#ffd60a', '#2fbf71', '#2f7de1', '#ff5d8f'][i % 4], t: 1.6 }); }

    const TIPS = {
      robo: ['Te quitaron la pelota. Pasa antes de que el rival llegue.', 'pase'],
      cortado: ['Cortaron el pase. Pasa cuando el camino esté libre.', 'pase'],
      parado: ['El arquero llegó. Patea a la esquina, lejos de él.', 'tiro'],
      lejos: ['Pateaste desde muy lejos. Pasa primero para acercarte al arco.', 'pase'],
      afuera: ['La pelota se fue afuera. Toca dentro del arco, entre los dos palos.', 'tiro'],
      gol: ['Te metieron gol. Mira hacia dónde apunta el pie antes de tocar.', 'ataja'],
      muro: ['La barrera tapó el tiro. Busca el otro lado o patea por arriba.', 'tiro'],
      cansado: ['Pateó muy cansado. Haz un cambio antes.', 'tiro']
    };
    function finish() {
      st.phase = 'end'; st.half = false;
      const win = st.us > st.them, tie = st.us === st.them, top = Object.keys(st.why).sort((a, b) => st.why[b] - st.why[a])[0];
      st.result = win ? '¡Ganaron!' : tie ? 'Empate' : 'Esta vez no';
      st.fix = top ? TIPS[top][1] : 'tiro'; api.sfx(win ? 'star' : 'pop');
      if (st.stage) return finishStage(win, tie, top);
      if (win) { burst(); data.cup[L] = Math.min(3, data.cup[L] + 1); path.done(); } else if (!tie) data.lost = true;
      save(); show(bPlay, bFix, bTrain, ...(win ? [onward] : [])); bPlay.lastChild.textContent = win ? 'Seguir' : 'Revancha';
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
    function finishStage(win, tie, top) {
      st.tip = top && !win ? TIPS[top][0] : ''; st.mode = 'result';
      if (st.stage === 5) return finishDay(win, tie);
      if (win) { burst(); path.done(); }
      save(); show(bPlay, ...(win && path.more ? [onward] : [])); bPlay.lastChild.textContent = win ? 'Otra vez' : 'Revancha'; publish();
      api.say(win ? '¡Ganaron! Se abrió la parada que sigue.' : tie ? 'Empate. Probemos otra vez.' : 'Perder no es malo: así se aprende. Vamos otra vez.');
      if (st.tip) api.after(2200, () => { if (st.phase === 'end') api.say(st.tip); });
    }
    /* torneo: tres puntos por ganar y uno por empatar. Los otros dos partidos de cada fecha son fijos. */
    function finishDay(win, tie) {
      const q = tour(), day = q.day, others = [0, 1, 2].filter(i => i !== day), res = [[1, 1], [3, 0], [0, 3]][day];
      q.pts[0] += win ? 3 : tie ? 1 : 0; q.pts[day + 1] += win ? 0 : tie ? 1 : 3; others.forEach((r, i) => { q.pts[r + 1] += res[i]; });
      q.day++;
      st.table = [[US(), q.pts[0]], ...rivals().map((k, i) => [k, q.pts[i + 1]])].sort((a, b) => b[1] - a[1]);
      const over = q.day >= 3, champ = over && q.pts[0] >= Math.max(...q.pts);
      st.result = champ ? '¡Campeones!' : over ? 'Fin del torneo' : win ? '¡Ganaron!' : tie ? 'Empate: un punto' : 'Esta vez no';
      if (champ) { burst(); path.done(); api.sfx('star'); }
      if (over) data.tour = null;
      save(); show(bPlay); bPlay.lastChild.textContent = over ? 'Otro torneo' : 'Siguiente fecha'; publish();
      api.say(champ ? '¡Campeones del torneo!' : over ? 'Terminó el torneo. En el próximo puede ser.' : 'Mira la tabla. Sigue la próxima fecha.');
      if (champ) api.after(2000, () => api.discover('torneo', '🏅', 'Sumar de a poco', 'En un torneo cada punto cuenta. Hasta un empate ayuda a quedar primero.'));
    }
    function startTraining(kind) {
      api.sfx('tap'); Object.assign(st, { mode: 'train', train: kind, stage: stageN(), tries: 0, hits: 0, play: 0, why: {}, tactic: '' }); show(bBack);
      if (kind === 'muro' || kind === 'hueco') { banner(kind === 'muro' ? 'Barrera' : 'Al hueco', 'Logra 3 de 5', 1.6, startAttack); return api.say(ABOUT[st.stage]); }
      banner(kind === 'tiro' ? 'Puntería' : kind === 'pase' ? 'Pases' : 'Atajar', 'Logra 3 de 5', 1.6, () => { if (kind === 'ataja') startDefense(); else startAttack(); });
      api.say(kind === 'tiro' ? 'Vamos a entrenar puntería.' : kind === 'pase' ? 'Vamos a entrenar pases.' : 'Vamos a entrenar al arquero.');
    }
    function endTraining() {
      const k = st.train, ok = st.hits >= 3, before = data[k];
      if (k === 'muro' || k === 'hueco') {
        st.phase = 'end'; st.mode = 'result'; st.result = ok ? '¡Lograda!' : 'Casi'; st.tip = ''; if (ok) { path.done(); burst(); }
        save(); api.sfx(ok ? 'star' : 'pop'); show(bPlay, ...(ok && path.more ? [onward] : [])); bPlay.lastChild.textContent = 'Otra vez'; publish();
        api.say(ok ? '¡Muy bien! Se abrió la parada que sigue.' : 'Todavía no salen tres. Cada intento enseña algo.');
        if (ok) api.after(1500, () => k === 'muro' ? api.discover('barrera', '🧱', 'Rodear o pasar por arriba', 'La barrera tapa un lado. Por arriba se la pasa, pero la pelota tarda más y el arquero tiene tiempo.') : api.discover('hueco', '🎯', 'Adonde va a estar', 'Si tu compañero corre, la pelota va adelante de él: adonde va a llegar.'));
        return;
      }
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
      if (st.train === 'hueco') return kick({ x: Math.max(70, Math.min(930, x)), y: Math.max(50, Math.min(550, y)) }, P().pass, 'space');
      if (st.train === 'muro') { if (x < 780) return; const k = F.KICKS[st.tries % 5], ty = Math.max(120, Math.min(480, y)); st.outcome = F.freeKick(P().shot, P().keep, k, L + 2, ty, st.lob); show(bBack); kick({ x: F.GOAL_X + 14, y: ty }, P().shot * (st.lob ? .62 : 1), 'free'); st.fly.lob = st.lob; return; }
      const k = st.men.findIndex((m, i) => i !== st.carrier && Math.hypot(x - m.x, y - m.y) < 78);
      if (k >= 0) { if (st.train === 'tiro') { st.carrier = k; st.ball = { x: st.men[k].x + 26, y: st.men[k].y }; api.sfx('tap'); publish(); return; } st.from = st.carrier; const v = P().pass * tired(); spend(); return kick(st.men[k], v, 'pass', k); }
      if (x > 800 && st.train !== 'pase') { const ty = Math.max(120, Math.min(480, y)), v = (P().shot + (st.carrier === 2 ? 70 : 0)) * tired(); st.weary = tired() < .75; spend(); kick({ x: F.GOAL_X + 14, y: ty }, v, 'shot'); }
    }

    function spend() { if (st.stage === 3) st.energy[st.carrier] = Math.max(0, +(st.energy[st.carrier] - .3).toFixed(2)); }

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
      if (st.train === 'muro' && (st.phase === 'attack' || st.phase === 'flying')) return updateKick(dt);
      if (st.train === 'hueco' && (st.phase === 'attack' || st.phase === 'flying')) return updateHole(dt);
      if (st.phase === 'attack' || st.phase === 'flying') {
        const me = st.men[st.carrier];
        /* los compañeros se desmarcan: suben y bajan alrededor de su sitio */
        st.men.forEach((m, i) => { if (i !== st.carrier) step(m, m.tx, Math.max(70, Math.min(530, m.ty + Math.sin(st.clock * .9 + i * 2.4) * 70)), 80, dt); });
        /* puntería: no hay quien te persiga; en los demás, el primer defensa presiona y los otros tapan líneas */
        const others = st.men.filter((m, i) => i !== st.carrier);
        st.defs.forEach((d, i) => {
          if (st.phase === 'flying' && st.fly.kind === 'pass') step(d, st.ball.x, st.ball.y, p.press * .5, dt);   // reaccionan despacio: un camino libre es un pase que llega
          else if (st.train === 'tiro') step(d, d.tx, d.ty, 40, dt);
          else if (st.tactic === 'atras') step(d, d.tx, d.ty + Math.sin(st.clock * 1.2 + i * 2) * 45, 70, dt);   // esperan atrás, cerca del arco
          else if (st.tactic === 'presion') { if (i === 0) step(d, me.x, me.y, p.press * 1.9, dt); }           // uno sale corriendo a quitarla
          else if (st.tactic === 'marca') { const m = others.reduce((a, b) => b.x > a.x ? b : a); step(d, i === 0 ? (me.x + m.x * 2) / 3 : m.x - 46, i === 0 ? (me.y + m.y * 2) / 3 : m.y, i === 0 ? p.press * 1.6 : p.press * 2.4, dt); }   // pegados al que está más adelante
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
            if (st.tactic === 'atras' && st.defs.some(d => Math.hypot(d.x - st.ball.x, d.y - st.ball.y) < 30)) return end(false, '¡La taparon!', 'cortado');
            if (at && !f.passedKeeper) { f.passedKeeper = true; if (Math.abs(st.keeper - st.ball.y) < 46) { return end(false, '¡La atajó!', st.weary ? 'cansado' : f.x < 470 ? 'lejos' : 'parado'); } }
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
    function updateKick(dt) {
      st.men.forEach(m => step(m, m.tx, m.ty, 400, dt));
      if (st.phase !== 'flying') return;
      const f = st.fly, done = step(st.ball, f.tx, f.ty, f.v, dt), out = st.outcome;
      if (out !== 'muro') moveKeeper(Math.max(F.TOP + 20, Math.min(F.BOT - 20, f.y + (f.ty - f.y) * (F.KEEP_X - f.x) / (f.tx - f.x || 1))), P().keep * .7, dt);
      if (out === 'muro' && st.ball.x >= st.defs[0].x - 20) return end(false, '¡En la barrera!', 'muro');
      if (out === 'parado' && st.ball.x >= F.KEEP_X - 26) return end(false, '¡La atajó!', 'parado');
      if (done) return end(out === 'gol', out === 'gol' ? '¡GOOOL!' : '¡Afuera!', out === 'gol' ? '' : 'afuera');
    }
    function updateHole(dt) {
      const h = F.HOLES[st.tries % 5], m = st.men[1]; st.runT += dt; const to = F.runner(h, 130 + L * 20, st.runT); m.x = to.x; m.y = to.y;
      st.men.forEach((o, i) => { if (i !== 1) step(o, o.tx, o.ty, 400, dt); }); st.defs.forEach(d => step(d, d.tx, d.ty, 400, dt));
      if (st.phase !== 'flying') return;
      const f = st.fly; if (step(st.ball, f.tx, f.ty, f.v, dt)) f.wait = (f.wait || 0) + dt;
      if (Math.hypot(m.x - st.ball.x, m.y - st.ball.y) < 50) { st.carrier = 1; return end(true, '¡Buen pase!'); }
      if (st.defs.some(d => Math.hypot(d.x - st.ball.x, d.y - st.ball.y) < 28)) return end(false, '¡Pase cortado!', 'cortado');
      if (f.wait > .3) return end(false, st.ball.x < m.x ? '¡Quedó atrás!' : 'No llegó', '');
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
      if (team && num === kit.num) txt(ctx, '★', 0, -52, 22, '#ffd60a');
      ctx.restore();
    }
    function ball(ctx, x, y, t, spin) { ctx.save(); ctx.translate(x, y); ctx.rotate(spin ? t * 14 : 0); line(ctx, 3); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 2.1) * 10, Math.sin(i * 2.1) * 10, 2.5, 0, 7); ctx.fill(); } ctx.restore(); }
    function stars(ctx, x, y, label, n) { ctx.textAlign = 'left'; ctx.font = '800 24px system-ui, sans-serif'; ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y); for (let i = 0; i < 3; i++) txt(ctx, i < n ? '★' : '☆', x + 150 + i * 34, y, 36, i < n ? '#e09b00' : '#7a86a8'); }
    /* ——— penales: vista de frente ——— */
    const GX = 170, GW = 660, GY = 118, GH = 270, SPOT = { x: 500, y: 505 };
    const zx = c => GX + GW * (c + .5) / 3, zy = r => L === 0 ? GY + GH * .55 : GY + GH * (r ? .75 : .27);
    const zoneAt = (x, y) => ({ c: Math.max(0, Math.min(2, Math.floor((x - GX) / (GW / 3)))), r: L === 0 ? 1 : y < GY + GH / 2 ? 0 : 1 });
    function startPens() {
      st.mode = 'pen'; st.train = null; st.banner = null; st.phase = 'pen'; st.confetti = []; st.pen = { mine: [], theirs: [], cols: [], last: [], habits: 0, phase: 'banner', t: 0 };
      show(bBack); api.say('¡Tanda de penales! Toca el arco para patear, o desliza el dedo desde la pelota.'); penNext();
    }
    function penNext() {
      const q = st.pen, mine = q.mine.length === q.theirs.length, i = (mine ? q.mine : q.theirs).length, kit = mine ? US() : THEM();
      if (F.over(q.mine, q.theirs)) return penEnd();
      Object.assign(q, { phase: 'ready', t: 0, turn: mine ? 'kick' : 'save', kit, num: F.NUMS[kit === TEAMS[0] ? 0 : 1][i % 5], zone: null, shot: null, dive: null, ok: false });
      if (!mine) {   // el rival elige antes: sus pistas salen de esta elección
        let c, r; do { c = Math.floor(Math.random() * 3); } while (q.last.length >= 2 && q.last.slice(-2).every(x => x === c));
        r = L === 0 ? 1 : Math.floor(Math.random() * 2); q.shot = { c, r }; q.last.push(c);
      }
      api.say(mine ? 'Te toca patear. Elige dónde.' : L === 0 ? 'Eres el arquero. Mira cómo se inclina y elige un lado.' : L === 1 ? 'Eres el arquero. Mira sus ojos y elige dónde tirarte.' : 'Eres el arquero. Adivina dónde va a patear.', true);
      publish();
    }
    /* el niño elige una zona: patea o se tira */
    function choose(z) {
      const q = st.pen; if (!q || q.phase !== 'ready') return;
      q.zone = z; q.phase = 'run'; q.t = 0; api.sfx('tap');
      if (q.turn === 'kick') {
        const h = F.habit(q.cols); q.shot = z; q.habit = h === z.c; q.cols.push(z.c);
        q.dive = { c: h >= 0 ? h : Math.floor(Math.random() * 3), r: h >= 0 ? z.r : L === 0 ? 1 : Math.floor(Math.random() * 2) };
      } else q.dive = z;
      publish();
    }
    function penUpdate(dt) {
      const q = st.pen; q.t += dt;
      if (q.phase === 'run' && q.t >= .85) { q.phase = 'fly'; q.t = 0; api.sfx('boing'); publish(); }
      else if (q.phase === 'fly' && q.t >= .55) {
        const saved = F.saved(L, q.shot, q.dive); q.phase = 'shown'; q.t = 0; q.saved = saved;
        if (q.turn === 'kick') { q.mine.push(saved ? 0 : 1); q.ok = !saved; if (saved && q.habit) q.habits++; }
        else { q.theirs.push(saved ? 0 : 1); q.ok = saved; }
        api.sfx(q.ok ? 'good' : 'oops');
        if (q.ok) for (let i = 0; i < 60; i++) st.confetti.push({ x: zx(q.shot.c), y: zy(q.shot.r), vx: (Math.random() - .5) * 460, vy: -Math.random() * 320, c: ['#ffd60a', '#2fbf71', '#2f7de1', '#ff5d8f'][i % 4], t: 1.4 });
        if (q.turn === 'save' && saved) api.discover('adivinar', '🤔', 'Mirar y adivinar', 'Antes de patear, el cuerpo da pistas. A veces hay que mirar, adivinar y tirarse.');
        publish();
      } else if (q.phase === 'shown' && q.t >= 1.7) penNext();
    }
    function penEnd() {
      const q = st.pen, a = q.mine.reduce((x, y) => x + y, 0), b = q.theirs.reduce((x, y) => x + y, 0), win = a > b;
      q.phase = 'end'; q.result = win ? '¡Ganaron la tanda!' : 'Esta vez no'; q.score = a + ' - ' + b;
      q.tip = q.habits ? 'El arquero adivinó porque repetiste el lado. Cambia de lado.' : win ? 'Cambiar de lado confunde al arquero. ¡Sigue así!' : b >= 3 && L < 2 ? 'Antes de elegir, mira bien al que patea. Su cuerpo da pistas.' : 'Prueba otro lado cada vez. Así el arquero no te lee.';
      if (!win) { data.lost = true; save(); } api.sfx(win ? 'star' : 'pop'); show(bPen, bBack); bPen.lastChild.textContent = win ? 'Otra tanda' : 'Revancha';
      api.say(win ? '¡Ganaron la tanda de penales!' : 'Perder no es malo: así se aprende. La próxima puedes hacerlo mejor.'); publish();
      api.after(2200, () => { if (st.mode !== 'pen' || st.pen !== q || q.phase !== 'end') return; api.say(q.tip); api.discover('penales', '🥅', 'Cambiar de lado', 'Si pateas siempre al mismo lado, el arquero lo aprende. Cambiar lo confunde.'); });
    }
    /* jugador de espaldas, con su número grande, que toma carrera y pega */
    function kicker(ctx, x, y, kit, n, run, swing) {
      ctx.save(); ctx.translate(x, y + (run ? -Math.abs(Math.sin(run * 18)) * 8 : 0));
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 92, 56, 13, 0, 0, 7); ctx.fill();
      line(ctx, 17); ctx.beginPath(); ctx.moveTo(-18, 34); ctx.lineTo(-24, 88); ctx.stroke(); ctx.beginPath(); ctx.moveTo(18, 34); ctx.lineTo(24 + swing * 46, 88 - swing * 58); ctx.stroke();
      line(ctx, 5); ctx.fillStyle = kit.a; A.rr(ctx, -46, -48, 92, 86, 26); ctx.fill();
      ctx.fillStyle = kit.b; if (kit === TEAMS[0]) ctx.fillRect(-46, 6, 92, 24); else for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 34, -30, 18, 20, 0, 0, 7); ctx.fill(); }
      A.rr(ctx, -46, -48, 92, 86, 26); ctx.stroke();
      ctx.font = '900 46px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; line(ctx, 8); ctx.strokeText(n, 0, -10); ctx.fillStyle = '#fff'; ctx.fillText(n, 0, -10);
      line(ctx, 5); ctx.fillStyle = '#e8b48a'; ctx.beginPath(); ctx.arc(0, -82, 33, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4a3222'; ctx.beginPath(); ctx.arc(0, -86, 32, Math.PI * .85, Math.PI * 2.15); ctx.fill();
      ctx.restore();
    }
    /* arquero de frente: se estira y vuela hacia la zona elegida */
    function keeper(ctx, t, k, dive, shirt, hint, eyes) {
      const q = st.pen, tx = dive ? zx(dive.c) : 500, ty = dive ? zy(dive.r) : 0, side = dive ? dive.c - 1 : 0;
      const x = 500 + (tx - 500) * k * .86, y = 330 + (dive ? (ty + 20 - 330) * k : Math.sin(t * 3) * 3);
      ctx.save(); ctx.translate(x, y); ctx.rotate(side * k * 1.05 + hint * .2); ctx.scale(1.3, 1.3);
      line(ctx, 15); ctx.beginPath(); ctx.moveTo(-18, 26); ctx.lineTo(-26, 62); ctx.moveTo(18, 26); ctx.lineTo(26, 62); ctx.stroke();
      const up = dive && dive.r === 0 ? k : 0;
      line(ctx, 14); ctx.beginPath(); ctx.moveTo(-30, -20); ctx.lineTo(-66 + up * 30, -16 - up * 66); ctx.moveTo(30, -20); ctx.lineTo(66 - up * 30, -16 - up * 66); ctx.stroke();
      ctx.fillStyle = '#fff'; line(ctx, 4); for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * (72 - up * 36), -16 - up * 72, 15, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = shirt; A.rr(ctx, -34, -34, 68, 66, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8b48a'; ctx.beginPath(); ctx.arc(0, -60, 26, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 9 + eyes * 6, -62, 4, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    function penDraw(ctx, t) {
      const q = st.pen, mine = US(), theirs = THEM();
      ctx.fillStyle = '#8fd3ff'; ctx.fillRect(-600, -300, 2200, 1200);
      ctx.fillStyle = '#4b5d8a'; ctx.fillRect(-600, 90, 2200, 200); for (let i = 0; i < 90; i++) { ctx.fillStyle = [mine.a, theirs.a, '#ffd60a', mine.b, theirs.b][i % 5]; ctx.beginPath(); ctx.arc(-40 + (i * 67) % 1080, 130 + (i * 41) % 120 + (q.phase === 'shown' && q.ok ? -Math.abs(Math.sin(t * 9 + i)) * 10 : 0), 11, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#5fb865'; ctx.fillRect(-600, 290, 2200, 700); ctx.fillStyle = '#68c270'; for (let y = 330; y < 700; y += 90) ctx.fillRect(-600, y, 2200, 45);
      line(ctx, 5, '#fff'); ctx.beginPath(); ctx.moveTo(-600, GY + GH); ctx.lineTo(1600, GY + GH); ctx.moveTo(130, GY + GH); ctx.lineTo(40, 600); ctx.moveTo(870, GY + GH); ctx.lineTo(960, 600); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(SPOT.x, SPOT.y + 16, 22, 8, 0, 0, 7); ctx.fill();
      /* arco y red */
      ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(GX, GY, GW, GH); line(ctx, 2, 'rgba(255,255,255,.55)'); ctx.beginPath(); for (let x = GX + 30; x < GX + GW; x += 30) { ctx.moveTo(x, GY); ctx.lineTo(x, GY + GH); } for (let y = GY + 30; y < GY + GH; y += 30) { ctx.moveTo(GX, y); ctx.lineTo(GX + GW, y); } ctx.stroke();
      line(ctx, 18); ctx.beginPath(); ctx.moveTo(GX, GY + GH); ctx.lineTo(GX, GY); ctx.lineTo(GX + GW, GY); ctx.lineTo(GX + GW, GY + GH); ctx.stroke(); line(ctx, 10, '#fff'); ctx.stroke();
      if (q.phase === 'ready') for (let c = 0; c < 3; c++) for (let r = L === 0 ? 1 : 0; r < 2; r++) { ctx.setLineDash([10, 9]); line(ctx, 4, 'rgba(255,214,10,.9)'); A.rr(ctx, GX + GW * c / 3 + 12, L === 0 ? GY + 16 : GY + GH * r / 2 + 12, GW / 3 - 24, L === 0 ? GH - 30 : GH / 2 - 22, 14); ctx.stroke(); ctx.setLineDash([]); }
      const flight = q.phase === 'fly' ? Math.min(1, q.t / .55) : q.phase === 'shown' || q.phase === 'end' ? 1 : 0, saving = q.turn === 'save';
      /* pistas del que patea (solo cuando atajas): en Barrio se inclina; en Liga solo mira */
      const hint = saving && q.shot && L < 2 && (q.phase === 'ready' || q.phase === 'run') ? q.shot.c - 1 : 0;
      keeper(ctx, t, flight, flight ? q.dive : null, saving ? '#ffd60a' : '#2fbf71', 0, 0);
      /* pelota: sale del punto, se achica al alejarse; si la atajan, cae */
      let bx = SPOT.x, by = SPOT.y, sc = 1.7;
      if (flight && q.shot) { bx = SPOT.x + (zx(q.shot.c) - SPOT.x) * flight; by = SPOT.y + (zy(q.shot.r) - SPOT.y) * flight - Math.sin(flight * Math.PI) * 40; sc = 1.7 - flight * .6; }
      if (q.phase === 'shown' && q.saved) by += Math.min(1, q.t * 2) * (GY + GH - 14 - by);
      ctx.save(); ctx.translate(bx, by); ctx.scale(sc, sc); ball(ctx, 0, 0, t, q.phase === 'fly'); ctx.restore();
      /* el que patea: toma carrera y pega */
      const r = q.phase === 'run' ? q.t / .85 : q.phase === 'ready' ? 0 : 1, swing = q.phase === 'run' ? (q.t > .65 ? (q.t - .65) / .2 : q.t > .45 ? -(q.t - .45) * 3 : 0) : q.phase === 'fly' ? 1 - q.t : 0;
      if (q.phase !== 'end') {
        ctx.save(); const kx = 340 + r * 95, ky = 488 + r * 6; ctx.translate(kx + hint * 16, ky); ctx.rotate(hint * .34); kicker(ctx, 0, 0, q.kit, q.num, q.phase === 'run' ? q.t : 0, swing); ctx.restore();
        if (saving && L < 2 && q.phase === 'ready') { ctx.fillStyle = 'rgba(255,255,255,.92)'; line(ctx, 3); ctx.beginPath(); ctx.arc(kx + 66, ky - 100, 24, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(kx + 66 + s * 8 + hint * 7, ky - 100, 5, 0, 7); ctx.fill(); } }
      }
      penHud(ctx);
    }
    function penHud(ctx) {
      const q = st.pen, mine = US(), theirs = THEM(), saving = q.turn === 'save';
      if (q.phase !== 'end') { ctx.fillStyle = 'rgba(22,38,74,.9)'; A.rr(ctx, 700, 520, 270, 62, 18); ctx.fill(); txt(ctx, (saving ? 'Patea el ' : 'Pateas: ') + q.num, 835, 551, 30, '#fff'); }
      /* marcador de la tanda */
      for (const [row, list, kit] of [[0, q.mine, mine], [1, q.theirs, theirs]]) { const y = 30 + row * 38, n = Math.max(5, list.length); ctx.fillStyle = 'rgba(255,255,255,.93)'; line(ctx, 3); A.rr(ctx, 320, y - 17, 70 + n * 34, 34, 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = kit.a; ctx.fillRect(330, y - 11, 22, 22); ctx.fillStyle = kit.b; if (kit === TEAMS[0]) ctx.fillRect(330, y - 3, 22, 7); else ctx.fillRect(330, y - 11, 22, 8); line(ctx, 2); ctx.strokeRect(330, y - 11, 22, 22); for (let i = 0; i < n; i++) txt(ctx, i < list.length ? (list[i] ? '⚽' : '✖️') : '⚪', 376 + i * 34, y, 22); }
      if (q.phase === 'shown') { ctx.fillStyle = 'rgba(22,38,74,.9)'; A.rr(ctx, 300, 400, 400, 80, 24); ctx.fill(); txt(ctx, saving ? (q.saved ? '¡Atajaste!' : 'Gol de ellos') : (q.saved ? '¡La atajó!' : '¡GOOOL!'), 500, 441, 46, '#ffd60a'); }
      if (q.phase === 'end') { ctx.fillStyle = 'rgba(255,255,255,.96)'; line(ctx, 5); A.rr(ctx, 210, 170, 580, 290, 28); ctx.fill(); ctx.stroke(); txt(ctx, q.result, 500, 220, 46); txt(ctx, q.score, 500, 284, 60); txt(ctx, '💡 Para la próxima', 500, 350, 28); const parts = q.tip.split('. '); txt(ctx, parts[0] + (parts[1] ? '.' : ''), 500, 392, 21); if (parts[1]) txt(ctx, parts[1], 500, 424, 21); }
    }
    /* marcador, menú, carteles y confeti: igual en la cancha plana y encima de la vista 3D */
    function hud(ctx, t, dt) {
      const mine = US(), theirs = THEM();
  if (st.mode === 'match' && st.phase !== 'end') { ctx.fillStyle = 'rgba(255,255,255,.92)'; line(ctx, 4); A.rr(ctx, 410, 4, 180, 54, 16); ctx.fill(); ctx.stroke(); for (const [x, k] of [[436, mine], [564, theirs]]) { ctx.fillStyle = k.a; ctx.fillRect(x - 12, 18, 24, 26); ctx.fillStyle = k.b; if (k === TEAMS[0]) ctx.fillRect(x - 12, 28, 24, 8); else ctx.fillRect(x - 12, 18, 24, 9); line(ctx, 3); ctx.strokeRect(x - 12, 18, 24, 26); } txt(ctx, st.us + ' - ' + st.them, 500, 32, 32); }
      if (st.mode === 'train' && st.phase !== 'banner' && st.phase !== 'end') { ctx.fillStyle = 'rgba(255,255,255,.92)'; line(ctx, 4); A.rr(ctx, 380, 4, 240, 54, 16); ctx.fill(); ctx.stroke(); for (let i = 0; i < 5; i++) txt(ctx, i < st.hits ? '⚽' : i < st.tries ? '✖️' : '⚪', 412 + i * 44, 32, 28); }
      /* energía de los tres (etapa de cambios) */
      if (st.stage === 3 && st.mode === 'match' && st.phase !== 'end') { ctx.fillStyle = 'rgba(255,255,255,.94)'; line(ctx, 4); A.rr(ctx, 14, 538, 530, 56, 16); ctx.fill(); ctx.stroke(); st.energy.forEach((e, i) => { const x = 30 + i * 146; txt(ctx, String(st.nums[i]), x + 16, 566, 28); ctx.fillStyle = '#e6e9f2'; ctx.fillRect(x + 40, 554, 80, 22); ctx.fillStyle = e > .6 ? '#2fbf71' : e > .3 ? '#ffb703' : '#e63946'; ctx.fillRect(x + 40, 554, 80 * e, 22); line(ctx, 3); ctx.strokeRect(x + 40, 554, 80, 22); }); txt(ctx, '🔄 ' + st.subs, 500, 566, 30); }
      /* menú y resultado: el equipo y lo que ha mejorado */
      if ((st.phase === 'idle' || st.phase === 'end') && st.stage) {
        ctx.fillStyle = 'rgba(255,255,255,.95)'; line(ctx, 5); A.rr(ctx, 230, 110, 540, 380, 28); ctx.fill(); ctx.stroke();
        txt(ctx, st.phase === 'end' ? st.result : STAGES[st.stage][0] + ' ' + STAGES[st.stage][1], 500, 156, 46);
        if (st.stage === 5) { const q = data.tour, rows = st.phase === 'end' ? st.table : [[US(), q && q.level === L ? q.pts[0] : 0], ...rivals().map((k, i) => [k, q && q.level === L ? q.pts[i + 1] : 0])].sort((a, b) => b[1] - a[1]);
          rows.forEach(([k, pts], i) => { const y = 224 + i * 58; if (k === US()) { ctx.fillStyle = '#fff3b0'; A.rr(ctx, 260, y - 26, 480, 52, 12); ctx.fill(); } txt(ctx, String(i + 1), 290, y, 30); ctx.fillStyle = k.a; ctx.fillRect(318, y - 16, 30, 32); ctx.fillStyle = k.b; ctx.fillRect(318, y - 4, 30, 9); line(ctx, 3); ctx.strokeRect(318, y - 16, 30, 32); txt(ctx, k.name, 510, y, 30); txt(ctx, String(pts), 702, y, 36); }); }
        else {
          if (st.phase === 'end') txt(ctx, st.mode === 'result' && (st.stage === 1 || st.stage === 2) ? '⚽ ' + st.hits + ' de 5' : st.us + ' - ' + st.them, 500, 230, 52);
          player(ctx, 500, 350, US(), 0, false, -1, US().num, 2.1);
          const tip = st.phase === 'end' && st.tip ? st.tip : ABOUT[st.stage]; tip.split('. ').forEach((part, i) => txt(ctx, part.replace(/\.$/, ''), 500, 430 + i * 30, 21)); }
      } else if (st.phase === 'idle' || st.phase === 'end') {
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

    }
    let from = null;
    /* patear: tocar la zona, o deslizar el dedo desde la pelota hacia el arco */
    function penDown(x, y) { if (cardOpen() || !st.pen) return; from = { x, y }; if (y >= GY - 30 && y <= GY + GH + 10 && x >= GX - 40 && x <= GX + GW + 40) { from = null; choose(zoneAt(x, y)); } }
    function penUp(x, y) { const a = from; from = null; if (!a || !st.pen || cardOpen() || a.y < 420 || a.y - y < 50) return; const dy = a.y - y, gx = SPOT.x + (x - a.x) * ((SPOT.y - 250) / dy); choose(zoneAt(gx, dy > 190 ? GY + 40 : GY + GH - 40)); }

    const flat = () => api.scene({
      label: 'Una cancha de fútbol vista desde arriba. Para atacar, toca a un compañero para pasarle o toca el arco para patear. Para atajar, toca el lado del arco donde quieres que se tire tu arquero',
      down: (x, y) => st.mode === 'pen' ? penDown(x, y) : tap(x, y),
      up: (x, y) => { if (st.mode === 'pen') penUp(x, y); },
      draw(ctx, t, rawDt) {
        const dt = Math.min(rawDt, .05);
        if (st.mode === 'pen') {
          if (!cardOpen()) penUpdate(dt);
          penDraw(ctx, t);
          for (const c of st.confetti) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 420 * dt; ctx.fillStyle = c.c; ctx.fillRect(c.x, c.y, 10, 10); }
          st.confetti = st.confetti.filter(c => c.t > 0);
          if ((st.pub = (st.pub || 0) + dt) > .08) { st.pub = 0; publish(); }
          return;
        }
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
          if (st.phase === 'attack' && L === 0 && (!st.train || st.train === 'pase') && st.mode !== 'menu') st.men.forEach((m, i) => { if (i === st.carrier) return; const c = st.men[st.carrier], ok = F.free(c, m, st.defs); ctx.setLineDash([14, 12]); line(ctx, 7, ok ? '#fff200' : 'rgba(230,57,70,.85)'); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(m.x, m.y); ctx.stroke(); ctx.setLineDash([]); });
          if (st.train === 'hueco' && st.phase !== 'banner' && L === 0) { const h = F.HOLES[st.tries % 5], m = st.men[1], n = Math.hypot(h.v[0], h.v[1]); line(ctx, 6, '#fff'); ctx.setLineDash([6, 16]); ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + h.v[0] / n * 130, m.y + h.v[1] / n * 130); ctx.stroke(); ctx.setLineDash([]); }
          if (st.phase === 'attack' && st.train !== 'pase' && st.train !== 'hueco') { line(ctx, 5, '#ffd60a'); ctx.setLineDash([10, 10]); A.rr(ctx, 884, F.TOP - 8, 100, F.BOT - F.TOP + 16, 16); ctx.stroke(); ctx.setLineDash([]); }
          st.men.forEach((m, i) => { if (i === st.carrier && st.mode !== 'menu') { line(ctx, 5, '#ffd60a'); ctx.beginPath(); ctx.ellipse(m.x, m.y + 30, 34 + Math.sin(t * 5) * 3, 13, 0, 0, 7); ctx.stroke(); } player(ctx, m.x, m.y, mine, t + i, st.phase !== 'idle', 1, i === 2 && st.stage !== 3 ? mine.num : num(mine, i)); });
          st.defs.forEach((d, i) => player(ctx, d.x, d.y, theirs, t + i * 2, st.phase === 'attack' || st.phase === 'flying', -1, i === 0 ? theirs.num : num(theirs, i)));
          if (st.mode !== 'menu' && st.train !== 'pase') player(ctx, F.KEEP_X, st.keeper, '#2fbf71', t, st.phase === 'flying', -1);
          if (st.mode !== 'menu') ball(ctx, st.ball.x, st.ball.y - (st.fly && st.fly.lob ? Math.sin(Math.min(1, Math.hypot(st.ball.x - st.fly.x, st.ball.y - st.fly.y) / Math.hypot(st.fly.tx - st.fly.x, st.fly.ty - st.fly.y)) * Math.PI) * 90 : 0), t, st.phase === 'flying');
        }
        hud(ctx, t, dt);
        if ((st.pub = (st.pub || 0) + dt) > .08) { st.pub = 0; publish(); }
      }
    });
    const LABEL = 'Una cancha de fútbol en tres dimensiones. Para atacar, toca a un compañero para pasarle o toca el arco para patear. Para atajar, toca el lado del arco donde quieres que se tire tu arquero';
    let scene = null, gone = false;
    /* lo que la vista 3D necesita del juego: el estado, avanzar el tiempo, los toques y el marcador encima */
    const hooks = () => ({
      st, F, L, label: LABEL, TEAMS, US, THEM, num, P, data, tap, choose, penDown, penUp, zoneAt, goal: { GX, GW, GY, GH, SPOT }, cardOpen,
      tick(dt) { if (st.mode === 'pen') { if (!cardOpen() && st.pen) penUpdate(dt); } else if (!cardOpen()) update(dt); if ((st.pub = (st.pub || 0) + dt) > .08) { st.pub = 0; publish(); } },
      hud(ctx, t, dt) {
        if (st.mode === 'pen') { penHud(ctx); for (const c of st.confetti) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 420 * dt; ctx.fillStyle = c.c; ctx.fillRect(c.x, c.y, 10, 10); } st.confetti = st.confetti.filter(c => c.t > 0); }
        else hud(ctx, t, dt);
      }
    });
    const flat2d = () => { if (!gone && api.alive()) scene = flat(); };
    const can3d = (() => { try { return !window.WE_NO3D && !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } })();
    if (can3d) WE.need('vendor/three.min.js', 'shared/tres.js', 'games/futbol/vista3d.js').then(() => { if (gone || !api.alive()) return; if (!WE.tres.supported()) return flat2d(); scene = WE.futbol3d(api.stage, hooks()); }).catch(flat2d);
    else flat2d();
    menu();
    if (L === 0) api.tip('how', 'Toca a un compañero para pasarle. Toca el arco para patear.');
    return { destroy() { gone = true; if (scene) scene.destroy(); } };
  }
});
