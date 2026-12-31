/* La ruta de los carritos — el mundo en 3D (WE.ruta3d). Solo dibuja: las reglas están en game.js.
   Capas: cielo con nubes por ruido, reflejos sacados de ese mismo cielo, carrocería brillante sobre suelo mate, texturas hechas
   por código, sombras, niebla de distancia, polvo y agua que ondula. Modelos inventados. Con window.WE_PLANO se apagan las capas (para comparar). */
(() => {
  const WE = window.WE;
  const INK = '#16264a';
  /* cuatro lugares: cielo arriba y abajo, suelo, camino, luz */
  const WORLDS = [
    { sky: ['#4f9fe8', '#d9efff'], ground: '#7fb95a', road: '#6b7180', sun: '#fff1d6', fog: [26, 70] },   // pueblo
    { sky: ['#e58a5a', '#ffe3b8'], ground: '#e2b774', road: '#b9884f', sun: '#ffd9a0', fog: [22, 62] },   // desierto
    { sky: ['#3f8fd0', '#cfeefa'], ground: '#b9b2a4', road: '#646b78', sun: '#fff6e6', fog: [28, 75] },   // puerto
    { sky: ['#5b7fd6', '#e6eefc'], ground: '#8d9c86', road: '#8a7c6a', sun: '#eef4ff', fog: [20, 60] }    // montaña
  ];

  WE.ruta3d = (host, o) => {
    const flat = !!window.WE_PLANO;
    let down = null;
    const t3 = WE.tres.create(host, { label: o.label, down: p => down(p), fov: 34, far: 260 });
    const T = t3.T, scene = t3.scene, cam = t3.camera;
    cam.position.set(0, 5.9, 16.6); cam.lookAt(0, 1.75, 0);
    let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const col = h => new T.Color(h);
    const tex = flat ? {} : { grain: t3.tex('grain', 14, 8), grass: t3.tex('grass', 16, 10), road: t3.tex('grain', 22, 2), wood: t3.tex('wood', 1, 1), rock: t3.tex('rock', 1, 1), dot: t3.tex('dot', 1) };
    const mats = {};
    const std = (color, x) => { const k = color + JSON.stringify(x ? [x.r, x.m, x.map && x.map.uuid, x.e] : 0); return mats[k] || (mats[k] = flat ? new T.MeshLambertMaterial({ color }) : new T.MeshStandardMaterial({ color, roughness: x && x.r != null ? x.r : .85, metalness: x && x.m || 0, map: x && x.map || null, emissive: x && x.e || '#000000' })); };
    const paint = color => flat ? new T.MeshLambertMaterial({ color }) : new T.MeshPhysicalMaterial({ color, roughness: .34, metalness: .25, clearcoat: 1, clearcoatRoughness: .08 });
    const add = (geo, mat, x, y, z, parent, shadow) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (shadow !== false) m.castShadow = m.receiveShadow = true; (parent || scene).add(m); return m; };
    const grp = (x, y, z, parent) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); (parent || scene).add(g); return g; };
    const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n) => new T.CylinderGeometry(a, b, h, n || 16);
    /* prisma redondeado a partir de un perfil lateral [x,y]: la base de carrocerías y cajas */
    function extrude(pts, depth, bevel) {
      const s = new T.Shape(); pts.forEach((p, i) => { if (!i) s.moveTo(p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(p[0], p[1]); });
      const g = new T.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 10 });
      g.translate(0, 0, -(depth - bevel * 2) / 2); return g;
    }

    /* ---------- cielo (ruido), luz, niebla y reflejos del mismo cielo ---------- */
    const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: col('#4f9fe8') }, low: { value: col('#d9efff') }, time: { value: 0 }, clouds: { value: flat ? 0 : 1 } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 low; uniform float time; uniform float clouds; varying vec3 d;\n' +
        'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }\n' +
        'float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }\n' +
        'float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a*n(p); p *= 2.1; a *= 0.5; } return v; }\n' +
        'void main(){ float y = clamp(d.y*4.0, 0.0, 1.0); vec3 c = mix(low, top, pow(y, 0.8));\n' +
        ' float k = smoothstep(0.5, 0.78, fbm(vec2(atan(d.x, -d.z)*4.0 + time*0.012, d.y*16.0))) * clouds * smoothstep(0.0, 0.08, d.y);\n' +
        ' c = mix(c, vec3(1.0, 0.98, 0.95), k*0.9);\n' +
        ' float s = max(dot(normalize(d), normalize(vec3(0.5,0.35,-0.8))), 0.0); c += vec3(1.0,0.85,0.55) * (pow(s, 700.0)*1.4 + pow(s, 16.0)*0.25) * clouds;\n' +
        ' gl_FragColor = vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    add(new T.SphereGeometry(120, 32, 20), skyMat, 0, 0, 0, null, false);
    scene.fog = flat ? null : new T.Fog('#d9efff', 26, 70);
    const hemi = new T.HemisphereLight('#dceeff', '#8a7455', flat ? 1.6 : .75); scene.add(hemi);
    const sun = new T.DirectionalLight('#fff1d6', flat ? 1.4 : 2.1); sun.position.set(7, 12, 8); scene.add(sun);
    if (!flat) { sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); const c = sun.shadow.camera; c.left = -14; c.right = 14; c.top = 10; c.bottom = -10; c.far = 40; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3; }
    let envRT = null;
    function reflections() {
      if (flat) return;
      const es = new T.Scene(), sm = skyMat.clone(); es.add(new T.Mesh(new T.SphereGeometry(40, 32, 16), sm));
      es.add(new T.Mesh(new T.CircleGeometry(40, 32).rotateX(-Math.PI / 2).translate(0, -1.5, 0), new T.MeshBasicMaterial({ color: WORLDS[world].ground })));
      const pm = new T.PMREMGenerator(t3.renderer), rt = pm.fromScene(es, .02); pm.dispose(); es.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
      if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; scene.environmentIntensity = .55;
    }

    /* ---------- lugar ---------- */
    let world = 0, land = null, water = null, flag = null;
    function build(i) {
      world = i; const W = WORLDS[i];
      if (land) { scene.remove(land); land.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
      land = grp(); water = flag = null; seed = 11 + i * 7;
      skyMat.uniforms.top.value.set(W.sky[0]); skyMat.uniforms.low.value.set(W.sky[1]); sun.color.set(W.sun);
      if (scene.fog) { scene.fog.color.set(W.sky[1]); scene.fog.near = W.fog[0]; scene.fog.far = W.fog[1]; }
      /* suelo con relieve suave lejos del camino */
      const g = new T.PlaneGeometry(150, 90, 150, 90).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), base = col(W.ground);
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), far = Math.max(0, -z - 7), side = Math.max(0, Math.abs(x) - 14);
        const bump = (Math.sin(x * .23 + i) * Math.cos(z * .31) + Math.sin(x * .71 + z * .53) * .3) * Math.min(1, (far + side) / 6);
        p.setY(k, i === 2 && z < -7 ? -1 : bump * (i === 3 ? 1.6 : .8) + (i === 1 ? 0 : far * .03));
        const v = .9 + R() * .18; c[k * 3] = base.r * v; c[k * 3 + 1] = base.g * v; c[k * 3 + 2] = base.b * v; }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals();
      const gm = flat ? new T.MeshLambertMaterial({ vertexColors: true }) : new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: i === 0 || i === 3 ? tex.grass : tex.grain });
      add(g, gm, 0, 0, -10, land).castShadow = false;
      add(box(80, .06, 3.3), std(W.road, { r: .92, map: tex.road }), 0, .03, -.6, land).castShadow = false;
      for (let x = -30; x <= 30; x += 2.4) add(box(1, .02, .12), std('#fff3c4'), x, .07, -.6, land, false);
      /* piso de carga, delante del camino */
      add(box(17, .08, 3.6), std(i === 1 ? '#c99b63' : '#d8cdb8', { map: tex.grain }), 0, .03, 3, land).castShadow = false;
      const tree = (x, z, s) => { const t = grp(x, 0, z, land); t.scale.setScalar(s); add(cyl(.14, .2, 1), std('#7a5236'), 0, .5, 0, t); for (let k = 0; k < 3; k++) add(new T.IcosahedronGeometry(.75 - k * .12, 1), std(k % 2 ? '#3f8f4a' : '#4fa355'), (R() - .5) * .3, 1.25 + k * .45, (R() - .5) * .3, t); };
      const pine = (x, z, s) => { const t = grp(x, 0, z, land); t.scale.setScalar(s); add(cyl(.12, .16, .6), std('#6b4a32'), 0, .3, 0, t); for (let k = 0; k < 3; k++) add(new T.ConeGeometry(.9 - k * .2, 1, 9), std('#2f6b4c'), 0, .95 + k * .5, 0, t); };
      const house = (x, z, color, s) => { const h = grp(x, 0, z, land); h.scale.setScalar(s || 1); add(box(2.2, 1.6, 1.8), std(color), 0, .8, 0, h); add(extrude([[-1.3, 1.6], [1.3, 1.6], [0, 2.7]], 2.1, .06), std('#c4533c', { r: .7 }), 0, 0, 0, h); add(box(.45, .8, .06), std('#6b4a32', { map: tex.wood }), -.45, .4, .92, h); for (const wx of [.35, .8]) add(box(.34, .34, .06), std('#bfe6ff', { r: .1, m: .4 }), wx, .95, .92, h); };
      if (i === 0) { [['#f2d492', -7.4, -5.4], ['#f4f1e8', -2.6, -6.8], ['#a9d3e8', 3.4, -5.8], ['#f0b49a', 8.4, -6.6]].forEach(([k, x, z]) => house(x, z, k));
        for (let n = 0; n < 34; n++) tree(-28 + R() * 56, -9 - R() * 16, .7 + R() * .7);
        for (const x of [-5, 0.6, 6]) tree(x, -4.2 - R(), .7); }
      if (i === 1) { const cactus = (x, z, s) => { const t = grp(x, 0, z, land); t.scale.setScalar(s); const m = std('#3f8a5a'); add(new T.CapsuleGeometry(.24, 1.5, 4, 10), m, 0, .95, 0, t); add(new T.CapsuleGeometry(.14, .55, 4, 8), m, .45, 1.25, 0, t); add(cyl(.13, .13, .45, 8).rotateZ(Math.PI / 2), m, .24, .95, 0, t); add(new T.CapsuleGeometry(.14, .4, 4, 8), m, -.45, 1.0, 0, t); add(cyl(.13, .13, .45, 8).rotateZ(Math.PI / 2), m, -.24, .8, 0, t); };
        for (let n = 0; n < 16; n++) cactus(-22 + R() * 44, -4.5 - R() * 12, .6 + R() * .8);
        for (const [x, z, w, h] of [[-17, -26, 9, 4.5], [-3, -34, 14, 6], [15, -28, 8, 5]]) { add(cyl(w * .36, w * .55, h, 9), std('#c4713f', { map: tex.rock }), x, h / 2, z, land); add(cyl(w * .38, w * .38, .5, 9), std('#e09a5c'), x, h + .2, z, land); }
        for (let n = 0; n < 26; n++) add(new T.DodecahedronGeometry(.12 + R() * .35), std('#b5793f', { map: tex.rock }), -20 + R() * 40, .12, -3 - R() * 10, land); }
      if (i === 2) { const wg = new T.PlaneGeometry(150, 46, 90, 30).rotateX(-Math.PI / 2);
        water = add(wg, flat ? std('#2f86b8') : new T.MeshPhysicalMaterial({ color: '#2b7fb0', roughness: .12, metalness: .35, clearcoat: 1 }), 0, -.15, -30, land); water.castShadow = false;
        add(box(60, .5, .5), std('#8b8578', { map: tex.rock }), 0, .15, -6.8, land);
        ['#e2574c', '#3f86d9', '#f2b134', '#46a86b', '#8a5fc4'].forEach((k, n) => { const x = -9 + n * 4.4; add(box(3, 1.2, 1.4), std(k, { r: .55, m: .3 }), x, .6, -5.3, land); for (let r = -1.2; r <= 1.2; r += .4) add(box(.08, 1.1, 1.46), std(k, { r: .7 }), x + r, .6, -5.3, land); if (n % 2) add(box(3, 1.2, 1.4), std('#e8e2d4', { r: .6 }), x + .4, 1.82, -5.3, land); });
        const ship = grp(6, 0, -17, land); add(extrude([[-5, 0], [4, 0], [5.6, 1.6], [-5.4, 1.6]], 2.6, .2), std('#c94a3f', { r: .5 }), 0, -.1, 0, ship); add(box(2, 1.6, 1.8), std('#f4f1e8'), -3.3, 2.3, 0, ship); add(cyl(.35, .42, 1.2), std('#2f3650'), -3.3, 3.5, 0, ship);
        const crane = grp(-10, 0, -8.5, land), y = std('#f2b134', { r: .5, m: .3 }); add(box(.5, 7, .5), y, 0, 3.5, 0, crane); add(box(6, .4, .4), y, 2, 6.8, 0, crane); add(cyl(.02, .02, 2.6, 6), std(INK), 4.4, 5.4, 0, crane); add(box(1, .7, .8), std('#3f86d9'), 4.4, 3.8, 0, crane); }
      if (i === 3) { for (const [x, z, r, h] of [[-19, -30, 11, 12], [-2, -40, 16, 17], [18, -32, 12, 13], [34, -38, 10, 10]]) { add(new T.ConeGeometry(r, h, 11, 3), std('#7d8496', { map: tex.rock }), x, h / 2 - .6, z, land); add(new T.ConeGeometry(r * .36, h * .36, 11), std('#f6f9ff', { r: .55 }), x, h * .82 - .6 + .12, z, land); }
        for (let n = 0; n < 60; n++) pine(-30 + R() * 60, -5.5 - R() * 17, .6 + R() * .8);
        for (let n = 0; n < 22; n++) add(new T.DodecahedronGeometry(.15 + R() * .5), std('#8f918f', { map: tex.rock }), -18 + R() * 36, .15, -3.4 - R() * 6, land); }
      /* banderín de llegada: tela que ondea */
      const pole = grp(8.6, 0, -3, land); add(cyl(.06, .06, 2.6, 8), std('#e8e8ee', { r: .4, m: .5 }), 0, 1.3, 0, pole);
      flag = add(new T.PlaneGeometry(1.3, .8, 14, 6).translate(.66, 0, 0), flat ? std('#e2574c') : new T.MeshStandardMaterial({ color: '#e2574c', side: T.DoubleSide, roughness: .8 }), 0, 2.15, 0, pole);
      reflections();
    }

    /* ---------- el carro del garaje, en volumen. spec = WE.garage.get(i) ---------- */
    /* siluetas inventadas: [perfil de la carrocería], [cabina], radio y posición de ruedas */
    const BODY = [
      { b: [[-1.35, .42], [1.4, .42], [1.5, .72, 1.55, .5], [.55, .9], [-1.2, 1.02, -.4, .98], [-1.4, .8, -1.42, 1]], c: [[-.75, .9], [.35, .9], [0, 1.35, .28, 1.3], [-.55, 1.36, -.3, 1.42]], r: .34, ax: .95, spoiler: 1 },
      { b: [[-1.3, .55], [1.3, .55], [1.36, 1.05, 1.45, .7], [-1.3, 1.1]], c: [[-.2, 1.05], [.95, 1.05], [.72, 1.65, 1, 1.55], [-.15, 1.65]], r: .46, ax: .92 },
      { b: [[-1.2, .45], [1.2, .45], [1.32, .8, 1.4, .55], [.3, 1.1, 1, 1.1], [-1.25, .95, -.6, 1.2]], c: [[-.7, 1], [.55, 1], [.1, 1.55, .45, 1.5], [-.55, 1.5, -.35, 1.6]], r: .38, ax: .85, spikes: 1 },
      { b: [[-1.55, .55], [1.5, .55], [1.55, 1.15, 1.62, .7], [.6, 1.25], [-1.55, 1.25]], c: [[.35, 1.2], [1.3, 1.2], [1.1, 1.85, 1.35, 1.7], [.35, 1.85]], r: .5, ax: 1.05 },
      { b: [[-1.4, .4], [1.55, .4], [1.3, .7, 1.7, .55], [-.2, .92, .6, .8], [-1.4, .78, -.9, 1]], c: [[-.7, .82], [.25, .82], [-.2, 1.22, .15, 1.2], [-.6, 1.18, -.45, 1.26]], r: .33, ax: 1, spoiler: 1 },
      { b: [[-1.2, .5], [1.2, .5], [1.3, 1, 1.4, .65], [-1.25, 1.05]], c: [[-.85, 1], [.75, 1], [.45, 1.75, .8, 1.65], [-.7, 1.75, -.15, 1.9]], r: .42, ax: .84 },
      { b: [[-1.45, .42], [1.45, .42], [1.55, .7, 1.6, .5], [.7, .85], [-1.45, .95]], c: [[-.55, .85], [.45, .85], [.15, 1.3, .4, 1.25], [-.45, 1.3]], r: .36, ax: 1.02, spoiler: 1, number: 1 },
      { b: [[-1.5, .6], [1.5, .6], [1.35, 1.1, 1.65, .85], [-1.5, 1.1]], c: [[-.8, 1.05], [.6, 1.05], [.4, 1.55], [-.65, 1.55]], r: .4, ax: 1.08, tracks: 1 },
      { b: [[-1.25, .45], [1.25, .45], [1.4, .75, 1.45, .5], [.2, 1, 1, 1], [-1.3, .9, -.7, 1.1]], c: [[-.65, .95], [.4, .95], [-.1, 1.6, .45, 1.55], [-.65, 1.45, -.5, 1.65]], r: .36, ax: .86, dome: 1 }
    ];
    let car = null; const wheels = [];
    function wheel(r, kind, parent, x, z) {
      const w = grp(x, r, z, parent); wheels.push({ w, r });
      add(new T.TorusGeometry(r * .72, r * .3, 12, 24), std('#23262e', { r: .9 }), 0, 0, 0, w);
      add(cyl(r * .5, r * .5, r * .5, 18).rotateX(Math.PI / 2), std('#d9dee8', { r: .25, m: .85 }), 0, 0, 0, w);
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; add(box(r * .14, r * .34, r * .56), std('#8992a6', { r: .3, m: .8 }), Math.cos(a) * r * .24, Math.sin(a) * r * .24, 0, w).rotation.z = a - Math.PI / 2; }
      if (kind === 1) for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; add(box(r * .2, r * .16, r * .66), std('#23262e', { r: 1 }), Math.cos(a) * r, Math.sin(a) * r, 0, w).rotation.z = a - Math.PI / 2; }
      if (kind === 2) for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; add(new T.ConeGeometry(r * .09, r * .24, 7), std('#eef1f6', { r: .3, m: .7 }), Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, 0, w).rotation.z = a - Math.PI / 2; }
      return w;
    }
    function decal(spec) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
      if (spec.fl) { const flame = (pts, k) => { x.fillStyle = k; x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.fill(); }; flame([[256, 14], [110, 26], [170, 40], [60, 52], [170, 62], [120, 80], [256, 88]], '#ff7f50'); flame([[256, 34], [170, 44], [210, 52], [150, 62], [256, 72]], '#ffd60a'); }
      x.font = '46px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; (spec.st || []).slice(0, 4).forEach((s, i) => x.fillText(s[0], 40 + i * 58, 48));
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t3.own(t);
    }
    function makeCar(spec) {
      const d = BODY[spec.shape] || BODY[0], g = new T.Group(), body = grp(0, 0, 0, g); wheels.length = 0;
      const pm = paint(spec.col);
      add(extrude(d.b, 1.35, .14), pm, 0, 0, 0, body);
      add(extrude(d.c, 1.14, .12), flat ? std('#bfe6ff') : new T.MeshPhysicalMaterial({ color: '#27405f', roughness: .05, metalness: .6, clearcoat: 1 }), 0, 0, 0, body);
      /* techo y marco de la cabina en el color de la pintura */
      const top = Math.max(...d.c.map(p => p[1])), cx = d.c.reduce((n, p) => n + p[0], 0) / d.c.length;
      add(box(.6, .09, 1.18), pm, cx - .08, top - .05, 0, body); add(box(.1, top - 1.02, 1.17), pm, cx - .06, (top + .98) / 2, 0, body);
      for (const z of [-.47, .47]) { add(new T.SphereGeometry(.13, 14, 10), flat ? std('#fff7c2') : std('#fff7c2', { e: '#b39a3a', r: .2 }), d.b[1][0] - .02, d.b[1][1] + .27, z, body); add(box(.08, .14, .24), std('#e63946', { e: '#6a0d14' }), d.b[0][0] + .01, d.b[0][1] + .3, z, body); }
      add(box(.16, .16, 1.46), std('#c9d2e3', { r: .3, m: .8 }), d.b[1][0] - .04, d.b[1][1] + .03, 0, body); add(box(.16, .16, 1.46), std('#c9d2e3', { r: .3, m: .8 }), d.b[0][0] + .04, d.b[0][1] + .03, 0, body);
      for (const x of [-d.ax, d.ax]) for (const z of [-.74, .74]) wheel(d.r, spec.w, g, x, z);
      for (const x of [-d.ax, d.ax]) for (const z of [-.7, .7]) add(new T.TorusGeometry(d.r + .08, .07, 8, 18, Math.PI), std('#2b3147', { r: .7 }), x, d.r, z * .98, body);
      if (spec.fl || (spec.st && spec.st.length)) { const m = new T.MeshBasicMaterial({ map: decal(spec), transparent: true, depthWrite: false }); add(new T.PlaneGeometry(1.7, .5), m, -.1, d.b[0][1] + .34, .685, body, false); }
      if (d.spoiler) { add(box(.34, .08, 1.5), pm, d.b[0][0] + .12, 1.3, 0, body); for (const z of [-.45, .45]) add(box(.08, .38, .08), std(INK), d.b[0][0] + .14, 1.1, z, body); }
      if (d.spikes) for (let k = 0; k < 4; k++) add(new T.ConeGeometry(.11, .28, 8), std('#ffffff', { r: .4 }), -.95 + k * .26, 1.15 - k * .01, 0, body);
      if (d.number) add(new T.CircleGeometry(.24, 20), std('#ffffff'), .95, .66, .69, body, false);
      if (d.dome) add(new T.SphereGeometry(.34, 18, 12, 0, 6.3, 0, Math.PI / 2), flat ? std('#bfe6ff') : new T.MeshPhysicalMaterial({ color: '#d9f2ff', roughness: .05, metalness: .5 }), -.15, top - .12, 0, body);
      if (d.tracks) for (const z of [-.76, .76]) add(extrude([[-1.4, .05], [1.4, .05], [1.4, .75, 1.85, .4], [-1.4, .75], [-1.4, .05, -1.85, .4]], .22, .05), std('#3a3f4d', { r: .9 }), 0, 0, z * .9, body);
      return g;
    }
    function setCar(spec) { if (car) { scene.remove(car); car.traverse(m => { if (m.geometry) m.geometry.dispose(); }); } car = makeCar(spec); car.scale.setScalar(1.18); car.position.set(carX, .06, -.6); scene.add(car); }

    /* ---------- remolques, montones y cosas ---------- */
    let carts = [], piles = [], kind = 'box', carX = 5.6, sc = 1.3;
    const crateGeo = extrude([[-.2, 0], [.2, 0], [.2, .4], [-.2, .4]], .4, .04);
    const ITEM = {
      box: () => { const g = new T.Group(); add(crateGeo, std('#d99a4e', { map: tex.wood }), 0, 0, 0, g); add(box(.42, .06, .06), std('#8a5a2b'), 0, .2, .2, g); add(box(.06, .42, .06), std('#8a5a2b'), 0, .2, .2, g); return g; },
      coin: () => { const g = new T.Group(); add(cyl(.2, .2, .09, 22), std('#ffc93c', { r: .28, m: .85 }), 0, .2, 0, g).rotation.x = Math.PI / 2; add(new T.TorusGeometry(.12, .02, 8, 20), std('#d99a1b', { r: .3, m: .8 }), 0, .2, .05, g); return g; },
      can: () => { const g = new T.Group(); add(extrude([[-.17, 0], [.17, 0], [.17, .42], [.04, .42], [-.17, .28]], .24, .04), std('#e2574c', { r: .35, m: .5 }), 0, 0, 0, g); add(cyl(.04, .04, .1, 8), std(INK), .1, .46, 0, g); return g; }
    };
    /* puesto i de un montón o remolque: 5 por fila, hasta dos filas de fondo y luego hacia arriba: el grupo de 5 se ve */
    const slot = (h, n) => ({ x: h.x + (n % 5 - 2) * .46 * sc, y: h.y + Math.floor(n / 10) * .43 * sc, z: h.z + (Math.floor(n / 5) % 2 ? -.27 : .27) * sc });
    function cartMesh(x, color) {
      const g = grp(x, 0, -.6); g.scale.set(sc, 1, sc > 1 ? 1.15 : 1); add(box(2.5, .16, 1.3), std('#b9855a', { map: tex.wood }), 0, .55, 0, g);
      for (const z of [-.66, .66]) add(box(2.56, .2, .08), paint(color), 0, .66, z, g);
      for (const px of [-1.26, 1.26]) add(box(.08, .36, 1.4), paint(color), px, .72, 0, g);
      for (const px of [-.75, .75]) for (const z of [-.72, .72]) wheel(.3, 0, g, px, z);
      add(box(.5, .08, .08), std(INK), 1.5, .5, 0, g);
      const hit = add(box(2.7, 1.9, 1.7), new T.MeshBasicMaterial({ visible: false }), 0, 1.2, 0, g, false); return { g, hit };
    }
    /* monta la escena de un pedido: nc remolques, np montones */
    function setup(cfg) {
      for (const h of carts.concat(piles)) { for (const m of h.items) scene.remove(m); scene.remove(h.g); h.g.traverse(m => { if (m.geometry && m.geometry !== crateGeo) m.geometry.dispose(); }); }
      for (let i = wheels.length - 1; i >= 0; i--) if (!car || !inside(wheels[i].w, car)) wheels.splice(i, 1);
      kind = cfg.kind; fly.length = 0;
      const nc = cfg.carts.length; sc = nc === 1 ? 1.45 : nc === 2 ? 1.3 : nc === 3 ? 1.12 : nc === 4 ? .92 : .82; const gap = 2.6 * sc + .2, right = carX - 1.7 - 1.45 * sc;
      carts = cfg.carts.map((n, i) => { const x = right - (nc - 1 - i) * gap, m = cartMesh(x, ['#3f86d9', '#46a86b', '#8a5fc4', '#e2813c', '#d9537a'][i % 5]); return { id: 'c' + i, x, y: .63, z: -.6, g: m.g, hit: m.hit, items: [] }; });
      const xs = cfg.piles.length === 1 ? [cfg.carts.length === 1 ? -1 : 0] : cfg.piles.length === 2 ? [-3.4, 3.4] : [-5, 0, 5];
      piles = cfg.piles.map((n, i) => { const g = grp(xs[i], 0, 3); g.scale.set(sc, 1, sc > 1 ? 1.15 : 1); add(box(2.6, .14, 1.3), std('#9c7a52', { map: tex.wood }), 0, .09, 0, g); const hit = add(box(2.8, 1, 1.7), new T.MeshBasicMaterial({ visible: false }), 0, .5, 0, g, false); return { id: 'p' + i, x: xs[i], y: .16, z: 3, g, hit, items: [] }; });
      carts.forEach((h, i) => fill(h, cfg.carts[i])); piles.forEach((h, i) => fill(h, cfg.piles[i]));
    }
    const inside = (n, root) => { while (n) { if (n === root) return true; n = n.parent; } return false; };
    function fill(h, n) { for (let i = 0; i < n; i++) { const m = ITEM[kind](); m.scale.setScalar(sc); const s = slot(h, i); m.position.set(s.x, s.y, s.z); scene.add(m); h.items.push(m); } }
    const holder = id => (id[0] === 'c' ? carts : piles)[+id.slice(1)];
    const fly = [];
    /* pasa n cosas de un lugar a otro, volando en arco */
    function move(from, to, n) {
      const a = holder(from), b = holder(to); let k = 0;
      for (; k < (n || 1) && a.items.length; k++) { const m = a.items.pop(); b.items.push(m); fly.push({ m, a: m.position.clone(), b: slot(b, b.items.length - 1), t: -k * .08 }); }
      return k;
    }

    /* ---------- polvo y salida ---------- */
    const dust = [], dm = new T.SpriteMaterial({ map: flat ? null : tex.dot, color: '#d9c9a8', transparent: true, opacity: 0, depthWrite: false });
    if (!flat) for (let i = 0; i < 40; i++) { const s = new T.Sprite(dm.clone()); scene.add(s); dust.push({ s, life: 0 }); }
    let di = 0, drive = null, time = 0;
    function puff(x, y, z) { if (!dust.length) return; const d = dust[di++ % dust.length]; d.life = 1; d.s.position.set(x, y, z + (R() - .5) * .6); }
    function go(done) { drive = { t: 0, done }; }

    /* rótulos sobre remolques y montones */
    const tags = {};
    function label(id, text) { let t = tags[id]; if (!t) { t = tags[id] = document.createElement('div'); t.className = 'ruta-tag'; t.style.cssText = 'position:absolute;transform:translate(-50%,-50%);background:#fff;border:3px solid ' + INK + ';border-radius:999px;padding:.1em .7em;font-weight:800;font-size:1.7em;color:' + INK + ';white-space:nowrap'; t3.hud.appendChild(t); }
      t.textContent = text || ''; t.hidden = !text; t.dataset.id = id; }
    function place() { for (const id in tags) { const h = holder(id); if (!h || tags[id].hidden) { tags[id].hidden = true; continue; } const rows = Math.floor(Math.max(0, h.items.length - 1) / 10), p = id[0] === 'c' ? t3.project(h.g.position.x, 2 + rows * .43 * sc, h.z) : t3.project(h.x, .05, h.z + 1.3); tags[id].style.left = p[0] * 100 + '%'; tags[id].style.top = p[1] * 100 + '%'; } }

    down = p => { for (const h of piles) { const t = .6 + Math.ceil(h.items.length / 10) * .43 * sc; h.hit.scale.y = t; h.hit.position.y = t / 2; h.hit.updateMatrixWorld(); } const all = carts.concat(piles), hit = t3.pick(p, all.map(h => h.hit)); if (hit) { o.tap(all.find(h => h.hit === hit.object).id); } };

    t3.loop((now, dt) => {
      time += dt; skyMat.uniforms.time.value = time;
      for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += dt / .42; if (f.t < 0) continue; const u = Math.min(1, f.t), e = u * u * (3 - 2 * u); f.m.position.set(f.a.x + (f.b.x - f.a.x) * e, f.a.y + (f.b.y - f.a.y) * e + Math.sin(u * Math.PI) * 1.7, f.a.z + (f.b.z - f.a.z) * e); f.m.rotation.y = u < 1 ? u * 6.283 : 0; if (u >= 1) { fly.splice(i, 1); puff(f.b.x, f.b.y + .1, f.b.z); } }
      if (car) { car.position.y = .06 + Math.sin(time * 22) * (drive ? .025 : .004); }
      if (drive) {
        drive.t += dt; const t = drive.t, out = t < 1.6, k = out ? t / 1.6 : (t - 1.6) / 1.1;
        const off = out ? k * k * 22 : -(1 - k) * (1 - k) * 22, dx = off - (drive.off || 0); drive.off = off;
        const train = [car].concat(carts.map(h => h.g)), jump = Math.abs(dx) > 8;
        for (const g of train) g.position.x += dx; for (const h of carts) for (const m of h.items) m.position.x += dx;
        for (const w of wheels) w.w.rotation.z -= jump ? 0 : dx / w.r;
        if (out && R() < .6) puff(car.position.x - 1.5, .25, -.2);
        if (t >= 2.7) { const back = -(drive.off || 0); for (const g of train) g.position.x += back; for (const h of carts) for (const m of h.items) m.position.x += back; const done = drive.done; drive = null; if (done) done(); }
      }
      for (const d of dust) { if (d.life <= 0) { d.s.material.opacity = 0; continue; } d.life -= dt * 1.4; d.s.position.y += dt * .7; const s = .3 + (1 - d.life) * .9; d.s.scale.set(s, s, 1); d.s.material.opacity = Math.max(0, d.life) * .55; }
      if (flag) { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 4.5 - time * 6) * .12 * x); } p.needsUpdate = true; flag.geometry.computeVertexNormals(); }
      if (water && t3.quality > 1) { const p = water.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * .5 + time * 1.1) * .12 + Math.sin(z * .9 - time * 1.6) * .1 + Math.sin((x + z) * 1.7 + time * 2.3) * .04); } p.needsUpdate = true; water.geometry.computeVertexNormals(); }
      place();
    });

    return {
      world: build, car: setCar, setup, move, go, label, stats: () => t3.stats(), project: (x, y, z) => t3.project(x, y, z),
      /* dónde tocar un montón o remolque (fracción del lienzo); lo usan las pruebas */
      at(id) { const h = holder(id); return h ? t3.project(id[0] === 'c' ? h.g.position.x : h.x, id[0] === 'c' ? .75 : .2, h.z + (id[0] === 'c' ? .66 : .55)) : null; },
      busy: () => !!drive || fly.length > 0, canvas: t3.canvas, hud: t3.hud,
      destroy() { if (envRT) envRT.dispose(); t3.destroy(); }
    };
  };
})();
