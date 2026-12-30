/* Fútbol en 3D: solo dibuja y traduce toques. Las reglas, el progreso y los textos siguen en game.js
   (coordenadas de cancha 1000 × 600). Penales: el arco está en el plano z = 0 y 90 puntos de la versión plana son 1 unidad. */
window.WE.futbol3d = (stage, H) => {
  const { st, F, L, TEAMS } = H, { GX, GW, GY, GH } = H.goal, INK = '#16264a';
  const t3 = WE.tres.create(stage, { label: H.label, fov: 40, down: p => down(p), up: p => up(p) });
  const T = t3.T, scene = t3.scene, cam = t3.camera;
  let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const col = c => new T.Color(c);
  const std = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .8 }, o));
  const add = (geo, mat, x, y, z, parent, cast) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = cast !== false; m.receiveShadow = true; (parent || scene).add(m); return m; };
  const grp = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); (parent || scene).add(g); return g; };
  const canvasTex = (w, h, draw) => { const t = t3.own(new T.CanvasTexture(WE.tres.canvas(w, h, draw))); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  /* coordenadas de cancha ↔ mundo */
  const K = 55, X = px => (px - 500) / K, Z = py => (py - 300) / K, PX = x => x * K + 500, PY = z => z * K + 300;
  const QX = px => (px - 500) / 90, QY = py => (GY + GH - py) / 90;   // penales

  /* ---------- cielo y luz ---------- */
  scene.background = col('#8fc9f2'); scene.fog = new T.Fog('#8fc9f2', 34, 80);
  const env = canvasTex(64, 32, x => { const g = x.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, '#7db9ea'); g.addColorStop(.5, '#f4f9ff'); g.addColorStop(.56, '#4f9a55'); g.addColorStop(1, '#2c5a30'); x.fillStyle = g; x.fillRect(0, 0, 64, 32); }); env.mapping = T.EquirectangularReflectionMapping; scene.environment = env; scene.environmentIntensity = .35;
  scene.add(new T.HemisphereLight('#e8f4ff', '#3f7a35', 1.0));
  const sun = new T.DirectionalLight('#fff0d4', 2.4); sun.position.set(6, 16, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 50 }); scene.add(sun, sun.target);
  const grain = t3.tex('grass', 14, 9);

  /* ---------- césped ---------- */
  const turfMat = map => std('#ffffff', { map, roughness: .95 });
  function turf(w, h, lines) {
    const S = 2048 / w, tex = canvasTex(2048, Math.round(h * S), (x, rnd, cw, ch) => {
      for (let i = 0; i < 14; i++) { x.fillStyle = i % 2 ? '#4fa650' : '#5cb65a'; x.fillRect(i * cw / 14, 0, cw / 14 + 1, ch); }
      for (let i = 0; i < 26000; i++) { const px = rnd() * cw, py = rnd() * ch, l = 26 + rnd() * 34; x.strokeStyle = 'hsla(' + (100 + rnd() * 30) + ',55%,' + l + '%,.55)'; x.lineWidth = 1 + rnd() * 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + rnd() * 4 - 2, py - 3 - rnd() * 8); x.stroke(); }
      lines(x, S, cw, ch);
    });
    return tex;
  }

  /* ---------- tribunas con público ---------- */
  const crowds = [];
  const concrete = std('#8b93ad', { map: grain, roughness: .95 });
  function stand(parent, x, z, ry, width) {
    const g = grp(parent, x, 0, z); g.rotation.y = ry;
    for (let r = 0; r < 5; r++) add(new T.BoxGeometry(width, .55, .9), concrete, 0, .27 + r * .55, -r * .9, g, false);
    add(new T.BoxGeometry(width, .9, .12), std(r0(), { roughness: .6 }), 0, .45, .52, g, false);
    const n = Math.floor(width / .55) * 5, body = new T.InstancedMesh(new T.CapsuleGeometry(.17, .22, 3, 8), std('#ffffff'), n), head = new T.InstancedMesh(new T.SphereGeometry(.14, 10, 8), std('#ffffff', { roughness: .6 }), n), seats = [], c = new T.Color(), shirts = [TEAMS[0].a, TEAMS[0].b, TEAMS[1].a, TEAMS[1].b, '#ffd60a', '#2fbf71'], skins = ['#f0c09a', '#d69a6c', '#a86f48', '#7a4a30'];
    for (let r = 0, i = 0; r < 5; r++) for (let k = 0; k < n / 5; k++, i++) { seats.push([-width / 2 + .35 + k * .55 + (R() - .5) * .12, .8 + r * .55, -r * .9, R() * 6]); body.setColorAt(i, c.set(shirts[Math.floor(R() * 6)])); head.setColorAt(i, c.set(skins[Math.floor(R() * 4)])); }
    g.add(body, head); crowds.push({ body, head, seats });
    const roof = add(new T.BoxGeometry(width + .4, .14, 1.6), std('#2b3a63', { metalness: .4, roughness: .4 }), 0, 4.4, -4.6, g, false); roof.rotation.x = .12;
    for (let px = -width / 2; px <= width / 2; px += width / 4) add(new T.CylinderGeometry(.07, .07, 4.4, 8), concrete, px, 2.2, -5, g, false);
  }
  function r0() { return ['#2f7de1', '#e63946', '#ffb703', '#2fbf71'][crowds.length % 4]; }
  const dummy = new T.Object3D();
  function cheer(t, on) { for (const c of crowds) { if (!on && c.still) continue; c.still = !on; c.seats.forEach(([x, y, z, ph], i) => { const up = on ? Math.abs(Math.sin(t * 8 + ph)) * .28 : 0; dummy.position.set(x, y + up, z); dummy.updateMatrix(); c.body.setMatrixAt(i, dummy.matrix); dummy.position.y += .38; dummy.updateMatrix(); c.head.setMatrixAt(i, dummy.matrix); }); c.body.instanceMatrix.needsUpdate = c.head.instanceMatrix.needsUpdate = true; } }

  /* ---------- arcos con red ---------- */
  const post = std('#ffffff', { metalness: .2, roughness: .25 });
  const netMat = new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 });
  function goal(parent, width, height, depth, net) {
    const g = grp(parent), bar = (x, y, z, len, axis) => { const m = add(new T.CylinderGeometry(.075, .075, len, 14), post, x, y, z, g); if (axis === 'x') m.rotation.z = Math.PI / 2; if (axis === 'z') m.rotation.x = Math.PI / 2; };
    for (const s of [-1, 1]) { bar(s * width / 2, height / 2, 0, height); bar(s * width / 2, height, -depth / 2, depth, 'z'); bar(s * width / 2, height / 2, -depth, height); }
    bar(0, height, 0, width + .15, 'x'); bar(0, height, -depth, width, 'x');
    const P = [], line = (a, b) => P.push(...a, ...b), w = width / 2, s = .28;
    for (let x = -w; x <= w + .01; x += s) { line([x, 0, -depth], [x, height, -depth]); line([x, height, -depth], [x, height, 0]); }
    for (let y = 0; y <= height + .01; y += s) { line([-w, y, -depth], [w, y, -depth]); for (const side of [-w, w]) line([side, y, -depth], [side, y, 0]); }
    for (let z = -depth; z <= 0; z += s) { line([-w, height, z], [w, height, z]); for (const side of [-w, w]) line([side, 0, z], [side, height, z]); }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.add(new T.LineSegments(bg, net || netMat));
    return g;
  }

  /* ---------- la cancha del partido ---------- */
  const match = grp(), pens = grp();
  const PW = 22, PH = 14.4;
  const pitch = turf(PW, PH, (x, S, cw, ch) => {
    const u = px => (X(px) + PW / 2) * S, v = py => (Z(py) + PH / 2) * S, rect = (a, b, c, d) => x.strokeRect(u(a), v(b), u(c) - u(a), v(d) - v(b));
    x.strokeStyle = 'rgba(255,255,255,.92)'; x.lineWidth = S * .09;
    rect(60, 40, 940, 560); x.beginPath(); x.moveTo(u(500), v(40)); x.lineTo(u(500), v(560)); x.stroke(); x.beginPath(); x.arc(u(500), v(300), 80 / K * S, 0, 7); x.stroke();
    rect(60, 150, 190, 450); rect(810, 150, 940, 450); rect(60, 225, 115, 375); rect(885, 225, 940, 375);
    x.fillStyle = '#fff'; for (const p of [500, 160, 840]) { x.beginPath(); x.arc(u(p), v(300), S * .09, 0, 7); x.fill(); }
  });
  const field = new T.PlaneGeometry(PW, PH); field.rotateX(-Math.PI / 2); add(field, turfMat(pitch), 0, 0, 0, match, false);
  const apron = new T.PlaneGeometry(90, 60); apron.rotateX(-Math.PI / 2); add(apron, std('#3f8a42', { map: t3.tex('grass', 40, 28) }), 0, -.02, 0, null, false);
  stand(match, 0, -8, 0, 21); stand(match, -18, -1, Math.PI / 2, 12); stand(match, 18, -1, -Math.PI / 2, 12);
  const GH3 = 1.9, GW3 = (F.BOT - F.TOP) / K;
  for (const [px, ry] of [[F.GOAL_X, -Math.PI / 2], [F.OWN_X, Math.PI / 2]]) { const g = goal(match, GW3, GH3, 1, px === F.OWN_X ? new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .2 }) : null); g.position.set(X(px), 0, 0); g.rotation.y = ry; }
  for (const [x, z] of [[-14, -11], [14, -11]]) { add(new T.CylinderGeometry(.12, .18, 8, 8), concrete, x, 4, z, match); const lamp = add(new T.BoxGeometry(2.4, 1.1, .2), std('#dfe6ff', { emissive: '#8898c0' }), x, 8.4, z, match, false); lamp.lookAt(0, 0, 0); }

  /* guías en el piso: a quién tocar, por dónde va el pase y adónde apuntan */
  const flat = (geo, color, o, parent) => { const m = add(geo, new T.MeshBasicMaterial(Object.assign({ color, transparent: true, depthWrite: false }, o)), 0, .03, 0, parent || match, false); m.receiveShadow = false; m.rotation.x = -Math.PI / 2; return m; };
  const carrier = flat(new T.RingGeometry(.52, .68, 40), '#ffd60a');
  const mates = [0, 1].map(() => flat(new T.RingGeometry(.62, .74, 40), '#ffffff', { opacity: .9 }));
  const passes = [0, 1].map(() => { const m = flat(new T.PlaneGeometry(1, .13), '#fff200', { opacity: .9 }); m.position.y = .02; return m; });
  const goalGlow = []; { const m = new T.MeshBasicMaterial({ color: '#ffd60a' }), x = X(F.GOAL_X) - .05; for (const [y, z, h, w] of [[GH3 + .12, 0, .09, GW3 + .3], [GH3 / 2, -GW3 / 2 - .14, GH3, .09], [GH3 / 2, GW3 / 2 + .14, GH3, .09], [.05, 0, .06, GW3]]) goalGlow.push(add(new T.BoxGeometry(.09, h, w), m, x, y, z, match, false)); }
  const pads3 = F.THIRDS.map(py => { const m = add(new T.PlaneGeometry(1.2, GH3 - .15), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }), X(F.OWN_X) + .12, GH3 / 2, Z(py), match, false); m.rotation.y = Math.PI / 2; const e = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: '#ffffff' })); m.add(e); return { m, e, py }; });
  const aim = grp(match); const aimBar = add(new T.BoxGeometry(1, .06, .17), new T.MeshBasicMaterial({ color: '#ffd60a', transparent: true }), 0, .06, 0, aim, false), aimTip = add(new T.ConeGeometry(.26, .55, 12), aimBar.material, 0, .06, 0, aim, false); aimTip.rotation.z = -Math.PI / 2;

  /* ---------- jugadores ---------- */
  const shirtTex = {}, numTex = {};
  function shirt(kit) {
    const key = typeof kit === 'object' ? kit.a + kit.b : kit;
    if (!shirtTex[key]) shirtTex[key] = std('#ffffff', { roughness: .75, map: canvasTex(128, 128, (x, rnd) => {
      x.fillStyle = typeof kit === 'object' ? kit.a : kit; x.fillRect(0, 0, 128, 128);
      if (kit === TEAMS[0]) { x.fillStyle = kit.b; x.fillRect(0, 70, 128, 26); }          // blanca con franja azul
      else if (kit === TEAMS[1]) { x.fillStyle = kit.b; x.fillRect(0, 0, 128, 40); }      // roja con hombros azules
      for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(' + (rnd() < .5 ? '0,0,0' : '255,255,255') + ',.07)'; x.fillRect(rnd() * 128, rnd() * 128, 2, 2); }
    }) });
    return shirtTex[key];
  }
  function number(n, dark) {
    const key = n + (dark ? 'd' : '');
    if (!numTex[key]) numTex[key] = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 128, x => { x.font = '900 92px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 14; x.strokeStyle = dark ? '#ffffff' : INK; x.strokeText(n, 64, 68); x.fillStyle = dark ? INK : '#ffffff'; x.fillText(n, 64, 68); }) });
    return numTex[key];
  }
  const starMat = new T.SpriteMaterial({ transparent: true, depthTest: false, map: canvasTex(64, 64, x => { x.font = '52px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = INK; x.strokeText('★', 32, 35); x.fillStyle = '#ffd60a'; x.fillText('★', 32, 35); }) });
  const skinM = std('#e8ac7e', { roughness: .6 }), hairM = [std('#3a2417'), std('#1c1a1a'), std('#8a5a2b'), std('#c9932f')], bootM = std('#1d1f2b', { roughness: .35 }), eyeM = std('#14141c', { roughness: .15 }), whiteM = std('#ffffff', { roughness: .3 }), gloveM = std('#ffffff', { roughness: .5 });
  const geo = { torso: new T.CylinderGeometry(.27, .22, .56, 20), shoulder: new T.SphereGeometry(.27, 20, 10, 0, 6.29, 0, Math.PI / 2), hips: new T.CylinderGeometry(.22, .21, .2, 18), thigh: new T.CapsuleGeometry(.095, .14, 4, 10), shin: new T.CapsuleGeometry(.07, .2, 4, 10), boot: new T.SphereGeometry(.105, 14, 10), arm: new T.CapsuleGeometry(.065, .3, 4, 10), hand: new T.SphereGeometry(.075, 10, 8), head: new T.SphereGeometry(.23, 22, 16), hair: new T.SphereGeometry(.242, 22, 12, 0, 6.29, 0, 1.45), eye: new T.SphereGeometry(.033, 8, 8), num: new T.PlaneGeometry(.34, .34), glove: new T.SphereGeometry(.13, 12, 10) };
  function footballer(parent, hair) {
    const g = grp(parent), body = grp(g);
    const legs = [-.12, .12].map(x => { const hip = grp(body, x, .66, 0); const thigh = add(geo.thigh, skinM, 0, -.16, 0, hip); const sock = add(geo.shin, whiteM, 0, -.44, 0, hip), boot = add(geo.boot, bootM, 0, -.6, .05, hip); boot.scale.set(.9, .65, 1.5); return { hip, sock, thigh }; });
    const shorts = add(geo.hips, whiteM, 0, .72, 0, body);
    const torso = add(geo.torso, whiteM, 0, 1.08, 0, body), shoulders = add(geo.shoulder, whiteM, 0, 1.36, 0, body); shoulders.scale.y = .55; torso.scale.z = shoulders.scale.z = .78;
    const arms = [-.33, .33].map((x, i) => { const sh = grp(body, x, 1.32, 0); const sleeve = add(geo.arm, whiteM, 0, -.2, 0, sh), hand = add(geo.hand, skinM, 0, -.44, 0, sh), glove = add(geo.glove, gloveM, 0, -.46, 0, sh); sh.rotation.z = i ? .2 : -.2; return { sh, sleeve, glove, hand, side: i ? 1 : -1 }; });
    const head = grp(body, 0, 1.69, 0); add(geo.head, skinM, 0, 0, 0, head); const hh = add(geo.hair, hairM[hair % 4], 0, .025, -.02, head); hh.rotation.x = -.35;
    for (const x of [-.082, .082]) add(geo.eye, eyeM, x, .01, .22, head, false);
    const nb = add(geo.num, number(1), 0, 1.13, -.225, body, false); nb.rotation.y = Math.PI; const nf = add(geo.num, number(1), 0, 1.13, .225, body, false); nf.scale.setScalar(.7);
    const star = new T.Sprite(starMat); star.scale.setScalar(.48); star.position.y = 2.25; g.add(star);
    return { g, body, legs, arms, head, torso, shoulders, shorts, nb, nf, star, run: 0, x: null, z: null, face: 0 };
  }
  /* viste, coloca y anima a un jugador; dir = hacia dónde mira si está quieto */
  function dress(p, kit, num, keeper) {
    const key = (typeof kit === 'object' ? kit.a : kit) + '|' + num + '|' + keeper;
    if (p.key === key) return; p.key = key;
    const m = shirt(kit), team = typeof kit === 'object', shortsC = team ? (kit === TEAMS[0] ? shirt('#2f5fb8') : shirt('#1d4ed8')) : shirt('#23262f');
    p.torso.material = p.shoulders.material = m; p.shorts.material = shortsC; p.legs.forEach(l => { l.sock.material = team ? shirt(kit.b) : shortsC; });
    p.arms.forEach(a => { a.sleeve.material = team && kit === TEAMS[1] ? shirt(kit.b) : m; a.glove.visible = !!keeper; });
    p.nb.visible = p.nf.visible = !!num; if (num) { p.nb.material = p.nf.material = number(num, kit === TEAMS[0]); }
    p.star.visible = team && num === kit.num;
  }
  function stride(p, moving, dt) {
    p.run = moving ? p.run + dt * 11 : 0; const s = moving ? Math.sin(p.run) : 0;
    p.legs[0].hip.rotation.x = s * .9; p.legs[1].hip.rotation.x = -s * .9;
    p.arms[0].sh.rotation.x = -s * .8; p.arms[1].sh.rotation.x = s * .8;
    p.body.position.y = moving ? Math.abs(Math.cos(p.run)) * .09 : 0; p.body.rotation.x = moving ? .14 : 0;
  }
  function move(p, x, z, look, dt) {
    const dx = p.x === null ? 0 : x - p.x, dz = p.z === null ? 0 : z - p.z, moving = Math.hypot(dx, dz) > .006 && Math.hypot(dx, dz) < 1.5;
    p.x = x; p.z = z; p.g.position.set(x, 0, z); stride(p, moving, dt);
    const to = moving ? Math.atan2(dx, dz) : look; p.face += Math.atan2(Math.sin(to - p.face), Math.cos(to - p.face)) * Math.min(1, dt * 10); p.g.rotation.y = p.face;
    p.g.visible = true;
  }
  const men = [0, 1, 2].map(i => footballer(match, i)), defs = [0, 1, 2, 3].map(i => footballer(match, (i % 3) + 1)), gk = footballer(match, 3), myGk = footballer(match, 0), shooter = footballer(match, 2);
  for (const p of [...men, ...defs, gk, myGk, shooter]) p.g.scale.setScalar(1.05);

  /* ---------- pelota ---------- */
  const ballTex = canvasTex(256, 128, x => { x.fillStyle = '#fbfbfb'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#1c2038'; for (const [u, v] of [[20, 30], [72, 64], [20, 100], [124, 30], [124, 100], [176, 64], [228, 30], [228, 100], [72, 6], [176, 122]]) { x.beginPath(); for (let i = 0; i < 5; i++) x.lineTo(u + 15 * Math.cos(i * 1.2566 - 1.57), v + 15 * Math.sin(i * 1.2566 - 1.57)); x.fill(); } });
  const ballMat = std('#ffffff', { map: ballTex, roughness: .35 }), ball = add(new T.SphereGeometry(.21, 28, 20), ballMat, 0, .21, 0, match);
  let last = { x: 0, z: 0 }, flyFrom = null;

  /* ---------- penales: de frente al arco ---------- */
  const pw = GW / 90, ph = GH / 90;
  const penTurf = turf(30, 26, (x, S, cw, ch) => { const u = v => (v + 15) * S, w = z => (z + 6) * S; x.strokeStyle = 'rgba(255,255,255,.92)'; x.lineWidth = S * .1; x.beginPath(); x.moveTo(0, w(0)); x.lineTo(cw, w(0)); x.stroke(); x.strokeRect(u(-6.5), w(0), 13 * S, 3.2 * S); x.strokeRect(u(-10), w(0), 20 * S, 12 * S); x.fillStyle = '#fff'; x.beginPath(); x.arc(u(0), w(8), S * .14, 0, 7); x.fill(); });
  const pf = new T.PlaneGeometry(30, 26); pf.rotateX(-Math.PI / 2); add(pf, turfMat(penTurf), 0, .001, 7, pens, false);
  goal(pens, pw, ph, 1.8);
  stand(pens, 0, -5.2, 0, 22); stand(pens, -13, 2, Math.PI / 2, 14); stand(pens, 13, 2, -Math.PI / 2, 14);
  const pkeep = footballer(pens, 1), pkick = footballer(pens, 2); pkeep.g.scale.setScalar(1.35); pkick.g.scale.setScalar(1.25);
  const pball = add(new T.SphereGeometry(.23, 28, 20), ballMat, 0, .23, 8, pens);

  /* ---------- marcador y carteles encima (el mismo dibujo que en la cancha plana) ---------- */
  const over = document.createElement('canvas'), oc = over.getContext('2d'); over.style.cssText = 'width:100%;height:100%;pointer-events:none'; t3.hud.appendChild(over);
  let fit = { s: 1, ox: 0, oy: 0 };
  function sizeOver() { const c = t3.canvas, w = c.clientWidth, h = c.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2); if (over.width !== Math.round(w * d) || over.height !== Math.round(h * d)) { over.width = Math.round(w * d); over.height = Math.round(h * d); } const s = Math.min(over.width / 1000, over.height / 600); fit = { s, ox: (over.width - 1000 * s) / 2, oy: (over.height - 600 * s) / 2, w: over.width, h: over.height }; }
  /* fracción de pantalla → coordenadas 1000 × 600 del marcador */
  const logical = f => [(f[0] * fit.w - fit.ox) / fit.s, (f[1] * fit.h - fit.oy) / fit.s];

  /* ---------- toques ---------- */
  const ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), hitP = new T.Vector3();
  const onPlane = (p, plane) => { ray.setFromCamera(p, cam); return ray.ray.intersectPlane(plane, hitP); };
  const frac = p => [(p.x + 1) / 2, (1 - p.y) / 2];
  const goalPlane = new T.Plane(new T.Vector3(1, 0, 0), -X(F.GOAL_X)), keepPlane = new T.Plane(new T.Vector3(1, 0, 0), -(X(F.OWN_X) + .12)), penPlane = new T.Plane(new T.Vector3(0, 0, 1), 0);
  function down(p) {
    if (st.mode === 'pen') {
      const h = onPlane(p, penPlane), [sx, sy] = logical(frac(p));
      if (h) { const px = h.x * 90 + 500, py = GY + GH - h.y * 90; if (px >= GX - 40 && px <= GX + GW + 40 && py >= GY - 30 && py <= GY + GH + 4) return H.penDown(px, py); }
      if (sy >= 420) H.penDown(sx, sy);
      return;
    }
    if (st.phase === 'defend' || st.phase === 'shot') { const h = onPlane(p, keepPlane); if (h) H.tap(100, PY(h.z)); return; }
    if (st.phase !== 'attack') return;
    if (st.train === 'hueco') { const q = onPlane(p, ground); if (q) H.tap(PX(q.x), PY(q.z)); return; }
    if (st.train === 'muro') { const g0 = onPlane(p, goalPlane); if (g0 && g0.y > 0 && g0.y < GH3 + .8 && Math.abs(g0.z) < GW3 / 2 + 1) H.tap(F.GOAL_X, PY(g0.z)); return; }
    /* primero el compañero que se ve bajo el dedo (se toca el cuerpo, no solo sus pies) */
    const c = t3.canvas, w = c.clientWidth, hgt = c.clientHeight, f = frac(p);
    let best = -1, bd = Math.max(46, w * .07);
    st.men.forEach((m, i) => { if (i === st.carrier) return; const q = t3.project(X(m.x), .9, Z(m.y)), d = Math.hypot((q[0] - f[0]) * w, (q[1] - f[1]) * hgt); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) return H.tap(st.men[best].x, st.men[best].y);
    const g = onPlane(p, goalPlane);
    if (g && g.y > 0 && g.y < GH3 + .8 && Math.abs(g.z) < GW3 / 2 + 1) return H.tap(F.GOAL_X, PY(g.z));
    const q = onPlane(p, ground); if (q) H.tap(PX(q.x), PY(q.z));
  }
  function up(p) { if (st.mode === 'pen') { const [sx, sy] = logical(frac(p)); H.penUp(sx, sy); } }
  /* para las pruebas: dónde se ve en pantalla un punto de la cancha o del arco de penales */
  stage.fut3d = { pitch: (px, py, h) => t3.project(X(px), h || 0, Z(py)), goalMouth: py => t3.project(X(F.GOAL_X), .7, Z(py)), keepMouth: py => t3.project(X(F.OWN_X) + .12, .9, Z(py)), pen: (px, py) => t3.project(QX(px), QY(py), 0), stats: () => t3.stats() };

  /* ---------- animación ---------- */
  const camP = new T.Vector3(0, 12, 13), camL = new T.Vector3(0, 0, 0), wantP = new T.Vector3(), wantL = new T.Vector3();
  let fade = 0, wasPen = null, fov = 40;
  function matchFrame(t, dt) {
    const mine = H.US(), theirs = H.THEM(), mode = st.mode;
    const defending = st.phase === 'defend' || st.phase === 'shot' || (st.phase === 'banner' && st.banner && !st.defs.length && mode !== 'menu');
    for (const p of [...men, ...defs, gk, myGk, shooter]) p.g.visible = false;
    carrier.visible = false; mates.forEach(m => m.visible = false); passes.forEach(m => m.visible = false); goalGlow.forEach(m => m.visible = false); aim.visible = false; pads3.forEach(p => p.m.visible = false);
    if (defending) {
      dress(myGk, '#ffd60a', 1, true); move(myGk, X(F.OWN_KEEP), Z(st.keeper), Math.PI / 2, dt);
      const lean = st.keeper - st.dive; myGk.arms.forEach(a => { a.sh.rotation.z = a.side * (.9 + Math.min(1, Math.abs(lean) / 75) * .9); }); myGk.body.rotation.z = Math.max(-.5, Math.min(.5, lean / 90));
      dress(shooter, theirs, theirs.num); move(shooter, X(st.phase === 'shot' ? 392 : 412 + (st.wind || 0) * 4), 0, -Math.PI / 2, dt);
      if (st.phase === 'shot') { shooter.legs[1].hip.rotation.x = -1.2; }
      if (st.phase !== 'banner') pads3.forEach(p => { p.m.visible = true; const on = p.py === st.dive; p.m.material.color.set(on ? '#ffd60a' : '#ffffff'); p.m.material.opacity = on ? .42 : .14; p.e.material.color.set(on ? '#ffd60a' : '#ffffff'); });
      if (st.phase === 'defend') { const ax = X(372), dx = X(F.OWN_X) - ax, dz = Z(st.shotY), grow = Math.min(1, st.wind / (H.P().wind * .6)), len = Math.hypot(dx, dz) * .55 * grow; aim.visible = true; aim.position.set(ax, 0, 0); aim.rotation.y = -Math.atan2(dz, dx); aimBar.scale.x = Math.max(.01, len); aimBar.position.x = len / 2; aimTip.position.x = len; aimBar.material.opacity = .45 + grow * .55; }
    } else {
      st.men.forEach((m, i) => { const p = men[i]; dress(p, mine, i === 2 && st.stage !== 3 ? mine.num : H.num(mine, i)); move(p, X(m.x), Z(m.y), mode === 'menu' ? .1 : Math.atan2(X(st.ball.x) - X(m.x), Z(st.ball.y) - Z(m.y)), dt); });
      st.defs.forEach((d, i) => { const p = defs[i]; dress(p, theirs, i === 0 ? theirs.num : H.num(theirs, i)); move(p, X(d.x), Z(d.y), -Math.PI / 2, dt); });
      if (mode !== 'menu' && st.train !== 'pase') { dress(gk, '#2fbf71', 1, true); move(gk, X(F.KEEP_X), Z(st.keeper), -Math.PI / 2, dt); gk.arms.forEach(a => { a.sh.rotation.z = a.side * 1.15; a.sh.rotation.x = 0; }); }
      const me = st.men[st.carrier];
      if (me && mode !== 'menu' && (st.phase === 'attack' || st.phase === 'banner')) { carrier.visible = true; carrier.position.set(X(me.x), .03, Z(me.y)); carrier.scale.setScalar(1 + Math.sin(t * 5) * .08); }
      if (st.phase === 'attack' && mode !== 'menu') {
        let k = 0; st.men.forEach((m, i) => { if (i === st.carrier || st.train === 'tiro' || st.train === 'muro' || st.train === 'hueco') return; const r = mates[k], l = passes[k]; k++; r.visible = true; r.position.set(X(m.x), .032, Z(m.y));
          if (L === 0 && !st.tactic) { const ok = F.free(me, m, st.defs), dx = X(m.x) - X(me.x), dz = Z(m.y) - Z(me.y); l.visible = true; l.material.color.set(ok ? '#fff200' : '#e63946'); l.position.set(X(me.x) + dx / 2, .02, Z(me.y) + dz / 2); l.rotation.set(-Math.PI / 2, 0, -Math.atan2(dz, dx)); l.scale.x = Math.max(.1, Math.hypot(dx, dz) - 1.4); } });
        if (st.train !== 'pase' && st.train !== 'hueco') goalGlow.forEach(m => { m.visible = true; });
      }
    }
    /* la pelota rueda, y al volar hace una comba */
    ball.visible = mode !== 'menu';
    const bx = X(st.ball.x), bz = Z(st.ball.y); let by = .21;
    if ((st.phase === 'flying' && st.fly) || st.phase === 'shot') { if (!flyFrom) flyFrom = { x: bx, z: bz, y: st.phase === 'shot' ? 1.1 : st.fly.kind === 'pass' || st.fly.kind === 'space' ? .25 : 1.0 }; const total = st.fly ? Math.hypot(X(st.fly.tx) - flyFrom.x, Z(st.fly.ty) - flyFrom.z) : 7, u = Math.min(1, Math.hypot(bx - flyFrom.x, bz - flyFrom.z) / (total || 1)); by = .21 + Math.sin(u * Math.PI) * (flyFrom.y * .6) + (st.phase === 'shot' || (st.fly && st.fly.kind === 'shot') ? u * .55 : 0) + (st.fly && st.fly.lob ? Math.sin(u * Math.PI) * 2.1 : 0); } else flyFrom = null;
    ball.rotation.z -= (bx - last.x) / .21; ball.rotation.x += (bz - last.z) / .21; last = { x: bx, z: bz }; ball.position.set(bx, by, bz);
    /* cámara */
    if (defending) { wantP.set(X(F.OWN_X) - 5.6, 7, 0); wantL.set(X(F.OWN_X) + 3.2, .1, 0); fov = 44; }
    else if (mode === 'menu') { const a = Math.sin(t * .18) * .5; wantP.set(Math.sin(a) * 15, 7.5, Math.cos(a) * 15); wantL.set(0, .5, 0); fov = 40; }
    else { const fx = Math.max(-2, Math.min(2.4, bx * .3)); wantP.set(fx, 12.4, 12.2); wantL.set(fx, 0, .45); fov = st.phase === 'flying' && st.fly && st.fly.kind === 'shot' ? 34 : 40; }
    return defending;
  }
  function penFrame(t, dt) {
    const q = st.pen, mine = H.US(), theirs = H.THEM(), saving = q.turn === 'save', kit = q.kit || mine;
    const flight = q.phase === 'fly' ? Math.min(1, q.t / .55) : q.phase === 'shown' || q.phase === 'end' ? 1 : 0;
    const hint = saving && q.shot && L < 2 && (q.phase === 'ready' || q.phase === 'run') ? q.shot.c - 1 : 0;
    dress(pkeep, saving ? '#ffd60a' : '#2fbf71', 1, true); pkeep.g.visible = true;
    const dive = flight ? q.dive : null, side = dive ? dive.c - 1 : 0, tx = dive ? QX(GX + GW * (dive.c + .5) / 3) : 0, high = dive && dive.r === 0;
    /* el arquero se lanza girando alrededor de su cintura */
    pkeep.g.position.set(tx * .82 * flight, (dive ? (high ? 1.05 : side ? .15 : 0) : 0) * flight, .35);
    pkeep.g.rotation.set(0, 0, 0); pkeep.body.rotation.z = -side * flight * 1.15; pkeep.body.position.set(Math.sin(side * flight * 1.15) * -.9, (side ? (1 - Math.cos(flight * 1.15)) * .7 : Math.abs(Math.sin(t * 3)) * .05), 0); pkeep.body.rotation.x = 0;
    pkeep.legs[0].hip.rotation.set(0, 0, -.22 - (side ? 0 : 0)); pkeep.legs[1].hip.rotation.set(0, 0, .22);
    pkeep.arms.forEach(a => { a.sh.rotation.set(0, 0, a.side * (1.0 + (high || side ? flight * 1.7 : 0))); });
    /* pelota */
    let b = { x: 0, y: .23, z: 8 };
    if (flight && q.shot) { const gx = QX(GX + GW * (q.shot.c + .5) / 3), gy = QY(L === 0 ? GY + GH * .55 : GY + GH * (q.shot.r ? .75 : .27)); b = { x: gx * flight, y: .23 + (gy - .23) * flight + Math.sin(flight * Math.PI) * .5, z: 8 - 8 * flight - (q.phase === 'shown' && !q.saved ? Math.min(1.3, q.t * 6) : 0) };
      if (q.phase !== 'fly' && q.saved) { const f = Math.min(1, q.t * 2.2); b.y += (.23 - b.y) * f; b.z += f * 1.1; } else if (q.phase === 'shown' && q.t > .25) b.y += (.23 - b.y) * Math.min(1, (q.t - .25) * 2); }
    pball.position.set(b.x, b.y, b.z); if (q.phase === 'fly') pball.rotation.x -= dt * 16;
    /* el que patea: toma carrera y pega */
    const r = q.phase === 'run' ? Math.min(1, q.t / .85) : q.phase === 'ready' ? 0 : 1, swing = q.phase === 'run' ? (q.t > .65 ? (q.t - .65) / .2 : q.t > .45 ? -(q.t - .45) * 3 : 0) : q.phase === 'fly' ? 1 - q.t : 0;
    pkick.g.visible = q.phase !== 'end'; dress(pkick, kit, q.num);
    pkick.g.position.set(-1.9 + r * 1.4 + hint * .18, 0, 10.4 - r * 1.95); pkick.g.rotation.y = Math.PI - .5 + r * .25;
    stride(pkick, q.phase === 'run' && q.t < .55, dt); pkick.body.rotation.z = hint * .3;
    if (q.phase === 'run' && q.t >= .55 || q.phase === 'fly') pkick.legs[1].hip.rotation.x = -swing * 1.3;
    wantP.set(0, 4.3, 19.5); wantL.set(0, 1.15, 2); fov = 25;
  }
  let pk = { hint: 0 };
  t3.loop((t, rawDt) => {
    const dt = Math.min(rawDt, .05);
    H.tick(dt);
    const pen = st.mode === 'pen' && !!st.pen;
    if (wasPen !== null && wasPen !== pen) { fade = 1; }
    match.visible = !pen; pens.visible = pen;
    let defending = false;
    if (pen) penFrame(t, dt); else defending = matchFrame(t, dt);
    /* la cámara viaja suave; entre partido y penales, corta con un fundido */
    if (wasPen !== pen) { camP.copy(wantP); camL.copy(wantL); }
    wasPen = pen; const k = Math.min(1, dt * 3.2 * (Number(window.WE_SPEED) || 1)); camP.lerp(wantP, k); camL.lerp(wantL, k);
    cam.position.copy(camP); cam.lookAt(camL);
    const narrow = Math.min(1, cam.aspect / (1000 / 600)); const need = narrow < 1 ? 2 * Math.atan(Math.tan(fov * Math.PI / 360) / narrow) * 180 / Math.PI : fov;
    if (Math.abs(cam.fov - need) > .05) { cam.fov += (need - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
    sun.target.position.set(pen ? 0 : camL.x * .5, 0, pen ? 5 : 0); sun.position.set(sun.target.position.x + 6, 16, sun.target.position.z + 10);
    cheer(t, pen ? st.pen.phase === 'shown' && st.pen.ok : st.confetti.length > 0);
    /* marcador encima */
    sizeOver(); oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, over.width, over.height);
    if (fade > 0) { fade = Math.max(0, fade - dt * 2.5); oc.fillStyle = 'rgba(22,38,74,' + fade + ')'; oc.fillRect(0, 0, over.width, over.height); }
    oc.setTransform(fit.s, 0, 0, fit.s, fit.ox, fit.oy);
    if (pen) {
      const q = st.pen, saving = q.turn === 'save';
      if (q.phase === 'ready') { oc.setLineDash([10, 9]); oc.lineWidth = 4; oc.strokeStyle = 'rgba(255,214,10,.95)'; for (let c = 0; c < 3; c++) for (let r = L === 0 ? 1 : 0; r < 2; r++) { const x0 = GX + GW * c / 3 + 12, x1 = GX + GW * (c + 1) / 3 - 12, y0 = L === 0 ? GY + 16 : GY + GH * r / 2 + 12, y1 = L === 0 ? GY + GH - 14 : GY + GH * (r + 1) / 2 - 10; oc.beginPath(); for (const [px, py] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) oc.lineTo(...logical(stage.fut3d.pen(px, py))); oc.closePath(); oc.stroke(); } oc.setLineDash([]); }
      /* la mirada del que patea (cuando atajas y el nivel da pistas) */
      if (saving && L < 2 && q.phase === 'ready' && q.shot) { const [hx, hy] = logical(t3.project(pkick.g.position.x, 2.5, pkick.g.position.z)), h = q.shot.c - 1; oc.fillStyle = 'rgba(255,255,255,.95)'; oc.strokeStyle = INK; oc.lineWidth = 3; oc.beginPath(); oc.arc(hx + 66, hy, 26, 0, 7); oc.fill(); oc.stroke(); oc.fillStyle = INK; for (const s of [-1, 1]) { oc.beginPath(); oc.arc(hx + 66 + s * 9 + h * 7, hy, 5, 0, 7); oc.fill(); } }
    }
    H.hud(oc, t, dt);
  });
  t3.onQuality(q => { for (const c of crowds) c.body.visible = c.head.visible = q > 0; if (q < 3) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } sun.castShadow = q >= 2; });
  return { destroy() { delete stage.fut3d; t3.destroy(); } };
};
