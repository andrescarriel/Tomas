/* Mundo Explorador — base común 3D (WE.tres): escena con Three.js (vendor/three.min.js), texturas hechas por código,
   calidad que baja sola si va lento, proyección/toques y limpieza de memoria. Solo la cargan los juegos 3D. */
(() => {
  const WE = window.WE;
  let glOk = null;
  const supported = () => { if (glOk === null) { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); glOk = !!g; if (g) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } } catch (e) { glOk = false; } } return glOk && !window.WE_NO3D; };

  /* ruido repetible: las texturas salen iguales cada vez */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function canvas(w, h, draw, s) { seed = s || 7; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), rnd, w, h); return c; }
  /* dibuja f en (x,y) y en sus copias del otro lado, para que la textura se repita sin costuras */
  function wrap(w, h, x, y, f) { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) f(x + dx, y + dy); }
  const blot = (c, w, h, n, r0, r1, col, a) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = r0 + rnd() * (r1 - r0), k = col(rnd()); wrap(w, h, x, y, (px, py) => { if (px < -r || px > w + r || py < -r || py > h + r) return; const g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, k.replace('A', a)); g.addColorStop(1, k.replace('A', 0)); c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2); }); } };
  const gray = lo => v => { const n = Math.round(lo + v * (255 - lo)); return 'rgba(' + n + ',' + n + ',' + n + ',A)'; };
  const PAINT = {
    /* grano de tierra: piedritas y manchas, en gris claro (el color lo pone el material) */
    grain: c => canvas(256, 256, (x, R, w, h) => { x.fillStyle = '#e2e2e2'; x.fillRect(0, 0, w, h); blot(x, w, h, 260, 6, 26, gray(120), .5); for (let i = 0; i < 2600; i++) { const v = 130 + R() * 125 | 0; x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } for (let i = 0; i < 120; i++) { const px = R() * w, py = R() * h, r = 1.5 + R() * 3; x.fillStyle = 'rgba(70,70,70,.55)'; x.beginPath(); x.ellipse(px + 1, py + 1.5, r, r * .8, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(250,250,250,.9)'; x.beginPath(); x.ellipse(px, py, r, r * .75, 0, 0, 7); x.fill(); } }, c || 3),
    bark: () => canvas(128, 256, (x, R, w, h) => { x.fillStyle = '#b9b9b9'; x.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const px = R() * w, py = R() * h, len = 20 + R() * 70, v = R() < .55 ? 60 + R() * 60 : 200 + R() * 55; x.strokeStyle = 'rgba(' + (v | 0) + ',' + (v | 0) + ',' + (v | 0) + ',.75)'; x.lineWidth = 1 + R() * 3.5; wrap(w, h, px, py, (a, b) => { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + R() * 8 - 4, b + len / 2, a + R() * 6 - 3, b + len); x.stroke(); }); } }, 11),
    rock: () => canvas(256, 256, (x, R, w, h) => { x.fillStyle = '#cfcfcf'; x.fillRect(0, 0, w, h); blot(x, w, h, 200, 8, 46, gray(70), .55); blot(x, w, h, 500, 1.5, 6, gray(60), .8); x.strokeStyle = 'rgba(60,60,60,.45)'; for (let i = 0; i < 26; i++) { let px = R() * w, py = R() * h; x.lineWidth = .7 + R() * 1.6; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += R() * 30 - 15; py += R() * 30 - 8; x.lineTo(px, py); } x.stroke(); } }, 19),
    cracks: () => canvas(512, 512, (x, R, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(70,42,20,.85)'; x.lineJoin = x.lineCap = 'round'; const n = 9, pts = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pts.push([i * w / n + (R() - .5) * 34, j * h / n + (R() - .5) * 34]); const P = (i, j) => pts[j * (n + 1) + i]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const [a, b] of [[P(i, j), P(i + 1, j)], [P(i, j), P(i, j + 1)]]) { x.lineWidth = 1.2 + R() * 3.4; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo((a[0] + b[0]) / 2 + (R() - .5) * 16, (a[1] + b[1]) / 2 + (R() - .5) * 16); x.lineTo(b[0], b[1]); x.stroke(); } }, 23),
    /* vetas de madera: líneas largas y algunos nudos, en claro (el color lo pone el material) */
    wood: s => canvas(256, 256, (x, R, w, h) => { x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const y = R() * h, v = R() < .7 ? 150 + R() * 60 : 236 + R() * 19, a = R() * 6.28, amp = 1 + R() * 5; x.strokeStyle = 'rgba(' + (v | 0) + ',' + (v | 0) + ',' + (v | 0) + ',.65)'; x.lineWidth = .8 + R() * 3; for (const dy of [-h, 0, h]) { x.beginPath(); for (let px = 0; px <= w; px += 16) x.lineTo(px, y + dy + Math.sin(px / w * 6.283 + a) * amp); x.stroke(); } } for (let i = 0; i < 4; i++) { const px = R() * w, py = R() * h; for (let k = 4; k > 0; k--) { x.strokeStyle = 'rgba(110,110,110,.5)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(px, py, k * 4.5, k * 2, 0, 0, 7); x.stroke(); } } }, s || 13),
    /* racimo de hojas con fondo transparente: varias tarjetas hacen una copa con silueta de hojas */
    leaves: () => canvas(256, 256, (x, R) => { for (let i = 0; i < 130; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 104, px = 128 + Math.cos(a) * d, py = 128 + Math.sin(a) * d, rot = R() * 6.28, len = 16 + R() * 12, l = 62 + R() * 34; x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = 'hsl(100,8%,' + l + '%)'; x.beginPath(); x.moveTo(-len, 0); x.quadraticCurveTo(0, -len * .62, len, 0); x.quadraticCurveTo(0, len * .62, -len, 0); x.fill(); x.strokeStyle = 'rgba(40,60,30,.4)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-len, 0); x.lineTo(len * .8, 0); x.stroke(); x.restore(); } }, 31),
    /* ondas: mapa de normales que se desliza sobre el agua */
    ripple: () => canvas(128, 128, (x, R, w, h) => { const d = x.createImageData(w, h), H = (i, j) => { const u = i / w * 6.2832, v = j / h * 6.2832; return Math.sin(u * 3 + Math.sin(v * 2)) + Math.sin(v * 4 + u) * .7 + Math.sin((u + v) * 7) * .35; }; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = H(i + 1, j) - H(i - 1, j), dy = H(i, j + 1) - H(i, j - 1), l = Math.hypot(dx, dy, 1), k = (j * w + i) * 4; d.data[k] = (-dx / l * .5 + .5) * 255; d.data[k + 1] = (dy / l * .5 + .5) * 255; d.data[k + 2] = (1 / l * .5 + .5) * 255; d.data[k + 3] = 255; } x.putImageData(d, 0, 0); }),
    cloud: () => canvas(256, 128, (x, R) => { for (let i = 0; i < 40; i++) { const px = 40 + R() * 176, py = 50 + R() * 40, r = 16 + R() * 30, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); } }, 41),
    dot: () => canvas(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }),
    grass: s => canvas(512, 512, (x, R, w, h) => { x.fillStyle = '#d4d4d4'; x.fillRect(0, 0, w, h); blot(x, w, h, 160, 18, 70, gray(130), .4); x.lineCap = 'round'; for (let i = 0; i < 7000; i++) { const px = R() * w, py = R() * h, v = 140 + R() * 115 | 0; x.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.lineWidth = 1 + R() * 1.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + R() * 6 - 3, py - 4 - R() * 9); x.stroke(); } }, s || 5)
  };

  function create(host, o) {
    const T = window.THREE, W = 1000, H = 600;
    const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }), c = renderer.domElement;
    c.setAttribute('aria-label', o.label || 'Escena del juego'); c.setAttribute('role', 'img'); c.style.touchAction = 'none';
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure || 1;
    const box = document.createElement('div'); box.style.cssText = o.ratio ? 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);line-height:0' : 'position:relative;line-height:0;margin:auto'; /* ratio: proporción fija de 1000×600, centrada */ box.appendChild(c); host.appendChild(box);
    const hud = document.createElement('div'); hud.style.cssText = 'position:absolute;inset:0;pointer-events:none;line-height:1.2'; box.appendChild(hud);
    const baseFov = o.fov || 40, scene = new T.Scene(), camera = new T.PerspectiveCamera(baseFov, W / H, .1, o.far || 200);
    /* calidad: 3 = todo; baja de a un paso si la media va por debajo de ~38 cuadros por segundo */
    const DPR = [1, 1, 1.5, 2]; let q = 3, frames = 0, acc = 0, fps = 0, dead = false, raf = 0, last = 0, cw = 1000, ch = 600; const onQ = [];
    function size() { camera.aspect = cw / ch; camera.fov = baseFov; if (camera.aspect < W / H) camera.fov = 2 * Math.atan(Math.tan(baseFov * Math.PI / 360) * (W / H) / camera.aspect) * 180 / Math.PI; camera.updateProjectionMatrix(); if (o.frame) o.frame(camera); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR[q]) * (q === 0 ? .75 : 1)); renderer.setSize(cw, ch, false); c.style.width = box.style.width = cw + 'px'; c.style.height = box.style.height = ch + 'px'; }
    /* la escena llena todo su espacio; en vertical se abre el ángulo para ver el mismo ancho */
    function fit() { const r = host.getBoundingClientRect(); cw = Math.max(50, Math.floor(r.width - 2)); ch = Math.max(30, Math.floor(Math.min(r.height - 2, r.width * 1.1))); if (o.ratio) { const k = Math.min(r.width / W, r.height / H) || .1; cw = Math.max(50, Math.floor(W * k)); ch = Math.max(30, Math.floor(H * k)); } size(); hud.style.fontSize = Math.max(11, cw / 1000 * 16) + 'px'; }
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null; if (ro) ro.observe(host); else window.addEventListener('resize', fit); fit();
    function quality(n) { q = Math.max(0, Math.min(3, n)); if (q < 2) { renderer.shadowMap.enabled = false; scene.traverse(m => { if (m.material) for (const mm of [].concat(m.material)) mm.needsUpdate = true; }); } size(); for (const f of onQ) f(q); }
    const ray = new T.Raycaster(), v = new T.Vector3();
    const ndc = e => { const r = c.getBoundingClientRect(); return new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
    let held = false;
    c.addEventListener('pointerdown', e => { e.preventDefault(); held = true; try { c.setPointerCapture(e.pointerId); } catch (x) {} const p = ndc(e); if (o.down) o.down(p); });
    c.addEventListener('pointermove', e => { if (held && o.move) o.move(ndc(e)); });
    const end = e => { if (held && o.up) o.up(ndc(e)); held = false; }; c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    const textures = [];
    const api = {
      T, renderer, scene, camera, canvas: c, hud,
      get quality() { return q; }, setQuality: quality, onQuality(f) { onQ.push(f); f(q); },
      tex(name, rx, ry, data, arg) { const t = new T.CanvasTexture(PAINT[name](arg)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx || 1, ry || rx || 1); t.anisotropy = 4; if (!data) t.colorSpace = T.SRGBColorSpace; textures.push(t); return t; },
      own(t) { textures.push(t); return t; },
      /* primer objeto de la lista tocado en el punto p (coordenadas -1..1) */
      pick(p, objs) { ray.setFromCamera(p, camera); return ray.intersectObjects(objs, true)[0] || null; },
      /* punto 3D → posición en la escena como fracción [0..1] de ancho y alto */
      project(x, y, z) { camera.updateMatrixWorld(); v.set(x, y, z).project(camera); return [+((v.x + 1) / 2).toFixed(4), +((1 - v.y) / 2).toFixed(4)]; },
      loop(f) { const frame = ms => { if (dead) return; raf = requestAnimationFrame(frame); const raw = (ms - last) / 1000 || 0, dt = Math.min(.05, raw); last = ms;
          f(ms / 1000, dt); renderer.render(scene, camera);
          if (raw > 0 && raw < .5) { acc += raw; frames++; } if (acc > 2.5) { fps = Math.round(frames / acc); frames = 0; acc = 0; if (fps < 38 && q > 0 && !window.WE_KEEPQ) quality(q - 1); } }; raf = requestAnimationFrame(frame); },
      stats() { const i = renderer.info; return { fps, q, calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures }; },
      destroy() { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', fit);
        scene.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) for (const mm of [].concat(m.material)) mm.dispose(); if (m.dispose && m !== scene) m.dispose(); });
        textures.forEach(t => t.dispose()); renderer.dispose(); renderer.forceContextLoss(); box.remove(); }
    };
    return api;
  }
  WE.tres = { supported, create, canvas };
})();
