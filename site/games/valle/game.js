/* El valle dormido — ¿Cómo vuelve la vida a un valle seco?
   Aventura 3D sin peleas en una zona: un explorador, una compañera (Goti, una gota), una mochila que se llena y tres misiones:
   1) abrir el cauce: el agua solo baja; para pasar un hoyo primero tiene que llenarlo, y hay poca agua.
   2) sembrar donde una semilla puede brotar: tierra húmeda, con luz, ni bajo el agua ni sobre piedra.
   3) dar a cada animal lo que necesita para quedarse.
   Capas: forma, texturas hechas por código, materiales (lo mojado brilla, lo seco es mate), sol con sombras,
   estanque que refleja, bruma y profundidad, y vida (viento, polen, animales). Lo que el niño logra se ve en el mundo.
   Usa vendor/three.min.js y shared/tres.js. Modelo simplificado: ver docs/scientific-sources.md */
(() => {
  /*SIM*/
  /* alturas del cauce en escalones: h0 = salida del manantial; el estanque está en 0 */
  const DITCH = [
    { h0: 4, cells: [3, 5, 2, 2, 1], water: 1 },
    { h0: 4, cells: [3, 5, 2, 0, 2, 1], water: 1 },
    { h0: 5, cells: [3, 6, 2, 0, 3, 5, 1], water: 1 }
  ];
  const HMAX = 6;
  /* el agua avanza celda a celda. Sube solo llenando lo que dejó atrás, nunca por encima de la salida, y gasta agua al llenar */
  function flow(h0, cells, water) {
    let level = h0, left = water; const surf = cells.slice();
    for (let i = 0; i < cells.length; i++) {
      const h = cells[i];
      if (h <= level) { level = h; continue; }
      if (h > h0) return { ok: false, why: 'loma', at: i, reach: i, surf };
      let j = i - 1, cost = 0; while (j >= 0 && surf[j] < h) { cost += h - surf[j]; j--; }
      if (cost > left) return { ok: false, why: 'hoyo', at: j + 1 + surf.slice(j + 1, i).indexOf(Math.min(...surf.slice(j + 1, i))), reach: i, surf };
      left -= cost; for (let k = j + 1; k < i; k++) surf[k] = h; level = h;
    }
    return { ok: true, reach: cells.length, surf };
  }
  const SPOTS = { humedo: { ok: true }, agua: { why: 'Bajo el agua, la semilla se pudre.' }, seco: { why: 'La tierra seca y partida no la despierta: necesita humedad.' }, roca: { why: 'Sobre la piedra no hay tierra donde echar raíz.' }, sombra: { why: 'Ahí brotó pálida y se cayó: sin luz no puede crecer.' } };
  const SEEDS = [
    { need: 2, spots: ['seco', 'humedo', 'roca', 'humedo'] },
    { need: 3, spots: ['agua', 'humedo', 'roca', 'humedo', 'seco', 'humedo'] },
    { need: 3, spots: ['agua', 'humedo', 'sombra', 'seco', 'humedo', 'roca', 'humedo'] }
  ];
  const ITEMS = { tronco: ['🪵', 'Tronco'], flores: ['🌼', 'Flores'], nido: ['🏠', 'Casita'], piedra: ['🪨', 'Piedra'] };
  const ANIMALS = [
    { id: 'rana', name: 'Rana', item: 'tronco', spot: 'orilla', clue: 'Busco sombra fresca justo al borde del agua.' },
    { id: 'abeja', name: 'Abeja', item: 'flores', spot: 'pradera', clue: 'Busco polen y néctar en el campo.' },
    { id: 'ave', name: 'Pajarito', item: 'nido', spot: 'arbol', clue: 'Busco un hueco alto donde cuidar mis huevos.' }
  ];
  /* ——— zona 2, «La montaña»: el hielo es agua guardada ———
     Cada bloque se derrite por día según dónde está (al sol 2, a la sombra 1), el tiempo (nublado −1, caluroso +1) y lo que se le pone encima:
     tierra oscura absorbe más calor (+1); la paja lo aísla (−2). El pueblo necesita agua cada día: poca es sed, demasiada es crecida. */
  const COVERS = ['', 'tierra', 'paja'], WEATHER = [['🌥️', 'Nublado', -1], ['☀️', 'Sol', 0], ['🥵', 'Mucho calor', 1]];
  const melt = (b, size, cover, w) => Math.max(0, Math.min(size, (b.sun ? 2 : 1) + WEATHER[w][2] + (cover === 'tierra' ? 1 : cover === 'paja' ? -2 : 0)));
  const ice = list => list.map(([size, sun]) => ({ size, sun }));
  /* [nivel][misión]: bloques [hielo, al sol], días (índice de WEATHER), mínimo y máximo de agua por día */
  const MOUNT = [
    [{ blocks: ice([[3, 0], [3, 0], [3, 1]]), days: [1], lo: 6, hi: 9 }, { blocks: ice([[3, 1], [3, 1], [3, 0]]), days: [1, 1, 1], lo: 2, hi: 6 }, { blocks: ice([[4, 1], [3, 0], [4, 1]]), days: [0, 1, 2], lo: 3, hi: 4 }],
    [{ blocks: ice([[3, 0], [3, 0], [3, 1], [3, 0]]), days: [1], lo: 8, hi: 10 }, { blocks: ice([[4, 1], [3, 1], [3, 0], [3, 1]]), days: [1, 1, 1], lo: 4, hi: 5 }, { blocks: ice([[4, 1], [4, 0], [4, 1], [3, 0]]), days: [0, 1, 2], lo: 4, hi: 5 }],
    [{ blocks: ice([[3, 0], [3, 0], [3, 1], [3, 0], [3, 1]]), days: [0], lo: 7, hi: 8 }, { blocks: ice([[4, 1], [4, 1], [3, 0], [4, 1], [3, 0]]), days: [1, 1, 1, 1], lo: 4, hi: 5 }, { blocks: ice([[5, 1], [4, 0], [4, 1], [4, 0], [4, 1]]), days: [2, 0, 1, 2], lo: 5, hi: 5 }]
  ];
  /* ¿se puede pasar la misión desde aquí? devuelve las coberturas de cada día, o null (lo usan las pruebas) */
  function solveMount(mi) {
    const n = mi.blocks.length, combos = []; for (let k = 0; k < Math.pow(3, n); k++) combos.push(Array.from({ length: n }, (_, i) => COVERS[Math.floor(k / Math.pow(3, i)) % 3]));
    const dead = new Set();
    return (function rec(day, sizes) {
      if (day >= mi.days.length) return [];
      const key = day + ':' + sizes.join(); if (dead.has(key)) return null;
      for (const c of combos) { const out = sizes.map((z, i) => melt(mi.blocks[i], z, c[i], mi.days[day])), sum = out.reduce((a, b) => a + b, 0); if (sum < mi.lo || sum > mi.hi) continue; const rest = rec(day + 1, sizes.map((z, i) => z - out[i])); if (rest) return [c].concat(rest); }
      dead.add(key); return null;
    })(0, mi.blocks.map(b => b.size));
  }
  /*MIS*/
  const CX = 4, STEP = .22, CHZ = 2.3, cellX = i => CX + .5 + i, top = h => .14 + h * STEP;
  const POND = { x: 14.6, z: 1.6, rx: 3.3, rz: 2.3 }, SEEDX = i => 19 + i * 1.15, SEEDZ = 2.4, WAITX = i => 26.3 + i * 1.05, WAITZ = 2.1;
  const SPOTP = { orilla: [17.3, 3.5], pradera: [22.4, .1], arbol: [28.6, -.6] };
  const SHIRTS = ['#e85d3f', '#3f7fe8', '#8a4fd0', '#1f9d6b'], INK = '#16264a';
  /* monta el mundo 3D y devuelve su mando. st es el estado del juego (lo cambia la lógica; aquí solo se dibuja) */
  function buildWorld(stage, st, info, tap, step) {
    const { D, S, L, ITEMSL } = info, t3 = WE.tres.create(stage, { label: 'Un valle en tres dimensiones: un manantial, un cauce, un estanque y un campo. Toca para caminar. Con una herramienta elegida, toca el lugar donde usarla', down: p => tap(p), fov: 38 });
    const T = t3.T, scene = t3.scene, cam = t3.camera;
    let seed = 13; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const col = h => new T.Color(h), mix = (a, b, u) => col(a).lerp(col(b), u);
    const std = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .85, metalness: 0 }, o));
    const add = (geo, mat, x, y, z, parent, cast) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = cast !== false; m.receiveShadow = true; (parent || scene).add(m); return m; };
    const grp = (x, y, z, parent) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); (parent || scene).add(g); return g; };
    const TEX = { ground: t3.tex('grain', 26, 22), soil: t3.tex('grain', 1.4, 1.4), turf: t3.tex('grass', 26, 22), bark: t3.tex('bark', 2, 2), barkB: t3.tex('bark', 2, 2, true), rock: t3.tex('rock', 1.5, 1.5), rockB: t3.tex('rock', 1.5, 1.5, true), cracks: t3.tex('cracks', 1, 1), leaves: t3.tex('leaves', 1), cloud: t3.tex('cloud', 1), dot: t3.tex('dot', 1) };

    /* ---------- cielo, luz y bruma ---------- */
    const SKY = { top: col('#b7a28a'), low: col('#f3dfbd') };
    const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: SKY.top }, low: { value: SKY.low }, sun: { value: new T.Vector3(.45, .42, -.79).normalize() } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 low; uniform vec3 sun; varying vec3 d; void main(){ float h = clamp(d.y*2.6, 0.0, 1.0); vec3 c = mix(low, top, pow(h, 0.7)); float s = max(dot(normalize(d), sun), 0.0); c += vec3(1.0,0.85,0.5) * (pow(s, 900.0)*1.6 + pow(s, 14.0)*0.35); gl_FragColor = vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const sky = add(new T.SphereGeometry(90, 32, 16), skyMat, 0, 0, 0, null, false); sky.receiveShadow = false;
    scene.fog = new T.Fog(SKY.low, 20, 68);
    const envC = WE.tres.canvas(64, 32, x => { const g = x.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, '#6fb4ea'); g.addColorStop(.5, '#eef7ff'); g.addColorStop(.55, '#b59a72'); g.addColorStop(1, '#5b4a35'); x.fillStyle = g; x.fillRect(0, 0, 64, 32); });
    const env = t3.own(new T.CanvasTexture(envC)); env.mapping = T.EquirectangularReflectionMapping; env.colorSpace = T.SRGBColorSpace; scene.environment = env; scene.environmentIntensity = .35;
    const hemi = new T.HemisphereLight('#fff0d8', '#7a5636', 1.0); scene.add(hemi);
    const sun = new T.DirectionalLight('#ffe9c4', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .025;
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(sun, sun.target);
    const clouds = []; for (let i = 0; i < 9; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: TEX.cloud, transparent: true, opacity: .5, depthWrite: false, fog: false })); s.position.set(-6 + i * 5.6 + R() * 3, 8 + R() * 5, -36 - R() * 10); s.scale.set(9 + R() * 6, 4 + R() * 2, 1); scene.add(s); clouds.push(s); }

    /* ---------- terreno ---------- */
    const pondD = (x, z) => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz);
    const noise = (x, z) => Math.sin(x * .73 + z * .31) * .5 + Math.sin(x * .29 - z * .81 + 2) * .7 + Math.sin(x * 1.9 + z * 1.3) * .18;
    const height = (x, z) => { const d = pondD(x, z); if (d < 1.12) return d < 1 ? -.72 * (1 - d * d) - .06 : -.06 * (1.12 - d) / .12;
      const far = Math.max(0, -z - 4.5); return noise(x, z) * (.05 + Math.min(1, far / 6) * .9) + far * .09; };
    const W0 = -16, W1 = 48, Z0 = -34, Z1 = 12, gg = new T.PlaneGeometry(W1 - W0, Z1 - Z0, 220, 170); gg.rotateX(-Math.PI / 2); gg.translate((W0 + W1) / 2, 0, (Z0 + Z1) / 2);
    const gp = gg.attributes.position, dry = new Float32Array(gp.count * 3), lush = new Float32Array(gp.count * 3), cur = new Float32Array(gp.count * 3);
    for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i), d = pondD(x, z); gp.setY(i, height(x, z));
      const n = noise(x * 2.3, z * 2.1) * .5 + R() * .25, path = Math.abs(z - .1 - Math.sin(x * .5) * .35) < .55 ? 1 : 0;
      let a = mix('#d9ad6e', '#b98550', Math.max(0, Math.min(1, .5 + n))), b = mix('#63a83a', '#3f7f2c', Math.max(0, Math.min(1, .5 + n)));
      if (path) { a.lerp(col('#e3bd85'), .55); b.lerp(col('#b99460'), .75); }
      if (d < 1.1) { a = mix('#a27a52', '#7c5a3a', Math.max(0, .5 + n)); b = a.clone().multiplyScalar(.7); }
      a.toArray(dry, i * 3); b.toArray(lush, i * 3); }
    gg.setAttribute('color', new T.BufferAttribute(cur, 3)); gg.computeVertexNormals();
    const groundMat = std('#ffffff', { map: TEX.ground, vertexColors: true, roughness: .97 }), ground = add(gg, groundMat, 0, 0, 0, null, false);
    let lastGreen = -1;
    function tint(g) { if (Math.abs(g - lastGreen) < .03 && lastGreen >= 0) return; lastGreen = g; for (let i = 0; i < cur.length; i++) cur[i] = dry[i] + (lush[i] - dry[i]) * g; gg.attributes.color.needsUpdate = true; if ((g > .55) !== (groundMat.map === TEX.turf)) { groundMat.map = g > .55 ? TEX.turf : TEX.ground; groundMat.needsUpdate = true; } }
    /* grietas en el fondo seco y orilla mojada que brilla */
    const crackG = new T.PlaneGeometry(POND.rx * 2.1, POND.rz * 2.1, 40, 30); crackG.rotateX(-Math.PI / 2); crackG.translate(POND.x, 0, POND.z); { const p = crackG.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)) + .012); crackG.computeVertexNormals(); }
    const crackMat = new T.MeshStandardMaterial({ map: TEX.cracks, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }); add(crackG, crackMat, 0, 0, 0, null, false);
    const ringG = new T.RingGeometry(.9, 1.16, 90, 3); ringG.rotateX(-Math.PI / 2); ringG.scale(POND.rx, 1, POND.rz); ringG.translate(POND.x, 0, POND.z); { const p = ringG.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)) + .016); ringG.computeVertexNormals(); }
    const ringMat = std('#4a3522', { transparent: true, opacity: 0, roughness: .18, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); add(ringG, ringMat, 0, 0, 0, null, false);

    /* ---------- montañas lejanas ---------- */
    const ridges = [[-30, 5.2, '#b4946f', '#3f7d58', 1], [-40, 8, '#bd9f7c', '#4f8a7a', 2.3], [-52, 11.5, '#c8ad8a', '#6c9cb0', 4]].map(([z, h, a, b, ph]) => {
      const sh = new T.Shape(); sh.moveTo(-60, -4); for (let x = -60; x <= 92; x += 1.6) sh.lineTo(x, h * (.62 + .3 * Math.sin(x * .12 + ph) + .14 * Math.sin(x * .37 + ph * 2)) + R() * .25); sh.lineTo(92, -4);
      const mat = std(a, { map: TEX.rock, roughness: 1 }); const m = add(new T.ShapeGeometry(sh), mat, 0, 0, z, null, false); m.receiveShadow = false; return { mat, a: col(a), b: col(b) }; });

    /* ---------- piedras ---------- */
    const rockMat = std('#b9b0a4', { map: TEX.rock, bumpMap: TEX.rockB, bumpScale: 1.2, roughness: .9 });
    function rock(x, y, z, r, parent) { const g = new T.IcosahedronGeometry(r, 3), p = g.attributes.position, v = new T.Vector3(), o = R() * 9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .22 * Math.sin(v.x * 4.1 / r + o) * Math.sin(v.y * 3.3 / r + o * 2) + .14 * Math.sin(v.z * 7 / r + o) + .08 * Math.sin((v.x + v.y) * 11 / r); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y * .72, v.z); } g.computeVertexNormals(); const m = add(g, rockMat, x, y + r * .4, z, parent); m.rotation.y = R() * 6; return m; }
    for (const [x, z, r] of [[1.2, 1.4, .5], [11.6, 3.6, .42], [18.2, .1, .5], [17.9, .9, .26], [9, -3.4, .7], [24.5, -3.8, .55], [31, 1.6, .8], [-1.5, -2.5, .9], [15.8, -1.6, .3], [12.4, -1.1, .22]]) rock(x, 0, z, r);
    for (let i = 0; i < 60; i++) { const x = -4 + R() * 38, z = -5 + R() * 10; if (pondD(x, z) > 1.15 && !(z > 1.3 && z < 3.4 && ((x > 2.5 && x < 11.5) || x > 18))) rock(x, height(x, z) - .03, z, .05 + R() * .07); }

    /* ---------- árboles ---------- */
    const barkMat = std('#8a6248', { map: TEX.bark, bumpMap: TEX.barkB, bumpScale: 2, roughness: .95 });
    const leafGeo = new T.PlaneGeometry(.75, .75), leafMat = std('#ffffff', { map: TEX.leaves, alphaTest: .45, side: T.DoubleSide, roughness: .7, emissive: '#10240c' });
    const trees = [], windU = { value: 0 };
    const sway = (mat, amp, byHeight) => { mat.onBeforeCompile = sh => { sh.uniforms.uTime = windU; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <project_vertex>', '#ifdef USE_INSTANCING\n float ph = instanceMatrix[3][0]*1.7 + instanceMatrix[3][2]*2.3;\n#else\n float ph = 0.0;\n#endif\n vec4 mvPosition = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n mvPosition = instanceMatrix * mvPosition;\n#endif\n float k = ' + (byHeight ? 'max(position.y, 0.0)' : '1.0') + ';\n mvPosition.x += sin(uTime*1.7 + ph) * ' + amp.toFixed(3) + ' * k;\n mvPosition.z += cos(uTime*1.3 + ph) * ' + (amp * .6).toFixed(3) + ' * k;\n mvPosition = modelViewMatrix * mvPosition;\n gl_Position = projectionMatrix * mvPosition;'); }; return mat; };
    sway(leafMat, .06);
    const limb = (parent, ax, ay, az, bx, by, bz, r0, r1) => { const a = new T.Vector3(ax, ay, az), b = new T.Vector3(bx, by, bz), d = b.clone().sub(a), len = d.length(); const m = add(new T.CylinderGeometry(r1, r0, len, 9, 3), barkMat, 0, 0, 0, parent); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; };
    function tree(x, z, k) {
      const g = grp(x, height(x, z), z); g.scale.setScalar(k);
      limb(g, 0, -.1, 0, .06, 1.25, 0, .27, .17); limb(g, .06, 1.2, 0, -.05, 2.1, .03, .17, .09);
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + R(); limb(g, 0, .05, 0, Math.cos(a) * .48, -.08, Math.sin(a) * .48, .11, .02); }
      const tips = [[-.8, 2.25, .2], [.85, 2.4, -.15], [-.25, 2.75, -.5], [.35, 2.6, .55], [0, 3.0, 0]];
      for (const [tx, ty, tz] of tips) { limb(g, .02, 1.3 + R() * .5, 0, tx * .8, ty, tz * .8, .09, .03); limb(g, tx * .5, (1.5 + ty) / 2, tz * .5, tx * 1.15, ty + .28, tz * 1.2 + .12, .035, .012); }
      const N = 130, leaves = new T.InstancedMesh(leafGeo, leafMat, N), m = new T.Object3D(), c = new T.Color(); leaves.castShadow = true; leaves.receiveShadow = true;
      for (let i = 0; i < N; i++) { const tip = tips[i % tips.length], a = R() * 6.28, b = Math.acos(R() * 2 - 1), r = .25 + Math.cbrt(R()) * .5; m.position.set(tip[0] + Math.sin(b) * Math.cos(a) * r * 1.15, tip[1] + .1 + Math.cos(b) * r * .8, tip[2] + Math.sin(b) * Math.sin(a) * r); m.rotation.set((R() - .5) * 1.6, (R() - .5) * 1.8, R() * 6); m.scale.setScalar(.7 + R() * .6); m.updateMatrix(); leaves.setMatrixAt(i, m.matrix);
        leaves.setColorAt(i, c.setHSL(.24 + R() * .09, .55 + R() * .2, .24 + Math.max(0, m.position.y - 1.9) * .17 + R() * .08)); }
      g.add(leaves); trees.push({ leaves, N });
      return g;
    }
    for (const [x, z, k] of [[.3, -2.3, 1.05], [8.6, -4.2, .95], [17.6, -3.6, 1.15], [12.5, -7.5, 1], [20.8, -6.5, .9], [3.5, -8, 1.1], [33, -2.5, 1], [24, -9, 1.2], [-4, -5, 1.2], [39, -6, 1.3]]) tree(x, z, k);
    const nestTree = tree(29.2, -1.3, 1.5);

    /* tronco con dos ramas en una sola pieza (se repite muchas veces) */
    function bare() { const parts = [[0, 0, 0, 0, 1, 0, .11, .05], [0, .55, 0, -.34, .98, 0, .05, .015], [0, .68, 0, .3, 1.12, .08, .04, .012]].map(([ax, ay, az, bx, by, bz, r0, r1]) => { const a = new T.Vector3(ax, ay - .5, az), d = new T.Vector3(bx - ax, by - ay, bz - az), len = d.length(), g = new T.CylinderGeometry(r1, r0, len, 6).toNonIndexed(); g.applyMatrix4(new T.Matrix4().compose(a.addScaledVector(d, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()), new T.Vector3(1, 1, 1))); return g; });
      const out = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const n = parts[0].attributes[k].itemSize, all = new Float32Array(parts.reduce((t, g) => t + g.attributes[k].array.length, 0)); let o = 0; for (const g of parts) { all.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(all, n)); } parts.forEach(g => g.dispose()); return out; }
    /* bosque de las lomas: le da escala y profundidad al fondo */
    const farN = 150, farG = new T.IcosahedronGeometry(.7, 1); { const p = farG.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiplyScalar(1 + .22 * Math.sin(v.x * 9) * Math.sin(v.y * 8 + v.z * 7)); p.setXYZ(i, v.x, v.y, v.z); } farG.computeVertexNormals(); }
    const farTop = new T.InstancedMesh(farG, std('#ffffff', { map: TEX.leaves, roughness: 1 }), farN), farTrunk = new T.InstancedMesh(bare(), barkMat, farN), far = [];
    { const o = new T.Object3D(), c = new T.Color(); for (let i = 0; i < farN; i++) { const x = -12 + R() * 56, z = -8.5 - R() * 19, k = .55 + R() * .8, y = height(x, z); far.push([x, y, z, k]); o.position.set(x, y + .45 * k, z); o.scale.set(k, k, k); o.updateMatrix(); farTrunk.setMatrixAt(i, o.matrix); farTop.setColorAt(i, c.setHSL(.25 + R() * .1, .45, .2 + R() * .16)); } scene.add(farTop, farTrunk); }
    let lastFar = -1;
    function forest(g) { if (Math.abs(g - lastFar) < .03 && lastFar >= 0) return; lastFar = g; const o = new T.Object3D(); far.forEach(([x, y, z, k], i) => { o.position.set(x, y + 1.15 * k, z); o.scale.set(k * g, k * g * 1.15, k * g); o.updateMatrix(); farTop.setMatrixAt(i, o.matrix); }); farTop.instanceMatrix.needsUpdate = true; farTop.visible = g > .03; }

    /* ---------- pasto y flores (viento) ---------- */
    const blade = new T.BufferGeometry(); { const P = [], I = []; for (let b = 0; b < 5; b++) { const a = b * 1.25, ox = Math.cos(a) * .045, oz = Math.sin(a) * .045, lean = (b - 2) * .05, o = b * 5; P.push(ox - .016, 0, oz, ox + .016, 0, oz, ox - .011 + lean * .4, .14, oz, ox + .011 + lean * .4, .14, oz, ox + lean * 1.3, .3 + (b % 3) * .04, oz + lean * .5); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); } blade.setAttribute('position', new T.Float32BufferAttribute(P, 3)); blade.setIndex(I); blade.computeVertexNormals(); const n = blade.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, .15); }
    const grassMat = sway(new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, side: T.DoubleSide }), .16, true), GN = 4200, grass = new T.InstancedMesh(blade, grassMat, GN), gm = new T.Object3D(), gc = new T.Color(), tufts = [];
    const freeAt = (x, z) => pondD(x, z) > 1.16 && !(x > 2.2 && x < 11.8 && z > 1.3 && z < 3.4) && !(x > 18.3 && x < 27 && z > 1.8 && z < 3.1);
    for (let i = 0; i < GN; i++) { let x, z; do { x = -6 + R() * 42; z = -11 + Math.pow(R(), .8) * 17; } while (!freeAt(x, z) || (Math.abs(z - .1 - Math.sin(x * .5) * .35) < .55 && R() < .85)); tufts.push([x, z, R() * 6.28, .6 + R() * .8]); grass.setColorAt(i, gc.setHSL(0, 0, .8 + R() * .2)); }
    grass.receiveShadow = true; scene.add(grass);
    const petal = new T.SphereGeometry(.05, 7, 5), flowers = new T.InstancedMesh(petal, std('#ffffff', { roughness: .6, emissive: '#222222' }), 260), fl = [];
    { const cols = ['#ffffff', '#ffd60a', '#ff7eb6', '#b28dff']; for (let i = 0; i < 260; i++) { let x, z; do { x = -4 + R() * 38; z = -7 + R() * 12; } while (!freeAt(x, z)); fl.push([x, z]); flowers.setColorAt(i, col(cols[i % 4])); } scene.add(flowers); }
    let lastG2 = -1;
    function meadow(g) { if (Math.abs(g - lastG2) < .03 && lastG2 >= 0) return; lastG2 = g;
      grassMat.color.copy(mix('#d8ab62', '#63b23c', g));
      tufts.forEach(([x, z, a, k], i) => { gm.position.set(x, height(x, z) - .02, z); gm.rotation.set(0, a, 0); gm.scale.set(k, k * (.55 + g * .6), k); gm.updateMatrix(); grass.setMatrixAt(i, gm.matrix); }); grass.instanceMatrix.needsUpdate = true;
      fl.forEach(([x, z], i) => { gm.position.set(x, height(x, z) + .2 * g, z); gm.rotation.set(0, 0, 0); gm.scale.setScalar(Math.max(.001, (g - .4) * 1.7)); gm.updateMatrix(); flowers.setMatrixAt(i, gm.matrix); }); flowers.instanceMatrix.needsUpdate = true; flowers.visible = g > .42; }

    /* ---------- manantial y cauce ---------- */
    const earth = std('#9a6c45', { map: TEX.soil, roughness: .97 }), capDry = col('#d3a86f'), capLush = col('#69a83f'), capMat = std('#d3a86f', { map: TEX.soil, roughness: .95 });
    const waterMat = new T.MeshStandardMaterial({ color: '#3fa9e0', roughness: .06, metalness: .25, transparent: true, opacity: .82, envMapIntensity: 2.2 });
    const ripple = t3.tex('ripple', 2, 2, true); waterMat.normalMap = ripple; waterMat.normalScale.set(.5, .5);
    const stoneEdge = []; const unit = new T.BoxGeometry(1, 1, 1);
    const spring = grp(CX - .9, 0, CHZ);
    add(unit.clone(), earth, 0, top(D.h0) / 2, 0, spring).scale.set(1.8, top(D.h0), 1.5);
    rock(-.55, top(D.h0) - .05, -.1, .62, spring); rock(.1, top(D.h0) - .05, -.55, .4, spring); rock(-.9, 0, .7, .45, spring);
    add(new T.CylinderGeometry(.42, .42, .08, 24), waterMat, .35, top(D.h0) + .03, .05, spring, false);
    const cells = D.cells.map((h, i) => {
      const g = grp(cellX(i), 0, CHZ), body = add(unit, earth, 0, 0, 0, g), cap = add(unit, capMat, 0, 0, 0, g); cap.scale.set(1.02, .08, 1.52);
      for (let k = 0; k < 5; k++) { const s = rock((R() - .5) * .8, 0, .73, .04 + R() * .05, g); stoneEdge.push({ s, i, y: R() }); }
      const water = add(unit, waterMat, 0, 0, 0, g, false); water.visible = false;
      const fall = add(new T.PlaneGeometry(.14, 1), waterMat, -.5, 0, .62, g, false); fall.visible = false;
      const proxy = add(unit, new T.MeshBasicMaterial({ visible: false }), 0, 1.1, 0, g, false); proxy.scale.set(.92, 2.3, 1.5); proxy.userData = { cell: i };
      const edge = new T.LineSegments(new T.EdgesGeometry(unit), new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 })); g.add(edge);
      return { g, body, cap, water, fall, proxy, edge, shown: h };
    });
    const levelLine = grp(); if (L < 2) for (let x = CX - .2; x < CX + D.cells.length; x += .34) add(unit, new T.MeshBasicMaterial({ color: '#1e78c8' }), x, top(D.h0) + .02, CHZ + .8, levelLine, false).scale.set(.2, .035, .035);
    const stopMark = sprite('✋', .9); stopMark.visible = false;
    /* lo que corre al final del cauce hacia el estanque */
    const inlet = add(new T.PlaneGeometry(1, 1), waterMat, 0, 0, 0, null, false); inlet.rotation.x = -Math.PI / 2; inlet.visible = false; { const x0 = CX + D.cells.length, x1 = POND.x - POND.rx * .8; inlet.scale.set(x1 - x0, .7, 1); inlet.position.set((x0 + x1) / 2, .05, CHZ - .2); }

    /* ---------- estanque que refleja ---------- */
    const waterShader = { name: 'agua', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uOpacity: { value: 1 } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 wp; void main(){ vUv = textureMatrix * vec4(position,1.0); wp = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 color; uniform sampler2D tDiffuse; uniform float uTime; uniform float uOpacity; varying vec4 vUv; varying vec3 wp; void main(){ vec2 r = vec2(sin(wp.x*5.0+uTime*1.6)+sin(wp.z*9.0-uTime*2.1), cos(wp.z*7.0+uTime*1.3)+sin((wp.x+wp.z)*11.0+uTime*2.6)); vec4 uv = vUv; uv.xy += r*0.0045*uv.w; vec3 refl = texture2DProj(tDiffuse, uv).rgb; vec3 V = normalize(cameraPosition - wp); float fr = pow(1.0 - max(V.y, 0.0), 2.0); vec3 c = mix(color, refl, 0.38 + 0.5*fr); float spark = pow(max(0.0, sin(wp.x*8.0 + r.x*2.0 + uTime) * sin(wp.z*13.0 + r.y*2.0 - uTime*1.4)), 14.0); c += vec3(spark*0.55); gl_FragColor = vec4(c, uOpacity);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' };
    const disc = new T.CircleGeometry(1, 72);
    const mirror = new T.Reflector(disc, { textureWidth: 768, textureHeight: 512, color: '#1f6f8f', shader: waterShader, clipBias: .003 }); mirror.rotation.x = -Math.PI / 2; mirror.material.transparent = true; mirror.visible = false; scene.add(mirror);
    const plain = add(disc.clone(), waterMat, 0, 0, 0, null, false); plain.rotation.x = -Math.PI / 2; plain.visible = false;
    const pads = []; for (const [dx, dz, r] of [[-1.7, .5, .3], [-1.2, 1, .22], [1.9, -.6, .28], [2.2, .1, .2]]) { const p = add(new T.CircleGeometry(r, 20, .4, 5.6), std('#3f9e46', { roughness: .45, side: T.DoubleSide }), POND.x + dx, 0, POND.z + dz, null, false); p.rotation.x = -Math.PI / 2; pads.push(p); }
    const reeds = []; for (let i = 0; i < 46; i++) { const a = -2.9 + R() * 2.6, x = POND.x + Math.cos(a) * POND.rx * (1.02 + R() * .08), z = POND.z + Math.sin(a) * POND.rz * (1.02 + R() * .08); const h = .5 + R() * .6, m = add(new T.ConeGeometry(.025, h, 5), std('#6fa047'), x, h / 2 - .06, z); m.rotation.z = (R() - .5) * .25; reeds.push(m); }

    /* ---------- sitios para sembrar ---------- */
    const wetSoil = std('#3f2a1a', { map: TEX.soil, roughness: .28, envMapIntensity: 1.6 }), drySoil = std('#d9b27c', { map: TEX.soil, roughness: 1 });
    const mound = new T.SphereGeometry(.44, 24, 12, 0, 6.29, 0, 1.2); mound.translate(0, -.16, 0);
    const spots = S.spots.map((k, i) => {
      const g = grp(SEEDX(i), 0, SEEDZ), o = { g };
      if (k === 'agua') { const w = add(new T.CircleGeometry(.46, 30), waterMat, 0, .045, 0, g, false); w.rotation.x = -Math.PI / 2; }
      else if (k === 'roca') rock(0, -.12, 0, .48, g);
      else { const m = add(mound, k === 'seco' ? drySoil : wetSoil, 0, 0, 0, g); m.scale.y = .55; if (k === 'seco') { const c = add(new T.CircleGeometry(.36, 24), crackMat, 0, .09, 0, g, false); c.rotation.x = -Math.PI / 2; } }
      if (k === 'sombra') { for (const x of [-.56, .56]) rock(x, .05, -.25, .24, g), add(new T.CylinderGeometry(.09, .13, 1, 9), rockMat, x, .5, -.2, g); const roof = rock(0, .78, 0, .72, g); roof.scale.set(1.1, .42, 1.15); }
      o.seed = add(new T.SphereGeometry(.11, 14, 10), std('#c99a52', { roughness: .5 }), 0, .17, 0, g); o.seed.scale.y = 1.25;
      const pl = grp(0, .08, 0, g); o.plant = pl;
      limb(pl, 0, 0, 0, .02, .36, 0, .035, .028).material = std('#3f9a3a'); limb(pl, .02, .36, 0, 0, .66, 0, .028, .018).material = std('#3f9a3a');
      const leafShape = new T.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(.16, .15, .42, .02); leafShape.quadraticCurveTo(.18, -.13, 0, 0);
      const lm = std('#55bd45', { side: T.DoubleSide, roughness: .55 });
      for (let n = 0; n < 4; n++) { const lf = add(new T.ShapeGeometry(leafShape), lm, 0, .18 + n * .12, 0, pl); lf.rotation.set(-.5, n * 1.7, .35); }
      const head = grp(0, .7, 0, pl); const pc = std(['#ff7eb6', '#ffffff', '#b28dff'][i % 3], { roughness: .5 }); for (let n = 0; n < 7; n++) { const p = add(new T.SphereGeometry(.09, 10, 8), pc, Math.cos(n * .9) * .12, Math.sin(n * .9) * .12, 0, head); p.scale.z = .45; } add(new T.SphereGeometry(.08, 12, 10), std('#ffc93c'), 0, 0, .05, head); o.head = head;
      o.proxy = add(unit, new T.MeshBasicMaterial({ visible: false }), 0, .45, 0, g, false); o.proxy.scale.set(1, 1, 1.1); o.proxy.userData = { seed: i };
      return o;
    });

    /* ---------- personajes ---------- */
    function sprite(text, size) { const c = WE.tres.canvas(128, 128, x => { x.fillStyle = 'rgba(255,255,255,.96)'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.font = '68px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; x.fillText(text, 64, 70); }); const s = new T.Sprite(new T.SpriteMaterial({ map: t3.own(new T.CanvasTexture(c)), depthTest: false, transparent: true })); s.material.map.colorSpace = T.SRGBColorSpace; s.scale.setScalar(size); s.renderOrder = 5; scene.add(s); return s; }
    const ball = (r, mat, x, y, z, parent, sx, sy, sz) => { const m = add(new T.SphereGeometry(r, 22, 16), mat, x, y, z, parent); if (sx) m.scale.set(sx, sy, sz); return m; };
    const capsule = (r, len, mat, x, y, z, parent) => add(new T.CapsuleGeometry(r, len, 6, 14), mat, x, y, z, parent);
    const skin = std('#f0b98c', { roughness: .65 }), hair = std('#4a2f1f', { map: TEX.bark, roughness: .7 }), shirt = std(SHIRTS[st.av], { map: TEX.soil, roughness: .9 }), pants = std('#3b4470', { map: TEX.soil, roughness: .92 }), boot = std('#5a3a22', { roughness: .5 }), leather = std('#8a5a32', { map: TEX.rock, roughness: .6 }), straw = std('#e8b84a', { map: TEX.turf, roughness: .85 }), black = std('#161620', { roughness: .15 }), white = std('#ffffff', { roughness: .3 });
    const hero = grp(), body = grp(0, 0, 0, hero); hero.scale.setScalar(1.15);
    const legs = [-.14, .14].map(x => { const g = grp(x, .52, 0, body); capsule(.1, .3, pants, 0, -.22, 0, g); ball(.13, boot, 0, -.45, .05, g, 1, .72, 1.45); return g; });
    capsule(.27, .3, shirt, 0, .84, 0, body); add(new T.TorusGeometry(.25, .035, 8, 24), leather, 0, .63, 0, body).rotation.x = Math.PI / 2;
    const arms = [-.33, .33].map((x, i) => { const g = grp(x, 1.03, 0, body); capsule(.08, .24, shirt, 0, -.15, 0, g); ball(.085, skin, 0, -.37, 0, g); g.rotation.z = i ? .16 : -.16; return g; });
    add(new T.BoxGeometry(.42, .46, .24, 2, 2, 2), leather, 0, .88, -.34, body); capsule(.09, .34, std('#3f9e6b', { map: TEX.soil }), 0, 1.16, -.36, body).rotation.z = Math.PI / 2;
    for (const x of [-.16, .16]) add(new T.TorusGeometry(.2, .028, 6, 18, 3.4), leather, x, .94, 0, body).rotation.y = Math.PI / 2;
    const head = grp(0, 1.45, 0, body);
    ball(.31, skin, 0, 0, 0, head); ball(.325, hair, 0, .045, -.045, head, 1, .98, .97); ball(.29, skin, 0, -.035, .055, head, .96, .92, .95);
    for (const x of [-.11, .11]) { ball(.066, white, x, .02, .295, head, 1, 1.15, .55); ball(.038, black, x * .96, .015, .332, head); ball(.012, white, x * .96 + .014, .032, .366, head); ball(.05, skin, x * 2.75, -.02, 0, head, .6, 1, .8); }
    add(new T.TorusGeometry(.075, .014, 6, 16, 2.2), std('#9a3f3a'), 0, -.085, .318, head).rotation.z = Math.PI + .47;
    ball(.042, skin, 0, -.04, .335, head);
    const hat = grp(0, .2, -.01, head); add(new T.CylinderGeometry(.47, .5, .045, 30), straw, 0, 0, 0, hat); ball(.27, straw, 0, .04, 0, hat, 1, .85, 1); add(new T.CylinderGeometry(.272, .278, .08, 26), std('#a0432c'), 0, .075, 0, hat); hat.rotation.x = -.12;
    /* Goti */
    const drop = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI, y = -Math.cos(a) * .24; drop.push(new T.Vector2(Math.sin(a) * .22 * (y > 0 ? 1 - y * 2.4 : 1), y > 0 ? y * 1.7 : y)); }
    const goti = grp(); add(new T.LatheGeometry(drop, 30), new T.MeshPhysicalMaterial({ color: '#4cc0f0', roughness: .04, metalness: .05, clearcoat: 1, transparent: true, opacity: .9, envMapIntensity: 2.5, emissive: '#0a3a55' }), 0, 0, 0, goti);
    for (const x of [-.075, .075]) { ball(.04, black, x, -.02, .205, goti); ball(.013, white, x + .012, -.005, .242, goti); }
    add(new T.TorusGeometry(.045, .01, 6, 12, 2.4), black, 0, -.085, .21, goti).rotation.z = Math.PI + .37;
    /* animales */
    function frog() { const g = grp(), skinF = std('#57b53a', { map: TEX.rock, roughness: .3 }), belly = std('#d9ef9a', { roughness: .4 }); ball(.3, skinF, 0, .26, 0, g, 1.05, .82, 1); ball(.22, belly, 0, .2, .13, g, 1, .8, .9);
      for (const x of [-.17, .17]) { ball(.12, skinF, x, .5, .1, g); ball(.085, std('#ffe566'), x, .51, .18, g); ball(.042, black, x, .51, .25, g, .7, 1.2, 1); ball(.15, skinF, x * 1.75, .12, -.05, g, .8, .65, 1.3); ball(.09, skinF, x * 1.3, .04, .25, g, 1.2, .45, 1.2); }
      add(new T.TorusGeometry(.13, .012, 6, 20, 2.4), black, 0, .33, .27, g).rotation.z = Math.PI + .37; return { g }; }
    function bee() { const g = grp(), y = std('#ffcc22', { roughness: .8, map: TEX.soil }), dk = std('#1c1a22', { roughness: .6 }), body = grp(0, 0, 0, g); ball(.22, y, 0, 0, 0, body, 1.35, 1, 1); for (const x of [-.08, .1]) add(new T.TorusGeometry(.205, .042, 8, 24), dk, x, 0, 0, body).rotation.y = Math.PI / 2;
      ball(.16, dk, .32, .03, 0, body); for (const z of [-.08, .08]) { ball(.04, white, .44, .07, z, body); ball(.022, black, .472, .07, z, body); limb(body, .36, .15, z * .6, .44, .34, z * 1.6, .012, .008).material = dk; ball(.025, dk, .44, .34, z * 1.6, body); }
      const wm = std('#e8f7ff', { transparent: true, opacity: .55, roughness: .05, side: T.DoubleSide }); const wings = [-1, 1].map(s => { const w = grp(0, .18, s * .08, body); const p = add(new T.CircleGeometry(.2, 20), wm, -.04, .02, s * .18, w, false); p.rotation.x = -Math.PI / 2; p.scale.set(.75, 1.2, 1); return w; }); return { g, body, wings }; }
    function bird() { const g = grp(), blue = std('#2f7fd8', { map: TEX.turf, roughness: .7 }), light = std('#cfeaff', { roughness: .7 }), body = grp(0, 0, 0, g); ball(.24, blue, 0, .26, 0, body, 1.15, 1, 1); ball(.18, light, .07, .21, .08, body); ball(.17, blue, .2, .53, 0, body); for (const z of [-.085, .085]) { ball(.038, white, .31, .57, z, body); ball(.022, black, .34, .572, z, body); }
      const beak = add(new T.ConeGeometry(.055, .18, 8), std('#ffa31a', { roughness: .4 }), .42, .52, 0, body); beak.rotation.z = -Math.PI / 2;
      for (let i = -1; i <= 1; i++) { const t = add(new T.BoxGeometry(.3, .025, .07), blue, -.38, .25 + Math.abs(i) * .01, i * .07, body); t.rotation.set(0, i * .25, .35); }
      const wings = [-1, 1].map(s => { const w = grp(0, .34, s * .2, body); ball(.17, std('#1c5aa8', { roughness: .65 }), -.08, -.05, s * .02, w, 1.25, .7, .28); return w; });
      for (const z of [-.07, .07]) limb(g, .02, .06, z, .05, -.02, z, .016, .016).material = std('#c9741a'); return { g, body, wings }; }
    const MAKE = { rana: frog, abeja: bee, ave: bird };
    const critters = ANIMALS.map((a, i) => { const c = MAKE[a.id](); c.id = a.id; c.spot = a.spot; c.ask = sprite('❓', .62); c.proxy = add(unit, new T.MeshBasicMaterial({ visible: false }), WAITX(i), .7, WAITZ, null, false); c.proxy.scale.set(.95, 1.6, .9); c.proxy.userData = { animal: i }; return c; });
    const itemSprites = {}; ANIMALS.forEach(a => { itemSprites[a.id] = sprite(ITEMS[a.item][0], .62); });

    /* ---------- casas de los animales ---------- */
    const logG = grp(SPOTP.orilla[0], .2, SPOTP.orilla[1]); { const l = add(new T.CylinderGeometry(.26, .3, 1.5, 16), barkMat, 0, 0, 0, logG); l.rotation.z = Math.PI / 2; for (const x of [-.76, .76]) { const e = add(new T.CircleGeometry(x < 0 ? .29 : .25, 20), std('#d9a866', { map: TEX.rock }), x, 0, 0, logG); e.rotation.y = Math.sign(x) * Math.PI / 2; for (const r of [.09, .17]) { const ring = add(new T.TorusGeometry(r, .009, 4, 24), std('#8a5a30'), x * 1.005, 0, 0, logG, false); ring.rotation.y = Math.PI / 2; } } }
    const bloom = grp(SPOTP.pradera[0], 0, SPOTP.pradera[1]); for (let i = 0; i < 16; i++) { const x = (R() - .5) * 1.7, z = (R() - .5) * 1.1, h = .28 + R() * .3; limb(bloom, x, 0, z, x, h, z, .018, .014).material = std('#3f9a3a'); const c = std(['#ff5d8f', '#ffcf33', '#b28dff', '#ff8a3d'][i % 4], { roughness: .5 }); for (let n = 0; n < 5; n++) ball(.06, c, x + Math.cos(n * 1.26) * .085, h, z + Math.sin(n * 1.26) * .085, bloom, 1, .45, 1); ball(.05, std('#ffe566'), x, h + .02, z, bloom); }
    const house = grp(SPOTP.arbol[0] + .2, 1.95, SPOTP.arbol[1] - .25); add(new T.BoxGeometry(.56, .58, .46), std('#c48a4a', { map: TEX.bark }), 0, 0, 0, house); for (const s of [-1, 1]) { const r = add(new T.BoxGeometry(.46, .07, .58), std('#b0392b', { map: TEX.soil }), s * .17, .39, 0, house); r.rotation.z = -s * .72; } add(new T.CircleGeometry(.11, 18), black, 0, .04, .232, house); limb(house, 0, -.13, .23, 0, -.13, .38, .022, .022);
    const rings = {}; for (const [k, [x, z]] of Object.entries(SPOTP)) { const r = add(new T.TorusGeometry(.62, .05, 8, 40), new T.MeshBasicMaterial({ color: '#ffffff' }), x, k === 'arbol' ? 2 : .12, z + (k === 'arbol' ? .1 : 0), null, false); if (k !== 'arbol') r.rotation.x = -Math.PI / 2; const proxy = add(unit, new T.MeshBasicMaterial({ visible: false }), x, k === 'arbol' ? 1.7 : .45, z, null, false); proxy.scale.set(1.5, k === 'arbol' ? 1.6 : .9, 1.3); proxy.userData = { spot: k }; rings[k] = { r, proxy }; }
    const butterflies = []; for (let i = 0; i < 6; i++) { const g = grp(), wm = std(['#ff9f1c', '#ffd23f', '#7ec8ff'][i % 3], { side: T.DoubleSide, emissive: '#332200' }); const w = [-1, 1].map(s => { const p = grp(0, 0, 0, g); const c = add(new T.CircleGeometry(.11, 14), wm, 0, 0, s * .1, p, false); c.rotation.x = -Math.PI / 2; return p; }); ball(.025, black, 0, 0, 0, g, 3, 1, 1); butterflies.push({ g, w }); }
    const bow = grp(16, -.5, -14); ['#ff5d5d', '#ff9f1c', '#ffd60a', '#59c25a', '#3f95dd', '#8a4fd0'].forEach((c, i) => add(new T.TorusGeometry(10 - i * .26, .13, 6, 90, Math.PI), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .42, fog: false, depthWrite: false }), 0, 0, 0, bow, false));
    /* polen (o polvo cuando está seco) y salpicaduras */
    const PN = 260, pg = new T.BufferGeometry(), pp = new Float32Array(PN * 3); for (let i = 0; i < PN; i++) { pp[i * 3] = R() * 16 - 8; pp[i * 3 + 1] = R() * 4; pp[i * 3 + 2] = R() * 10 - 5; } pg.setAttribute('position', new T.BufferAttribute(pp, 3));
    const dust = new T.Points(pg, new T.PointsMaterial({ map: TEX.dot, size: .09, transparent: true, depthWrite: false, opacity: .7, color: '#e8c899' })); scene.add(dust);
    const bits = []; const bitG = new T.SphereGeometry(.06, 8, 6);
    function burst(x, y, z, c) { const m = std(c); for (let i = 0; i < 18; i++) { const o = add(bitG, m, x, y, z); bits.push({ o, vx: (R() - .5) * 2.6, vy: 1 + R() * 2.4, vz: (R() - .5) * 2.6, t: .8 }); } }

    /* ---------- cámara: solo se mueve cuando hay algo que seguir ---------- */
    let camX = Math.max(5.5, st.x + 1.5), camY = 4.7, tour = 0, wasEnd = st.m === 4;
    const ndcHit = (p, objs) => t3.pick(p, objs);
    const api = {
      stats: () => t3.stats(), hud: html => { t3.hud.innerHTML = html; }, burst,
      hit(p, st) {
        if (st.phase === 'juego' && st.m === 1 && (st.tool === 'cavar' || st.tool === 'tapar')) { const h = ndcHit(p, cells.map(c => c.proxy)); if (h) return h.object.userData; }
        if (st.phase === 'juego' && st.m === 2) { const h = ndcHit(p, spots.map(s => s.proxy)); if (h) return h.object.userData; }
        if (st.phase === 'juego' && st.m === 3) { const h = ndcHit(p, critters.filter(c => !st.homes[c.spot]).map(c => c.proxy)); if (h) return h.object.userData; if (ITEMS[st.tool]) { const s = ndcHit(p, Object.entries(rings).filter(([k]) => !st.homes[k]).map(([, v]) => v.proxy)); if (s) return s.object.userData; } }
        const g = ndcHit(p, [ground]); return g ? { x: g.point.x, z: g.point.z } : null;
      },
      /* dónde se ve en pantalla cada cosa que se puede tocar (fracción del ancho y alto): lo usan las pruebas */
      targets() { return { cells: st.cells.map((h, i) => t3.project(cellX(i), top(h) * .6, CHZ + .75)), spots: S.spots.map((k, i) => t3.project(SEEDX(i), .12, SEEDZ + .2)), animals: ANIMALS.map((a, i) => t3.project(WAITX(i), .35, WAITZ)), homes: Object.fromEntries(Object.entries(SPOTP).map(([k, [x, z]]) => [k, t3.project(x, k === 'arbol' ? 1.8 : .25, z)])), ground: t3.project(st.x, 0, -.8) }; },
      destroy() { t3.destroy(); }
    };
    t3.onQuality(q => { grass.count = q >= 3 ? GN : q === 2 ? 2800 : q === 1 ? 1600 : 800; if (q < 3 && sun.shadow.mapSize.x !== 1024) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } for (const t of trees) t.max = q >= 2 ? t.N : 70; sun.castShadow = q >= 2; });

    /* lo diminuto no proyecta sombra: no se nota y ahorra mucho dibujo */
    scene.traverse(m => { if (m.isMesh && m.castShadow && !m.isInstancedMesh) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z) < .16) m.castShadow = false; } });
    let wlk = 0, face = 0;
    t3.loop((t, dt) => {
      step(dt);
      const d = dt, w = st.pondW, g = st.green, life = .12 * w + .88 * g, wet = Math.max(w * .6, g);
      windU.value = t; tint(g); meadow(g); forest(life);
      ripple.offset.set(t * .06, t * .035);
      /* cielo y luz */
      SKY.top.copy(mix('#b79a7c', '#2f86d8', wet)); SKY.low.copy(mix('#f3dcb4', '#d6f0ff', wet)); scene.fog.color.copy(SKY.low);
      hemi.color.copy(mix('#ffeccc', '#cfeaff', wet)); hemi.groundColor.copy(mix('#8a623c', '#3f6a2a', g));
      ridges.forEach(r => r.mat.color.copy(r.a).lerp(r.b, g));
      clouds.forEach((c, i) => { c.material.opacity = .22 + .55 * w; c.position.x += d * .25; if (c.position.x > 52) c.position.x = -18; });
      /* estanque */
      crackMat.opacity = 1 - w * .97; ringMat.opacity = Math.min(.75, w * 1.2) * (1 - g * .25);
      const wy = -.7 + .6 * w, rad = Math.sqrt(Math.max(0, 1 - Math.pow((wy + .06) / -.72, 1))) ; const has = w > .03, fine = t3.quality >= 2;
      mirror.visible = has && fine; plain.visible = has && !fine;
      for (const m of [mirror, plain]) { m.position.set(POND.x, wy, POND.z); m.scale.set(POND.rx * Math.min(1.01, rad + .02), POND.rz * Math.min(1.01, rad + .02), 1); }
      mirror.material.uniforms.uTime.value = t; mirror.material.uniforms.uOpacity.value = .93;
      pads.forEach((p, i) => { p.visible = w > .75; p.position.y = wy + .015 + Math.sin(t * 1.4 + i) * .006; });
      reeds.forEach(r => { r.material.color.copy(mix('#c0975a', '#5f9a3c', Math.max(w * .5, g))); });
      /* árboles: las copas brotan */
      for (const tr of trees) { tr.leaves.count = Math.round(Math.min(tr.max || tr.N, tr.N) * Math.min(1, life * 1.05)); tr.leaves.visible = life > .02; }
      /* cauce */
      const flowTo = st.run ? Math.min(st.run.r.reach, Math.floor(st.run.at)) : w > 0 || st.phase === 'llenando' ? cells.length : 0;
      const surf = st.run ? st.run.r.surf : flow(D.h0, st.cells, D.water).surf;
      capMat.color.copy(capDry).lerp(capLush, g);
      cells.forEach((c, i) => {
        c.shown += (st.cells[i] - c.shown) * Math.min(1, d * 14); if (Math.abs(c.shown - st.cells[i]) < .01) c.shown = st.cells[i];
        const h = top(c.shown); c.body.scale.set(1.001, h, 1.45); c.body.position.y = h / 2; c.cap.position.y = h - .03;
        c.edge.visible = st.m === 1 && st.phase === 'juego' && !st.run && (st.tool === 'cavar' || st.tool === 'tapar'); c.edge.scale.set(.9, h + .1, 1.54); c.edge.position.y = h / 2;
        const on = i < flowTo, level = Math.max(surf[i], st.cells[i]), y = top(level), prev = i ? surf[i - 1] : D.h0;
        c.water.visible = on; if (on) { const depth = Math.max(.09, y - h + .09); c.water.scale.set(1.01, depth, 1.3); c.water.position.y = h + depth / 2 + Math.sin(t * 4 + i) * .006; }
        c.fall.visible = on && prev > level; if (c.fall.visible) { const a = top(prev) + .09, b = y + .09; c.fall.scale.y = a - b; c.fall.position.y = (a + b) / 2; }
      });
      for (const e of stoneEdge) e.s.position.y = .08 + e.y * Math.max(.05, top(cells[e.i].shown) - .25);
      levelLine.visible = st.m === 1;
      inlet.visible = flowTo >= cells.length && w > .02;
      const bad = st.run && !st.run.r.ok && st.run.at > st.run.r.reach; stopMark.visible = !!bad; if (bad) { const i = Math.min(st.run.r.at, cells.length - 1); stopMark.position.set(cellX(i), top(st.cells[i]) + .8, CHZ); }
      /* semillas y brotes */
      spots.forEach((o, i) => { o.seed.visible = !!st.planted[i]; const s = st.sprout[i] || 0; o.plant.visible = s > 0; if (s) { o.plant.scale.setScalar(.15 + s * .85); o.plant.rotation.z = Math.sin(t * 1.6 + i) * .05; o.head.visible = s > .75; } });
      /* explorador */
      const moving = Math.hypot(st.tx - st.x, st.tz - st.z) > .05; wlk += moving ? d * 10 : 0;
      const sw = moving ? Math.sin(wlk) : 0;
      /* al pasar junto al estanque rodea por detrás */
      const near = Math.max(0, 1 - Math.abs(st.x - POND.x) / (POND.rx + 1.2)), hz = near > 0 ? Math.min(st.z, st.z + (-1.3 - st.z) * Math.min(1, near * 2.5)) : st.z;
      hero.position.set(st.x, height(st.x, hz), hz);
      const to = moving ? Math.atan2(st.tx - st.x, st.tz - st.z) : .25; face += Math.atan2(Math.sin(to - face), Math.cos(to - face)) * Math.min(1, d * 9); hero.rotation.y = face;
      legs[0].rotation.x = sw * .7; legs[1].rotation.x = -sw * .7; arms[0].rotation.x = -sw * .6; arms[1].rotation.x = sw * .6;
      body.position.y = moving ? Math.abs(Math.cos(wlk)) * .06 : Math.sin(t * 2) * .012; body.rotation.x = moving ? .07 : 0; head.rotation.y = moving ? 0 : Math.sin(t * .6) * .18;
      shirt.color.set(SHIRTS[st.av]);
      goti.position.set(st.x - 1, hero.position.y + 1.8 + Math.sin(t * 3) * .1, hz + .2); goti.rotation.y = Math.sin(t * .8) * .3; const sq = 1 + Math.sin(t * 6) * .03; goti.scale.set(1 / sq, sq, 1 / sq);
      /* animales */
      critters.forEach((c, i) => {
        const home = !!st.homes[c.spot], waiting = st.m === 3 && st.phase === 'juego' && !home;
        c.g.visible = home || waiting; c.ask.visible = waiting && !(L === 0 && st.asked[c.id]); itemSprites[c.id].visible = waiting && L === 0 && !!st.asked[c.id];
        let x = WAITX(i), y = 0, z = WAITZ, ry = -.15;
        if (home) { const [sx, sz] = SPOTP[c.spot]; x = sx; z = sz; y = c.spot === 'orilla' ? .42 : c.spot === 'arbol' ? 2.45 : 0; }
        if (c.id === 'rana') { const hop = home ? Math.pow(Math.max(0, Math.sin(t * 1.8)), 6) * .28 : 0; c.g.position.set(x, y + hop, z + (home ? .05 : 0)); c.g.scale.set(1, home ? 1 : .86, 1); c.g.rotation.y = ry + Math.sin(t * .5) * .2; }
        else if (c.id === 'abeja') { if (home) { x += Math.cos(t * 1.3) * .7; z += Math.sin(t * 1.7) * .4; y = .75 + Math.sin(t * 5) * .1; ry = -Math.atan2(Math.cos(t * 1.7) * .68, -Math.sin(t * 1.3) * .91); } else y = .25; c.g.position.set(x, y, z); c.g.rotation.y = ry; c.wings.forEach((wg, k) => { wg.rotation.x = home ? Math.sin(t * 45) * .6 * (k ? -1 : 1) : (k ? -.15 : .15); }); }
        else { if (home) x += .65; c.g.position.set(x, y + (home ? Math.abs(Math.sin(t * 3)) * .08 : 0), z + (home ? .25 : 0)); c.g.rotation.y = home ? -2.2 : ry - .4; c.g.rotation.x = 0; c.body.rotation.z = home ? 0 : -.18; c.wings.forEach((wg, k) => { wg.rotation.x = home ? Math.sin(t * 7) * .25 * (k ? -1 : 1) : 0; }); }
        c.ask.position.set(x, 1.25 + Math.sin(t * 2 + i) * .05, z); itemSprites[c.id].position.copy(c.ask.position);
      });
      logG.visible = !!st.homes.orilla; bloom.visible = !!st.homes.pradera; house.visible = !!st.homes.arbol;
      for (const [k, v] of Object.entries(rings)) { v.r.visible = st.m === 3 && st.phase === 'juego' && !st.homes[k] && !!ITEMS[st.tool]; v.r.scale.setScalar(1 + Math.sin(t * 4) * .06); }
      butterflies.forEach((b, i) => { b.g.visible = g > .7; const x = 4 + i * 4.6 + Math.sin(t * .5 + i * 2) * 1.6; b.g.position.set(x, 1 + Math.sin(t * 1.3 + i) * .4, -.6 + Math.sin(t * .8 + i * 3) * 1.4); b.g.rotation.y = Math.sin(t * .6 + i); b.w.forEach((p, k) => { p.rotation.x = Math.sin(t * 12 + i) * .9 * (k ? -1 : 1); }); });
      bow.visible = st.m === 4;
      dust.position.x = camX; dust.material.color.copy(mix('#e0bd86', '#fff6c0', g)); { const p = pg.attributes.position; for (let i = 0; i < PN; i++) { let x = p.getX(i) + d * (.25 + (1 - g) * .5), y = p.getY(i) + Math.sin(t + i) * d * .12; if (x > 8) x = -8; p.setX(i, x); p.setY(i, y < 0 ? 3.8 : y > 4 ? .2 : y); } p.needsUpdate = true; }
      for (const b of bits) { b.t -= d; b.vy -= 7 * d; b.o.position.x += b.vx * d; b.o.position.y += b.vy * d; b.o.position.z += b.vz * d; if (b.t <= 0) scene.remove(b.o); } for (let i = bits.length - 1; i >= 0; i--) if (bits[i].t <= 0) bits.splice(i, 1);
      /* cámara y sombra siguen al explorador */
      if (st.m === 4 && !wasEnd) { wasEnd = true; tour = 7; }
      const off = st.x - camX;
      let want = off > 2.2 ? st.x - 2.2 : off < -2.2 ? st.x + 2.2 : camX;
      if (st.m === 1 && st.phase !== 'juego') want = 11.6;                 // ver llegar el agua al estanque
      if (tour > 0) { tour -= d; want = tour > 3.5 ? 13 : 22; }            // vuelta por el valle despierto
      camX += (Math.max(5.5, Math.min(27.5, want)) - camX) * Math.min(1, d * (tour > 0 || (st.m === 1 && st.phase !== 'juego') ? 1.6 : 4) * (Number(window.WE_SPEED) || 1));
      cam.position.set(camX, camY, 11.8); cam.lookAt(camX, 1.45, -.2);
      sky.position.set(camX, 0, 0); sun.position.set(camX + 7, 10, 7); sun.target.position.set(camX, 0, 0);
    });
    return api;
  }
  /* ——— el mundo de la montaña ——— */
  function buildMountain(stage, st, tap, step) {
    const t3 = WE.tres.create(stage, { label: 'Una montaña con bloques de hielo, un arroyo y un pueblo. Toca un bloque para ponerle tierra oscura o paja', down: p => tap(p), fov: 38 });
    const T = t3.T, scene = t3.scene, cam = t3.camera;
    const std = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .9 }, o));
    const add = (geo, mat, x, y, z, parent, cast) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = cast !== false; m.receiveShadow = true; (parent || scene).add(m); return m; };
    const rockT = t3.tex('rock', 4, 4), snowT = t3.tex('grain', 6, 1), turfT = t3.tex('grass', 14, 10), soilT = t3.tex('grain', 1, 1), box = new T.BoxGeometry(1, 1, 1);
    scene.background = new T.Color('#9ed4ff'); scene.fog = new T.Fog('#bfe2ff', 24, 60);
    scene.add(new T.HemisphereLight('#eaf6ff', '#7a6a52', 1.1));
    const sun = new T.DirectionalLight('#fff1d0', 2.4); sun.position.set(7, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -10, near: 1, far: 40 }); scene.add(sun);
    const sunBall = add(new T.SphereGeometry(.9, 24, 16), new T.MeshBasicMaterial({ color: '#ffd84a', fog: false }), 9.5, 8.6, -8, null, false);
    const ground = add(new T.PlaneGeometry(60, 40), std('#6aa84f', { map: turfT }), 0, 0, -4, null, false); ground.rotation.x = -Math.PI / 2;
    for (const [x, z, r, h] of [[-9, -14, 6, 8], [10, -15, 7, 9], [0, -16, 9, 12]]) { const m = add(new T.ConeGeometry(r, h, 9), std('#c9d2e4', { map: rockT, flatShading: true }), x, h / 2, z, null, false); add(new T.ConeGeometry(r * .36, h * .36, 9), std('#f7fbff', { flatShading: true }), 0, h * .32 + .05, 0, m, false); }
    /* la ladera: escalones de roca donde descansa el hielo */
    const rockM = std('#c2ab8c', { map: rockT, flatShading: true }), waterM = new T.MeshStandardMaterial({ color: '#3fa9e0', roughness: .12, metalness: .2, transparent: true, opacity: .85 });
    const ripple = t3.tex('ripple', 1, 3, true); waterM.normalMap = ripple;
    add(box, rockM, 0, .8, -5.2).scale.set(13, 1.6, 2.6); add(box, rockM, 0, .4, -3.4).scale.set(12, .8, 1.4);
    add(box, std('#f4f9ff', { map: snowT }), 0, 1.63, -5.2).scale.set(13.05, .07, 2.65);
    /* la regla que hay que ver: qué hielo está al sol y cuál a la sombra */
    const badge = (icon, back) => { const c = WE.tres.canvas(128, 128, x => { x.fillStyle = back; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(); x.font = '70px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(icon, 64, 70); }); const map = t3.own(new T.CanvasTexture(c)); map.colorSpace = T.SRGBColorSpace; return new T.SpriteMaterial({ map, depthTest: false, transparent: true }); };
    const sunny = badge('☀️', '#fff3b0'), shady = badge('☁️', '#9fb0d6');
    const n = st.n, cells = [];
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 2.3, g = new T.Group(); g.position.set(x, 1.6, -4.9); scene.add(g);
      const block = add(box, new T.MeshStandardMaterial({ color: '#a9e2ff', roughness: .15, metalness: .1, transparent: true, opacity: .93, emissive: '#2b7fb0', emissiveIntensity: .35 }), 0, 0, 0, g);
      const soil = add(box, std('#4a3122', { map: soilT }), 0, 0, 0, g), straw = add(box, std('#e3b84f', { map: turfT }), 0, 0, 0, g);
      const cliff = add(new T.DodecahedronGeometry(.85), rockM, .55, 1.5, -.95, g); cliff.scale.set(1.2, 1.5, .8);
      const mark = new T.Sprite(sunny); mark.scale.setScalar(.7); mark.position.set(0, -.38, 1.1); g.add(mark);
      const shade = add(new T.CircleGeometry(1.05, 24), new T.MeshBasicMaterial({ color: '#1c2a55', transparent: true, opacity: .45, depthWrite: false }), 0, .08, 0, g, false); shade.rotation.x = -Math.PI / 2;
      const proxy = add(box, new T.MeshBasicMaterial({ visible: false }), 0, .9, .2, g, false); proxy.scale.set(2, 2.6, 1.6); proxy.userData = { block: i };
      const stream = add(new T.PlaneGeometry(1, 1), waterM, x, .82, -3.4, null, false); stream.rotation.x = -Math.PI / 2;
      const fall = add(new T.PlaneGeometry(1, 1.7), waterM, x, .85, -3.88, null, false);
      cells.push({ g, block, soil, straw, cliff, proxy, stream, fall, mark, shade, size: 0 });
    }
    /* río y pueblo */
    const river = add(new T.PlaneGeometry(13, 1), waterM, 0, .03, -2.1, null, false); river.rotation.x = -Math.PI / 2;
    const houses = [-4.6, -1.8, 1.4, 4.4].map((x, i) => { const g = new T.Group(); g.position.set(x, 0, .9 + (i % 2) * .5); scene.add(g); add(box, std(['#fff0d0', '#ffd9c2', '#e2f0ff', '#e8ffe0'][i]), 0, .45, 0, g).scale.set(1.1, .9, 1); add(new T.ConeGeometry(.95, .65, 4), std('#c2543c'), 0, 1.22, 0, g).rotation.y = Math.PI / 4; add(box, std('#6a4326'), 0, .27, .51, g).scale.set(.26, .5, .04); return g; });
    for (let i = 0; i < 14; i++) { const x = -8 + i * 1.25, z = 2.3 + Math.sin(i * 3) * .6; add(new T.CylinderGeometry(.07, .09, .4, 6), std('#6a4326'), x, .2, z); add(new T.ConeGeometry(.34, .8, 7), std('#2f7d46', { flatShading: true }), x, .75, z); }
    cam.position.set(0, 7.2, 9.6); cam.lookAt(0, 1.35, -3.4);
    let flow = 0;
    const api = {
      stats: () => t3.stats(), hud: html => { t3.hud.innerHTML = html; },
      hit: p => { const h = t3.pick(p, cells.map(c => c.proxy)); return h ? h.object.userData.block : -1; },
      targets: () => ({ blocks: cells.map(c => t3.project(c.g.position.x, c.g.position.y + .5, c.g.position.z + .5)) }),
      pour(v) { flow = v; },
      destroy: () => t3.destroy()
    };
    t3.loop((t, dt) => {
      step(dt); ripple.offset.y = -t * .35;
      const w = st.weather; sunBall.scale.setScalar(w === 2 ? 1.35 : w === 0 ? .8 : 1); sun.intensity = [1.7, 2.4, 3.1][w]; scene.background.set(['#a9c3d8', '#9ed4ff', '#ffdcae'][w]); sunBall.material.color.set(['#e6e6d8', '#ffd84a', '#ff9d2e'][w]);
      flow = Math.max(0, flow - dt * .28);
      cells.forEach((c, i) => {
        const want = st.sizes[i] * .34; c.size += (want - c.size) * Math.min(1, dt * 3);
        const h = Math.max(.001, c.size); c.block.visible = st.sizes[i] > 0 || c.size > .03; c.block.scale.set(1.25, h, 1.1); c.block.position.y = h / 2;
        c.soil.visible = st.covers[i] === 'tierra' && st.sizes[i] > 0; c.soil.scale.set(1.35, .14, 1.2); c.soil.position.y = h + .06;
        c.straw.visible = st.covers[i] === 'paja' && st.sizes[i] > 0; c.straw.scale.set(1.45, .32, 1.3); c.straw.position.y = h + .14;
        c.cliff.visible = c.shade.visible = !st.sun[i]; c.mark.material = st.sun[i] ? sunny : shady;
        const out = st.poured[i] * flow; c.stream.visible = c.fall.visible = out > .02; c.stream.scale.set(.18 * out, 1.4, 1); c.fall.scale.x = .18 * out;
      });
      const total = st.poured.reduce((a, b) => a + b, 0) * flow; river.scale.y = .25 + total * .13; river.material.opacity = .85;
      houses.forEach((h, i) => { h.position.y = flow > .5 && st.last === 'ok' ? Math.abs(Math.sin(t * 6 + i)) * .12 : 0; });
    });
    return api;
  }

  /* ——— jugar en la montaña ——— */
  function playMountain(api, path) {
    const L = api.level, saved = Object.assign({ m: 0 }, (api.keep() || {})['m' + L]);
    const st = { m: Math.min(saved.m, 3), day: 0, sizes: [], covers: [], sun: [], poured: [], weather: 1, tool: null, busy: false, last: '', n: MOUNT[L][0].blocks.length, end: false };
    let world = null, gone = false;
    const save = () => { const all = api.keep() || {}; all['m' + L] = { m: st.m }; api.keep(all); };
    const mi = () => MOUNT[L][Math.min(st.m, 2)];
    const publish = () => { if (world) api.stage.dataset.v = JSON.stringify({ zone: 1, m: st.m, day: st.day, sizes: st.sizes, covers: st.covers, busy: st.busy, last: st.last, at: world.targets(), gl: world.stats() }); };
    const bs = {};
    const mk = (id, icon, label, on, cls) => { bs[id] = api.button(icon, label, on, cls); api.controls.append(bs[id]); return bs[id]; };
    const pick = id => () => { st.tool = st.tool === id ? null : id; api.sfx('tap'); sync(); };
    mk('tierra', '🟤', 'Tierra oscura', pick('tierra')); mk('paja', '🌾', 'Paja', pick('paja'));
    mk('dia', '☀️', 'Pasar el día', () => passDay(), 'go');
    mk('otra', '🌱', 'Empezar de nuevo', () => { st.m = 0; save(); api.setLevel(L); });
    function sync() {
      if (!world) return;
      for (const k of ['tierra', 'paja']) { bs[k].hidden = st.end; bs[k].setAttribute('aria-pressed', String(st.tool === k)); }
      bs.dia.hidden = st.end; bs.otra.hidden = !st.end;
      const chip = 'display:inline-block;background:rgba(255,255,255,.93);border-radius:1.1em;padding:.35em .8em;margin:.8em 0 0 .8em;font:800 1.5em system-ui,sans-serif;color:' + INK;
      const M = mi(), days = M.days.map((w, i) => '<span style="margin:0 .2em;opacity:' + (i === st.day ? 1 : .4) + '">' + (i < st.day ? '✅' : WEATHER[w][0]) + '</span>').join('');
      const out = st.sizes.reduce((a, z, i) => a + melt(mi().blocks[i], z, st.covers[i], st.weather), 0);
      /* con una gota por medida: en Explorador se ve cuánta saldrá; luego hay que calcularlo */
      const water = '<span style="' + chip + '">🏘️ ' + '💧'.repeat(M.lo) + (M.hi > M.lo ? '<span style="opacity:.35">' + '💧'.repeat(M.hi - M.lo) + '</span>' : '') + (L === 0 ? ' · hoy 🧊 ' + out : '') + '</span>';
      world.hud(st.end ? '' : '<span style="' + chip + '">' + days + '</span>' + water);
      publish();
    }
    function load() {
      const M = mi(); st.day = 0; st.sizes = M.blocks.map(b => b.size); st.sun = M.blocks.map(b => b.sun); st.covers = M.blocks.map(() => ''); st.poured = M.blocks.map(() => 0); st.weather = M.days[0]; st.tool = null; st.busy = false; st.last = ''; st.end = st.m >= 3; sync();
    }
    function brief() {
      if (st.m >= 3) return api.say('¡El pueblo tiene agua todo el verano! La montaña la guarda como hielo.');
      api.say(st.m === 0 ? 'El arroyo casi no trae agua. El hielo se derrite más rápido con tierra oscura. Luego pasa el día.' : st.m === 1 ? 'Ahora son varios días. Si derrites todo hoy, mañana no queda. La paja guarda el hielo.' : 'El tiempo cambia cada día. Mira el dibujo del sol antes de cubrir el hielo.');
    }
    function cover(i) {
      if (st.busy || st.end || st.sizes[i] <= 0) return;
      const now = st.covers[i];
      st.covers[i] = st.tool ? (now === st.tool ? '' : st.tool) : COVERS[(COVERS.indexOf(now) + 1) % 3]; st.poured = st.covers.map(() => 0); api.sfx('drop'); sync();
    }
    function passDay() {
      if (st.busy || st.end || !world) return;
      const M = mi(), out = st.sizes.map((z, i) => melt(M.blocks[i], z, st.covers[i], st.weather)), sum = out.reduce((a, b) => a + b, 0);
      st.busy = true; st.poured = out; st.sizes = st.sizes.map((z, i) => z - out[i]); st.last = sum < M.lo ? 'sed' : sum > M.hi ? 'crecida' : 'ok'; api.sfx('splash'); world.pour(1.4); sync();
      api.after(1900, () => {
        if (st.last !== 'ok') { api.sfx('oops'); api.say(st.last === 'sed' ? 'Llegó poca agua. Pon tierra oscura o quita paja y prueba de nuevo.' : 'Bajó demasiada agua y el río se salió. Guarda hielo con paja y prueba de nuevo.'); return api.after(2200, load); }
        st.day++;
        if (st.day < M.days.length) { st.weather = M.days[st.day]; st.busy = false; api.sfx('good'); api.say('¡Alcanzó! Ahora el día siguiente.'); return sync(); }
        api.sfx('star'); st.m++; save(); const done = st.m; if (st.m >= 3 && !path.isDone(1)) path.done();
        const next = () => { load(); brief(); };
        if (done === 1) api.discover('derrite', '☀️', 'El sol derrite', 'El hielo se vuelve agua con calor. Lo oscuro se calienta más con el sol, así que derrite más rápido.', next);
        else if (done === 2) api.discover('guardar', '🌾', 'Abrigar el hielo', 'La paja no deja pasar el calor. Así el hielo dura más días.', next);
        else api.discover('reserva', '🏔️', 'La montaña guarda agua', 'La nieve y el hielo son agua guardada. Se derriten de a poco y alimentan los ríos.', next);
      });
    }
    function tap(p) { if (!world || (document.getElementById('card') && !document.getElementById('card').hidden)) return; const i = world.hit(p); if (i >= 0) cover(i); }
    const note = api.el('p', { cls: 'loading', style: 'font:800 22px system-ui;color:#16264a;text-align:center;margin:auto;padding:24px' }, 'Preparando la montaña…'); api.stage.append(note);
    for (const b of Object.values(bs)) b.hidden = true;
    WE.need('vendor/three.min.js', 'shared/tres.js').then(() => {
      if (gone || !api.alive()) return;
      if (!WE.tres.supported()) { note.textContent = 'Este aparato no puede dibujar la montaña en 3D.'; return; }
      note.remove(); load(); world = buildMountain(api.stage, st, tap, dt => { if ((st.pub = (st.pub || 0) + dt) > .15) { st.pub = 0; publish(); } }); sync(); brief();
    }).catch(() => { note.textContent = 'No se pudo cargar la montaña. Vuelve al inicio e inténtalo otra vez.'; });
    return { destroy() { gone = true; if (world) world.destroy(); note.remove(); } };
  }

  /* ——— zonas 3 y 4: base 3D común (cielo, suelo, sol) ——— */
  function smallWorld(stage, label, ground, tap) {
    const t3 = WE.tres.create(stage, { label, down: p => tap && tap(p), fov: 36 }), T = t3.T, scene = t3.scene;
    const std = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .9 }, o));
    const add = (geo, mat, x, y, z, parent, cast) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = cast !== false; m.receiveShadow = true; (parent || scene).add(m); return m; };
    scene.background = new T.Color('#a6d8ff'); scene.fog = new T.Fog('#cfe8ff', 22, 50);
    scene.add(new T.HemisphereLight('#eaf6ff', '#6f6348', 1.15));
    const sun = new T.DirectionalLight('#fff0cc', 2.3); sun.position.set(6, 11, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -8, near: 1, far: 36 }); scene.add(sun);
    const g = add(new T.PlaneGeometry(60, 40), std(ground, { map: t3.tex('grass', 14, 10) }), 0, 0, -4, null, false); g.rotation.x = -Math.PI / 2;
    t3.camera.position.set(0, 6.2, 10.4); t3.camera.lookAt(0, .7, -.6);
    for (let i = 0; i < 16; i++) { const x = -11 + i * 1.5, z = -6.5 - (i % 3); add(new T.CylinderGeometry(.14, .18, 1, 6), std('#6a4326'), x, .5, z); add(new T.ConeGeometry(.8, 2, 8), std(i % 2 ? '#2f7d46' : '#3c9154', { flatShading: true }), x, 1.9, z); }
    return { t3, T, scene, add, std };
  }
  /* ——— el bosque: cómo viajan las semillas ——— */
  const SEEDKIND = { leon: ['🌼', 'Pelusa', [1, 3, 4]], ala: ['🍁', 'Semilla con ala', [0, 1, 2]] };
  const WINDS = [['🍃', 'Viento suave'], ['💨', 'Viento medio'], ['🌪️', 'Viento fuerte']];
  const CARRIERS = { ardilla: ['🐿️', 'Ardilla', '🌰', 1], zorro: ['🦊', 'Zorro', '🌿', 3], pajaro: ['🐦', 'Pájaro', '🫐', 4] };
  /* por nivel: claros a sembrar con viento, con animales y con lo que se quiera */
  const FOREST = [
    [{ air: [1, 3] }, { paw: [1, 3] }, { any: [0, 4], two: true }],
    [{ air: [3, 1, 4] }, { paw: [4, 1, 3] }, { any: [0, 2, 4], two: true }],
    [{ air: [2, 0, 3, 4], two: true }, { paw: [3, 4, 1] }, { any: [0, 2, 3, 4], two: true }]
  ];
  const SPOTX = i => -3 + i * 1.7;
  function buildForest(stage, st) {
    const w = smallWorld(stage, 'Un bosque con un árbol grande, cinco claros de tierra y animales que llevan semillas', '#5f9c45'), { t3, T, scene, add, std } = w;
    add(new T.CylinderGeometry(.34, .5, 2.4, 10), std('#7a4f2e'), -5.4, 1.2, -.4);
    for (const [x, y, z, r] of [[-5.4, 3, -.4, 1.15], [-6.1, 2.5, -.2, .75], [-4.7, 2.6, -.6, .8]]) add(new T.IcosahedronGeometry(r, 1), std('#3f9150', { flatShading: true }), x, y, z);
    const spots = [0, 1, 2, 3, 4].map(i => { const g = new T.Group(); g.position.set(SPOTX(i), 0, .2); scene.add(g);
      const soil = add(new T.CylinderGeometry(.62, .68, .12, 24), std('#8a6446', { map: t3.tex('grain', 1, 1) }), 0, .06, 0, g);
      const flag = new T.Group(); g.add(flag); add(new T.CylinderGeometry(.035, .035, 1, 6), std('#4a3122'), 0, .55, -.3, flag); add(new T.ConeGeometry(.2, .42, 3), std('#ffc015'), .2, .95, -.3, flag).rotation.z = -Math.PI / 2;
      const plant = new T.Group(); g.add(plant); add(new T.CylinderGeometry(.06, .09, .7, 6), std('#4f8a3a'), 0, .45, 0, plant); for (const [x, y, r] of [[0, .95, .34], [-.24, .7, .2], [.24, .75, .22]]) add(new T.IcosahedronGeometry(r, 1), std('#57b348', { flatShading: true }), x, y, 0, plant); plant.scale.setScalar(.001);
      return { soil, flag, plant, grow: 0 }; });
    const critter = (color, ear) => { const g = new T.Group(); scene.add(g); add(new T.SphereGeometry(.32, 16, 12), std(color), 0, .34, 0, g).scale.set(1.25, 1, 1); add(new T.SphereGeometry(.22, 16, 12), std(color), .42, .62, 0, g); for (const z of [-.1, .1]) add(new T.ConeGeometry(.07, ear, 8), std(color), .42, .84, z, g); add(new T.SphereGeometry(.035, 8, 6), std('#16264a'), .6, .66, .09, g); const tail = add(new T.SphereGeometry(.2, 12, 10), std(color === '#e8762c' ? '#fff2e0' : color), -.48, .55, 0, g); tail.scale.set(.8, 1.5, .8); return g; };
    const bodies = { ardilla: critter('#a5683a', .2), zorro: critter('#e8762c', .26), pajaro: critter('#3a86d9', .04) };
    const home = { ardilla: [5.6, 1.6], zorro: [3.9, 2.3], pajaro: [5.9, -.4] };
    const seed = new T.Group(); scene.add(seed); add(new T.SphereGeometry(.11, 10, 8), std('#6a4326'), 0, 0, 0, seed); const fluff = new T.Group(), wing = add(new T.CircleGeometry(.3, 12), std('#c9a14a', { side: T.DoubleSide }), .22, 0, 0, seed); seed.add(fluff); for (let i = 0; i < 9; i++) { const a = i * .7; add(new T.SphereGeometry(.035, 6, 5), std('#ffffff', { emissive: '#777' }), Math.cos(a) * .2, .2 + (i % 3) * .04, Math.sin(a) * .2, fluff, false); }
    wing.scale.set(1, .45, 1); seed.visible = false;
    const leaves = Array.from({ length: 10 }, (_, i) => add(new T.PlaneGeometry(.16, .1), std('#9cc94a', { side: T.DoubleSide }), 0, 0, 0, null, false));
    t3.loop((time, dt) => {
      const fx = st.fx; if (fx) fx.t += dt * (Number(window.WE_SPEED) || 1);
      spots.forEach((o, i) => { o.flag.visible = st.targets.includes(i) && !st.sprout[i]; o.soil.material.color.set(st.targets.includes(i) && !st.sprout[i] ? '#a9764c' : '#7a6046'); o.grow += ((st.sprout[i] ? 1 : 0) - o.grow) * Math.min(1, dt * 2); o.plant.scale.setScalar(Math.max(.001, o.grow)); });
      seed.visible = false;
      for (const k in bodies) { const b = bodies[k], [hx, hz] = home[k]; let x = hx, z = hz, y = k === 'pajaro' ? 1.6 + Math.sin(time * 4) * .1 : 0, ry = Math.PI;
        if (fx && fx.who === k) { const p = Math.min(1, fx.t / 2), q = p < .5 ? p * 2 : 1, tx = SPOTX(fx.to); x = hx + (tx - hx) * q; z = hz + (.2 - hz) * q; y = k === 'pajaro' ? 1.6 + Math.sin(q * Math.PI) * .6 : Math.abs(Math.sin(p * 18)) * .18 * (p < .5 ? 1 : 0); ry = tx < hx ? Math.PI : 0;
          seed.visible = true; fluff.visible = wing.visible = false; seed.position.set(x, p < .5 ? y + .75 : Math.max(.15, (y + .75) * (1 - (p - .5) * 3)), z + .1); }
        b.position.set(x, y, z); b.rotation.y = ry; }
      if (fx && fx.wind !== undefined) { const p = Math.min(1, fx.t / 2.2), x0 = -5, x1 = fx.to < 0 ? -4.2 : SPOTX(fx.to); seed.visible = true; fluff.visible = fx.kind === 'leon'; wing.visible = fx.kind === 'ala';
        seed.position.set(x0 + (x1 - x0) * p, (3 - 2.85 * p) + Math.sin(p * Math.PI) * (.5 + fx.wind * .35) + (p < 1 ? Math.sin(p * 20) * .08 : 0), .2); seed.rotation.y = p < 1 ? time * (fx.kind === 'ala' ? 14 : 2) : 0; }
      const force = fx && fx.wind !== undefined && fx.t < 2.2 ? fx.wind + 1 : .25;
      leaves.forEach((l, i) => { l.position.set(((time * force * 1.8 + i * 1.7) % 14) - 7, 1.2 + (i % 4) * .45 + Math.sin(time * 2 + i) * .2, -1 + (i % 3)); l.rotation.set(time * 2 + i, time * 3, i); l.visible = force > .5 || i < 3; });
    });
    return { stats: () => t3.stats(), hud: h => { t3.hud.innerHTML = h; }, targets: () => ({ spots: [0, 1, 2, 3, 4].map(i => t3.project(SPOTX(i), .3, .2)) }), destroy: () => t3.destroy() };
  }
  /* ——— la laguna: limpiar el agua por capas ——— */
  const FILTERS = { piedras: ['🪨', 'Piedras'], arena: ['⏳', 'Arena'], juncos: ['🌿', 'Juncos'] };
  const DIRT = { hojas: '🍂', barro: '🟫', verde: '🟢' };
  const LAGOON = [
    [{ dirt: ['hojas'], tanks: 1 }, { dirt: ['hojas', 'barro'], tanks: 2 }, { dirt: ['hojas', 'barro', 'verde'], tanks: 3 }],
    [{ dirt: ['hojas', 'barro'], tanks: 2 }, { dirt: ['barro', 'verde'], tanks: 2 }, { dirt: ['hojas', 'barro', 'verde'], tanks: 3 }],
    [{ dirt: ['hojas', 'barro'], tanks: 2 }, { dirt: ['hojas', 'verde'], tanks: 3 }, { dirt: ['hojas', 'barro', 'verde'], tanks: 3 }]
  ];
  /* el agua pasa por los estanques en orden: las piedras atajan hojas; la arena atrapa barro, pero se tapa si antes le llegan hojas; los juncos se comen lo verde si el agua ya no trae barro */
  function clean(dirt, tanks) {
    let left = dirt.slice(), why = '';
    for (const f of tanks) {
      if (f === 'piedras') left = left.filter(d => d !== 'hojas');
      else if (f === 'arena') { if (left.includes('hojas')) why = 'tapada'; else left = left.filter(d => d !== 'barro'); }
      else if (f === 'juncos') { if (left.includes('barro')) why = why || 'turbia'; else left = left.filter(d => d !== 'verde'); }
    }
    return { left, why: left.length ? why || 'falta' : '' };
  }
  function buildLagoon(stage, st, tap) {
    const w = smallWorld(stage, 'Un arroyo sucio que pasa por estanques antes de llegar a la laguna. Toca un estanque para poner piedras, arena o juncos', '#6aa84f', p => tap(p)), { t3, T, scene, add, std } = w;
    const water = (color, o) => std(color, Object.assign({ roughness: .1, metalness: .15, transparent: true, opacity: .82, normalMap: ripple }, o)), ripple = t3.tex('ripple', 2, 2, true);
    const box = new T.BoxGeometry(1, 1, 1), n = 3, tanks = [];
    const source = add(box, water('#8a6a3c'), -5.6, .45, -.2, null, false); source.scale.set(1.8, .5, 2);
    for (let i = 0; i < n; i++) {
      const g = new T.Group(); g.position.set(-3.2 + i * 2.2, 0, -.2); scene.add(g);
      for (const [sx, sz, x, z] of [[1.8, .14, 0, -.9], [1.8, .14, 0, .9], [.14, 1.8, -.9, 0], [.14, 1.8, .9, 0]]) add(box, std('#c7a679', { map: t3.tex('grain', 1, 1) }), x, .4 - i * .03, z, g).scale.set(sx, .55, sz);
      const liquid = add(box, water('#8a6a3c'), 0, .48 - i * .03, 0, g, false); liquid.scale.set(1.66, .05, 1.66);
      const stones = new T.Group(); for (let k = 0; k < 22; k++) add(new T.DodecahedronGeometry(.17 + (k % 3) * .04), std(k % 2 ? '#9aa1ad' : '#b9b2a4', { flatShading: true }), Math.sin(k * 2.4) * .65, .5 + (k % 3) * .06, Math.cos(k * 1.7) * .65, stones); g.add(stones);
      const sand = new T.Group(); add(box, std('#ecd9a0', { map: t3.tex('grain', 3, 3) }), 0, .52, 0, sand).scale.set(1.66, .12, 1.66); g.add(sand);
      const reeds = new T.Group(); for (let k = 0; k < 16; k++) { const x = Math.sin(k * 2.2) * .62, z = Math.cos(k * 3.1) * .62; add(new T.CylinderGeometry(.03, .045, 1, 5), std('#4f8a3a'), x, .95, z, reeds); if (k % 2) add(new T.CylinderGeometry(.07, .07, .24, 8), std('#7a4f2e'), x, 1.45, z, reeds); } g.add(reeds);
      const proxy = add(box, new T.MeshBasicMaterial({ visible: false }), 0, .8, 0, g, false); proxy.scale.set(2, 1.8, 2); proxy.userData = { tank: i };
      tanks.push({ g, liquid, stones, sand, reeds, proxy });
    }
    const pond = add(new T.CircleGeometry(1.9, 40), water('#8a6a3c'), 4.6, .12, -.2, null, false); pond.rotation.x = -Math.PI / 2;
    add(new T.TorusGeometry(1.95, .16, 8, 40), std('#c2ab8c', { flatShading: true }), 4.6, .1, -.2).rotation.x = Math.PI / 2;
    const fish = ['#ff7a3d', '#ffc015', '#e63946'].map((c, i) => { const g = new T.Group(); add(new T.SphereGeometry(.2, 12, 10), std(c), 0, 0, 0, g).scale.set(1.5, .8, .6); add(new T.ConeGeometry(.14, .26, 8), std(c), -.4, 0, 0, g).rotation.z = -Math.PI / 2; scene.add(g); return g; });
    const floats = Array.from({ length: 18 }, (_, i) => add(i % 2 ? new T.PlaneGeometry(.26, .16) : new T.SphereGeometry(.07, 8, 6), std(i % 2 ? '#c9822e' : '#5fbf3a', { side: T.DoubleSide }), 0, 0, 0, null, false));
    const tint = d => new T.Color(d.includes('barro') ? '#8a6a3c' : d.includes('verde') ? '#6fae4a' : d.includes('hojas') ? '#8fbcb0' : '#4fc3f7');
    let shown = tint(st.left);
    t3.loop((time, dt) => {
      ripple.offset.x = -time * .12; const fx = st.fx; if (fx) fx.t += dt * (Number(window.WE_SPEED) || 1);
      tanks.forEach((o, i) => { o.g.visible = i < st.size; const f = st.tanks[i]; o.stones.visible = f === 'piedras'; o.sand.visible = f === 'arena'; o.reeds.visible = f === 'juncos';
        const reached = fx && fx.t > i * .6, upTo = reached ? clean(st.dirt, st.tanks.slice(0, i + 1)).left : st.dirt; o.liquid.material.color.lerp(tint(upTo), Math.min(1, dt * 4)); o.liquid.position.y = (f === 'arena' ? .6 : .48) - i * .03; o.reeds.rotation.z = Math.sin(time * 1.4 + i) * .03; });
      source.material.color.copy(tint(st.dirt));
      const arrived = fx && fx.t > st.size * .6; shown.lerp(tint(arrived ? st.left : st.base), Math.min(1, dt * 3)); pond.material.color.copy(shown);
      const dirty = arrived ? st.left : st.base;
      floats.forEach((m, i) => { const kind = i % 2 ? 'hojas' : 'verde', inPond = i < 9; m.visible = (inPond ? dirty : st.dirt).includes(kind); const a = i * 2.4 + time * .25, r = .4 + (i % 4) * .35; m.position.set(inPond ? 4.6 + Math.cos(a) * r : -5.6 + Math.sin(i * 1.9) * .6, (inPond ? .2 : .75) + Math.sin(time * 2 + i) * .02, -.2 + Math.sin(inPond ? a : i * 2.6) * r * (inPond ? 1 : .7)); if (i % 2) m.rotation.set(-Math.PI / 2, 0, i); });
      fish.forEach((g, i) => { g.visible = !dirty.length; const a = time * (.7 + i * .15) + i * 2.1; g.position.set(4.6 + Math.cos(a) * (.7 + i * .3), .3 + Math.max(0, Math.sin(time * 1.3 + i * 2)) * .25, -.2 + Math.sin(a) * (.7 + i * .3)); g.rotation.y = -a - Math.PI / 2; });
    });
    return { stats: () => t3.stats(), hud: h => { t3.hud.innerHTML = h; }, hit: p => { const h = t3.pick(p, tanks.filter(o => o.g.visible).map(o => o.proxy)); return h ? h.object.userData.tank : -1; }, targets: () => ({ tanks: tanks.slice(0, st.size).map(o => t3.project(o.g.position.x, .9, .4)) }), destroy: () => t3.destroy() };
  }

  /* lo que comparten las zonas 3 y 4: guardar, botones, aviso de carga y marcador */
  function zone(api, key, make) {
    const saved = Object.assign({ m: 0 }, (api.keep() || {})[key]), bs = {};
    const save = m => { const all = api.keep() || {}; all[key] = { m }; api.keep(all); };
    const mk = (id, icon, label, on, cls) => { bs[id] = api.button(icon, label, on, cls); bs[id].hidden = true; api.controls.append(bs[id]); return bs[id]; };
    const note = api.el('p', { cls: 'loading', style: 'font:800 22px system-ui;color:#16264a;text-align:center;margin:auto;padding:24px' }, 'Preparando el lugar…'); api.stage.append(note);
    const z = { m: Math.min(saved.m, 3), bs, mk, save, world: null, gone: false };
    const chip = 'display:inline-block;background:rgba(255,255,255,.93);border-radius:1.1em;padding:.35em .8em;margin:.8em 0 0 .8em;font:800 1.5em system-ui,sans-serif;color:' + INK;
    z.hud = (...parts) => z.world && z.world.hud(parts.map(p => '<span style="' + chip + '">' + p + '</span>').join(''));
    WE.need('vendor/three.min.js', 'shared/tres.js').then(() => {
      if (z.gone || !api.alive()) return;
      if (!WE.tres.supported()) { note.textContent = 'Este aparato no puede dibujar este lugar en 3D.'; return; }
      note.remove(); z.world = make();
    }).catch(() => { note.textContent = 'No se pudo cargar. Vuelve al inicio e inténtalo otra vez.'; });
    z.api = { destroy() { z.gone = true; if (z.world) z.world.destroy(); note.remove(); } };
    return z;
  }

  function playForest(api, path) {
    const L = api.level, st = { fx: null, targets: [], sprout: {}, kind: 'leon', two: false };
    const z = zone(api, 'f' + L, () => { load(); const w = buildForest(api.stage, st); api.after(50, () => { sync(); brief(); }); return w; });
    const publish = () => { if (z.world) api.stage.dataset.v = JSON.stringify({ zone: 2, m: z.m, targets: st.targets, sprout: Object.keys(st.sprout).map(Number), kind: st.kind, busy: !!st.fx, gl: z.world.stats() }); };
    for (const k in SEEDKIND) z.mk(k, SEEDKIND[k][0], SEEDKIND[k][1], () => { st.kind = k; api.sfx('tap'); sync(); });
    WINDS.forEach(([icon, label], i) => z.mk('v' + i, icon, label, () => blow(i), 'go'));
    for (const k in CARRIERS) z.mk(k, CARRIERS[k][0], CARRIERS[k][1] + ' ' + CARRIERS[k][2], () => carry(k), 'go');
    z.mk('otra', '🌱', 'Empezar de nuevo', () => { z.save(0); api.setLevel(L); });
    function mi() { return FOREST[L][Math.min(z.m, 2)]; }
    function load() { const M = mi(); st.targets = z.m >= 3 ? [] : (M.air || M.paw || M.any); st.sprout = {}; if (z.m >= 3) for (let i = 0; i < 5; i++) st.sprout[i] = true; st.two = !!M.two; st.kind = 'leon'; st.fx = null; }
    function sync() {
      const M = mi(), end = z.m >= 3, air = !end && !M.paw, paw = !end && !M.air;
      for (const k in SEEDKIND) { z.bs[k].hidden = !(air && st.two); z.bs[k].setAttribute('aria-pressed', String(st.kind === k)); }
      WINDS.forEach((_, i) => { z.bs['v' + i].hidden = !air; }); for (const k in CARRIERS) z.bs[k].hidden = !paw; z.bs.otra.hidden = !end;
      if (!end) z.hud('🌱 ' + st.targets.filter(i => st.sprout[i]).length + ' de ' + st.targets.length);
      else z.hud('🌳 ¡Bosque!');
      publish();
    }
    function brief() {
      if (z.m >= 3) return api.say('¡El bosque creció! Las semillas viajaron lejos del árbol.');
      api.say(z.m === 0 ? 'Lleva semillas hasta las banderas. El viento las empuja. ¿Cuánto viento hace falta?' : z.m === 1 ? 'Ahora no hay viento. Los animales llevan semillas. Mira hasta dónde llega cada uno.' : 'Usa el viento o los animales. Cada claro tiene su manera.');
    }
    function after(i) {
      st.fx = null;
      const good = i >= 0 && st.targets.includes(i) && !st.sprout[i];
      if (good) { st.sprout[i] = true; api.sfx('good'); } else { api.sfx('oops'); api.say(i < 0 ? 'La semilla cayó muy cerca del árbol. Prueba con más viento.' : st.sprout[i] ? 'Ahí ya brotó una planta. Busca otra bandera.' : 'Cayó en un claro sin bandera. Mira dónde cayó y cambia una cosa.'); }
      sync();
      if (st.targets.every(t => st.sprout[t])) {
        z.m++; z.save(z.m); api.sfx('star');
        const next = () => { load(); sync(); brief(); if (z.m >= 3) { api.best(1); if (!path.isDone(2)) path.done(); } };
        api.after(1200, () => { if (z.m === 1) api.discover('viaja', '🌼', 'Semillas al viento', 'Algunas semillas tienen pelusas o alas. El viento las lleva lejos de su árbol.', next);
          else if (z.m === 2) api.discover('polizon', '🦊', 'Viajar con animales', 'Hay semillas que se pegan al pelo, y frutos que los animales comen o entierran. Así viajan.', next);
          else api.discover('lejos', '🌳', 'Lejos del árbol', 'Lejos de su árbol, una semilla tiene más luz y espacio para crecer.', next); });
      }
    }
    const idle = () => z.world && !st.fx && z.m < 3 && !(document.getElementById('card') && !document.getElementById('card').hidden);
    function launch(fx, to) { st.fx = fx; sync(); api.after(2300 / (Number(window.WE_SPEED) || 1), () => after(to)); }
    function blow(i) { if (!idle()) return; const to = SEEDKIND[st.kind][2][i]; api.sfx('whoosh'); launch({ t: 0, wind: i, kind: st.kind, to }, to); }
    function carry(k) { if (!idle()) return; const to = CARRIERS[k][3]; api.sfx('boing'); launch({ t: 0, who: k, to }, to); }
    return z.api;
  }

  function playLagoon(api, path) {
    const L = api.level, st = { fx: null, dirt: [], left: [], base: [], tanks: [], size: 1, tool: null };
    const z = zone(api, 'g' + L, () => { load(); const w = buildLagoon(api.stage, st, tap); api.after(50, () => { sync(); brief(); }); return w; });
    const publish = () => { if (z.world) api.stage.dataset.v = JSON.stringify({ zone: 3, m: z.m, dirt: st.dirt, tanks: st.tanks.slice(0, st.size), busy: !!st.fx, at: z.world.targets(), gl: z.world.stats() }); };
    for (const k in FILTERS) z.mk(k, FILTERS[k][0], FILTERS[k][1], () => { st.tool = st.tool === k ? null : k; api.sfx('tap'); sync(); });
    z.mk('correr', '💧', 'Dejar correr', () => run(), 'go');
    z.mk('otra', '🌱', 'Empezar de nuevo', () => { z.save(0); api.setLevel(L); });
    function mi() { return LAGOON[L][Math.min(z.m, 2)]; }
    function load() { const M = mi(); st.size = M.tanks; st.tanks = ['', '', '']; st.dirt = z.m >= 3 ? [] : M.dirt.slice(); st.base = st.dirt.slice(); st.left = st.dirt.slice(); st.fx = null; st.tool = null; }
    function sync() {
      const end = z.m >= 3;
      for (const k in FILTERS) { z.bs[k].hidden = end; z.bs[k].setAttribute('aria-pressed', String(st.tool === k)); }
      z.bs.correr.hidden = end; z.bs.otra.hidden = !end;
      z.hud(end ? '🐟 ¡Laguna viva!' : 'Trae ' + st.dirt.map(d => DIRT[d]).join(' '));
      publish();
    }
    function brief() {
      if (z.m >= 3) return api.say('¡La laguna está clara y volvieron los peces! Se ve limpia, pero esta agua no es para beber.');
      api.say(z.m === 0 ? 'El agua llega sucia a la laguna. Elige qué poner en el estanque y deja correr el agua.' : z.m === 1 ? 'Ahora hay más cosas en el agua. ¿Qué va primero?' : 'El agua trae de todo. Ordena los tres estanques.');
    }
    function tap(p) {
      if (!z.world || st.fx || z.m >= 3 || (document.getElementById('card') && !document.getElementById('card').hidden)) return;
      const i = z.world.hit(p); if (i < 0) return;
      const keys = Object.keys(FILTERS);
      st.tanks[i] = st.tool ? (st.tanks[i] === st.tool ? '' : st.tool) : keys[(keys.indexOf(st.tanks[i]) + 1) % 3]; api.sfx('drop'); sync();
    }
    function run() {
      if (st.fx || z.m >= 3 || !z.world) return;
      const r = clean(st.dirt, st.tanks.slice(0, st.size)); st.left = r.left; st.fx = { t: 0 }; api.sfx('splash'); sync();
      api.after((st.size * 600 + 1600) / (Number(window.WE_SPEED) || 1), () => {
        if (r.left.length) {
          api.sfx('oops'); api.say(r.why === 'tapada' ? 'La arena se tapó con hojas. ¿Qué puede atajarlas antes?' : r.why === 'turbia' ? 'Con barro los juncos no alcanzan. Quita el barro antes.' : r.left.includes('barro') ? 'Todavía queda barro. ¿Qué lo atrapa?' : r.left.includes('hojas') ? 'Todavía pasan hojas. ¿Qué las puede atajar?' : 'Todavía está verde. ¿Quién se come eso?');
          return api.after(1500, () => { st.fx = null; st.left = st.dirt.slice(); sync(); });
        }
        api.sfx('star'); z.m++; z.save(z.m);
        const next = () => { load(); sync(); brief(); if (z.m >= 3) { api.best(1); if (!path.isDone(3)) path.done(); } };
        api.after(1200, () => { if (z.m === 1) api.discover('colar', '🪨', 'Colar el agua', 'Las piedras atajan lo grande y dejan pasar el agua.', next);
          else if (z.m === 2) api.discover('capas', '⏳', 'De lo grueso a lo fino', 'Primero se quita lo grande y después lo chiquito. Si no, el filtro fino se tapa.', next);
          else api.discover('juncos', '🌿', 'Plantas que limpian', 'Algunas plantas del agua toman lo que sobra para crecer. Así ayudan a limpiar la laguna.', next); });
      });
    }
    return z.api;
  }

  WE.register('valle', {
    mount(api) {
      const path = api.path([['🏞️', 'El valle'], ['🏔️', 'La montaña'], ['🌲', 'El bosque'], ['🐟', 'La laguna']], () => api.setLevel(api.level));
      api.controls.append(path.button);
      if (((api.keep() || {})['l' + api.level] || {}).m >= 4 && !path.isDone(0)) path.done();
      if ((((api.keep() || {})['m' + api.level] || {}).m >= 3) && !path.isDone(1) && path.isDone(0)) { if (path.at === 1) path.done(); }
      if (path.at === 1) return playMountain(api, path);
      if (path.at === 2) return playForest(api, path);
      if (path.at === 3) return playLagoon(api, path);
      const L = api.level, D = DITCH[L], S = SEEDS[L], ITEMSL = L === 2 ? ['tronco', 'flores', 'nido', 'piedra'] : ['tronco', 'flores', 'nido'];
      const saved = api.keep() || {}, mine = saved['l' + L] || { m: 0 };
      const st = { m: mine.m, av: saved.av || 0, x: 5.6, z: -.6, tx: 5.6, tz: -.6, v: 0, act: null, tool: null, cells: D.cells.slice(), run: null, pondW: 0, green: 0, planted: {}, sprout: {}, homes: {}, asked: {}, phase: 'juego', fx: null };
      if (st.m >= 2) { if (mine.cells) st.cells = mine.cells; st.pondW = 1; st.x = st.tx = 12; st.z = st.tz = -1.2; }
      if (st.m >= 3) { st.green = 1; S.spots.forEach((k, i) => { if (SPOTS[k].ok) st.sprout[i] = 1; }); st.x = st.tx = 25; st.z = st.tz = .4; }
      if (st.m >= 4) { ANIMALS.forEach(a => st.homes[a.spot] = a.item); st.x = st.tx = 20; }
      let world = null, gone = false;
      const save = () => { saved['l' + L] = { m: st.m, cells: st.cells }; saved.av = st.av; api.keep(saved); };
      const cardOpen = () => { const c = document.getElementById('card'); return !!c && !c.hidden; };
      const busy = () => Math.hypot(st.tx - st.x, st.tz - st.z) > .06 || !!st.act || !!st.run;
      const publish = () => { if (!world) return; api.stage.dataset.v = JSON.stringify({ m: st.m, phase: st.phase, x: +st.x.toFixed(2), busy: busy(), tool: st.tool, cells: st.cells, planted: Object.keys(st.planted).map(Number), sprout: Object.keys(st.sprout).map(Number), homes: st.homes, at: world.targets(), gl: world.stats() }); };   // para las pruebas automáticas

      /* ---------- mochila ---------- */
      const bs = {};
      const mk = (id, icon, label, on, cls) => { bs[id] = api.button(icon, label, on, cls); bs[id].hidden = true; api.controls.append(bs[id]); return bs[id]; };
      const pick = id => () => { st.tool = id; api.sfx('tap'); sync(); };
      mk('cavar', '⛏️', 'Cavar', pick('cavar')); mk('tapar', '🧱', 'Tapar', pick('tapar'));
      mk('soltar', '💧', 'Soltar agua', () => release(), 'go');
      mk('sembrar', '🌰', 'Sembrar', pick('sembrar')); mk('esperar', '⏳', 'Esperar', () => wait(), 'go');
      mk('lupa', '🔍', 'Preguntar', pick('lupa'));
      ITEMSL.forEach(k => mk(k, ITEMS[k][0], ITEMS[k][1], pick(k)));
      mk('seguir', '➡️', 'Seguir', () => nextMission(), 'go');
      mk('ropa', '🎨', 'Mi ropa', () => { st.av = (st.av + 1) % SHIRTS.length; api.sfx('pop'); save(); });
      mk('otra', '🌱', 'Empezar de nuevo', () => { saved['l' + L] = { m: 0 }; api.keep(saved); api.setLevel(L); });
      function sync() {
        if (!world) return;
        const on = { ropa: st.m === 0 || st.m === 4, seguir: st.phase === 'listo' || st.m === 0, otra: st.m === 4 };
        if (st.phase === 'juego') {
          if (st.m === 1) on.cavar = on.tapar = on.soltar = true;
          if (st.m === 2) on.sembrar = on.esperar = true;
          if (st.m === 3) { on.lupa = true; ITEMSL.forEach(k => on[k] = true); }
        }
        for (const [id, b] of Object.entries(bs)) { b.hidden = !on[id]; b.setAttribute('aria-pressed', String(st.tool === id)); }
        if (bs.seguir.lastChild) bs.seguir.lastChild.textContent = st.m === 0 ? '¡Vamos!' : 'Seguir';
        hud(); publish();
      }
      function hud() {
        const chip = 'display:inline-block;background:rgba(255,255,255,.92);border-radius:1.1em;padding:.35em .8em;margin:.8em 0 0 .8em;font:800 1.5em system-ui,sans-serif;color:' + INK;
        const marks = ['💧', '🌱', '🐸'].map((ic, i) => { const done = st.m > i + 1 || (st.m === i + 1 && st.phase === 'listo'); return '<span style="margin:0 .25em;opacity:' + (done || st.m === i + 1 ? 1 : .35) + '">' + ic + (done ? '✅' : '') + '</span>'; }).join('');
        let extra = '';
        if (st.m === 1 && st.phase === 'juego') extra = '<span style="' + chip + '">Agua ' + '💧'.repeat(D.water) + '</span>';
        if (st.m === 2 && st.phase === 'juego') extra = '<span style="' + chip + '">🌰 × ' + Math.max(0, S.need - Object.keys(st.planted).length - Object.keys(st.sprout).length) + '</span>';
        world.hud('<span style="' + chip + '">' + marks + '</span>' + extra);
      }
      function briefing() {
        if (st.m === 0) { api.intro('El valle se quedó dormido, sin agua ni animales. Soy Goti. ¿Me ayudas a despertarlo?'); }
        else if (st.m === 1) { st.tool = 'cavar'; go(6.2, -.6); api.say(L === 0 ? 'El manantial no llega al estanque. Cava la loma y suelta el agua.' : 'El agua solo baja, y hay muy poca. Arregla el camino con la pala y suéltala.'); }
        else if (st.m === 2) { st.tool = 'sembrar'; go(22, .4); api.say('Ya hay agua. Toma las semillas. ¿En qué tierra crees que van a brotar?'); }
        else if (st.m === 3) { st.tool = 'lupa'; go(26.4, .2); api.say('Ya hay verde. Los animales quieren quedarse. Tócalos para saber qué necesita cada uno.'); }
        else { api.say('¡El valle despertó! Camina y míralo.'); }
        sync();
      }
      function nextMission() { api.sfx('go'); st.m = Math.min(4, st.m + 1); st.phase = 'juego'; st.tool = null; save(); if (st.m === 4 && !path.isDone(0)) path.done(); briefing(); }
      function solved(done) { saved['l' + L] = { m: done + 1, cells: st.cells }; saved.av = st.av; api.keep(saved); }

      /* misión 1: el agua */
      function dig(i, d) { const h = st.cells[i] + d; if (h < 0 || h > HMAX) { api.sfx('oops'); return; } st.cells[i] = h; api.sfx(d < 0 ? 'crash' : 'drop'); world.burst(cellX(i), top(h), CHZ, '#8a6446'); sync(); }
      function release() { if (st.run) return; api.sfx('splash'); st.run = { r: flow(D.h0, st.cells, D.water), at: 0, done: 0 }; go(st.x, st.z); sync(); }
      function ran(r) {
        if (r.ok) {
          api.sfx('star'); st.phase = 'llenando'; sync();
          api.after(1700, () => { st.phase = 'listo'; solved(1); sync(); api.discover('baja', '💧', 'El agua baja', 'El agua corre hacia abajo. Si le abres un camino que baja, llega sola.', () => api.say('¡El estanque vuelve! Toca Seguir.')); });
        } else {
          api.sfx('oops');
          if (r.why === 'loma') api.say('El agua se paró en una loma. No puede subir más alto de donde salió.');
          else api.discover('hoyo', '🕳️', 'Primero llena el hoyo', 'El agua se queda llenando el hoyo antes de seguir. Con poca agua, no alcanza.', () => api.say('Tapa el hoyo y prueba otra vez.'));
        }
      }

      /* misión 2: las semillas */
      function seed(i) { if (st.sprout[i]) return; if (st.planted[i]) delete st.planted[i]; else if (Object.keys(st.planted).length + Object.keys(st.sprout).length >= S.need) { api.sfx('oops'); api.say('Ya no quedan semillas. Toca Esperar, o toca una para sacarla.'); return; } else st.planted[i] = true; api.sfx('pop'); sync(); }
      function wait() {
        const ids = Object.keys(st.planted).map(Number);
        if (!ids.length) { api.say('Primero pon una semilla en la tierra.'); return; }
        api.sfx('whoosh'); let why = null;
        for (const i of ids) { const k = SPOTS[S.spots[i]]; if (k.ok) st.sprout[i] = .01; else why = k.why; }
        st.planted = {}; sync();
        api.after(1300, () => {
          if (Object.keys(st.sprout).length >= S.need) {
            st.phase = 'listo'; solved(2); sync();
            api.discover('brota', '🌱', 'Para brotar', 'Una semilla despierta con agua y tierra. Luego la planta necesita luz para crecer.', () => api.say('¡El valle se está poniendo verde! Toca Seguir.'));
          } else if (why) { api.sfx('oops'); api.say(why); } else api.say('¡Brotó! Faltan más. Siembra otra.');
        });
      }

      /* misión 3: los animales */
      function ask(a) { api.sfx('boing'); st.asked[a.id] = true; api.say(L === 0 ? (a.id === 'rana' ? 'Rana: necesito un tronco junto al agua.' : a.id === 'abeja' ? 'Abeja: necesito flores en el campo.' : 'Pajarito: necesito una casita en el árbol.') : a.clue); sync(); }
      const home = {
        rana: then => api.discover('rana', '🐸', 'La rana se queda', 'La rana se refugia cerca del agua, donde su piel no se seca.', then),
        abeja: then => api.discover('abeja', '🐝', 'La abeja se queda', 'La abeja come de las flores y lleva polen de una a otra.', then),
        ave: then => api.discover('ave', '🐦', 'El pajarito se queda', 'Muchos pájaros anidan en huecos altos, lejos del suelo.', then)
      };
      function place(spot) {
        const item = st.tool, a = ANIMALS.find(a => a.spot === spot);
        if (!ITEMS[item] || st.homes[a.spot]) return;
        if (a.item !== item) { api.sfx('oops'); api.say('Nadie vino. Pregunta otra vez qué buscan, y mira en qué lugar.'); return; }
        st.homes[spot] = item; api.sfx('good'); world.burst(SPOTP[spot][0], spot === 'arbol' ? 2.4 : .4, SPOTP[spot][1], '#ffd60a'); sync();
        home[a.id](() => {
          if (Object.keys(st.homes).length === ANIMALS.length) { st.m = 4; st.phase = 'juego'; solved(3); api.best(1); sync(); api.sfx('star'); api.after(600, () => api.discover('despierta', '🌈', 'El valle despertó', 'Con agua llegan las plantas, y con las plantas, los animales. Todo está conectado.', () => api.say('¡El valle despertó! Camina y míralo.'))); }
        });
      }

      /* ---------- caminar y tocar ---------- */
      function go(x, z, act) { st.tx = Math.max(1, Math.min(31, x)); st.tz = Math.max(-2.6, Math.min(1, z)); st.act = act || null; publish(); }
      function tap(p) {
        if (cardOpen() || st.run || !world) return;
        const hit = world.hit(p, st);
        if (!hit) return;
        if (hit.cell !== undefined) return go(cellX(hit.cell), -.5, () => dig(hit.cell, st.tool === 'cavar' ? -1 : 1));
        if (hit.seed !== undefined) return go(SEEDX(hit.seed), 1, () => seed(hit.seed));
        if (hit.animal !== undefined) return go(WAITX(hit.animal) - .8, .9, () => ask(ANIMALS[hit.animal]));
        if (hit.spot) return go(SPOTP[hit.spot][0] - .9, Math.min(1, SPOTP[hit.spot][1]), () => place(hit.spot));
        api.sfx('tap'); go(hit.x, hit.z);
      }
      function step(dt) {
        const d = dt * (Number(window.WE_SPEED) || 1);   // WE_SPEED solo lo usan las pruebas automáticas
        /* caminar: acelera, avanza y frena */
        const gx = st.tx - st.x, gz = st.tz - st.z, gap = Math.hypot(gx, gz);
        if (gap > .03) { const want = Math.min(3.4, gap * 4 + .3); st.v += (want - st.v) * Math.min(1, d * 8); const s = Math.min(gap, st.v * d); st.x += gx / gap * s; st.z += gz / gap * s; }
        else { st.x = st.tx; st.z = st.tz; st.v = 0; if (st.act && !cardOpen()) { const f = st.act; st.act = null; f(); } }
        if (st.run && !cardOpen()) { st.run.at += d * 4; if (st.run.at >= st.run.r.reach + 1) { st.run.done += d; if (st.run.done > .5) { const r = st.run.r; st.run = null; ran(r); sync(); } } }
        if (st.phase === 'llenando' || st.m > 1 || (st.m === 1 && st.phase === 'listo')) st.pondW = Math.min(1, st.pondW + d * .65);
        for (const k in st.sprout) st.sprout[k] = Math.min(1, st.sprout[k] + d * .7);
        const greenTo = st.m > 2 || (st.m === 2 && st.phase === 'listo') ? 1 : 0; st.green += (greenTo - st.green) * Math.min(1, d * .9);
      }

      /* ---------- carga del mundo 3D ---------- */
      const note = api.el('p', { cls: 'loading', style: 'font:800 22px system-ui;color:#16264a;text-align:center;margin:auto;padding:24px' }, 'Preparando el valle…'); api.stage.append(note);
      WE.need('vendor/three.min.js', 'shared/tres.js').then(() => {
        if (gone || !api.alive()) return;
        if (!WE.tres.supported()) { note.textContent = 'Este aparato no puede dibujar el valle en 3D. Prueba los otros juegos.'; api.say('Este aparato no puede dibujar el valle en 3D. Prueba los otros juegos.'); return; }
        note.remove();
        world = buildWorld(api.stage, st, { D, S, L, ITEMSL }, tap, dt => { step(dt); if ((st.pub = (st.pub || 0) + dt) > .1) { st.pub = 0; publish(); } });
        sync(); briefing();
      }).catch(() => { note.textContent = 'No se pudo cargar el valle. Vuelve al inicio e inténtalo otra vez.'; });
      return { destroy() { gone = true; if (world) world.destroy(); note.remove(); } };
    }
  });
})();
