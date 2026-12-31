/* La máquina loca — máquinas de reacción en cadena a medio armar. El niño elige qué pieza va en cada hueco, suelta la pelota y mira qué pasa.
   Modelo (honesto pero simple, por casillas): la pelota cae si no tiene nada debajo; una rampa la manda hacia su lado bajo; sobre un piso sigue rodando
   hacia donde iba y, si llega sin impulso, se queda quieta; el resorte la lanza por encima de una casilla; el ventilador empuja una pelota quieta;
   el botón abre la puerta o hace que la tijera corte el hilo; el globo suelto sube y levanta la caja liviana. No hay rozamiento ni rebotes.
   No hay reloj ni puntos: fallar deja todo en pausa, da una pista y «Rebobinar» vuelve al último momento en que se podía cambiar algo.
   Las piezas se cambian tocando el hueco, o tocando la pieza y luego el hueco. Varios retos tienen más de una solución.
   Estadio: un camión va hacia el estadio; la barrera solo se abre si la pelota SE QUEDA sobre el botón. Si el camión frena, se pausa en la falla y se rebobina
   hasta justo antes de que la decisión importe, para mover una sola pieza y seguir desde ahí.
   Camino de etapas (cada una una idea): armar · predecir dónde acaba la pelota · arreglar una máquina que falla · el imán, que atrae
   la pelota quieta · inventar una máquina para otra persona.
   Niveles: 0 rampas · 1 resorte, ventilador, botón y puerta · 2 cadena con tijera, globo y caja · 3 máquinas locas: ascensor de globo, empujar la caja, tapar hoyos. */
(() => {
  /*SIM*/
  /* Mapa de 12 × 7 casillas. . vacío · # piso · \ rampa que manda a la derecha · / rampa que manda a la izquierda · S resorte · o pelota · O aro
     B botón · H botón pesado (solo si la pelota se queda encima) · T camión (avanza solo) · E estadio · D puerta o barrera (se abre con el botón) · G globo · | hilo · X tijera (corta el hilo con el botón) · C caja liviana (se puede empujar) · r l rampa liviana (el globo la sube) · > < ventilador · @ imán (atrae la pelota quieta de su fila) · 1-9 hueco para elegir */
  const W = 12, H = 7, SOLID = '#\\/SBHD<>@';
  function simulate(lv, picks) {
    const g = lv.map.map(row => row.split('')), ents = [], ev = [], frames = [];
    let pressed = false, won = false, hasBtn = false, cut = false;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const ch = g[r][c];
      if (lv.slots && lv.slots[ch]) g[r][c] = picks[ch] || '.';
      else if (ch === 'o') { ents.push({ t: 'ball', c, r, d: 0 }); g[r][c] = '.'; }
      else if (ch === 'G') { ents.push({ t: 'bal', c, r, free: false }); g[r][c] = '.'; }
      else if (ch === 'C') { ents.push({ t: 'box', c, r }); g[r][c] = '.'; }
      else if (ch === 'r' || ch === 'l') { ents.push({ t: 'box', ramp: ch === 'r' ? '\\' : '/', c, r }); g[r][c] = '.'; }   // rampa liviana: el globo la puede subir
      else if (ch === 'T') { ents.push({ t: 'truck', c, r }); g[r][c] = '.'; }
      else if (ch === 'B' || ch === 'H') hasBtn = true;
    }
    ents.sort((a, b) => 'ball bal box truck'.indexOf(a.t) - 'ball bal box truck'.indexOf(b.t));
    const entAt = (c, r) => ents.find(e => !e.gone && e.c === c && e.r === r);
    const solid = (c, r) => c < 0 || c >= W || r < 0 || (r < H && (SOLID.includes(g[r][c]) || !!entAt(c, r)));
    const snap = () => frames.push({ e: ents.map(e => ({ c: e.c, r: e.r, arc: e.arc, gone: e.gone, ramp: e.ramp })), ev: ev.splice(0), open: pressed });
    snap();
    const press = () => { pressed = true; ev.push('btn'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (g[y][x] === 'D') g[y][x] = '.'; if (g[y][x] === '|') { g[y][x] = '.'; cut = true; } } if (cut) { ev.push('cut'); ents.forEach(b => { if (b.t === 'bal') b.free = true; }); } };
    let honked = false;
    for (let tick = 0, quiet = 0; tick < 90 && quiet < 2 && !won && !honked; tick++) {
      let moved = false;
      for (const e of ents) {
        e.arc = 0; if (e.gone || e.inn) continue;
        const { c, r } = e;
        if (e.t === 'ball') {
          if (r + 1 >= H) { e.r++; e.gone = e.out = true; ev.push('out'); moved = true; continue; }
          if (!solid(c, r + 1)) e.r++;
          else {
            const en = entAt(c, r + 1), k = en ? en.ramp || '#' : g[r + 1][c];
            if (k === '\\' || k === '/') { const dd = k === '\\' ? 1 : -1; if (!solid(c + dd, r) && !solid(c + dd, r + 1)) { e.c += dd; e.r++; e.d = dd; } else e.d = 0; }
            else if (k === 'S') { const d = e.d; if (d && !solid(c, r - 1) && !solid(c + d, r - 1) && !solid(c + 2 * d, r - 1)) { e.c += 2 * d; e.r--; e.arc = 1; ev.push('spring'); } else e.d = 0; }
            else {
              if (k === 'B' && !pressed) { moved = true; press(); }
              if (!e.d) for (const fd of [1, -1]) for (let i = 1; i <= 3; i++) { const x = c - fd * i; if (x < 0 || x >= W) break; if (g[r][x] === (fd > 0 ? '>' : '<')) { e.d = fd; ev.push('fan'); break; } if (solid(x, r)) break; }
              if (!e.d) for (const fd of [1, -1]) for (let i = 1; i <= 4 && !e.d; i++) { const x = c + fd * i; if (x < 0 || x >= W) break; if (g[r][x] === '@') { if (i > 1) { e.d = fd; ev.push('iman'); } break; } if (solid(x, r)) break; }
              if (e.d && !solid(c + e.d, r)) e.c += e.d;
              else { const bx = e.d && entAt(c + e.d, r);   // una caja liviana se puede empujar si detrás hay sitio
                if (bx && bx.t === 'box' && !bx.ramp && !solid(c + 2 * e.d, r)) { bx.c += e.d; e.c += e.d; ev.push('push'); } else e.d = 0; }
              if (k === 'H' && !pressed && e.c === c) { moved = true; press(); }   // botón pesado: solo si la pelota se queda encima
            }
          }
          if (e.r < H && g[e.r][e.c] === 'O') { e.inn = true; won = true; ev.push('win'); }
        } else if (e.t === 'truck') {
          moved = true;
          if (tick % 3 === 2) { if (solid(c + 1, r)) { honked = true; ev.push('honk'); } else { e.c++; if (g[r][e.c] === 'E') { e.inn = true; won = true; ev.push('win'); } } }
        } else if (e.t === 'bal') {
          if (!e.free) continue;
          /* el globo suelto sube y levanta todo lo que tenga apilado encima (caja, rampa liviana, pelota) mientras haya sitio arriba */
          const stack = []; let y = r - 1, en; while ((en = entAt(c, y))) { stack.push(en); y--; }
          if (y >= 0 && !solid(c, y)) { stack.forEach(q => q.r--); e.r--; if (stack.length) moved = true; }
        } else if (r + 1 < H && !solid(c, r + 1)) e.r++;
        if (e.c !== c || e.r !== r) moved = true;
      }
      quiet = moved ? 0 : quiet + 1; snap();
    }
    const b0 = ents[0];
    let why = won ? '' : pressed ? 'casi' : b0.out ? 'afuera' : hasBtn ? 'boton' : 'quieta';
    if (!won && !pressed && ents.some(e => e.t === 'truck') && !b0.out) why = b0.c < lv.map.find(row => row.includes('H')).indexOf('H') ? 'antes' : 'despues';
    return { frames, kinds: ents.map(e => e.t), won, why, used: frames.reduce((a, f) => a.concat(f.ev), []) };
  }
  /* Movimiento continuo encima de las casillas. simulate() decide QUÉ pasa; motion() solo decide CÓMO se ve entre una casilla y la siguiente.
     Unidades: casillas y segundos. En el instante T[i] cada cosa está en la casilla de frames[i] (el rebote solo la separa hacia arriba, un momento).
     Caer acelera (22 casillas/s²), la rampa da velocidad, rodar la pierde de a poco, el resorte se aplasta y lanza en arco. */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function motion(R) {
    const F = R.frames, K = R.kinds, n = F.length, seg = [], T = [0], v = K.map(() => 0), prev = K.map(() => 'still'), cum = [K.map(() => 0)], hits = [];
    const kindOf = (a, b) => a.gone ? 'still' : b.arc ? 'jump' : b.r > a.r ? (b.c !== a.c ? 'slope' : 'fall') : b.r < a.r ? 'up' : b.c !== a.c ? 'roll' : 'still';
    for (let i = 0; i + 1 < n; i++) {
      const s = F[i].e.map((a, j) => {
        const b = F[i + 1].e[j], k = kindOf(a, b), nx = F[i + 2] ? kindOf(b, F[i + 2].e[j]) : 'still', was = prev[j], u = v[j];
        let v0 = 0, v1 = 0, len = Math.max(Math.abs(b.c - a.c), Math.abs(b.r - a.r));
        if (k === 'fall') { v0 = was === 'fall' || was === 'slope' ? u : was === 'still' ? 0 : 1.5; v1 = Math.min(9, Math.sqrt(v0 * v0 + 44 * len)); }
        else if (k === 'slope') { v0 = was === 'fall' ? Math.min(u * .55, 4) : was === 'slope' ? u : Math.max(u * .8, .8); len = 1.414; v1 = Math.min(7, Math.sqrt(v0 * v0 + 16 * len)); }
        else if (k === 'roll') { v0 = was === 'still' ? .8 : was === 'fall' ? clamp(u * .45, 2.4, 4) : clamp(u, 2.4, 6); v1 = nx === 'still' ? .9 : was === 'still' ? 3.4 : Math.max(2.4, Math.sqrt(Math.max(0, v0 * v0 - 4 * len))); }
        else if (k === 'up') { v0 = was === 'up' ? 2.6 : .5; v1 = nx === 'up' ? 2.6 : .7; }
        else if (k === 'jump') { v0 = v1 = 3.6; }
        const dur = k === 'still' ? 0 : k === 'jump' ? .55 : clamp(2 * len / (v0 + v1), .07, .8);
        return { k, v0, v1, dur, was, dir: Math.sign(b.c - a.c) };
      });
      /* el tiempo de la casilla lo marca la cosa más lenta que se mueve (globo y caja suman como mucho .3 s), para que nada salte */
      const longest = balls => s.reduce((m, x, j) => x.k !== 'still' && K[j] !== 'truck' && (K[j] === 'ball') === balls ? Math.max(m, x.dur) : m, 0);
      const D = Math.max(longest(true), Math.min(.3, longest(false))) || (s.some(x => x.k !== 'still') || F[i + 1].ev.length ? .2 : .12);
      seg.push(s); T.push(T[i] + D);
      cum.push(cum[i].map((x, j) => x + F[i + 1].e[j].c - F[i].e[j].c));
      s.forEach((x, j) => { v[j] = x.k === 'still' ? 0 : x.v1; prev[j] = x.k; });
    }
    /* golpes contra el suelo: rebote chico y aplastón, más fuerte cuanto más rápido llega */
    seg.forEach((s, i) => s.forEach((x, j) => {
      const nx = seg[i + 1] ? seg[i + 1][j].k : 'still', b = F[i + 1].e[j];
      if (b.gone || K[j] === 'truck' || K[j] === 'bal' || nx === 'jump' || nx === x.k) return;
      const h = x.k === 'fall' || (x.k === 'slope' && nx !== 'fall') ? Math.min(.2, (x.v1 / 9) * (x.v1 / 9) * .22) : x.k === 'jump' ? .1 : 0;
      if (h > .03 && !(x.k === 'slope' && nx === 'roll' && h < .08)) hits.push({ j, t: T[i + 1], h, x: b.c, y: b.r });
    }));
    const openI = F.findIndex(f => f.open), cutI = F.findIndex(f => f.ev.includes('cut')), honkI = F.findIndex(f => f.ev.includes('honk'));
    const openT = openI < 0 ? Infinity : T[Math.max(0, openI - 1)], cutT = cutI < 0 ? Infinity : T[Math.max(0, cutI - 1)], honkT = honkI < 0 ? Infinity : T[Math.max(0, honkI - 1)];
    /* cada sonido suena en el momento en que se ve el contacto */
    const events = [];
    F.forEach((f, i) => { if (i) for (const e of f.ev) events.push({ i, e, t: e === 'win' || e === 'out' ? T[i] : T[i - 1] }); });
    for (const h of hits) if (h.h > .07) events.push({ i: T.indexOf(h.t), e: 'land', t: h.t });
    events.sort((a, b) => a.t - b.t);
    /* el camión avanza a velocidad pareja entre una casilla y la siguiente, y no empieza a cruzar la barrera antes de que abra */
    const trucks = K.map((k, j) => { if (k !== 'truck') return null; const at = [{ t: 0, c: F[0].e[j].c }]; for (let i = 1; i < n; i++) if (F[i].e[j].c !== F[i - 1].e[j].c) at.push({ t: T[i], c: F[i].e[j].c }); return at; });
    function truckX(j, t) {
      const at = trucks[j]; let i = 0; while (i + 1 < at.length && at[i + 1].t <= t) i++;
      const a = at[i], b = at[i + 1]; if (!b) return a.c;
      let from = a.t; if (openT > a.t && openT < b.t) from = openT + .2;
      let p = clamp((t - from) / Math.max(.05, b.t - from), 0, 1); if (i + 2 === at.length && honkT < Infinity) p = Math.sin(p * Math.PI / 2);
      return a.c + (b.c - a.c) * p;
    }
    function at(t) {
      let i = 0; while (i < n - 2 && T[i + 1] <= t) i++;
      const u = n > 1 ? clamp((t - T[i]) / (T[i + 1] - T[i]), 0, 1) : 0, springs = {}, dust = [];
      const ents = K.map((kind, j) => {
        const a = F[i].e[j], b = n > 1 ? F[i + 1].e[j] : a, s = n > 1 ? seg[i][j] : { k: 'still' }, p = s.k === 'still' || s.k === 'jump' ? u : (2 * s.v0 * u + (s.v1 - s.v0) * u * u) / (s.v0 + s.v1);
        let x = a.c + (b.c - a.c) * p, y = a.r + (b.r - a.r) * p, sq = 0;
        if (s.k === 'jump') {
          const w = clamp((u - .28) / .72, 0, 1); x = a.c + (b.c - a.c) * w; y = a.r + (b.r - a.r) * w - Math.sin(w * Math.PI) * .95 + (u < .28 ? .16 * Math.sin(Math.PI * u / .28) : 0);
          springs[a.c + ',' + (a.r + 1)] = u < .28 ? Math.sin(Math.PI / 2 * u / .28) : Math.max(0, 1 - (u - .28) * 7);
        }
        if (s.k === 'fall' && (s.was === 'roll' || s.was === 'slope')) x += (F[i].e[j].c > F[i - 1].e[j].c ? 1 : -1) * .16 * Math.sin(u * Math.PI);
        const rot = -(cum[i][j] + (x - a.c)) / .325;
        for (const h of hits) { if (h.j !== j) continue; const q = t - h.t, d = .1 + h.h * .9; if (q < 0) continue;
          if (q < d) y -= h.h * Math.sin(Math.PI * q / d); else if (q < d * 1.5) y -= h.h * .25 * Math.sin(Math.PI * (q - d) / (d * .5));
          if (q < .12) sq = Math.max(sq, h.h * 1.3 * (1 - q / .12));
          if (q < .4) dust.push({ x: h.x, y: h.y, q, h: h.h }); }
        if (kind === 'truck') x = truckX(j, t);
        const alpha = a.gone ? 0 : b.gone ? 1 - p : 1;
        return { kind, x, y, rot, sq, alpha, ramp: a.ramp, moving: s.k !== 'still' && t < T[n - 1] };
      });
      return { ents, springs, dust, open: clamp((t - openT) / .3, 0, 1), cut: t >= cutT ? t - cutT : -1, honk: t >= honkT ? t - honkT : -1 };
    }
    return { T, end: T[n - 1], events, at };
  }
  /*LEV*/
  const R3 = '\\/#';
  const LEVELS = [[
    { map: ['.o..........', '.1..........', '............', '..2.........', '...###......', '............', '......O.....'], slots: { 1: R3, 2: R3 } },
    { map: ['..........o.', '..........1.', '............', '............', '.........2..', '....#3###...', '...O........'], slots: { 1: R3, 2: R3, 3: R3 } },
    { map: ['.o..........', '.\\..........', '............', '..###.......', '............', '.....1......', '...O2.......'], slots: { 1: R3, 2: R3 } },
    { map: ['o...........', '\\...........', '............', '.1..........', '............', '..2##3......', '......O.....'], slots: { 1: R3, 2: R3, 3: R3 } },
    { map: ['.....o......', '.....1......', '............', '............', '....2.3.....', '............', '...O...O....'], slots: { 1: R3, 2: R3, 3: R3 } }
  ], [
    { map: ['............', '............', '.o..........', '.\\..........', '..##1.##....', '............', '.....2##O...'], slots: { 1: 'S#\\', 2: '#\\/' } },
    { map: ['.....o......', '............', '...1...2....', '...#####....', '............', '............', '..O.....O...'], slots: { 1: '><#', 2: '<>#' } },
    { map: ['.o......o...', '.\\......\\D..', '............', '............', '..1.........', '...#2B......', '.........O..'], slots: { 1: R3, 2: '#S\\' } },
    { map: ['..o.........', '............', '............', '1.....#.....', '..###2......', '.......O....', '............'], slots: { 1: '><#', 2: 'S#\\' } },
    { map: ['.o......o...', '.\\......\\D..', '............', '............', '..##1.2B....', '............', '.........O..'], slots: { 1: 'S#\\', 2: '#\\S' } }
  ], [
    { map: ['.o..........', '.\\..........', '......oC....', '......\\G....', '..1....|X...', '...#B..|..O.', '.......#2#..'], slots: { 1: R3, 2: '#S\\' } },
    { map: ['o...........', '\\...........', '........oC..', '.1......\\G..', '........X|..', '..#23B...#4O', '............'], slots: { 1: R3, 2: 'S#\\', 3: '#S', 4: '#\\/' } },
    { map: ['...o........', '............', '.......oC...', '1......\\G...', '...#3B.X|...', '........|.#.', '........#2.O'], slots: { 1: '><#', 2: 'S#\\', 3: '#S\\' } },
    { map: ['o...........', '1...........', '.......oC...', '.......\\G...', '.B.....X|...', '........|...', '........#32O'], slots: { 1: R3, 2: '#\\', 3: 'S#\\' } },
    { map: ['..o.........', '............', '1.......oC..', '..##B...\\G..', '.........|X.', '.........|..', '.........#2O'], slots: { 1: '><#', 2: R3 } }
  ], [
    { map: ['.o..........', '............', '.1..........', '.....o#.....', '.....r#.....', '..2B.G.3....', '....X|..O...'], slots: { 1: R3, 2: R3, 3: R3 } },
    { map: ['.o..........', '.1....o.....', '..#2..C.....', '....###.#.#.', '.......#.#.O', '............', '............'], slots: { 1: R3, 2: '><#' } },
    { map: ['o...........', '......o.....', '...1..C.....', '..o####.#.#.', '..r#...#.#.O', '2.G.........', '.B|X........'], slots: { 1: '><#', 2: R3 } },
    { map: ['..........o.', '............', '..........3.', '.o#1#2#.....', '.r#.........', '.G.....O....', '.|X........B'], slots: { 1: '#S\\', 2: '#S\\', 3: R3 } },
    { map: ['...o........', 'o..1........', '\\D..........', '.#####.#2...', '......B.....', '.........O..', '............'], slots: { 1: R3, 2: R3 } }
  ], [
    /* estadio: un solo reto. Etapa 1: colocar el tope (huecos 1, 2 y 3). Más adelante: el orden de dos salidas y el túnel bajo. */
    { map: ['.........o..', '........./..', '....#####...', '............', '...\\.1..2.3.', '...####H###.', 'T.......D..E'], slots: { 1: '#', 2: '#', 3: '#' }, stadium: true }
  ]];
  /* ---------- retos de las etapas (salen de las máquinas de arriba o son propios) ---------- */
  const combos = lv => Object.keys(lv.slots).reduce((a, k) => a.flatMap(p => ['', ...lv.slots[k]].map(c => Object.assign({}, p, { [k]: c }))), [{}]);
  const filled = (lv, picks) => ({ map: lv.map.map(row => row.split('').map(ch => lv.slots[ch] ? picks[ch] || '.' : ch).join('')), slots: {} });
  /* predecir: una máquina ya armada que no entra en el aro; la pelota recorre lo más posible sin salirse */
  function predictions(set) {
    const out = [];
    for (const lv of set) {
      let best = null;
      for (const p of combos(lv)) {
        const R = simulate(lv, p), balls = R.frames.map(f => f.e[0]), end = balls[balls.length - 1];
        if (R.won || end.gone) continue;
        const seen = new Set(balls.map(b => b.c + ',' + b.r)).size;
        if (seen >= 3 && (!best || seen > best.seen)) best = { seen, lv: filled(lv, p), end: [end.c, end.r] };
      }
      if (best) out.push(best);
      if (out.length === 3) break;
    }
    return out;
  }
  /* arreglar: la máquina que funciona, con una sola pieza cambiada para que falle */
  function broken(set) {
    const out = [];
    for (const lv of set.slice().reverse()) {
      const sol = combos(lv).find(p => Object.values(p).every(Boolean) && simulate(lv, p).won);
      if (!sol) continue;
      for (const k of Object.keys(lv.slots)) {
        const bad = [...lv.slots[k]].find(c => c !== sol[k] && !simulate(lv, Object.assign({}, sol, { [k]: c })).won);
        if (bad) { out.push({ lv, picks: Object.assign({}, sol, { [k]: bad }), sol }); break; }
      }
      if (out.length === 3) break;
    }
    return out;
  }
  const MAGNET = [
    { map: ['.o..........', '............', '.....1......', '.###........', '............', '............', '....O.......'], slots: { 1: '@#\\' } },
    { map: ['........o...', '............', '....1.......', '......###...', '............', '............', '.....O......'], slots: { 1: '<>@' } },
    { map: ['o...........', '....1.......', '###.........', '............', '............', '...###2#....', '........O...'], slots: { 1: '@#\\', 2: '#\\/' } }
  ];
  /* las cosas que se mueven, en el mismo orden en que las devuelve simulate() */
  const kindsOf = lv => { const k = []; lv.map.join('').split('').forEach(ch => { const t = lv.slots[ch] ? null : ch === 'o' ? 'ball' : ch === 'G' ? 'bal' : ch === 'C' || ch === 'r' || ch === 'l' ? 'box' : ch === 'T' ? 'truck' : null; if (t) k.push(t); }); return k.sort((a, b) => 'ball bal box truck'.indexOf(a) - 'ball bal box truck'.indexOf(b)); };
  /*MIS*/
  WE.register('maquina', {
    mount(api) {
      /* nivel 5 · Taller de reacciones: etapas con elementos nuevos, en su propio archivo (taller.js) */
      if (api.level === 5) {
        let inner = null, gone = false;
        const won = id => {
          if (id === 'rebote') api.discover('limites', '📏', 'Entre dos límites', 'A veces no sirve lo más fuerte ni lo más suave: hay que caer justo entre dos límites.');
          if (id === 'corcho' || id === 'balde') api.discover('contar', '🧮', 'Contar antes de arrancar', 'Litros y pesos se pueden sumar antes de soltar nada. Si la cuenta no da, la máquina tampoco.');
          if (id === 'luz' || id === 'telon' || id === 'llave') api.discover('camino', '🔀', 'Cambiar el camino', 'Un espejo dobla la luz, un engranaje cambia el giro y una rejilla separa el agua. Cada pieza cambia el camino de algo.');
          if (id === 'esclusa') api.discover('cadena4', '⛓️', 'Una cosa enciende la otra', 'Agua, globo, mecha y viento: cada parte arranca a la siguiente. Si una llega tarde o temprano, la cadena falla.');
          if (id === 'aduana' || id === 'puerta') api.discover('tiempo', '⏱️', 'Todo a su tiempo', 'En una máquina no basta la pieza correcta: también importa en qué segundo pasa cada cosa.');
        };
        WE.need('games/maquina/taller.js').then(() => { if (!gone && api.alive()) inner = WE.taller.mount(api, { won }); });
        return { destroy() { gone = true; if (inner) inner.destroy(); } };
      }
      const SET = LEVELS[api.level], A = api.art, INK = '#16264a', CS = 80, X0 = 20, Y0 = 20;
      const st = { idx: Math.min(api.mark(), SET.length - 1), lv: null, picks: {}, run: null, t: 0, fails: 0, ways: [], state: 'edit', flash: 0, told: 0, t0: 0, rewound: false, hand: '', tl: null, ei: 0 };
      const cx = c => X0 + c * CS + CS / 2, cy = r => Y0 + r * CS + CS / 2;
      const STAGES = [['⚙️', 'Armar'], ['🔮', 'Predecir'], ['🔧', 'Arreglar'], ['🧲', 'Imán'], ['✏️', 'Inventar']];
      let path = null; const ex = { i: 0, list: [], make: false, guess: null };
      const at = () => path ? path.at : 0;
      const slots = () => { const o = []; st.lv.map.forEach((row, r) => row.split('').forEach((ch, c) => { if (st.lv.slots[ch]) o.push({ k: ch, c, r, o: st.lv.slots[ch] }); })); return o; };
      const publish = () => { api.stage.dataset.m = JSON.stringify({ stage: at(), ex: ex.i, make: ex.make, i: st.idx, p: st.picks, t0: st.t0, state: st.state, wins: st.ways.length, s: slots().map(s => [s.c, s.r, s.o.length]) }); };   // para las pruebas automáticas
      const rest = () => { const f = simulate(st.lv, st.picks).frames; return f[Math.min(st.t0, f.length - 1)]; };   // t0 > 0 solo tras rebobinar

      /* variante: la misma máquina en espejo (misma dificultad, otro lado) */
      const SW = { '\\': '/', '/': '\\', '>': '<', '<': '>', r: 'l', l: 'r' }, flip = t => t.split('').map(c => SW[c] || c).join('');
      const mirror = lv => ({ map: lv.map.map(r => flip(r.split('').reverse().join(''))), slots: Object.fromEntries(Object.entries(lv.slots).map(([k, o]) => [k, flip(o)])) });
      /* ---------- etapas ---------- */
      const blank = () => ({ map: ['.o..........', '............', '............', '............', '............', '............', '............'], slots: {} });
      function reset() { st.run = null; st.fails = 0; st.ways = []; st.state = 'edit'; st.t0 = 0; st.rewound = false; ex.guess = null; next.hidden = done.hidden = rew.hidden = prev.hidden = fwd.hidden = onward.hidden = true; palette(); publish(); }
      function loadStage() {
        const a = at();
        st.picks = {}; ex.make = false;
        if (a === 1) st.lv = ex.list[ex.i].lv;
        else if (a === 2) { st.lv = ex.list[ex.i].lv; st.picks = Object.assign({}, ex.list[ex.i].picks); }
        else if (a === 3) st.lv = MAGNET[ex.i];
        else { st.lv = blank(); ex.make = true; }
        go.hidden = a === 1; reset();
        api.intro(a === 1 ? 'Mira la máquina. ¿Dónde va a terminar la pelota? Toca ese lugar.' : a === 2 ? 'Esta máquina tiene una pieza mal puesta. Encuéntrala y cámbiala.' : a === 3 ? 'El imán atrae la pelota que está quieta en su misma fila. Úsalo.' : 'Inventa una máquina: pon el aro y las piezas. Suéltala para ver si funciona.');
      }
      function goStage() {
        ex.i = 0; const a = at();
        if (a === 0) { go.hidden = false; onward.hidden = true; return load(); }
        ex.list = a === 1 ? predictions(SET) : a === 2 ? broken(SET) : [0, 0, 0];
        loadStage();
      }
      function solved(say, disc) {
        st.state = 'won'; api.sfx('good'); publish(); api.say(say);
        const lv0 = st.lv, after = () => api.after(1200, () => {
          if (st.lv !== lv0) return;   // ya cambió de parada
          if (at() === 4) return loadStage();
          if (ex.i < ex.list.length - 1) { ex.i++; return loadStage(); }
          path.done(); onward.hidden = !path.more; done.hidden = false; go.hidden = true; api.say('¡Lograste esta parada! Se abrió la que sigue.');
        });
        api.after(1600, () => { if (st.lv === lv0) disc(after); });
      }
      /* resultado de un reto de etapa; devuelve false si sigue el camino normal de «falló» */
      function finishStage(R) {
        const a = at(), end = R.frames[R.frames.length - 1].e[0];
        if (a === 1) {
          if (ex.guess && ex.guess[0] === end.c && ex.guess[1] === end.r) solved('¡Justo ahí! Seguiste el camino de la pelota.', ok => api.discover('predice', '🔮', 'Predecir antes de probar', 'Si sigues con la vista cada pieza, puedes saber qué pasará antes de soltar la pelota.', ok));
          else { st.state = 'fail'; api.sfx('oops'); publish(); api.say('Terminó en otro lugar. Mira su camino y vuelve a elegir.'); const lv0 = st.lv; api.after(2600, () => { if (st.lv !== lv0) return; st.state = 'edit'; st.run = null; ex.guess = null; publish(); }); }
          return true;
        }
        if (!R.won) return false;
        if (a === 2) solved('¡La arreglaste cambiando lo que estaba mal!', ok => api.discover('arregla', '🔧', 'Buscar la falla', 'Para arreglar algo, mira dónde se detiene. Cerca de ahí suele estar la pieza equivocada.', ok));
        else if (a === 3) solved('¡El imán la trajo hasta el aro!', ok => api.discover('iman', '🧲', 'El imán atrae', 'Un imán tira de algunas cosas de metal sin tocarlas. El ventilador empuja; el imán atrae.', ok));
        else if (ex.make) {
          const used = []; st.lv.map.forEach((row, r) => row.split('').forEach((ch, c) => { if (R3.includes(ch)) used.push([c, r, ch]); }));
          if (!used.length || simulate({ map: st.lv.map.map(row => row.replace(/[\\/#]/g, '.')), slots: {} }, {}).won) { st.state = 'fail'; api.say('Así entra sola. Pon el aro en otro lugar para que hagan falta piezas.'); rew.hidden = false; publish(); return true; }
          const map = st.lv.map.map(row => row.split('')), sl = {}; used.forEach(([c, r], i) => { map[r][c] = String(i + 1); sl[i + 1] = R3; });
          st.lv = { map: map.map(row => row.join('')), slots: sl }; st.picks = {}; ex.make = false; api.sfx('go'); reset(); go.hidden = false; api.say('¡Funciona! Escondí tus piezas. Pásale el iPad a otra persona.');
        } else solved('¡Resolvieron tu máquina! Inventa otra.', ok => api.discover('autor', '✏️', 'Invento máquinas', 'Armaste una máquina, la probaste y otra persona la resolvió.', ok));
        return true;
      }
      /* inventar: tocar la pieza y luego una casilla; tocar una pieza puesta la quita; tocar arriba mueve la pelota */
      function build(c, r) {
        if (c < 0 || c >= W || r < 0 || r >= H) return;
        const map = st.lv.map.map(row => row.split('')), ch = map[r][c];
        if (r === 0) { if (ch === '.') { map[0] = map[0].map(v => v === 'o' ? '.' : v); map[0][c] = 'o'; } else return; }
        else if (st.hand) {
          if (st.hand === 'O') map.forEach(row => row.forEach((v, i) => { if (v === 'O') row[i] = '.'; }));
          else if (ch === '.' && map.flat().filter(v => R3.includes(v)).length >= 6) { api.sfx('oops'); api.say('Ya hay seis piezas. Quita una para poner otra.'); return; }
          map[r][c] = st.hand;
        } else if (ch !== '.') map[r][c] = '.';
        else { api.sfx('tap'); api.say('Primero toca una pieza. Luego toca una casilla.'); return; }
        st.lv = { map: map.map(row => row.join('')), slots: {} }; api.sfx('drop'); publish();
      }
      function load() {
        const S = !!SET[st.idx].stadium;
        st.lv = !S && api.bag('m' + st.idx, 2) ? mirror(SET[st.idx]) : SET[st.idx]; st.picks = {}; st.run = null; st.fails = 0; st.ways = []; st.state = 'edit'; next.hidden = true; done.hidden = true; go.hidden = false;
        st.t0 = 0; st.rewound = false; palette(); rew.hidden = true; prev.hidden = fwd.hidden = SET.length < 2; publish();
        if (S) return api.intro('El camión quiere llegar al estadio. La barrera se abre si la pelota se queda sobre el botón. Toca el tope y luego un hueco.');
        api.tip('how', 'Mira la máquina. Toca los huecos para elegir las piezas. Luego suelta la pelota.') || api.intro('Elige las piezas y suelta la pelota.');
      }
      /* las piezas de la máquina como botones: tocar la pieza y luego el hueco (sin arrastrar). Tocar el hueco sin pieza en la mano sigue rotando opciones */
      const NAMES = { '@': ['🧲', 'Imán'], O: ['🥅', 'Aro'], '#': ['🟫', 'Piso'], '\\': ['◣', 'Rampa'], '/': ['◢', 'Rampa'], S: ['🌀', 'Resorte'], '>': ['💨', 'Aire ➡'], '<': ['💨', '⬅ Aire'] };
      let chips = [];
      const hold = v => { st.hand = v; chips.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === v))); };
      function palette() {
        const list = ex.make ? ['#', '\\', '/', 'O'] : [...new Set(slots().flatMap(s => s.o.split('')))];
        chips = list.map(ch => { const [icon, name] = st.lv.stadium ? ['🧱', 'Tope'] : NAMES[ch]; const b = api.button(icon, name, () => { if (st.state !== 'edit') return; api.sfx('tap'); hold(st.hand === ch ? '' : ch); }); b.dataset.p = ch; return b; });
        box.replaceChildren(...chips); hold('');
      }
      function place(s) {
        if (st.lv.stadium) {   // hay un solo tope: al ponerlo en otro hueco se muda
          if (st.picks[s.k]) { st.picks = {}; hold('#'); api.sfx('pop'); }
          else if (st.hand) { st.picks = { [s.k]: '#' }; hold(''); api.sfx('drop'); }
          else { api.sfx('tap'); api.say('Primero toca el tope. Luego toca un hueco.'); }
        } else if (s.o.includes(st.hand)) { st.picks[s.k] = st.hand; hold(''); api.sfx('drop'); }
        else { api.sfx('oops'); api.say('Esa pieza no va en ese hueco.'); }
        st.flash = .25; publish();
      }
      /* último momento en que se podía cambiar algo: justo antes de que dos elecciones distintas empiecen a verse diferentes */
      function decision() {
        const sl = slots(); let all = [{}]; for (const s of sl) all = all.flatMap(p => ['', ...s.o].map(c => ({ ...p, [s.k]: c })));
        const sig = f => JSON.stringify([f.open, f.e.map(e => [e.c, e.r, !!e.gone])]);
        const runs = all.map(p => simulate(st.lv, p).frames.map(sig)), n = Math.max(...runs.map(r => r.length));
        for (let i = 0; i < n; i++) if (runs.some(r => (r[i] || r[r.length - 1]) !== (runs[0][i] || runs[0][runs[0].length - 1]))) return Math.max(0, i - 1);
        return 0;
      }
      function rewind() {
        if (st.state !== 'fail' && !(st.state === 'won' && st.lv.stadium)) return;
        st.t0 = decision(); st.rewound = true; st.state = 'rew'; rew.hidden = true; done.hidden = true; api.sfx('whoosh'); publish();
      }
      function cycle(s) {
        if (st.lv.stadium || st.hand) return place(s);
        const opts = [''].concat(s.o.split('')), i = opts.indexOf(st.picks[s.k] || ''); st.picks[s.k] = opts[(i + 1) % opts.length]; api.sfx('pop'); st.flash = .25; publish();
      }
      function start() {
        if (st.state !== 'edit') return;
        st.run = simulate(st.lv, st.picks); st.tl = motion(st.run); const from = Math.min(st.t0, st.run.frames.length - 1); st.t = st.tl.T[from]; st.ei = st.tl.events.findIndex(e => e.i > from); if (st.ei < 0) st.ei = st.tl.events.length; st.state = 'run'; go.hidden = true; rew.hidden = true; hold(''); api.sfx('tap'); publish();
      }
      function finish() {
        const R = st.run, key = slots().map(s => st.picks[s.k] || '.').join('');
        if (at() && finishStage(R)) return;
        if (!R.won && st.lv.stadium) {   // pausa en la falla: nada se mueve hasta que el niño rebobine
          st.fails++; st.state = 'fail'; rew.hidden = false; publish();
          api.say(R.why === 'afuera' ? 'La barrera sigue cerrada. La pelota se fue de largo. Rebobina y prueba el tope.' : R.why === 'antes' ? 'El camión frenó. La pelota se quedó antes del botón. Rebobina y mueve el tope.' : 'El camión frenó. La pelota pasó el botón y no se quedó encima. Rebobina y mueve el tope.');
          return;
        }
        if (!R.won) {
          st.fails++; st.state = 'fail'; api.sfx('oops'); rew.hidden = false; publish();
          api.say(R.why === 'afuera' ? 'La pelota se cayó afuera. ¿Qué pieza la puede atajar?' : R.why === 'boton' ? 'Nadie apretó el botón. ¿Cómo llega la pelota hasta ahí?' : R.why === 'casi' ? 'El botón funcionó, pero la otra pelota no llegó al aro. Mira su camino.' : 'La pelota se quedó quieta. ¿Qué pieza la puede empujar?');
          return;
        }
        const fresh = !st.ways.includes(key), second = fresh && st.ways.length === 1, fails = st.fails, used = R.used; if (fresh) st.ways.push(key);
        st.state = 'won'; api.sfx('good'); api.best(st.idx + 1); if (path) path.done(); publish();
        api.say(st.lv.stadium ? '¡La barrera se abrió y el camión llegó al estadio!' : second ? '¡Otra forma de lograrlo!' : '¡Entró en el aro! La máquina funcionó.');
        const lv0 = st.lv;
        api.after(2400, () => {
          if (st.lv !== lv0) return;
          const end = () => {
            if (st.lv.stadium) { rew.hidden = false; done.hidden = false; api.say('¿Qué pasa si mueves el tope? Rebobina y prueba.'); return; }
            st.t0 = 0; st.state = 'edit'; st.run = null; go.hidden = false; publish();
            if (st.idx === SET.length - 1) { done.hidden = false; api.say('¡Armaste todas las máquinas! Ahora inventa una en casa.'); }
            else { next.hidden = false; if (st.ways.length === 1) api.say('¿Se puede de otra forma? Cambia una pieza y prueba.'); }
          };
          const last = () => st.rewound ? api.discover('rebobina', '⏪', 'Volver y cambiar una cosa', 'No hace falta empezar de nuevo. Vuelve al momento de antes, cambia una sola cosa y mira qué pasa.', end) : end();
          api.discover('cadena', '🎯', 'Una cosa mueve a la otra', 'En una máquina, cada pieza empuja a la siguiente. Si una falla, todo se detiene.', () => {
            const a = () => fails ? api.discover('pista', '🔁', 'Fallar da pistas', 'Cuando la máquina falla, mira dónde se detuvo. Ahí está la pieza que hay que cambiar.', b) : b();
            const b = () => second ? api.discover('formas', '🔀', 'Hay más de un camino', 'La misma máquina puede funcionar con piezas distintas. No hay una sola respuesta.', c0) : c0();
            const c0 = () => used.includes('push') ? api.discover('empuja', '🧱', 'Empujar para destrabar', 'Una pelota puede empujar la caja que estorbaba. Al quitarla, lo que estaba detenido vuelve a moverse.', c) : c();
            const c = () => used.includes('spring') ? api.discover('resorte', '🌀', 'El resorte devuelve el empujón', 'Al aplastarlo, el resorte guarda fuerza. Luego la suelta y lanza la pelota.', d) : d();
            const d = () => used.includes('fan') ? api.discover('viento', '💨', 'El aire empuja', 'El aire que se mueve empuja las cosas livianas, aunque no lo veas.', e) : e();
            const e = () => used.includes('btn') ? api.discover('boton', '🔴', 'Mover algo desde lejos', 'Un botón puede hacer que algo pase en otro lugar. Así funcionan muchas máquinas.', f) : f();
            const f = () => used.includes('cut') ? api.discover('globo', '🎈', 'El globo suelto sube', 'El globo tiene un gas más liviano que el aire. Si cortas el hilo, sube y levanta cosas livianas.', last) : last();
            a();
          });
        });
      }

      const go = api.button('▶', 'Soltar', start, 'go');
      const prev = api.button('◀', 'Antes', () => { api.sfx('tap'); st.idx = (st.idx + SET.length - 1) % SET.length; load(); });
      const fwd = api.button('▶', 'Otra', () => { api.sfx('tap'); st.idx = (st.idx + 1) % SET.length; load(); });
      const next = api.button('▶', 'Siguiente', () => { api.sfx('tap'); st.idx = (st.idx + 1) % SET.length; load(); }, 'go');
      const done = api.button('🏠', 'Terminar', () => api.home());
      const box = api.el('div', { cls: 'chips' });
      const rew = api.button('⏪', 'Rebobinar', rewind, 'go');
      const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go'); onward.hidden = true;
      if (api.level < 4) { path = api.path(STAGES, goStage); if (api.mark() >= 1 && !path.isDone(0)) path.done(); }   // el estadio es un reto aparte, sin camino
      api.controls.append(...(path ? [path.button] : []), prev, fwd, box, go, rew, next, onward, done);

      /* ---------- dibujo ---------- */
      const line = (ctx, w, col) => { ctx.lineWidth = w || 4; ctx.strokeStyle = col || INK; ctx.lineJoin = ctx.lineCap = 'round'; };
      function piece(ctx, ch, c, r, t, o) {
        const x = X0 + c * CS, y = Y0 + r * CS, m = x + CS / 2; line(ctx);
        if (ch === '#') { ctx.fillStyle = '#c98f52'; A.rr(ctx, x + 2, y + 2, CS - 4, CS - 4, 10); ctx.fill(); ctx.stroke(); line(ctx, 3, '#a66f3a'); ctx.beginPath(); ctx.moveTo(x + 14, y + 26); ctx.lineTo(x + 66, y + 26); ctx.moveTo(x + 14, y + 54); ctx.lineTo(x + 50, y + 54); ctx.stroke(); }
        else if (ch === '\\' || ch === '/') { const l = ch === '\\'; ctx.fillStyle = '#4fb0e8'; ctx.beginPath(); ctx.moveTo(l ? x + 3 : x + CS - 3, y + 3); ctx.lineTo(x + CS - 3, y + CS - 3); ctx.lineTo(x + 3, y + CS - 3); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); const ax = m + (l ? -8 : 8), ay = y + 56, s = l ? 1 : -1; ctx.moveTo(ax + s * 14, ay + 6); ctx.lineTo(ax - s * 6, ay + 6); ctx.lineTo(ax + s * 14, ay - 14); ctx.closePath(); ctx.fill(); }
        else if (ch === 'S') { const k = o && o.spring ? .45 : 1, top = y + CS - 14 - 46 * k; ctx.fillStyle = '#8d99ae'; A.rr(ctx, x + 6, y + CS - 16, CS - 12, 14, 5); ctx.fill(); ctx.stroke(); line(ctx, 5, '#5a6785'); ctx.beginPath(); for (let i = 0; i <= 8; i++) ctx.lineTo(m + (i % 2 ? 20 : -20) * (i && i < 8 ? 1 : 0), y + CS - 16 - (CS - 30 - (top - y)) * i / 8); ctx.stroke(); line(ctx); ctx.fillStyle = '#ffb703'; A.rr(ctx, x + 8, top - 4, CS - 16, 14, 6); ctx.fill(); ctx.stroke(); }
        else if (ch === '@') { ctx.save(); ctx.translate(m, y + 42); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(0, -4, 30, Math.PI, 0); ctx.lineTo(30, 28); ctx.lineTo(12, 28); ctx.lineTo(12, -4); ctx.arc(0, -4, 12, 0, Math.PI, true); ctx.lineTo(-12, 28); ctx.lineTo(-30, 28); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#dfe6f5'; for (const s of [-30, 12]) { ctx.fillRect(s, 16, 18, 12); ctx.strokeRect(s, 16, 18, 12); }
          line(ctx, 3, '#b388eb'); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const p = (t * .9 + i / 2) % 1; ctx.globalAlpha = p; ctx.beginPath(); ctx.arc(0, 0, 44 + (1 - p) * 40, s > 0 ? -.4 : Math.PI - .4, s > 0 ? .4 : Math.PI + .4); ctx.stroke(); } ctx.globalAlpha = 1; ctx.restore(); }
        else if (ch === 'B') { ctx.fillStyle = '#8d99ae'; A.rr(ctx, x + 2, y + 2, CS - 4, CS - 4, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = o && o.open ? '#2fbf71' : '#e63946'; A.rr(ctx, x + 16, y - (o && o.open ? 2 : 14), CS - 32, 18, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(m, y + 44, 9, 0, 7); ctx.fill(); ctx.stroke(); }
        else if (ch === 'H') { const down = o && o.down; ctx.fillStyle = '#c98f52'; A.rr(ctx, x + 2, y + 2, CS - 4, CS - 4, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = down ? '#2fbf71' : '#e63946'; A.rr(ctx, x + 10, y - (down ? 4 : 14), CS - 20, 18, 8); ctx.fill(); ctx.stroke(); }
        else if (ch === 'E') { ctx.fillStyle = '#d9c3f5'; A.rr(ctx, x - 8, y + 4, CS + 8, CS - 6, 22); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; A.rr(ctx, x + 16, y + 40, 40, CS - 42, 14); ctx.fill(); for (const fx of [x + 10, x + 60]) { ctx.beginPath(); ctx.moveTo(fx, y + 8); ctx.lineTo(fx, y - 26); ctx.stroke(); ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(fx, y - 26); ctx.lineTo(fx + 20, y - 18); ctx.lineTo(fx, y - 10); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
        else if (ch === 'D') { ctx.fillStyle = '#b388eb'; A.rr(ctx, x + 18, y + 2, CS - 36, CS - 4, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(m, y + 40, 7, 0, 7); ctx.fill(); ctx.stroke(); }
        else if (ch === '>' || ch === '<') { const s = ch === '>' ? 1 : -1; ctx.fillStyle = '#2ec4b6'; A.rr(ctx, x + 6, y + 6, CS - 12, CS - 12, 14); ctx.fill(); ctx.stroke(); ctx.save(); ctx.translate(m, y + 40); ctx.rotate(t * 9 * s); ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.ellipse(0, -13, 8, 14, 0, 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(m, y + 40, 5, 0, 7); ctx.fill();
          line(ctx, 4, '#7fd6f0'); for (let i = 0; i < 3; i++) { const p = (t * 1.6 + i / 3) % 1, wx = m + s * (48 + p * 150); ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.moveTo(wx, y + 22 + i * 18); ctx.lineTo(wx + s * 22, y + 22 + i * 18); ctx.stroke(); } ctx.globalAlpha = 1; }
        else if (ch === 'O') { line(ctx, 3, '#8d99ae'); ctx.beginPath(); for (let i = 0; i <= 4; i++) { ctx.moveTo(x + 10 + i * 15, y + 22); ctx.lineTo(x + 22 + i * 9, y + CS - 6); } ctx.moveTo(x + 14, y + 42); ctx.lineTo(x + 66, y + 42); ctx.moveTo(x + 19, y + 60); ctx.lineTo(x + 61, y + 60); ctx.stroke(); line(ctx, 8, '#ff7f50'); ctx.beginPath(); ctx.ellipse(m, y + 20, 34, 10, 0, 0, 7); ctx.stroke(); line(ctx, 3); ctx.beginPath(); ctx.ellipse(m, y + 20, 38, 14, 0, 0, 7); ctx.stroke(); }
        else if (ch === 'X') { const a = o && o.open ? .04 : .4 + Math.sin(t * 3) * .1, lf = o && o.left; ctx.save(); ctx.translate(lf ? x + 26 : x + CS - 26, y + 40); ctx.scale(lf ? -1 : 1, 1);
          for (const k of [1, -1]) { ctx.save(); ctx.rotate(k * a); line(ctx, 3); ctx.fillStyle = '#dfe6f5'; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(58, k * -5); ctx.lineTo(2, k * 10); ctx.closePath(); ctx.fill(); ctx.stroke(); line(ctx, 7, '#e63946'); ctx.beginPath(); ctx.arc(-18, k * 13, 12, 0, 7); ctx.stroke(); ctx.restore(); } ctx.restore(); }
      }
      function ball(ctx, x, y, i, a, rot, sq) { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y + 38); ctx.scale(1 + sq, 1 - sq); ctx.translate(0, -26); line(ctx); ctx.fillStyle = ['#e63946', '#3aa0e8', '#2fbf71'][i % 3]; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.stroke(); ctx.save(); ctx.rotate(-(rot || 0)); line(ctx, 7, 'rgba(255,255,255,.85)'); ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(0, 9, 22, 0); ctx.stroke(); ctx.restore(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(-9, -9, 7, 0, 7); ctx.fill(); ctx.restore(); }

      const LABEL = 'Una máquina a medio armar con rampas, pisos, una pelota y un aro. Toca los huecos con signo de pregunta para cambiar la pieza y luego el botón Soltar';
      const down = (x, y) => {
        if (st.state === 'fail') { const c0 = Math.floor((x - X0) / CS), r0 = Math.floor((y - Y0) / CS); if (slots().some(s => s.c === c0 && s.r === r0)) rewind(); return; }   // tocar un hueco en pausa también rebobina
        if (st.state !== 'edit') return;
        const c = Math.floor((x - X0) / CS), r = Math.floor((y - Y0) / CS), s = slots().find(s => s.c === c && s.r === r);
        if (at() === 1) { if (c >= 0 && c < W && r >= 0 && r < H) { ex.guess = [c, r]; start(); go.hidden = true; } return; }
        if (ex.make) return build(c, r);
        if (s) return cycle(s);
        const k = kindsOf(st.lv); if (rest().e.some((e, i) => k[i] === 'ball' && e.c === c && e.r === r)) start();
      };
      /* avanza el tiempo y arma lo que se ve ahora; lo pintan la vista plana o la 3D (vista3d.js) */
      const SOUND = { spring: 'boing', btn: 'pop', cut: 'snip', fan: 'whoosh', push: 'drop', out: 'oops', iman: 'whoosh', win: 'good', honk: 'honk', land: 'drop' };
      function step(dt) {
        st.flash = Math.max(0, st.flash - dt);
        if (st.run) {
          if (st.state !== 'rew' && st.state !== 'edit') {
            st.t = Math.min(st.tl.end + .6, st.t + dt);
            while (st.ei < st.tl.events.length && st.tl.events[st.ei].t <= st.t) api.sfx(SOUND[st.tl.events[st.ei++].e] || 'tap');
            if (st.state === 'run' && st.t >= st.tl.end) finish();
          }
          if (st.state === 'rew') { const back = st.tl.T[Math.min(st.t0, st.tl.T.length - 1)]; st.t = Math.max(back, st.t - dt * 3.2); if (st.t <= back) { st.state = 'edit'; st.run = null; go.hidden = false; publish(); api.say(st.lv.stadium ? 'La pelota está por pasar. Toca el tope, ponlo en un hueco y suelta.' : 'Aquí todavía se puede cambiar. Cambia una pieza y suelta.'); } }
        }
        const pose = st.run ? st.tl.at(st.t) : motion({ frames: [rest()], kinds: kindsOf(st.lv) }).at(0);
        const dots = at() > 0 && at() < 4 ? ex.list.map((_, i) => i < ex.i || (i === ex.i && st.state === 'won') ? 1 : i === ex.i ? 0 : -1) : [];
        return { lv: st.lv, picks: st.picks, state: st.state, flash: st.flash, pose, dots, guess: at() === 1 ? ex.guess : null };
      }
      let scene = null, gone = false;
      const flat = () => api.scene({
        label: LABEL, down,
        draw(ctx, t, dt) {
          const V = step(dt);
          ctx.fillStyle = '#fdf6e3'; ctx.fillRect(0, 0, 1000, 600); ctx.fillStyle = '#eadfc4'; for (let r = 0; r <= 7; r++) for (let c = 0; c <= 12; c++) { ctx.beginPath(); ctx.arc(X0 + c * CS, Y0 + r * CS, 3, 0, 7); ctx.fill(); }
          const lv = V.lv, P = V.pose, open = P.open > .5;
          /* cable del botón a lo que mueve */
          let bt = null; const tg = []; lv.map.forEach((row, r) => row.split('').forEach((ch, c) => { if (ch === 'B' || ch === 'H') bt = [c, r]; if (ch === 'D' || ch === 'X') tg.push([c, r]); }));
          if (bt) { line(ctx, 4, open ? '#2fbf71' : '#c3b79a'); ctx.setLineDash([4, 12]); for (const g of tg) { ctx.beginPath(); ctx.moveTo(cx(bt[0]), cy(bt[1]) + 30); ctx.lineTo(cx(bt[0]), Y0 + 7 * CS - 6); ctx.lineTo(cx(g[0]) + 34, Y0 + 7 * CS - 6); ctx.lineTo(cx(g[0]) + 34, cy(g[1]) + 20); ctx.stroke(); } ctx.setLineDash([]); }
          const strings = [];
          lv.map.forEach((row, r) => row.split('').forEach((ch, c) => {
            const sl = lv.slots[ch];
            if (sl) { const p = st.picks[ch]; if (p) piece(ctx, p, c, r, t, { spring: !!P.springs[c + ',' + r] });
              if (V.state === 'edit' || !p) { const x = X0 + c * CS, y = Y0 + r * CS; ctx.setLineDash([9, 8]); line(ctx, 4, '#e07a1f'); A.rr(ctx, x + 3 - st.flash * 12, y + 3 - st.flash * 12, CS - 6 + st.flash * 24, CS - 6 + st.flash * 24, 12); if (!p) { ctx.fillStyle = 'rgba(255,214,10,.25)'; ctx.fill(); } ctx.stroke(); ctx.setLineDash([]); if (!p) { ctx.font = '800 44px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e07a1f'; ctx.fillText('?', x + CS / 2, y + 56); } }
              return; }
            if (ch === '|') strings.push([c, r]);
            else if (ch === 'D') { if (!open) piece(ctx, ch, c, r, t); }
            else if (ch === 'X') piece(ctx, ch, c, r, t, { open, left: lv.map[r][c - 1] === '|' });
            else if (ch !== '.') piece(ctx, ch, c, r, t, { open, spring: !!P.springs[c + ',' + r], down: open || (ch === 'H' && !!P.ents[0] && Math.abs(P.ents[0].x - c) < .3 && Math.abs(P.ents[0].y - r + 1) < .2) });
          }));
          let nb = 0;
          P.ents.forEach(a => {
            const kind = a.kind, x = cx(a.x), y = cy(a.y);
            if (kind === 'ball') { const n = nb++; if (a.alpha > 0) ball(ctx, x, y, n, a.alpha, a.rot, a.sq); }
            else if (kind === 'bal') { line(ctx, 3); if (!open && strings.length) { const bot = Math.max(...strings.map(s => s[1])); ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.quadraticCurveTo(x + Math.sin(t * 2) * 6, (y + cy(bot)) / 2 + 30, x, Y0 + (bot + 1) * CS); ctx.stroke(); }
              else { ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.quadraticCurveTo(x + Math.sin(t * 5) * 8, y + 50, x + Math.sin(t * 4) * 5, y + 66); ctx.stroke(); }
              line(ctx); ctx.fillStyle = '#ff5d73'; ctx.beginPath(); ctx.ellipse(x, y - 2 + Math.sin(t * 2.5) * 2, 30, 34, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 6, y + 36); ctx.lineTo(x + 6, y + 36); ctx.lineTo(x, y + 28); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(x - 11, y - 14, 6, 10, -.4, 0, 7); ctx.fill(); }
            else if (kind === 'truck') { const by = Y0 + 7 * CS - 2, braked = st.state === 'fail'; A.truck(ctx, x, by, .72, '#e63946', a.x * 3, braked ? .07 : 0); if (braked) { ctx.font = '800 40px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText('📢 ¡Bip!', x - 130, by - 18 - Math.abs(Math.sin(t * 5)) * 8); } }
            else if (a.ramp) { const lf = a.ramp === '\\'; line(ctx); ctx.fillStyle = '#f2d7a6'; ctx.beginPath(); ctx.moveTo(lf ? x - 37 : x + 37, y - 37); ctx.lineTo(x + 37, y + 37); ctx.lineTo(x - 37, y + 37); ctx.closePath(); ctx.fill(); ctx.stroke(); }
            else { line(ctx); ctx.fillStyle = '#f2d7a6'; A.rr(ctx, x - 34, y - 34, 68, 68, 6); ctx.fill(); ctx.stroke(); line(ctx, 3, '#b08a4f'); ctx.beginPath(); ctx.moveTo(x - 34, y - 12); ctx.lineTo(x + 34, y - 12); ctx.moveTo(x, y - 34); ctx.lineTo(x, y - 12); ctx.stroke(); }
          });
          if (V.guess) { ctx.setLineDash([10, 8]); line(ctx, 6, '#e63946'); A.rr(ctx, X0 + V.guess[0] * CS + 6, Y0 + V.guess[1] * CS + 6, CS - 12, CS - 12, 14); ctx.stroke(); ctx.setLineDash([]); }
          V.dots.forEach((d, i) => { ctx.beginPath(); ctx.arc(960 - (V.dots.length - 1 - i) * 34, 24, 11, 0, 7); ctx.fillStyle = d > 0 ? '#2fbf71' : d === 0 ? '#ffd60a' : '#fff'; ctx.fill(); line(ctx, 3); ctx.stroke(); });
          if (st.state === 'won') { const n = 14; for (let i = 0; i < n; i++) { const hx = 500 + Math.cos(i * 2.4 + t) * (120 + i * 22), hy = 300 + Math.sin(i * 1.7 + t * 1.3) * (60 + i * 14); ctx.fillStyle = ['#ffd60a', '#ff7f50', '#2fbf71', '#3aa0e8'][i % 4]; ctx.beginPath(); ctx.arc(hx, hy, 7, 0, 7); ctx.fill(); } }
        }
      });
      if (at()) goStage(); else load();
      const flat2d = () => { if (!gone && api.alive() && !scene) scene = flat(); };
      const can3d = (() => { try { return !window.WE_NO3D && !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } })();
      if (can3d) WE.need('vendor/three.min.js', 'shared/tres.js', 'games/maquina/vista3d.js').then(() => { if (gone || !api.alive()) return; if (!WE.tres.supported()) return flat2d(); scene = WE.maquina3d(api.stage, { label: LABEL, down, step }); }).catch(flat2d);
      else flat2d();
      return { destroy() { gone = true; if (scene) scene.destroy(); } };
    }
  });
})();
