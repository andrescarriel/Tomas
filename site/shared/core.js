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
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(d, vol) {
    if (muted || !ac) return;
    const n = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, n, ac.sampleRate), a = buf.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = vol || 0.2;
    s.buffer = buf; s.connect(g); g.connect(ac.destination); s.start();
  }
  const SFX = {
    tap: () => tone(520, 0.07, 'triangle'),
    pop: () => tone(700, 0.1, 'sine', 0, 0.15, 300),
    good: () => [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', i * 0.1)),
    star: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.2, 'triangle', i * 0.09)),
    oops: () => tone(330, 0.3, 'sine', 0, 0.12, -140),
    go: () => tone(220, 0.35, 'sawtooth', 0, 0.06, 260),
    splash: () => noise(0.5, 0.25),
    drop: () => tone(900, 0.08, 'sine', 0, 0.08, -500),
    honk: () => { tone(392, 0.15, 'square', 0, 0.07); tone(392, 0.25, 'square', 0.2, 0.07); }
  };
  WE.sfx = name => { if (SFX[name]) SFX[name](); };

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
    /* camión de lado mirando a la derecha; (x,y) = punto del suelo entre las ruedas */
    truck(ctx, x, y, s, color, rot, ang) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0); ctx.scale(s, s);
      ctx.lineWidth = 4; ctx.strokeStyle = '#16264a'; ctx.lineJoin = 'round';
      ctx.fillStyle = color; rr(ctx, -50, -56, 64, 32, 6); ctx.fill(); ctx.stroke();
      rr(ctx, 12, -70, 38, 46, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d8f3ff'; rr(ctx, 24, -62, 19, 17, 4); ctx.fill(); ctx.stroke();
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
  const CATS = { todos: 'Todos', ciencia: 'Laboratorio', mundo: 'Explorar el mundo', crear: 'Taller creativo', logica: 'Lógica y números', emociones: 'Emociones', convivir: 'Amigos', pensar: 'Detectives', vida: 'Vida diaria', historias: 'Historias', misiones: 'Misiones', jugar: 'Solo jugar' };
  const LEVELS = [['🧭', 'Explorador'], ['🔧', 'Inventor'], ['🔬', 'Científico']];
  let catalog = [], cat = 'todos', cur = null, inst = null, level = 0, token = 0, lastSay = '';
  const levelsOf = g => g.levels || LEVELS, levelKey = g => g.levels ? 'level.' + g.id : 'level';

  const found = id => store.get('disc.' + id, []);

  function renderHome() {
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
      level, stage, controls, alive, sfx: WE.sfx, art: WE.art, el,
      say(text, quiet) { if (!alive()) return; lastSay = text; $('bubble-t').textContent = text; if (!quiet) speak(text); },
      scene(o) { return WE.scene(stage, o); },
      after(ms, f) { setTimeout(() => { if (alive()) f(); }, ms); },
      has(id) { return found(game.id).includes(id); },
      /* registra un descubrimiento (una sola vez) y muestra su tarjeta */
      discover(id, icon, title, text, then) {
        if (!alive()) return false;
        const d = found(game.id);
        if (d.includes(id)) { if (then) then(); return false; }
        d.push(id); store.set('disc.' + game.id, d); setStars();
        showCard({ icon, kicker: '¡Descubrimiento!', title, text, then: () => {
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
    unmount();
    const lv = $('levels'); lv.textContent = '';
    level = Math.min(store.get(levelKey(cur), 0), levelsOf(cur).length - 1);
    levelsOf(cur).forEach((L, i) => lv.append(el('button', { 'aria-pressed': String(i === level), 'aria-label': 'Nivel ' + L[1], on: { click() { store.set(levelKey(cur), i); WE.sfx('tap'); mount(); } } }, el('i', null, L[0]), el('b', null, L[1]))));
    $('g-title').textContent = cur.title; setStars();
    inst = WE.games[cur.id].mount(makeApi()) || {};
  }
  function openGame(g) {
    cur = g; store.set('seen.' + g.id, true); $('grown').hidden = true; $('home').hidden = true; $('play').hidden = false; document.title = g.title + ' · Mundo Explorador';
    if (WE.games[g.id]) return mount();
    $('bubble-t').textContent = 'Cargando…';
    const s = el('script', { src: 'games/' + g.id + '/game.js' });
    s.onload = () => { if (cur === g && WE.games[g.id]) mount(); };
    s.onerror = () => { $('bubble-t').textContent = 'No se pudo cargar el juego. Vuelve al inicio e inténtalo otra vez.'; };
    document.head.append(s);
  }
  function showHome() { $('grown').hidden = true; $('b-wipe').textContent = 'Borrar progreso guardado en este iPad'; unmount(); cur = null; queue.length = 0; cardOpen = false; $('card').hidden = true; $('play').hidden = true; $('home').hidden = false; document.title = 'Mundo Explorador'; renderHome(); }
  function route() { const g = catalog.find(g => g.id === location.hash.slice(1)); if (g) openGame(g); else showHome(); }

  $('b-home').onclick = () => { WE.sfx('tap'); if (location.hash) location.hash = ''; showHome(); };
  $('b-reset').onclick = () => { WE.sfx('tap'); mount(); };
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
        p.sources ? el('p', null, el('b', null, 'Fuentes: '), p.sources) : null, el('p', null, el('b', null, 'Para conversar: '), g.mission.title + '. ' + g.mission.text)));
    }
    $('snd-state').textContent = soundState();
    $('home').hidden = true; $('grown').hidden = false; window.scrollTo(0, 0);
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

  fetch('catalog/games.json').then(r => r.json()).then(list => { catalog = list.filter(g => g.status === 'live'); route(); })
    .catch(() => { $('grid').textContent = 'No se pudo cargar la lista de juegos. Recarga la página.'; });
})();
