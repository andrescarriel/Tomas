/* La máquina loca en 3D (WE.maquina3d): un taller de madera, metal y goma que dibuja lo que game.js le entrega en cada cuadro.
   No decide nada: el resultado lo da simulate() y el movimiento motion() (game.js).
   La cámara mira de frente al tablero, así que en el plano z=0 la imagen coincide con la vista plana de 1000×600 y los toques son los mismos. */
(() => {
  const WE = window.WE;
  const BALLS = ['#e63946', '#2f8fe0', '#22a861'];
  WE.maquina3d = function (host, h) {
    const D = 15, EY = 3.2, N = 1;
    const t3 = WE.tres.create(host, {
      label: h.label, ratio: true, fov: 30, exposure: 1.02,
      down: p => h.down((p.x + 1) / 2 * 1000, (1 - p.y) / 2 * 600),
      /* encuadre fijo: el rectángulo del tablero (12,5 × 7,5 a z=0) llena la imagen aunque la cámara mire desde un poco más arriba */
      frame(cam) { const k = N / D; cam.projectionMatrix.makePerspective(-6.25 * k, 6.25 * k, (3.75 - EY) * k, (-3.75 - EY) * k, N, 60); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
    });
    const T = t3.T, scene = t3.scene, cam = t3.camera;
    cam.position.set(0, EY, D); cam.rotation.set(0, 0, 0);
    /* cuarto de taller reflejado en lo que brilla */
    const env = t3.own(new T.CanvasTexture(WE.tres.canvas(128, 64, x => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#dff0ff'); g.addColorStop(.45, '#fff6df'); g.addColorStop(.55, '#b98d5c'); g.addColorStop(1, '#4b3320'); x.fillStyle = g; x.fillRect(0, 0, 128, 64); x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(18, 6, 22, 16); x.fillRect(78, 10, 14, 12); })));
    env.mapping = T.EquirectangularReflectionMapping; env.colorSpace = T.SRGBColorSpace; scene.environment = env; scene.environmentIntensity = .55;
    scene.add(new T.HemisphereLight('#fff6e8', '#8a6a48', 1.15));
    const sun = new T.DirectionalLight('#fff1d6', 2.1); sun.position.set(-5, 7, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 30 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5; scene.add(sun);

    /* ---------- materiales y formas compartidas ---------- */
    const woodT = t3.tex('wood', 1, 1), grainT = t3.tex('grain', 2, 2);
    const M = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .6, metalness: 0 }, o));
    const P = (color, o) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: .3, clearcoat: .8, clearcoatRoughness: .25 }, o));
    const mat = {
      wall: M('#e3c795', { map: t3.tex('wood', 1.4, 1.2), roughness: .9 }), frame: M('#9a6331', { map: woodT, roughness: .7 }), wood: M('#d09450', { map: woodT, roughness: .65 }), wood2: M('#ffe0a0', { map: woodT, roughness: .55 }), groove: M('#8a5a2b', { roughness: .8 }),
      peg: M('#c7ab7d', { roughness: .9 }), slope: P('#3f9fdc', { clearcoat: .6 }), white: M('#ffffff', { roughness: .5 }), steel: M('#c3ccd8', { metalness: .85, roughness: .28 }), dark: M('#3a4460', { metalness: .4, roughness: .45 }),
      red: P('#e63946'), green: P('#22b366'), orange: P('#ff7a3d'), yellow: P('#ffc015'), purple: P('#a77ae0'), teal: P('#22a99c'), lilac: M('#d9c3f5', { roughness: .7 }), rubber: M('#2b2f3a', { roughness: .92, map: grainT }),
      glass: P('#bfe3ff', { transparent: true, opacity: .55, roughness: .08 }), string: M('#5d5240', { roughness: .9 }), cableOff: M('#b29f78'), cableOn: M('#22c46b', { emissive: '#22c46b', emissiveIntensity: .7 }),
      wind: new T.MeshBasicMaterial({ color: '#35b7e6', transparent: true, opacity: .75, depthWrite: false, toneMapped: false }), pull: new T.MeshBasicMaterial({ color: '#a77ae0', transparent: true, opacity: .6, depthWrite: false })
    };
    const shape = (pts) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; };
    const rrect = (w, hh, r) => { const s = new T.Shape(), x = -w / 2, y = -hh / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + hh - r); s.quadraticCurveTo(x + w, y + hh, x + w - r, y + hh); s.lineTo(x + r, y + hh); s.quadraticCurveTo(x, y + hh, x, y + hh - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
    const solidify = (s, depth, bevel) => { const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return g; };
    class Helix extends T.Curve { getPoint(u, v = new T.Vector3()) { const a = u * Math.PI * 9; return v.set(Math.cos(a) * .24, u, Math.sin(a) * .24); } }
    const G = {
      block: solidify(rrect(.96, .96, .14), .7, .05), rampR: solidify(shape([[-.47, .47], [.47, -.47], [-.47, -.47]]), .7, .045), rampL: solidify(shape([[.47, .47], [.47, -.47], [-.47, -.47]]), .7, .045),
      box: solidify(rrect(.84, .84, .07), .72, .045), lrampR: solidify(shape([[-.45, .45], [.45, -.45], [-.45, -.45]]), .6, .04), lrampL: solidify(shape([[.45, .45], [.45, -.45], [-.45, -.45]]), .6, .04),
      bar: solidify(rrect(.78, .1, .04), .06, .02), ball: new T.SphereGeometry(.325, 40, 28), balloon: new T.SphereGeometry(.38, 32, 24), knot: new T.ConeGeometry(.08, .12, 12),
      cap: new T.CylinderGeometry(.25, .28, .2, 28), base: solidify(rrect(.92, .24, .08), .7, .03), coil: new T.TubeGeometry(new Helix(), 120, .045, 8), plate: solidify(rrect(.74, .13, .06), .62, .025),
      hoop: new T.TorusGeometry(.43, .065, 14, 48), net: new T.CylinderGeometry(.4, .25, .62, 14, 4, true), housing: solidify(rrect(.86, .86, .2), .45, .04), blade: solidify(rrect(.17, .34, .08), .05, .012), hub: new T.CylinderGeometry(.08, .08, .16, 20),
      uMag: new T.TorusGeometry(.28, .13, 18, 32, Math.PI), leg: new T.CylinderGeometry(.13, .13, .26, 20), tip: new T.CylinderGeometry(.135, .135, .14, 20), ring: new T.TorusGeometry(.5, .02, 8, 32, 1.3),
      door: solidify(rrect(.46, .96, .08), .55, .03), knob: new T.SphereGeometry(.08, 16, 12), arch: solidify(rrect(1.08, .92, .3), .6, .05), mouth: solidify(rrect(.5, .52, .2), .06, .02), pole: new T.CylinderGeometry(.028, .028, .5, 8), flag: solidify(shape([[0, 0], [.3, -.1], [0, -.2]]), .03, .006),
      blade2: solidify(shape([[-.05, .02], [.74, .05], [.02, -.11]]), .05, .012), loop: new T.TorusGeometry(.15, .045, 10, 24),
      cargo: solidify(rrect(1.05, .66, .07), .66, .04), cab: solidify(shape([[-.3, -.33], [.32, -.33], [.32, .02], [.12, .33], [-.3, .33]]), .66, .05), pane: solidify(shape([[-.1, .02], [.19, .02], [.05, .24], [-.1, .24]]), .02, .004), wheel: new T.CylinderGeometry(.21, .21, .14, 24), rim: new T.CylinderGeometry(.09, .09, .16, 16),
      post: new T.BoxGeometry(1, 1, 1), peg: new T.CylinderGeometry(.035, .035, .04, 8), puff: new T.SphereGeometry(.09, 8, 6), chip: new T.PlaneGeometry(.16, .1), dot: new T.SphereGeometry(.13, 16, 12)
    };
    const mesh = (g, m, x, y, z, cast) => { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = cast !== false; o.receiveShadow = true; return o; };
    const X = c => c - 5.5, Y = r => 3 - r;

    /* ---------- el tablero ---------- */
    const wall = mesh(new T.PlaneGeometry(16, 11), mat.wall, 0, 0, -.62, false); scene.add(wall);
    { const pegs = new T.InstancedMesh(G.peg, mat.peg, 13 * 8), o = new T.Object3D(); o.rotation.x = Math.PI / 2; let i = 0; for (let r = 0; r <= 7; r++) for (let c = 0; c <= 12; c++) { o.position.set(c - 6, 3.5 - r, -.6); o.updateMatrix(); pegs.setMatrixAt(i++, o.matrix); } scene.add(pegs); }
    for (const [w, hh, x, y] of [[12.5, .2, 0, 3.66], [12.5, .2, 0, -3.66], [.2, 7.5, -6.16, 0], [.2, 7.5, 6.16, 0]]) { const b = mesh(G.post, mat.frame, x, y, -.3); b.scale.set(w, hh, .7); scene.add(b); }

    /* ---------- piezas fijas y piezas elegidas ---------- */
    function tri(g, ch) { const l = ch === '\\'; g.add(mesh(l ? G.rampR : G.rampL, mat.slope)); const a = mesh(G.lrampR, mat.white, l ? -.16 : .16, -.17, .4, false); a.scale.set(l ? .22 : -.22, .22, .06); g.add(a); }
    const MAKE = {
      '#': g => { g.add(mesh(G.block, mat.wood)); for (const [y, x, w] of [[.17, 0, 1], [-.17, -.1, .72]]) { const b = mesh(G.bar, mat.groove, x * .78, y, .41, false); b.scale.set(w, .45, .4); g.add(b); } },
      '\\': g => tri(g, '\\'), '/': g => tri(g, '/'),
      S: g => { g.add(mesh(G.base, mat.steel, 0, -.38)); const coil = mesh(G.coil, mat.dark, 0, -.3), top = mesh(G.plate, mat.yellow, 0, .28); g.add(coil, top); g.userData.spring = k => { const len = .54 * (1 - .55 * k); coil.scale.y = len; top.position.y = -.3 + len + .05; }; g.userData.spring(0); },
      '@': g => { const u = mesh(G.uMag, mat.red, 0, .04); g.add(u); for (const s of [-1, 1]) { g.add(mesh(G.leg, mat.red, s * .28, -.09)); g.add(mesh(G.tip, mat.steel, s * .28, -.29)); }
        const rings = [-1, 1].flatMap(s => [0, 1].map(i => { const m = mesh(G.ring, mat.pull, 0, -.02, .1, false); m.rotation.z = s > 0 ? -.65 : Math.PI - .65; g.add(m); return { m, i }; }));
        g.userData.tick = t => rings.forEach(({ m, i }) => { const p = (t * .9 + i / 2) % 1; m.scale.setScalar(1.55 - p * .75); m.visible = p > .08; }); },
      O: g => { const ring = mesh(G.hoop, mat.orange, 0, .22); ring.rotation.x = Math.PI / 2; const net = mesh(G.net, new T.MeshBasicMaterial({ color: '#f4f7ff', wireframe: true }), 0, -.11, 0, false); g.add(ring, net); },
      '>': g => fan(g, 1), '<': g => fan(g, -1),
      B: g => button(g, false), H: g => button(g, true),
      D: g => { const panel = new T.Group(); panel.add(mesh(G.door, mat.purple, 0, -.48)); panel.add(mesh(G.knob, mat.yellow, .05, -.5, .33)); panel.position.y = .48; g.add(panel); g.userData.open = k => { panel.scale.y = 1 - .9 * k; }; },
      E: g => { g.add(mesh(G.arch, mat.lilac, -.04, 0)); g.add(mesh(G.mouth, mat.dark, -.04, -.18, .34)); for (const x of [-.4, .34]) { g.add(mesh(G.pole, mat.dark, x, .7)); const f = mesh(G.flag, mat.yellow, x, .95); g.add(f); (g.userData.flags = g.userData.flags || []).push(f); } g.userData.tick = t => g.userData.flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 4 + i) * .5; }); },
      X: g => { const s = new T.Group(); const arms = [1, -1].map(k => { const a = new T.Group(); a.add(mesh(G.blade2, mat.steel, 0, 0, k * .04)); const l = mesh(G.loop, mat.red, -.26, -.15, k * .04); a.add(l); a.scale.y = k; s.add(a); return { a, k }; }); s.add(mesh(G.knob, mat.dark, 0, 0, .1)); g.add(s);
        g.userData.cut = (open, t, left) => { s.scale.x = left ? -1 : 1; s.position.x = left ? -.18 : .18; const a = open > .5 ? .03 : .42 + Math.sin(t * 3) * .1; arms.forEach(({ a: n, k }) => { n.rotation.z = k * a; }); }; }
    };
    function fan(g, s) { g.add(mesh(G.housing, mat.teal, 0, 0, -.14)); const rotor = new T.Group(); for (let i = 0; i < 3; i++) { const arm = new T.Group(); arm.add(mesh(G.blade, mat.white, 0, .18)); arm.rotation.z = i * Math.PI * 2 / 3; rotor.add(arm); } const hub = mesh(G.hub, mat.dark); hub.rotation.x = Math.PI / 2; rotor.add(hub); rotor.position.z = .17; g.add(rotor);
      const air = [0, 1, 2].map(i => { const m = mesh(G.post, mat.wind, 0, .2 - i * .2, .1, false); g.add(m); return m; });
      g.userData.tick = t => { rotor.rotation.z = -t * 11 * s; air.forEach((m, i) => { const p = (t * 1.5 + i / 3) % 1; m.position.x = s * (.55 + p * 1.8); m.scale.set(.42 * Math.sin(p * Math.PI) + .01, .055, .055); }); }; }
    function button(g, heavy) { g.add(mesh(G.block, heavy ? mat.wood : mat.steel)); const cap = mesh(G.cap, mat.red, 0, .55); g.add(cap); if (!heavy) { const d = mesh(G.knob, mat.white, 0, -.05, .42); g.add(d); } if (heavy) cap.scale.set(1.3, 1, 1.3); g.userData.press = k => { cap.position.y = .55 - .14 * k; cap.material = k > .5 ? mat.green : mat.red; }; }

    /* marcas de hueco: borde punteado y «?» */
    const mark = q => t3.own(new T.CanvasTexture(WE.tres.canvas(128, 128, x => { x.strokeStyle = '#d9620a'; x.lineWidth = 9; x.setLineDash([16, 11]); x.beginPath(); x.roundRect(5, 5, 118, 118, 18); if (q) { x.fillStyle = 'rgba(255,224,40,.55)'; x.fill(); } x.stroke(); if (q) { x.setLineDash([]); x.font = '900 78px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.strokeStyle = '#fff'; x.strokeText('?', 64, 70); x.fillStyle = '#d96c0b'; x.fillText('?', 64, 70); } })));
    const markMat = q => new T.MeshBasicMaterial({ map: q, transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
    const mQ = markMat(mark(true)), mD = markMat(mark(false)), plane = new T.PlaneGeometry(1, 1);
    const guessTex = t3.own(new T.CanvasTexture(WE.tres.canvas(128, 128, x => { x.strokeStyle = '#e63946'; x.lineWidth = 12; x.setLineDash([22, 14]); x.beginPath(); x.roundRect(8, 8, 112, 112, 24); x.stroke(); })));
    const guess = mesh(plane, markMat(guessTex), 0, 0, .5, false); guess.visible = false; scene.add(guess);

    let board = new T.Group(), sig = '', slots = [], statics = [], strings = [], cable = [], buttonAt = null; scene.add(board);
    function rebuild(V) {
      scene.remove(board); board = new T.Group(); scene.add(board); slots = []; statics = []; strings = []; cable = []; buttonAt = null; const targets = [];
      V.lv.map.forEach((row, r) => row.split('').forEach((ch, c) => {
        const isSlot = !!V.lv.slots[ch], p = isSlot ? V.picks[ch] : ch;
        if (isSlot) { const m = mesh(plane, mQ, X(c), Y(r), .46, false); m.renderOrder = 3; board.add(m); slots.push({ m, empty: !V.picks[ch] }); }
        if (p === '|') strings.push([c, r]);
        if (p === 'B' || p === 'H') buttonAt = [c, r]; if (p === 'D' || p === 'X') targets.push([c, r]);
        if (p && MAKE[p]) { const g = new T.Group(); g.position.set(X(c), Y(r), 0); MAKE[p](g); board.add(g); statics.push({ g, ch: p, c, r, left: V.lv.map[r][c - 1] === '|' }); }
      }));
      if (buttonAt) for (const [c, r] of targets) { const pts = [[X(buttonAt[0]), Y(buttonAt[1]) - .4], [X(buttonAt[0]), -3.44], [X(c) + .42, -3.44], [X(c) + .42, Y(r) - .25]];
        for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], m = mesh(G.post, mat.cableOff, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -.55, false); m.scale.set(Math.abs(b[0] - a[0]) + .06, Math.abs(b[1] - a[1]) + .06, .06); board.add(m); cable.push(m); } }
    }

    /* ---------- lo que se mueve ---------- */
    const ballTex = color => t3.own(new T.CanvasTexture(WE.tres.canvas(256, 128, x => { x.fillStyle = color; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.fillRect(0, 56, 256, 16); for (const u of [64, 192]) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? 9 : 22; x.lineTo(u + Math.sin(a) * rr, 30 - Math.cos(a) * rr); } x.fill(); } })));
    const ballMats = BALLS.map(c => { const t = ballTex(c); t.colorSpace = T.SRGBColorSpace; return P('#ffffff', { map: t, roughness: .22, clearcoat: 1 }); });
    const balloonMat = P('#ff5470', { transparent: true, opacity: .93, roughness: .15, clearcoat: 1, sheen: .6, sheenColor: '#ffd0da' });
    let movers = new T.Group(), ksig = '', list = []; scene.add(movers);
    function makeMovers(ents) {
      scene.remove(movers); movers = new T.Group(); scene.add(movers); let nb = 0;
      list = ents.map(e => {
        const g = new T.Group(), o = { g, kind: e.kind }; movers.add(g);
        if (e.kind === 'ball') { o.body = mesh(G.ball, ballMats[nb++ % 3]); o.body.rotation.order = 'ZXY'; o.body.rotation.x = Math.PI / 2 * .35; g.add(o.body); }
        else if (e.kind === 'bal') { const b = mesh(G.balloon, balloonMat); b.scale.set(1, 1.16, .9); const k = mesh(G.knot, balloonMat, 0, -.47); g.add(b, k); o.str = mesh(G.post, mat.string, 0, 0, 0); movers.add(o.str); o.drop = mesh(G.post, mat.string, 0, 0, 0); o.drop.visible = false; movers.add(o.drop); }
        else if (e.kind === 'truck') { const body = new T.Group(); body.add(mesh(G.cargo, mat.red, -.34, .02)); body.add(mesh(G.cab, mat.yellow, .53, -.04)); body.add(mesh(G.pane, mat.glass, .53, -.04, .36, false)); g.add(body); o.body = body;
          o.wheels = [-.66, -.14, .55].map(x => { const w = new T.Group(); const t = mesh(G.wheel, mat.rubber), r = mesh(G.rim, mat.steel); t.rotation.x = r.rotation.x = Math.PI / 2; const s = mesh(G.post, mat.dark, 0, 0, .085, false); s.scale.set(.15, .03, .02); w.add(t, r, s); w.position.set(x, -.34, .36); g.add(w); return w; }); g.scale.setScalar(1.02); }
        else if (e.ramp) { const lf = e.ramp === '\\'; g.add(mesh(lf ? G.lrampR : G.lrampL, mat.wood2)); const edge = mesh(G.bar, mat.frame, 0, 0, .36, false); edge.rotation.z = lf ? -Math.PI / 4 : Math.PI / 4; edge.scale.set(1.55, .9, .5); g.add(edge); }
        else { g.add(mesh(G.box, mat.wood2)); for (const a of [Math.PI / 4, -Math.PI / 4]) { const b = mesh(G.bar, mat.frame, 0, 0, .41, false); b.rotation.z = a; b.scale.set(1.1, .8, .5); g.add(b); } for (const y of [.33, -.33]) { const b = mesh(G.bar, mat.frame, 0, y, .41, false); b.scale.set(1, .8, .5); g.add(b); } }
        return o;
      });
    }
    const stick = (m, ax, ay, bx, by, w) => { const dx = bx - ax, dy = by - ay; m.position.set((ax + bx) / 2, (ay + by) / 2, 0); m.scale.set(w, Math.max(.001, Math.hypot(dx, dy)), w); m.rotation.z = Math.atan2(-dx, dy); };

    /* polvo al golpear, papelitos al ganar y puntos de avance */
    const dustMat = new T.MeshBasicMaterial({ color: '#f6e7c8', transparent: true, opacity: .7, depthWrite: false });
    const puffs = Array.from({ length: 24 }, () => { const m = new T.Mesh(G.puff, dustMat); m.visible = false; scene.add(m); return m; });
    const colors = ['#ffd60a', '#ff7f50', '#2fbf71', '#3aa0e8', '#a77ae0'].map(c => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }));
    const confetti = Array.from({ length: 60 }, (_, i) => { const m = new T.Mesh(G.chip, colors[i % 5]); m.visible = false; scene.add(m); return { m, x: 0, y: 0, vx: 0, vy: 0, a: i }; });
    let winT = 0;
    const dots = Array.from({ length: 5 }, () => { const m = mesh(G.dot, mat.white, 0, 3.3, .5, false); m.visible = false; scene.add(m); return m; });
    const honk = document.createElement('div'); honk.textContent = '📢 ¡Bip!'; honk.style.cssText = 'position:absolute;font-weight:800;font-size:2.4em;color:#16264a;display:none;transform:translate(-50%,-100%);white-space:nowrap;text-shadow:0 0 4px #fff,0 0 8px #fff'; t3.hud.appendChild(honk);
    let low = false; t3.onQuality(q => { low = q < 2; });

    t3.loop((t, dt) => {
      const V = h.step(dt), P0 = V.pose;
      const s = V.lv.map.join() + '|' + Object.entries(V.picks).join(); if (s !== sig) { sig = s; rebuild(V); }
      const k = P0.ents.map(e => e.kind + (e.ramp || '')).join(); if (k !== ksig) { ksig = k; makeMovers(P0.ents); }
      for (const { m, empty } of slots) { m.visible = V.state === 'edit' || empty; m.material = empty ? mQ : mD; m.scale.setScalar(1 + V.flash * .7 + (empty ? Math.sin(t * 3.5) * .025 : 0)); }
      for (const p of statics) { const u = p.g.userData; if (u.tick) u.tick(t); if (u.spring) u.spring(P0.springs[p.c + ',' + p.r] || 0);
        if (u.press) { const b = P0.ents[0]; u.press(p.ch === 'B' ? P0.open : Math.max(P0.open, b && Math.abs(b.x - p.c) < .3 && Math.abs(b.y - p.r + 1) < .2 ? 1 : 0)); }
        if (u.open) u.open(P0.open); if (u.cut) u.cut(P0.open, t, p.left); }
      for (const m of cable) m.material = P0.open > .5 ? mat.cableOn : mat.cableOff;
      P0.ents.forEach((e, i) => {
        const o = list[i], g = o.g, x = X(e.x), y = Y(e.y);
        if (o.kind === 'ball') { g.visible = e.alpha > .05; g.position.set(x, y - .15 - e.sq * .28, 0); g.scale.set(1 + e.sq, 1 - e.sq, 1 + e.sq).multiplyScalar(.4 + .6 * e.alpha); o.body.rotation.z = e.rot; }
        else if (o.kind === 'bal') { const bob = Math.sin(t * 2.3) * .035, sway = Math.sin(t * 1.4) * .02; g.position.set(x + sway, y + bob, 0); g.rotation.z = Math.sin(t * 1.7) * .05;
          if (strings.length && P0.cut < 0) { const bot = Math.max(...strings.map(q => q[1])); stick(o.str, x + sway, y + bob - .5, x, Y(bot) - .5, .03); o.drop.visible = false; }
          else { stick(o.str, x + sway, y + bob - .5, x + sway + Math.sin(t * 4) * .08, y + bob - .9, .025);
            /* el pedazo de hilo que quedó abajo cae */
            const bot = strings.length ? Math.max(...strings.map(q => q[1])) : 0, len = strings.length ? Math.max(0, 1 - P0.cut * 2.2) : 0; o.drop.visible = len > .02; if (o.drop.visible) stick(o.drop, x, Y(bot) - .5, x + (1 - len) * .7, Y(bot) - .5 + len * strings.length, .03); } }
        else if (o.kind === 'truck') { const braked = V.state === 'fail' && P0.honk >= 0, nod = P0.honk >= 0 && P0.honk < .9 ? Math.sin(P0.honk * 16) * .09 * (1 - P0.honk / .9) : 0, by = -3.5 + .55;
          g.position.set(x, by + (e.moving && !braked ? Math.abs(Math.sin(t * 17)) * .012 : 0), .05); o.body.rotation.z = -nod; o.wheels.forEach(w => { w.rotation.z = -e.x / .21; });
          honk.style.display = braked ? '' : 'none'; if (braked) { const [px, py] = t3.project(x - 1.6, by + .1, 0); honk.style.left = px * 100 + '%'; honk.style.top = (py * 100 - Math.abs(Math.sin(t * 5))) + '%'; } }
        else g.position.set(x, y, 0);
      });
      if (!P0.ents.some(e => e.kind === 'truck')) honk.style.display = 'none';
      let n = 0; if (!low) for (const d of P0.dust) for (let i = 0; i < 6 && n < puffs.length; i++, n++) { const m = puffs[n], a = (i / 5 - .5) * 2.4, p = d.q / .4; m.visible = true; m.position.set(X(d.x) + a * (.18 + p * .42), Y(d.y) - .46 + Math.sin(p * Math.PI) * .16 * (1 - Math.abs(a) * .3), .25); m.scale.setScalar((.35 + d.h * 3) * (1 - p)); }
      for (; n < puffs.length; n++) puffs[n].visible = false;
      if (V.state === 'won') { if (!winT) { winT = t; confetti.forEach((c, i) => { c.x = (i % 12 - 5.5) * .9 + Math.sin(i * 7) * .4; c.y = 3.9 + (i % 5) * .45; c.vx = Math.sin(i * 3.7) * .9; c.vy = -.6 - (i % 4) * .25; }); }
          confetti.forEach((c, i) => { c.x += (c.vx + Math.sin(t * 3 + i) * .6) * dt; c.y += c.vy * dt; c.vy = Math.max(-1.9, c.vy - 2.2 * dt); c.m.visible = c.y > -3.6 && (!low || i < 30); c.m.position.set(c.x, c.y, .8); c.m.rotation.set(t * 4 + i, t * 3 + i * 2, i); }); }
      else if (winT) { winT = 0; confetti.forEach(c => { c.m.visible = false; }); }
      guess.visible = !!V.guess; if (V.guess) guess.position.set(X(V.guess[0]), Y(V.guess[1]), .5);
      dots.forEach((m, i) => { const d = V.dots[i]; m.visible = d !== undefined; if (m.visible) { m.position.x = (960 - (V.dots.length - 1 - i) * 34 - 500) / 80; m.position.y = (300 - 24) / 80; m.material = d > 0 ? mat.green : d === 0 ? mat.yellow : mat.white; } });
    });
    return { destroy() { honk.remove(); t3.destroy(); }, stats: () => t3.stats() };
  };
})();
