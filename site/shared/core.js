/* Mundo Explorador — núcleo compartido: portal, navegación, audio, narración, escena canvas, tarjetas.
   API para juegos: ver docs/architecture.md. Un juego = WE.register(id, { mount(api) { ...; return { destroy() } } }) */
(function () {
  'use strict';
  const WE = window.WE = { games: {}, register(id, def) { WE.games[id] = def; } };
  const $ = id => document.getElementById(id);

  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const k in (props || {})) {
      if (k === 'on') for (const ev in props.on) n.addEventListener(ev, props.on[ev]);
      else if (k === 'cls') n.className = props.cls;
      else if (k in n) n[k] = props[k];
      else n.setAttribute(k, props[k]);
    }
    for (const c of kids) if (c != null) n.append(c);
    return n;
  }
  WE.el = el;

  /* ---------- almacenamiento mínimo y opcional ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('we.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('we.' + k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: seguimos */ } }
  };

  /* ---------- sonido (Web Audio, se activa tras el primer toque) ---------- */
  let ac = null, muted = store.get('muted', false);
  /* Safari de iPad solo desbloquea el audio en gestos "completos" (touchend/click), no al empezar el toque.
     Además, con el iPad en silencio calla Web Audio salvo que haya un <audio> sonando o la sesión sea "playback". */
  let hush = null;
  function silentLoop() {
    if (hush) return hush;
    try {
      const n = 4410, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 8820, true); v.setUint32(28, 17640, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      hush = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))); hush.loop = true; hush.setAttribute('playsinline', '');
    } catch (e) { hush = null; }
    return hush;
  }
  function unlock() {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) { try { ac = new C(); } catch (e) { ac = null; } } }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (ac && ac.state !== 'running') {
      ac.resume().catch(() => {});
      try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch (e) {}
    }
    const h = !muted && silentLoop(); if (h && h.paused) h.play().catch(() => {});
  }
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown', 'pointerdown']) document.addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (hush) hush.pause(); stopSpeech(); } });
  function tone(f, d, type, when, vol, slide) {
    if (muted || !ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (when || 0);
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + d);   // entrada suave: sin chasquido
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(d, vol) {
    if (muted || !ac) return;
    const n = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, n, ac.sampleRate), a = buf.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = vol || 0.2;
    s.buffer = buf; s.connect(g); g.connect(ac.destination); s.start();
  }
  /* ruido filtrado que barre de f0 a f1: sirve para soplidos, turbos y golpes */
  function swish(d, f0, f1, vol, when, q) {
    if (muted || !ac) return;
    const n = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, n, ac.sampleRate), a = buf.getChannelData(0), t = ac.currentTime + (when || 0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; f.type = 'bandpass'; f.Q.value = q || 1.2;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + d * .25); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t);
  }
  const SFX = {
    tap: () => tone(480, 0.06, 'triangle', 0, 0.1),
    pop: () => tone(700, 0.1, 'sine', 0, 0.15, 300),
    good: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', i * 0.09)); tone(1568, 0.3, 'sine', 0.36, 0.05); },
    star: () => { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.2, 'triangle', i * 0.09)); tone(2637, 0.25, 'sine', 0.36, 0.04); },
    oops: () => { tone(392, 0.16, 'sine', 0, 0.12, -60); tone(294, 0.26, 'sine', 0.15, 0.12, -70); },
    go: () => { tone(220, 0.35, 'sawtooth', 0, 0.05, 260); swish(0.35, 400, 2400, 0.08); },
    whoosh: () => { swish(0.55, 300, 3200, 0.22, 0, 2); tone(330, 0.5, 'sawtooth', 0, 0.04, 500); },             // turbo
    crash: () => { swish(0.4, 1800, 200, 0.3, 0, .7); tone(110, 0.35, 'sine', 0, 0.3, -60); tone(70, 0.3, 'triangle', 0.05, 0.2); },   // perder: golpe grave
    coin: () => { tone(988, 0.08, 'triangle', 0, 0.12); tone(1319, 0.22, 'triangle', 0.07, 0.12); },
    boing: () => { tone(170, 0.16, 'sine', 0, 0.2, 380); tone(520, 0.22, 'sine', 0.14, 0.14, -260); },              // resorte
    snip: () => { swish(0.05, 5000, 7000, 0.2, 0, 3); swish(0.06, 4200, 6500, 0.22, 0.09, 3); },                  // tijera
    splash: () => { noise(0.5, 0.2); swish(0.45, 900, 300, 0.12); },
    drop: () => tone(900, 0.08, 'sine', 0, 0.08, -500),
    honk: () => { tone(392, 0.15, 'square', 0, 0.07); tone(392, 0.25, 'square', 0.2, 0.07); }
  };
  const sfxAt = {};   // el mismo efecto no se apila: mínimo 60 ms entre dos iguales
  WE.sfx = name => { const now = performance.now(); if (SFX[name] && !(now - sfxAt[name] < 60)) { sfxAt[name] = now; SFX[name](); } };

  /* ---------- narración: voz grabada (site/audio, generada con scripts/gen-voice.mjs) y, si falta, voz del sistema en español ---------- */
  let voice = null, vkeys = [], vseq = 0, vsrc = null; const vbuf = {};
  const norm = t => t.replace(/\s+/g, ' ').trim();
  fetch('audio/manifest.json').then(r => r.json()).then(m => { voice = m; vkeys = Object.keys(m).sort((x, y) => y.length - x.length); }).catch(() => {});
  function segment(text) { // divide un texto en frases grabadas (la más larga primero); null si alguna parte no está grabada
    let rest = norm(text); const out = [];
    while (rest) { const k = vkeys.find(k => rest.startsWith(k)); if (!k) return null; out.push(voice[k]); rest = rest.slice(k.length).trim(); }
    return out;
  }
  const vpack = {};
  function loadBuf(e) { // e = [paquete, inicio, longitud]: recorta la frase del paquete del juego y la decodifica (con caché)
    const id = e.join(':');
    return vbuf[id] || (vbuf[id] = (vpack[e[0]] || (vpack[e[0]] = fetch('audio/' + e[0] + '.mp3').then(r => { if (!r.ok) throw new Error('audio'); return r.arrayBuffer(); })))
      .then(a => new Promise((ok, no) => ac.decodeAudioData(a.slice(e[1], e[1] + e[2]), ok, no))).catch(err => { delete vbuf[id]; delete vpack[e[0]]; throw err; }));
  }
  function stopSpeech() {
    vseq++; if (vsrc) { vsrc.onended = null; try { vsrc.stop(); } catch (e) {} vsrc = null; }
    if (window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} }
  }
  function systemVoice(text) {
    const S = window.speechSynthesis;
    if (!S || !window.SpeechSynthesisUtterance) return;
    try {
      const vs = S.getVoices().filter(v => /^es/i.test(v.lang));
      if (!vs.length) return; // sin voz española: el texto y los pictogramas bastan
      const v = vs.find(v => /es[-_](MX|US|419)/i.test(v.lang)) || vs[0];
      const u = new SpeechSynthesisUtterance(text.replace(/[¡!]/g, ''));
      u.voice = v; u.lang = v.lang; u.rate = 0.95; S.speak(u);
    } catch (e) { /* narración no disponible */ }
  }
  function speak(parts) { // parts: texto o lista de textos que se dicen seguidos
    stopSpeech();
    if (muted) return;
    parts = [].concat(parts); const text = parts.join('. ');
    let hs = voice && ac ? [] : null;
    if (hs) for (const p of parts) { const seg = segment(p); if (!seg) { hs = null; break; } hs.push(...seg); }
    if (!hs) return systemVoice(text);
    const my = vseq;
    Promise.all([ac.state === 'running' ? 0 : ac.resume().catch(() => {}), ...hs.map(loadBuf)]).then(([, ...bufs]) => {
      let i = 0;
      const next = () => { if (my !== vseq || muted || i >= bufs.length) return; const src = ac.createBufferSource(); src.buffer = bufs[i++]; src.connect(ac.destination); src.onended = next; vsrc = src; src.start(); };
      next();
    }).catch(() => { if (my === vseq) systemVoice(text); });
  }
  WE.voiceReady = () => !!voice; // para pruebas
  if (window.speechSynthesis) { try { speechSynthesis.getVoices(); } catch (e) {} }

  /* ---------- dibujo reutilizable ---------- */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  WE.art = {
    rr,
    /* carro visto desde arriba, mirando a la derecha. c = { col, w (0 lisas · 1 tacos · 2 clavos), m (peso), shape, st (calcomanías) } */
    car(ctx, x, y, c, k, rot, dark) { const lw = k > 2 ? 2.4 : 4;
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(rot || 0); ctx.lineJoin = 'round'; ctx.strokeStyle = '#16264a'; ctx.lineWidth = lw;
      const long = c.m >= 2 ? 16 : 0, big = c.shape === 5 || c.w === 1 ? 4 : 0, wh = c.w === 0 ? 9 : 13 + big, ww = 24 + big;
      for (const [wx, wy] of [[-26 - long, -27], [-26 - long, 27], [24, -27], [24, 27]]) {
        ctx.fillStyle = dark ? '#8d99ae' : '#22283a'; rr(ctx, wx - ww / 2, wy - wh / 2, ww, wh, 4); ctx.fill(); ctx.stroke();
        if (!dark && c.w === 1) { ctx.strokeStyle = '#c9d1e0'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(wx + i * 7, wy - wh / 2 + 2); ctx.lineTo(wx + i * 7, wy + wh / 2 - 2); } ctx.stroke(); ctx.strokeStyle = '#16264a'; ctx.lineWidth = lw; }
        if (!dark && c.w === 2) { ctx.fillStyle = '#fff'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(wx + i * 7, wy + (wy < 0 ? -wh / 2 : wh / 2), 3, 0, 7); ctx.fill(); } }
      }
      ctx.fillStyle = dark ? '#aab4c5' : c.col; rr(ctx, -44 - long, -22, 88 + long, 44, [0, 4, 6, 8].includes(c.shape) ? 18 : 9); ctx.fill(); ctx.stroke();
      if (!dark && c.fl) { ctx.fillStyle = '#ff7f50'; ctx.beginPath(); [[-42 - long, -19], [-6, -13], [-28, -7], [0, 0], [-28, 7], [-6, 13], [-42 - long, 19]].forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffd60a'; ctx.beginPath(); [[-42 - long, -9], [-22, -5], [-34, 0], [-22, 5], [-42 - long, 9]].forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); }
      if (!dark) {
        ctx.fillStyle = '#d9f2ff'; rr(ctx, 4, -16, 18, 32, 5); ctx.fill(); ctx.stroke();
        if ([0, 4, 6].includes(c.shape)) { ctx.fillStyle = '#16264a'; rr(ctx, -50, -24, 9, 48, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-36, -4, 34, 8); }
        if (c.shape === 1 || c.shape === 7) { ctx.strokeRect(-34, -14, 30, 28); ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-4, 0); ctx.stroke(); }
        if ([2, 5, 8].includes(c.shape)) { ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j += 2) { ctx.beginPath(); ctx.moveTo(-36 + i * 13, j * 22); ctx.lineTo(-30 + i * 13, j * 32); ctx.lineTo(-24 + i * 13, j * 22); ctx.fill(); ctx.stroke(); } }
        if (c.m >= 2) { ctx.fillStyle = '#c98f4a'; rr(ctx, -54, -16, 48, 32, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-30, -16); ctx.lineTo(-30, 16); ctx.stroke(); }
        ctx.fillStyle = '#fff7c2'; ctx.beginPath(); ctx.arc(40, -13, 4, 0, 7); ctx.arc(40, 13, 4, 0, 7); ctx.fill();
        if (c.shape === 6) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-18, 0, 10, 0, 7); ctx.fill(); ctx.stroke(); }
        if (c.shape === 8) { ctx.fillStyle = '#16264a'; rr(ctx, -40, -10, 30, 20, 8); ctx.fill(); }
        if (c.st) { ctx.font = '17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (const s of c.st) ctx.fillText(s[0], s[1], s[2]); ctx.textBaseline = 'alphabetic'; }   // calcomanías del garaje
      } else { ctx.font = '800 34px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#6b7390'; ctx.fillText('?', -4, 12); }
      ctx.restore();
    },
    /* camión de lado mirando a la derecha; (x,y) = punto del suelo entre las ruedas */
    truck(ctx, x, y, s, color, rot, ang, c) {   // c (opcional): carro del garaje → llamas y calcomanías sobre el camión
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0); ctx.scale(s, s);
      ctx.lineWidth = 4; ctx.strokeStyle = '#16264a'; ctx.lineJoin = 'round';
      ctx.fillStyle = color; rr(ctx, -50, -56, 64, 32, 6); ctx.fill(); ctx.stroke();
      rr(ctx, 12, -70, 38, 46, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d8f3ff'; rr(ctx, 24, -62, 19, 17, 4); ctx.fill(); ctx.stroke();
      if (c && c.fl) { ctx.fillStyle = '#ff7f50'; ctx.beginPath(); [[-48, -52], [-22, -48], [-36, -44], [-14, -40], [-36, -36], [-22, -32], [-48, -28]].forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); }
      if (c && c.st && c.st.length) { ctx.font = '17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#16264a'; c.st.slice(0, 4).forEach((k, i) => i < 3 ? ctx.fillText(k[0], -38 + i * 20 + (c.fl ? 8 : 0), -40) : ctx.fillText(k[0], 31, -34)); ctx.textBaseline = 'alphabetic'; }
      ctx.fillStyle = '#16264a'; rr(ctx, -54, -28, 108, 9, 4); ctx.fill();
      for (const wx of [-28, 28]) {
        ctx.save(); ctx.translate(wx, -16); ctx.rotate(rot || 0);
        ctx.fillStyle = '#22252e'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill();
        ctx.fillStyle = '#c9d2e3'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
        ctx.strokeStyle = '#22252e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    },
    cloud(ctx, x, y, s, fill) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = fill; ctx.strokeStyle = '#16264a'; ctx.lineWidth = 4 / s;
      ctx.beginPath(); ctx.arc(-45, 8, 28, 0, 7); ctx.arc(-12, -14, 36, 0, 7); ctx.arc(30, -4, 30, 0, 7); ctx.arc(58, 12, 22, 0, 7);
      ctx.rect(-45, 8, 103, 28); ctx.fill();
      ctx.restore();
    },
    hills(ctx, W, y, color) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y - 40 - 30 * Math.sin(x / 130) - 18 * Math.sin(x / 47 + 2));
      ctx.lineTo(W, y); ctx.closePath(); ctx.fill();
    },
    text(ctx, t, x, y, size, color, align) {
      ctx.font = '800 ' + size + 'px "Baloo 2","Arial Rounded MT Bold",sans-serif'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = color || '#16264a'; ctx.fillText(t, x, y);
    }
  };

  /* ---------- luz y materiales en canvas 2D. La luz viene de arriba a la izquierda. art.q: 2 completo · 1 sin grano ni brillos · 0 plano ---------- */
  const A = WE.art; A.q = 2;
  /* aclara (k > 0) u oscurece (k < 0) un color #rrggbb o rgb(r,g,b) */
  A.tone = (col, k) => { const c = col[0] === '#' ? null : col.match(/\d+/g), n = c ? c[0] << 16 | c[1] << 8 | c[2] : parseInt(col.slice(1), 16), t = k > 0 ? 255 : 0, m = Math.abs(k), f = v => Math.round(v + (t - v) * m); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; };
  /* relleno con volumen para algo redondo de radio r centrado en (x, y) */
  A.vol = (ctx, x, y, r, col) => { if (!A.q) return col; const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r * 1.1); g.addColorStop(0, A.tone(col, .45)); g.addColorStop(.55, col); g.addColorStop(1, A.tone(col, -.35)); return g; };
  A.lin = (ctx, x0, y0, x1, y1, c0, c1) => { if (!A.q) return c0; const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };
  /* elipse con volumen (u óvalo), con contorno opcional */
  A.blob = (ctx, x, y, rx, ry, col, edge, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(1, ry / rx); ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fillStyle = A.vol(ctx, 0, 0, rx, col); ctx.fill(); ctx.restore(); if (edge !== 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, 7); ctx.stroke(); } };
  /* sombra suave en el suelo */
  A.shadow = (ctx, x, y, rx, a) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, .28); if (A.q) { const g = ctx.createRadialGradient(0, 0, rx * .2, 0, 0, rx); g.addColorStop(0, 'rgba(20,26,40,' + (a || .35) + ')'); g.addColorStop(1, 'rgba(20,26,40,0)'); ctx.fillStyle = g; } else ctx.fillStyle = 'rgba(20,26,40,.18)'; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore(); };
  /* grano de material: se pinta encima del trazo actual (tierra, madera, arena) */
  let grainCanvas = null;
  A.grain = (ctx, alpha) => {
    if (A.q < 2) return;
    if (!grainCanvas) { grainCanvas = document.createElement('canvas'); grainCanvas.width = grainCanvas.height = 128; const g = grainCanvas.getContext('2d'); let r = 11; const R = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 700; i++) { g.fillStyle = R() < .5 ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(R() * 128, R() * 128, .5 + R() * 1.6, 0, 7); g.fill(); } }
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = ctx.createPattern(grainCanvas, 'repeat'); ctx.fill(); ctx.restore();
  };
  /* mide la fluidez y baja la calidad si va lento (nunca la sube durante la partida) */
  A.meter = () => { let n = -40, sum = 0; A.q = 2; return dt => { if (window.WE_KEEPQ || !dt) return A.q; if (++n <= 0) return A.q; sum += dt; if (n >= 60) { if (sum / n > 1 / 45 && A.q) A.q--; n = 0; sum = 0; } return A.q; }; };

  /* carga scripts propios una sola vez (p. ej. la biblioteca 3D, solo al abrir un juego que la usa) */
  const loading = {};
  WE.need = (...srcs) => srcs.reduce((p, src) => p.then(() => loading[src] || (loading[src] = new Promise((ok, fail) => { const s = el('script', { src }); s.onload = ok; s.onerror = () => { delete loading[src]; s.remove(); fail(new Error(src)); }; document.head.append(s); }))), Promise.resolve());

  /* ---------- escena canvas: mundo lógico W×H escalado a la pantalla, Pointer Events ---------- */
  WE.scene = function (host, o) {
    const W = o.w || 1000, H = o.h || 600, c = el('canvas', { 'aria-label': o.label || 'Escena del juego', role: 'img' });
    host.appendChild(c);
    const ctx = c.getContext('2d'); let scale = 1, raf = 0, last = 0, dead = false;
    function fit() {
      const r = host.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H) || 0.1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), cw = Math.max(50, Math.floor(W * s)), ch = Math.max(30, Math.floor(H * s));
      c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); scale = c.width / W;
    }
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(host); else window.addEventListener('resize', fit);
    fit();
    const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    let held = false;
    c.addEventListener('pointerdown', e => { held = true; try { c.setPointerCapture(e.pointerId); } catch (x) {} if (o.down) o.down(...pt(e)); e.preventDefault(); });
    c.addEventListener('pointermove', e => { if (held && o.move) o.move(...pt(e)); });
    const end = e => { if (held && o.up) o.up(...pt(e)); held = false; };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    function frame(t) {
      if (dead) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
      ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.clearRect(0, 0, W, H);
      o.draw(ctx, t / 1000, dt);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { canvas: c, destroy() { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', fit); c.remove(); } };
  };

  /* ---------- portal y navegación ---------- */
  const CATS = { todos: 'Todos', ciencia: 'Laboratorio', mundo: 'Explorar el mundo', inventos: 'Inventos', crear: 'Taller creativo', logica: 'Lógica y números', letras: 'Letras y palabras', emociones: 'Emociones', convivir: 'Amigos', pensar: 'Detectives', vida: 'Vida diaria', historias: 'Historias', misiones: 'Misiones', jugar: 'Solo jugar' };
  const LEVELS = [['🧭', 'Explorador'], ['🔧', 'Inventor'], ['🔬', 'Científico']];
  let catalog = [], story = [], cat = 'todos', cur = null, inst = null, level = 0, token = 0, lastSay = '', lastAt = -1e9;
  const levelsOf = g => g.levels || LEVELS, levelKey = g => g.levels ? 'level.' + g.id : 'level';

  const found = id => store.get('disc.' + id, []);

  /* ---------- Chispa (guía recurrente) y explorador propio: dibujos SVG originales ---------- */
  const K = 'stroke="#16264a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  /* Pocket: amigo que solo habla inglés. Lleva las cosas de los cuentos en su bolsillo. Aparece en el portal después del primer cuento. */
  const POCKET = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><circle cx="24" cy="26" r="16" fill="#9b7bea" ${K}/><circle cx="76" cy="26" r="16" fill="#9b7bea" ${K}/><circle cx="24" cy="26" r="7" fill="#ffb3c9"/><circle cx="76" cy="26" r="7" fill="#ffb3c9"/><ellipse cx="50" cy="60" rx="34" ry="36" fill="#9b7bea" ${K}/><circle cx="39" cy="48" r="5" fill="#16264a"/><circle cx="61" cy="48" r="5" fill="#16264a"/><path d="M42 58q8 8 16 0" fill="none" ${K}/><path d="M31 75h38v6a19 13 0 0 1-38 0z" fill="#fff" ${K}/><path d="M50 67l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd60a" stroke="#16264a" stroke-width="3" stroke-linejoin="round"/></svg>`;
  WE.pocketSVG = POCKET;
  const CHISPA = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6q12 14 4 26-16-8-4-26z" fill="#ff7b00" ${K}/><circle cx="48" cy="60" r="32" fill="#ffd23f" ${K}/><circle cx="38" cy="56" r="5" fill="#16264a"/><circle cx="58" cy="56" r="5" fill="#16264a"/><path d="M38 70q10 9 20 0" fill="none" ${K}/><rect x="66" y="66" width="24" height="28" rx="5" fill="#fff" ${K}/><path d="M72 75h12M72 83h12" fill="none" stroke="#16264a" stroke-width="3" stroke-linecap="round"/></svg>`;
  const AVC = ['#ff8c42', '#3aa0e8', '#2fbf71', '#b388eb', '#ff8fb1', '#ffc93c', '#ffd700', '#7fe0c3'], AVN = [AVC.length, 4, 3, 8];   // colores 6-7 y adornos 4-7 se canjean en el taller
  function avatarSVG(a) {
    const col = AVC[a[0]];
    const ears = ['', `<path d="M38 46 28 14l30 16zM82 46l10-32-30 16z" fill="${col}" ${K}/>`, `<path d="M46 38q-8-26-18-22M74 38q8-26 18-22" fill="none" ${K}/><circle cx="27" cy="15" r="6" fill="#ffc93c" ${K}/><circle cx="93" cy="15" r="6" fill="#ffc93c" ${K}/>`, `<ellipse cx="44" cy="22" rx="10" ry="24" fill="${col}" ${K}/><ellipse cx="76" cy="22" rx="10" ry="24" fill="${col}" ${K}/>`][a[1]];
    const eyes = ['<circle cx="48" cy="68" r="6" fill="#16264a"/><circle cx="72" cy="68" r="6" fill="#16264a"/>', `<circle cx="47" cy="68" r="11" fill="#fff" ${K}/><circle cx="73" cy="68" r="11" fill="#fff" ${K}/><circle cx="49" cy="69" r="4.5" fill="#16264a"/><circle cx="75" cy="69" r="4.5" fill="#16264a"/>`, `<path d="M40 70a8 8 0 0 1 16 0M64 70a8 8 0 0 1 16 0" fill="none" ${K}/>`][a[2]];
    const acc = ['', `<path d="M36 42h48l-9-22H45z" fill="#e63946" ${K}/>`, `<rect x="33" y="58" width="25" height="19" rx="6" fill="rgba(255,255,255,.4)" ${K}/><rect x="62" y="58" width="25" height="19" rx="6" fill="rgba(255,255,255,.4)" ${K}/>`, `<path d="M26 100q34 16 68 0l4 14q-38 14-76 0z" fill="#3aa0e8" ${K}/>`,
      `<path d="M38 42l4-26 12 13 6-17 6 17 12-13 4 26z" fill="#ffd60a" ${K}/>`, `<path d="M24 98q36 14 72 0l10 26q-46 12-92 0z" fill="#e63946" ${K}/><circle cx="60" cy="108" r="6" fill="#ffd60a" ${K}/>`,
      `<path d="M20 72a40 40 0 0 1 80 0" fill="none" ${K}/><rect x="10" y="62" width="17" height="28" rx="8" fill="#3d4457" ${K}/><rect x="93" y="62" width="17" height="28" rx="8" fill="#3d4457" ${K}/>`,
      `<path d="M34 44a26 24 0 0 1 52 0z" fill="#3aa0e8" ${K}/><path d="M60 20V8M38 8h44" fill="none" ${K}/>`][a[3]];
    return `<svg viewBox="0 -6 120 136" aria-hidden="true">${ears}<ellipse cx="60" cy="80" rx="42" ry="44" fill="${col}" ${K}/><ellipse cx="60" cy="96" rx="24" ry="20" fill="#fff" opacity=".45"/>${eyes}<path d="M50 90q10 10 20 0" fill="none" ${K}/>${acc}</svg>`;
  }
  const avOk = (i, v) => i === 0 ? v < 6 || WE.shop.has('co' + v) : i === 3 ? v < 4 || WE.shop.has('ac' + v) : true;
  const avatar = () => { const a = store.get('avatar', [0, 0, 0, 0]); return Array.isArray(a) && a.length === 4 && a.every((v, i) => v >= 0 && v < AVN[i]) ? a.map((v, i) => avOk(i, v) ? v : 0) : [0, 0, 0, 0]; };
  /* taller de Chispa: las chispas se ganan solo por entender algo nuevo (descubrimientos, capítulos, juegos completos, misiones reales confirmadas por un adulto).
     No hay azar, ofertas ni nada que caduque; repetir o jugar más tiempo no da chispas. El saldo se calcula: ganadas − precio de lo canjeado. */
  const SHOP = [['ac4', 'yo', 3, 'av', 4], ['ac5', 'yo', 3, 'av', 5], ['ac6', 'yo', 2, 'av', 6], ['ac7', 'yo', 4, 'av', 7], ['co6', 'yo', 2, 'col', '#ffd700'], ['co7', 'yo', 2, 'col', '#7fe0c3'],
    ['st4', 'car', 1, 'emo', '👀'], ['st5', 'car', 1, 'emo', '🌈'], ['st6', 'car', 1, 'emo', '💥'], ['st7', 'car', 2, 'emo', '🚀'], ['st8', 'car', 2, 'emo', '😎'], ['st9', 'car', 2, 'emo', '🦖'], ['st10', 'car', 3, 'emo', '👑'], ['st11', 'car', 3, 'emo', '🍕'],
    ['pa9', 'car', 2, 'col', '#ffd700'], ['pa10', 'car', 2, 'col', '#2ec4b6'], ['pa11', 'car', 2, 'col', '#16264a'], ['fl', 'car', 4, 'emo', '🔥'],
    ['de0', 'base', 2, 'emo', '🪴'], ['de1', 'base', 2, 'emo', '💡'], ['de2', 'base', 2, 'emo', '🖼️'], ['de3', 'base', 3, 'emo', '🛋️'], ['de4', 'base', 3, 'emo', '🔭'], ['de5', 'base', 4, 'emo', '🐠'], ['de6', 'base', 4, 'emo', '🌍'], ['de7', 'base', 5, 'emo', '🚀']];
  const owned = () => { const o = store.get('shop', []); return Array.isArray(o) ? o.filter(id => SHOP.some(i => i[0] === id)) : []; };
  WE.shop = {
    has(id) { return owned().includes(id); },
    earned() { return catalog.reduce((n, g) => n + found(g.id).length + (found(g.id).length >= g.discoveries ? 3 : 0) + (store.get('mdone.' + g.id, false) ? 2 : 0) + (store.get('quiz.' + g.id, -1) >= 3 ? 2 : 0), 0) + 2 * storyAt(); },
    left() { return WE.shop.earned() - owned().reduce((n, id) => n + SHOP.find(i => i[0] === id)[2], 0); }
  };
  /* garaje: un carro nuevo cada cierto número de descubrimientos de TODA la plataforma (nunca al azar ni por volver). Pintura y calcomanías son solo adorno. */
  const CARS = [['Rayo', '#e63946', 0, 1.14, 1, 0], ['Trepador', '#2fbf71', 1, 1, 1.1, 0], ['Erizo', '#3aa0e8', 2, 1, 1, 0], ['Mamut', '#ffb703', 1, .96, 2.2, 4], ['Cometa', '#b388eb', 0, 1.25, .7, 8],
    ['Yeti', '#ff8fb1', 2, 1.06, 1.5, 13], ['Bólido', '#ff7f50', 0, 1.2, 1.3, 19], ['Tanque', '#8d99ae', 1, .92, 2.8, 26], ['Pingüino', '#f4f4f4', 2, 1.12, .8, 34]];
  const PAINT = ['#e63946', '#ff7f50', '#ffb703', '#2fbf71', '#3aa0e8', '#b388eb', '#ff8fb1', '#f4f4f4', '#3d4457', '#ffd700', '#2ec4b6', '#16264a'], STICK = ['⚡', '⭐', '🔥', '❤️', '👀', '🌈', '💥', '🚀', '😎', '🦖', '👑', '🍕'];
  const gar = () => { const g = store.get('garage', {}); return g && typeof g === 'object' && g.p && typeof g.p === 'object' ? g : { sel: 0, p: {} }; };
  WE.garage = {
    count: CARS.length,
    total() { return catalog.reduce((n, g) => n + found(g.id).length, 0); },
    need(i) { return CARS[i][5]; },
    open(i) { return CARS[i][5] <= WE.garage.total(); },
    sel() { const s = gar().sel | 0; return CARS[s] && WE.garage.open(s) ? s : 0; },
    get(i) { const m = CARS[i], p = gar().p[i] || {}; return { name: m[0], col: PAINT.includes(p.col) ? p.col : m[1], w: m[2], top: m[3], m: m[4], need: m[5], shape: i, fl: !!p.fl && WE.shop.has('fl'), st: Array.isArray(p.st) ? p.st.filter(s => Array.isArray(s) && STICK.includes(s[0])).slice(0, 8) : [] }; },
    sticker(i) { return i < 4 || WE.shop.has('st' + i); }
  };
  const LINES = ['¡A ver, a ver! ¿Qué descubrimos hoy?', 'Soy Chispa. Me encanta saber cómo funcionan las cosas.', '¿Ya viste tu base? Ahí guardas lo que descubres.'];
  let line = 0;
  function chispaSay(text, parts) { $('chispa-t').textContent = text; if (parts) speak(parts); }
  for (const n of document.querySelectorAll('.chispa')) n.innerHTML = CHISPA;
  $('b-pocket').innerHTML = POCKET;

  function renderHome() {
    $('b-pocket').hidden = !store.get('friend', false);
    $('me-mini').innerHTML = avatarSVG(avatar()); $('shop-n').textContent = WE.shop.left();
    const chips = $('chips'), grid = $('grid'); chips.textContent = ''; grid.textContent = '';
    const used = ['todos', ...Object.keys(CATS).filter(k => catalog.some(g => g.category === k))];
    if (used.length > 2) for (const k of used) chips.append(el('button', { cls: 'chip', 'aria-pressed': String(k === cat), on: { click() { cat = k; WE.sfx('tap'); renderHome(); } } }, CATS[k]));
    for (const g of catalog.filter(g => cat === 'todos' || g.category === cat)) {
      const n = found(g.id).length;
      grid.append(el('button', { cls: 'game', on: { click() { WE.sfx('pop'); location.hash = g.id; } } },
        g.isNew && !store.get('seen.' + g.id, false) ? el('mark', null, '¡Nuevo!') : null,
        el('img', { src: 'games/' + g.id + '/thumb.svg', alt: '' }),
        el('div', null, el('b', null, g.title), el('span', null, g.question), el('em', { 'aria-label': n + ' de ' + g.discoveries + ' descubrimientos' }, '★'.repeat(n) + '☆'.repeat(Math.max(0, g.discoveries - n))))));
    }
  }

  function setMuteIcon() { $('b-mute').textContent = muted ? '🔇' : '🔊'; $('b-mute').setAttribute('aria-pressed', String(muted)); }
  function setStars() { const n = found(cur.id).length; $('stars').textContent = '★ ' + n + '/' + cur.discoveries; }

  /* tarjetas (descubrimiento / misión), en cola */
  const queue = []; let cardOpen = false;
  /* teclado: con la tarjeta abierta, Escape la cierra y Tab no se sale de ella (su único botón es card-b) */
  document.addEventListener('keydown', e => { if ($('card').hidden || (e.key !== 'Escape' && e.key !== 'Tab')) return; e.preventDefault(); if (e.key === 'Escape') $('card-b').click(); else $('card-b').focus(); });
  function showCard(c) { queue.push(c); if (!cardOpen) nextCard(); }
  function nextCard() {
    const c = queue.shift();
    if (!c) { cardOpen = false; $('card').hidden = true; return; }
    cardOpen = true;
    $('card-i').textContent = c.icon; $('card-k').textContent = c.kicker; $('card-h').textContent = c.title; $('card-p').textContent = c.text;
    $('card').hidden = false; $('card').dataset.then = '';
    $('card-b').onclick = () => { WE.sfx('tap'); const f = c.then; nextCard(); if (f) f(); };
    WE.sfx(c.sfx || 'star'); speak([c.title, c.text]);
    $('card-b').focus({ preventScroll: true });
  }
  function missionCard() { showCard({ icon: '🎒', kicker: 'Misión en casa, con un adulto', title: cur.mission.title, text: cur.mission.text, sfx: 'good' }); }

  function makeApi() {
    const my = ++token, game = cur, stage = $('stage'), controls = $('controls'), ask = $('ask');
    const alive = () => my === token;
    const api = {
      level, stage, controls, alive, sfx: WE.sfx, art: WE.art, el, fresh,
      /* la misma frase repetida enseguida (< 15 s) solo se muestra: no se vuelve a decir en voz alta */
      say(text, quiet) { if (!alive()) return; const now = performance.now(), rep = text === lastSay && now - lastAt < 15000; lastSay = text; $('bubble-t').textContent = text; if (!quiet && !rep) { lastAt = now; speak(text); } },
      /* consejo: se dice una sola vez en la vida del juego (guardado en `we.tips.<juego>`); devuelve true si lo dijo */
      tip(key, text) { const k = 'tips.' + game.id, t = store.get(k, []); if (t.includes(key)) return false; t.push(key); store.set(k, t); api.say(text); return true; },
      /* instrucción de entrada: en voz alta las dos primeras veces; después solo en el globo (tocar a Chispa la repite) */
      intro(text) { const k = 'heard.' + game.id, h = store.get(k, {}), id = level + ':' + text.length + ':' + text.slice(0, 12), c = h[id] || 0; h[id] = c + 1; store.set(k, h); api.say(text, c >= 2); },
      /* suena una frase grabada (o varias seguidas) sin cambiar el globo: sílabas, palabras sueltas */
      hear(parts) { if (alive()) speak(parts); },
      /* estado propio del juego que se guarda siempre en el dispositivo (`we.keep.<juego>`): keep() lo lee, keep(v) lo guarda */
      keep(v) { const k = 'keep.' + game.id; if (v === undefined) return store.get(k, null); store.set(k, v); },
      scene(o) { return WE.scene(stage, o); },
      /* camino de etapas: stages = [[icono, nombre]]; go(i) carga la etapa. La siguiente se abre al lograr la anterior y se puede volver a cualquiera.
         Se guarda por juego y nivel en `we.path.<juego>.<nivel>`, aparte del resto del progreso. */
      path(stages, go) {
        const k = 'path.' + game.id + '.' + level, p = Object.assign({ at: 0, done: 0 }, store.get(k, {})), save = () => store.set(k, p);
        p.at = Math.max(0, Math.min(p.at | 0, p.done | 0, stages.length - 1));
        const button = api.button(stages[p.at][0], 'Camino', () => { WE.sfx('tap'); show(); });
        const label = () => { button.firstChild.textContent = stages[p.at][0]; button.setAttribute('aria-label', 'Camino de etapas: ' + stages[p.at][1]); };
        function show() {
          const panel = el('div', { cls: 'path', role: 'dialog', 'aria-label': 'Camino de etapas' });
          stages.forEach(([icon, name], i) => {
            const locked = i > p.done, b = el('button', { cls: 'stop' + (i === p.at ? ' here' : '') + (i < p.done ? ' done' : ''), 'aria-label': name + (locked ? ' (cerrada)' : ''), on: { click() {
              if (!alive()) return; if (locked) { WE.sfx('oops'); api.say('Esa parada se abre cuando logres la anterior.'); return; }
              WE.sfx('pop'); p.at = i; save(); label(); panel.remove(); go(i); } } }, el('i', null, locked ? '🔒' : icon), el('b', null, name));
            panel.append(b);
          });
          panel.append(el('button', { cls: 'btn', on: { click() { WE.sfx('tap'); panel.remove(); } } }, 'Volver'));
          stage.querySelectorAll('.path').forEach(n => n.remove()); stage.append(panel);
        }
        label();
        return {
          button, show,
          get at() { return p.at; },
          /* la etapa actual quedó lograda */
          done() { if (p.at >= p.done) { p.done = p.at + 1; save(); } },
          isDone(i) { return i < p.done; },
          next() { if (p.at + 1 < stages.length && p.at < p.done) { p.at++; save(); label(); go(p.at); } },
          get more() { return p.at + 1 < stages.length; }
        };
      },
      after(ms, f) { setTimeout(() => { if (alive()) f(); }, ms); },
      has(id) { return found(game.id).includes(id); },
      home() { if (alive()) $('b-home').onclick(); },
      setLevel(i) { if (alive() && i >= 0 && i < levelsOf(game).length) { store.set(levelKey(game), i); mount(); } },   // el juego puede proponer el nivel siguiente
      friend() { store.set('friend', true); },
      /* variantes: mismo nivel, distinto desafío. Devuelve un índice 0..n-1 sin repetir hasta agotar la bolsa; la primera vez siempre 0 (la versión base).
         Solo para pruebas: `we.variant` fuerza un índice, y un navegador automatizado sin esa clave recibe siempre 0. */
      bag(key, n) {
        const forced = store.get('variant', null); if (forced != null) return forced % n; if (navigator.webdriver || n < 2) return 0;
        const k = 'bag.' + game.id + '.' + level + '.' + key; let b = store.get(k, null), v = 0;
        if (b) { if (!b.left.length) { b.left = [...Array(n).keys()].sort(() => Math.random() - .5); if (b.left[0] === b.last) b.left.push(b.left.shift()); } v = b.left.shift(); }
        else b = { left: [...Array(n - 1).keys()].map(i => i + 1).sort(() => Math.random() - .5) };
        b.last = v; store.set(k, b); return v;
      },   // Pocket ya es amigo: aparece en el portal
      /* marca propia por juego y nivel (sin reloj): best(v) guarda si mejora y devuelve la marca anterior */
      mark() { return store.get('best.' + game.id + '.' + level, 0); },
      best(v) { const k = 'best.' + game.id + '.' + level, p = store.get(k, 0); if (v > p) store.set(k, v); return p; },
      /* registra un descubrimiento (una sola vez) y muestra su tarjeta */
      discover(id, icon, title, text, then) {
        if (!alive()) return false;
        const d = found(game.id), toys = store.get('toy.' + game.id, {});
        if (!toys[id]) { toys[id] = [icon, title]; store.set('toy.' + game.id, toys); } // objeto para la base
        if (d.includes(id)) { const ch = storyDone(); if (ch) storyCard(ch, then); else if (then) then(); return false; }
        d.push(id); store.set('disc.' + game.id, d); setStars();
        showCard({ icon, kicker: '¡Descubrimiento! +1 ✨', title, text, then: () => {
          const ch = storyDone(); if (ch) storyCard(ch);
          if (then && alive()) then();
          if (game.missionAuto !== false && d.length >= 2 && !store.get('mis.' + game.id, false)) { store.set('mis.' + game.id, true); missionCard(); }
        } });
        return true;
      },
      /* tarjeta libre (resúmenes finales) */
      card(icon, kicker, title, text, then) { if (alive()) showCard({ icon, kicker, title, text, then, sfx: 'good' }); },
      mission() { if (alive()) missionCard(); },
      /* pregunta con botones grandes (predicciones). Devuelve una promesa con el valor elegido */
      ask(text, options) {
        return new Promise(res => {
          api.say(text); ask.textContent = ''; ask.hidden = false; controls.hidden = true;
          for (const o of options) ask.append(el('button', { cls: 'btn', on: { click() { if (!alive()) return; WE.sfx('tap'); ask.hidden = true; controls.hidden = false; res(o.value); } } }, el('i', null, o.icon), o.label));
        });
      },
      button(icon, label, on, cls) { return el('button', { cls: 'btn ' + (cls || ''), on: { click(e) { unlock(); on(e); } } }, icon ? el('i', null, icon) : null, label); },
      /* botón de encendido/apagado; fn(on) */
      toggle(icon, label, fn) { const b = api.button(icon, label, () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); WE.sfx('tap'); fn(on); }); b.setAttribute('aria-pressed', 'false'); return b; },
      /* grupo de opciones excluyentes; devuelve {el, set(i)} */
      choice(label, options, idx, on) {
        const box = el('div', { cls: 'ctl', role: 'group', 'aria-label': label }, el('label', null, label)), bs = [];
        const set = i => bs.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
        options.forEach((o, i) => { const b = api.button(o.icon, o.label, () => { WE.sfx('tap'); set(i); on(i); }); bs.push(b); box.append(b); });
        set(idx); return { el: box, set };
      }
    };
    return api;
  }

  function unmount() {
    token++;
    if (inst && inst.destroy) { try { inst.destroy(); } catch (e) { console.error(e); } }
    inst = null; $('stage').textContent = ''; $('controls').textContent = ''; $('controls').hidden = false; $('ask').hidden = true; $('ask').textContent = '';
    stopSpeech();
  }
  function mount() {
    if (!cur || !WE.games[cur.id]) return;   /* ↺ o nivel tocados antes de que cargue el juego: se monta solo al cargar */
    unmount();
    const lv = $('levels'); lv.textContent = '';
    level = Math.min(store.get(levelKey(cur), 0), levelsOf(cur).length - 1);
    lv.classList.toggle('many', levelsOf(cur).length > 4);   /* con 5 niveles, los no elegidos muestran solo su dibujo */
    levelsOf(cur).forEach((L, i) => lv.append(el('button', { 'aria-pressed': String(i === level), 'aria-label': 'Nivel ' + L[1], on: { click() { store.set(levelKey(cur), i); WE.sfx('tap'); mount(); } } }, el('i', null, L[0]), el('b', null, L[1]))));
    $('g-title').textContent = cur.title; setStars();
    inst = WE.games[cur.id].mount(makeApi()) || {};
  }
  let openedAt = 0, fresh = false;
  let garScene = null;
  const hideExtra = () => { $('base').hidden = true; $('me').hidden = true; $('story').hidden = true; $('garage').hidden = true; $('shop').hidden = true; if (garScene) { garScene.destroy(); garScene = null; } };
  function openGame(g) {
    hideExtra(); openedAt = performance.now();
    cur = g; store.set('seen.' + g.id, true); $('grown').hidden = true; $('home').hidden = true; $('play').hidden = false; document.title = g.title + ' · Mundo Explorador';
    if (WE.games[g.id]) return mount();
    $('bubble-t').textContent = 'Cargando…';
    const s = el('script', { src: 'games/' + g.id + '/game.js' });
    s.onload = () => { if (cur === g && WE.games[g.id]) mount(); };
    s.onerror = () => { $('bubble-t').textContent = 'No se pudo cargar el juego. Vuelve al inicio e inténtalo otra vez.'; };
    document.head.append(s);
  }
  function showHome() { hideExtra(); $('grown').hidden = true; $('b-wipe').textContent = 'Borrar progreso guardado en este iPad'; unmount(); cur = null; queue.length = 0; cardOpen = false; $('card').hidden = true; $('play').hidden = true; $('home').hidden = false; document.title = 'Mundo Explorador'; renderHome(); }
  /* base: un estante por juego; cada descubrimiento es un objeto que se puede tocar, y lo que falta se ve en silueta */
  function showBase() {
    showHome(); $('home').hidden = true; $('base').hidden = false; document.title = 'Mi base · Mundo Explorador'; window.scrollTo(0, 0);
    $('base-me').innerHTML = avatarSVG(avatar());
    const list = $('base-list'), tip = t => { $('base-t').textContent = t; }; list.textContent = ''; let n = 0;
    const deco = SHOP.filter(i => i[1] === 'base' && WE.shop.has(i[0]));
    if (deco.length) { const row = el('div', { cls: 'shelf' }); for (const i of deco) row.append(el('button', { cls: 'toy deco', 'aria-label': 'Adorno de tu base', on: { click(e) { unlock(); const b = e.currentTarget; b.classList.remove('wig'); void b.offsetWidth; b.classList.add('wig'); WE.sfx('pop'); } } }, i[4])); list.append(el('section', { cls: 'shelf-box' }, row)); }
    for (const g of catalog) {
      const d = found(g.id), toys = store.get('toy.' + g.id, {}), row = el('div', { cls: 'shelf' }); n += d.length;
      for (const id of d) {
        const t = toys[id] || ['⭐', 'Descubrimiento'];
        row.append(el('button', { cls: 'toy', 'aria-label': t[1], on: { click(e) { unlock(); const b = e.currentTarget; b.classList.remove('wig'); void b.offsetWidth; b.classList.add('wig'); WE.sfx('pop'); tip(t[1]); speak(t[1]); } } }, t[0]));
      }
      for (let i = d.length; i < g.discoveries; i++) row.append(el('button', { cls: 'toy miss', 'aria-label': 'Por descubrir', on: { click() { unlock(); WE.sfx('tap'); const m = 'Este todavía es un misterio. ¡Se descubre jugando!'; tip(m); speak(m); } } }, '?'));
      list.append(el('section', { cls: 'shelf-box' }, el('button', { cls: 'shelf-h', on: { click() { WE.sfx('pop'); location.hash = g.id; } } }, el('img', { src: 'games/' + g.id + '/thumb.svg', alt: '' }), el('b', null, g.title)), row));
    }
    tip(n ? 'Esta es tu base. Aquí guardas lo que descubres. Toca cada cosa.' : 'Tu base está vacía. ¡Juega y descubre para llenarla!');
  }
  /* explorador propio (opcional): se arma con piezas, sin escribir nada */
  function showMe() {
    showHome(); $('home').hidden = true; $('me').hidden = false; document.title = 'Mi explorador · Mundo Explorador'; window.scrollTo(0, 0);
    const a = avatar(), draw = () => { $('me-big').innerHTML = avatarSVG(a); }, ctl = $('me-ctl'); ctl.textContent = ''; draw();
    [['🎨', 'Color'], ['🐾', 'Forma'], ['👀', 'Ojos'], ['🎩', 'Adorno']].forEach((o, i) => ctl.append(el('button', { cls: 'btn', on: { click() { unlock(); do a[i] = (a[i] + 1) % AVN[i]; while (!avOk(i, a[i])); store.set('avatar', a); WE.sfx('pop'); draw(); } } }, el('i', null, o[0]), o[1])));
  }
  /* historia: capítulos encadenados (pero… por eso…). Un capítulo se cierra cuando el niño lo empezó y ya tiene su descubrimiento.
     Nunca avanza solo: al cerrar un capítulo queda un cabo suelto y el niño decide si sigue. */
  const storyAt = () => Math.max(0, Math.min(store.get('story', 0) | 0, story.length));
  function storyDone() {
    const n = storyAt(), c = story[n];
    if (!c || store.get('story.go', -1) !== n || !found(c.game).includes(c.disc)) return null;
    store.set('story', n + 1); return c;
  }
  function storyCard(c, then) { showCard({ icon: c.icon, kicker: 'Historia de Chispa', title: c.title, text: c.outro, then, sfx: 'good' }); }
  function showStory() {
    showHome(); $('home').hidden = true; $('story').hidden = false; document.title = 'Historia · Mundo Explorador'; window.scrollTo(0, 0);
    const just = storyDone(), n = storyAt(), list = $('story-list'), tip = t => { $('story-t').textContent = t; speak(t); }; list.textContent = '';
    story.forEach((c, i) => {
      const g = catalog.find(g => g.id === c.game);
      if (i < n) list.append(el('button', { cls: 'chap done', 'aria-label': 'Capítulo ' + (i + 1) + ', terminado: ' + c.title, on: { click() { unlock(); WE.sfx('pop'); tip(c.outro); } } }, el('i', null, c.icon), el('b', null, c.title), el('em', null, '✓')));
      else if (i === n && g) list.append(el('div', { cls: 'chap now' }, el('i', null, c.icon), el('b', null, c.title),
        el('button', { cls: 'btn', 'aria-label': 'Escuchar a Chispa', on: { click() { unlock(); WE.sfx('tap'); tip(c.intro); } } }, el('i', null, '🔊'), 'Oír'),
        el('button', { id: 'b-story-go', cls: 'btn go', on: { click() { unlock(); WE.sfx('pop'); store.set('story.go', i); store.set(levelKey(g), c.level); location.hash = g.id; } } }, el('i', null, '▶'), '¡Vamos!')));
      else list.append(el('div', { cls: 'chap miss', 'aria-label': 'Capítulo por descubrir' }, el('i', null, '?')));
    });
    const c = just || story[n];
    $('story-t').textContent = just ? just.outro : c ? c.intro : story.length ? story[story.length - 1].outro : '';
  }
  function showShop() {
    showHome(); $('home').hidden = true; $('shop').hidden = false; document.title = 'El taller de Chispa · Mundo Explorador'; window.scrollTo(0, 0);
    const tip = (t, say) => { $('shop-t').textContent = t; if (say) speak(t); }, av = avatar(); let pick = null;
    function draw() {
      const left = WE.shop.left(); $('shop-big').textContent = '✨ ' + left;
      for (const [zone, box] of [['yo', $('shop-yo')], ['car', $('shop-car')], ['base', $('shop-base')]]) {
        box.textContent = '';
        for (const it of SHOP.filter(i => i[1] === zone)) {
          const [id, , price, kind, v] = it, has = WE.shop.has(id), pic = el('span', { cls: 'pic' });
          if (kind === 'av') pic.innerHTML = avatarSVG([av[0], av[1], av[2], v]); else if (kind === 'col') { pic.className = 'pic dot'; pic.style.background = v; } else pic.textContent = v;
          box.append(el('button', { cls: 'item' + (has ? ' has' : '') + (pick === id ? ' pick' : ''), 'data-id': id, 'aria-label': (has ? 'Ya es tuyo' : 'Cuesta ' + price + ' chispas'), on: { click() {
            unlock();
            if (has) { WE.sfx('tap'); tip('Ya es tuyo. Úsalo cuando quieras.', true); }
            else if (left < price) { WE.sfx('tap'); pick = null; tip('Todavía no alcanza. Cada descubrimiento trae una chispa.', true); }
            else if (pick !== id) { WE.sfx('pop'); pick = id; tip('¿Lo quieres? Tócalo otra vez para canjearlo.', true); }
            else { store.set('shop', owned().concat(id)); store.set('shop.told', WE.shop.left()); pick = null; WE.sfx('good'); tip('¡Canjeado! Ya es tuyo.', true); }
            draw();
          } } }, pic, el('b', null, has ? '✓' : '✨ ' + price)));
        }
      }
    }
    draw(); tip('Este es el taller de Chispa. Aquí canjeas tus chispas.');
  }
  function showGarage() {
    showHome(); $('home').hidden = true; $('garage').hidden = false; document.title = 'Mi garaje · Mundo Explorador'; window.scrollTo(0, 0);
    const G = WE.garage, g = gar(), tip = (t, say) => { $('garage-t').textContent = t; if (say) speak(t); }; let cur = G.sel(), pick = null;
    const save = () => store.set('garage', g), mine = () => g.p[cur] || (g.p[cur] = {});
    const nav = $('garage-nav'), paint = $('garage-paint'), stick = $('garage-stick'); nav.textContent = paint.textContent = stick.textContent = '';
    const go = d => { unlock(); WE.sfx('tap'); cur = (cur + d + G.count) % G.count; pick = null; if (G.open(cur)) { g.sel = cur; save(); tip(CARS[cur][0]); } else tip('Este carro llega con más descubrimientos.', true); draw(); };
    nav.append(el('button', { cls: 'btn', 'aria-label': 'Carro anterior', on: { click: () => go(-1) } }, el('i', null, '◀'), 'Antes'), el('button', { cls: 'btn', 'aria-label': 'Carro siguiente', on: { click: () => go(1) } }, el('i', null, '▶'), 'Otro'),
      el('button', { cls: 'btn', on: { click() { unlock(); WE.sfx('drop'); if (G.open(cur)) { mine().st = []; save(); } } } }, el('i', null, '🧽'), 'Limpiar'));
    function draw() {
      paint.textContent = stick.textContent = ''; if (!G.open(cur)) return;
      if (WE.shop.has('fl')) paint.append(el('button', { cls: 'stk', 'aria-label': 'Llamas', 'aria-pressed': String(!!mine().fl), on: { click() { unlock(); WE.sfx('pop'); mine().fl = !mine().fl; save(); draw(); } } }, '🔥'));
      PAINT.forEach((c, i) => { if (i > 8 && !WE.shop.has('pa' + i)) return; const b = el('button', { cls: 'sw', 'aria-label': 'Color ' + (i + 1), 'aria-pressed': String(G.get(cur).col === c), on: { click() { unlock(); WE.sfx('pop'); mine().col = c; save(); draw(); } } }); b.style.background = c; paint.append(b); });
      STICK.forEach((e, i) => stick.append(G.sticker(i) ? el('button', { cls: 'stk', 'aria-label': 'Calcomanía ' + (i + 1), 'aria-pressed': String(pick === e), on: { click() { unlock(); WE.sfx('tap'); pick = pick === e ? null : e; if (pick) tip('Ahora toca tu carro para pegarla.', true); draw(); } } }, e)
        : el('button', { cls: 'stk miss', 'aria-label': 'Calcomanía por descubrir', on: { click() { unlock(); WE.sfx('tap'); tip('Esta se canjea en el taller de Chispa.', true); } } }, '?')));
    }
    garScene = WE.scene($('garage-stage'), { w: 1000, h: 420, label: 'Tu carro visto desde arriba. Elige una calcomanía y toca el carro para pegarla; toca una calcomanía pegada para quitarla',
      down(x, y) {
        if (!G.open(cur)) return; unlock(); const ux = (x - 500) / 4.2, uy = (y - 185) / 4.2, m = mine(), st = m.st = Array.isArray(m.st) ? m.st : [];
        const hit = st.findIndex(s => Math.hypot(s[1] - ux, s[2] - uy) < 10);
        if (hit >= 0 && !pick) { st.splice(hit, 1); WE.sfx('drop'); }
        else if (pick && Math.abs(ux) < 46 && Math.abs(uy) < 22) { if (st.length >= 8) st.shift(); st.push([pick, Math.round(ux), Math.round(uy)]); WE.sfx('pop'); }
        else return; save();
      },
      draw(ctx, t) {
        ctx.fillStyle = '#e8eefc'; ctx.fillRect(0, 0, 1000, 420); ctx.fillStyle = '#cfd8ee'; rr(ctx, 160, 30, 680, 310, 40); ctx.fill();
        const ok = G.open(cur); WE.art.car(ctx, 500, 185 + Math.sin(t * 2) * 3, G.get(cur), 4.2, 0, !ok);
        ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#16264a';
        ctx.fillText(ok ? CARS[cur][0] : '🔒 ★ ' + G.total() + ' / ' + G.need(cur), 500, 392);
      } });
    draw(); tip('Este es tu garaje. Pinta tu carro y ponle calcomanías.');
  }
  function route() { const h = location.hash.slice(1), g = catalog.find(g => g.id === h); if (g) openGame(g); else if (h === 'base') showBase(); else if (h === 'yo') showMe(); else if (h === 'historia') showStory(); else if (h === 'garaje') showGarage(); else if (h === 'taller') showShop(); else showHome(); }

  $('b-home').onclick = () => {
    WE.sfx('tap'); const g = cur, long = performance.now() - openedAt > 40000;
    if (location.hash) location.hash = ''; showHome();
    /* despedida: Chispa cierra la sesión apuntando al mundo real; nunca pide quedarse */
    if (g && long) { const m = '¡Qué buen rato! Tu misión en la vida real: '; chispaSay(m + g.mission.title + '.', [m, g.mission.title]); }
    else chispaSay(LINES[0]);
    const open = CARS.filter((c, i) => WE.garage.open(i)).length;
    if (open > store.get('garage.seen', 3)) { store.set('garage.seen', open); const m = '¡Hay un carro nuevo en tu garaje!'; chispaSay(m, m); }
    else { const left = WE.shop.left(); if (left >= store.get('shop.told', 0) + 3 && SHOP.some(i => !WE.shop.has(i[0]) && i[2] <= left)) { store.set('shop.told', left); const m = 'Tienes chispas para canjear. ¿Vamos al taller?'; chispaSay(m, m); } }   // lo dice una vez por cada 3 chispas nuevas; nunca insiste
  };
  $('b-chispa').onclick = () => { unlock(); WE.sfx('tap'); chispaSay(LINES[line], LINES[line]); line = (line + 1) % LINES.length; };
  $('b-base').onclick = () => { unlock(); WE.sfx('pop'); location.hash = 'base'; };
  $('b-me').onclick = () => { unlock(); WE.sfx('pop'); location.hash = 'yo'; speak('Arma tu explorador como tú quieras.'); };
  $('b-story').onclick = () => { unlock(); WE.sfx('pop'); location.hash = 'historia'; const c = story[storyAt()]; if (c) speak(c.intro); };
  $('b-pocket').onclick = () => { unlock(); WE.sfx('pop'); const m = 'Hi! I am Pocket. Let us make a story!'; chispaSay(m, m); };
  $('b-shop').onclick = () => { unlock(); WE.sfx('pop'); location.hash = 'taller'; speak('Este es el taller de Chispa. Aquí canjeas tus chispas.'); };
  /* Trivia: tres preguntas con dibujos sobre un juego ya jugado, para comprobar qué se aprendió. Es opcional y sin reloj; fallar deja probar otra
     respuesta y luego se explica el porqué. Se guarda cuántas se acertaron a la primera (`we.quiz.<id>`); 3 de 3 da 2 chispas una sola vez. */
  let quiz = {};
  function quizNext() {
    const played = catalog.filter(g => quiz[g.id] && found(g.id).length), open = played.filter(g => store.get('quiz.' + g.id, -1) < 3), pool = open.length ? open : played;
    const last = store.get('quiz.last', ''), p2 = pool.filter(g => g.id !== last), from = p2.length ? p2 : pool; return from[Math.floor(Math.random() * from.length)];
  }
  function showQuiz(g) {
    const qs = quiz[g.id], box = el('div', { cls: 'card quiz', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Trivia de ' + g.title }), ov = el('div', { cls: 'overlay', id: 'quiz' }, box);
    let i = 0, right = 0, miss = false; const close = () => { stopSpeech(); ov.remove(); renderHome(); };
    const x = () => el('button', { cls: 'ib quiz-x', 'aria-label': 'Cerrar la trivia', on: { click() { WE.sfx('tap'); close(); } } }, '✕');
    const ask = () => {
      const q = qs[i], ord = q.o.map((o, j) => j).sort(() => Math.random() - .5); miss = false;
      box.replaceChildren(x(), el('p', { cls: 'card-k' }, 'Trivia · ' + g.title + ' · ' + (i + 1) + ' de ' + qs.length), el('h3', { id: 'quiz-q' }, q.q),
        el('div', { cls: 'quiz-o' }, ...ord.map(j => el('button', { cls: 'btn quiz-b', on: { click(ev) { pick(j, ev.currentTarget); } } }, el('i', null, q.o[j][0]), q.o[j][1]))), el('p', { id: 'quiz-w', cls: 'quiz-w', 'aria-live': 'polite' }));
      speak([q.q].concat(ord.map(j => q.o[j][1])));
    };
    const pick = (j, b) => {
      const q = qs[i];
      if (j !== q.a) { miss = true; WE.sfx('drop'); b.disabled = true; $('quiz-w').textContent = 'Casi. Prueba otra respuesta.'; speak('Casi. Prueba otra respuesta.'); return; }
      WE.sfx('good'); if (!miss) right++; b.classList.add('ok'); box.querySelectorAll('.quiz-b').forEach(o => { o.disabled = true; }); $('quiz-w').textContent = q.why; speak(q.why);
      box.append(el('button', { cls: 'btn go', id: 'quiz-n', on: { click() { WE.sfx('tap'); if (++i < qs.length) ask(); else end(); } } }, el('i', null, '▶'), 'Sigue'));
    };
    const end = () => {
      const prev = store.get('quiz.' + g.id, -1), all = right === qs.length; if (right > prev) store.set('quiz.' + g.id, right); store.set('quiz.last', g.id);
      const msg = all ? (prev >= qs.length ? '¡Todas a la primera otra vez!' : '¡Todas a la primera! Ganaste dos chispas.') : ['Esta vez ninguna salió a la primera. Juega otra vez y vuelve a probar.', 'Acertaste una a la primera. Juega otra vez y vuelve a probar.', 'Acertaste dos a la primera. Juega otra vez y vuelve a probar.'][right];
      box.replaceChildren(x(), el('div', { cls: 'card-i' }, all ? '🧠' : '🔁'), el('h3', { id: 'quiz-q' }, right + ' de ' + qs.length), el('p', { id: 'quiz-w', cls: 'quiz-w' }, msg),
        el('div', { cls: 'quiz-o' }, el('button', { cls: 'btn', id: 'quiz-play', on: { click() { WE.sfx('pop'); close(); location.hash = g.id; } } }, el('i', null, '🎮'), 'Jugar'), el('button', { cls: 'btn go', id: 'quiz-done', on: { click() { WE.sfx('tap'); close(); } } }, el('i', null, '✓'), 'Listo')));
      if (all) WE.sfx('star'); speak(msg);
    };
    document.body.append(ov); ask();
  }
  $('b-quiz').onclick = () => {
    unlock(); WE.sfx('pop'); const g = quizNext();
    if (g) showQuiz(g); else { const m = 'Primero juega un juego. Después te pregunto qué descubriste.'; chispaSay(m, m); }
  };
  /* Sorpresa: abre un juego con descubrimientos pendientes (o cualquiera si no quedan), sin repetir el anterior. No cuenta días ni da premios. */
  $('b-dice').onclick = () => {
    unlock(); WE.sfx('pop'); const last = store.get('dice', ''), open = catalog.filter(g => found(g.id).length < (g.discoveries || 1)), pool = (open.length > 1 ? open : catalog).filter(g => g.id !== last);
    const g = pool[Math.floor(Math.random() * pool.length)]; if (!g) return; store.set('dice', g.id); speak('¡Sorpresa! Probemos este juego.'); location.hash = g.id;
  };
  $('b-garage').onclick = () => { unlock(); WE.sfx('pop'); location.hash = 'garaje'; speak('Este es tu garaje. Pinta tu carro y ponle calcomanías.'); };
  $('b-base-close').onclick = $('b-me-close').onclick = $('b-story-close').onclick = $('b-garage-close').onclick = $('b-shop-close').onclick = () => { WE.sfx('tap'); location.hash = ''; };
  $('b-reset').onclick = () => { WE.sfx('tap'); fresh = true; mount(); fresh = false; };   // ↺: el juego recibe api.fresh para empezar de cero aunque guarde su estado
  $('b-mission').onclick = () => missionCard();
  $('b-mute').onclick = () => { muted = !muted; store.set('muted', muted); setMuteIcon(); if (muted) { stopSpeech(); if (hush) hush.pause(); } else { unlock(); WE.sfx('tap'); } };
  $('bubble').onclick = () => { unlock(); speak(lastSay); };
  setMuteIcon();
  window.addEventListener('hashchange', route);

  /* ---------- zona para adultos (separada de la interfaz infantil; se abre manteniendo presionado 2 s) ---------- */
  let hold = 0;
  const gate = $('b-grown');
  const openGrown = () => {
    const box = $('grown-list'); box.textContent = '';
    for (const g of catalog) {
      const p = g.parents || {};
      box.append(el('article', null, el('h3', null, g.title + ' · ' + (g.ages || '') + ' años'), el('p', null, el('b', null, 'Aprende: '), g.concept),
        p.real ? el('p', null, el('b', null, 'Fenómeno real: '), p.real) : null, p.model ? el('p', null, el('b', null, 'Lo que simplificamos: '), p.model) : null,
        p.sources ? el('p', null, el('b', null, 'Fuentes: '), p.sources) : null, quiz[g.id] ? el('p', null, el('b', null, 'Trivia: '), store.get('quiz.' + g.id, -1) < 0 ? 'todavía no la hizo' : store.get('quiz.' + g.id, 0) + ' de 3 acertadas a la primera (mejor intento)') : null, el('p', null, el('b', null, 'Para conversar: '), g.mission.title + '. ' + g.mission.text),
        (() => { const b = el('button', { cls: 'mdone', on: { click() { store.set('mdone.' + g.id, !store.get('mdone.' + g.id, false)); lab(); } } }), lab = () => { const on = store.get('mdone.' + g.id, false); b.textContent = on ? '✓ Misión hecha juntos (+2 ✨ entregadas)' : 'Marcar la misión como hecha juntos (+2 ✨)'; b.setAttribute('aria-pressed', String(on)); }; lab(); return b; })()));
    }
    $('snd-state').textContent = soundState();
    hideExtra(); $('home').hidden = true; $('grown').hidden = false; window.scrollTo(0, 0);
  };
  gate.addEventListener('pointerdown', () => { gate.classList.add('holding'); hold = setTimeout(openGrown, 2000); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) gate.addEventListener(ev, () => { gate.classList.remove('holding'); clearTimeout(hold); });
  gate.addEventListener('keydown', e => { if (e.key === 'Enter') openGrown(); });
  const soundState = () => 'Estado del sonido: ' + (muted ? 'silenciado con el botón 🔊' : !ac ? 'sin iniciar' : ac.state === 'running' ? 'activo' : 'bloqueado (' + ac.state + ')') + ' · frases grabadas disponibles: ' + vkeys.length + '.';
  $('b-snd').onclick = () => { unlock(); WE.sfx('star'); speak('¡Vamos a probar! Toca Lluvia.'); setTimeout(() => { $('snd-state').textContent = soundState(); }, 600); };
  $('b-grown-close').onclick = () => showHome();
  $('b-wipe').onclick = () => {
    try { Object.keys(localStorage).filter(k => k.startsWith('we.')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    muted = false; setMuteIcon(); $('b-wipe').textContent = 'Progreso borrado ✓';
  };

  Promise.all([fetch('catalog/games.json').then(r => r.json()), fetch('catalog/story.json').then(r => r.json()).catch(() => []), fetch('catalog/quiz.json').then(r => r.json()).catch(() => ({}))]).then(([list, st, qz]) => { quiz = qz; const draft = new URLSearchParams(location.search).get('borrador'); catalog = list.filter(g => g.status === 'live' || (draft && g.id === draft)); /* ?borrador=<id>: vista previa de un juego en borrador (no aparece sin el parámetro) */ story = st.filter(c => catalog.some(g => g.id === c.game)); route(); })
    .catch(() => { $('grid').textContent = 'No se pudo cargar la lista de juegos. Recarga la página.'; });
})();
