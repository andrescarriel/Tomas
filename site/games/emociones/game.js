/* El planeta de las emociones — ¿Qué nos dicen las emociones?
   Modelo: cinco emociones (alegría, tristeza, enojo, miedo, sorpresa) con pistas típicas en cejas, ojos y boca.
   Honesto: la cara da pistas, no certezas; ante lo mismo, cada persona puede sentir algo distinto. Sin respuestas "malas".
   Camino de etapas: Pipo · en la escuela · dos emociones a la vez · qué puedo hacer (ninguna emoción es mala; algunas acciones sí pueden lastimar).
   Ver docs/scientific-sources.md */
WE.register('emociones', {
  mount(api) {
    const L = api.level, INK = '#16264a';   // 0 Caras · 1 Qué siente · 2 Respira
    const EM = [
      { icon: '😊', name: 'Alegría', face: [0, 3, 1], ask: '¿Puedes hacer una cara de alegría?', line: 'Parece alegría. La alegría nos dice que algo nos gusta. ' },
      { icon: '😢', name: 'Tristeza', face: [3, 2, 2], ask: '¿Puedes hacer una cara de tristeza?', line: 'Parece tristeza. La tristeza nos dice que perdimos algo que nos importa. ' },
      { icon: '😠', name: 'Enojo', face: [2, 0, 4], ask: '¿Puedes hacer una cara de enojo?', line: 'Parece enojo. El enojo avisa que algo nos parece injusto. ' },
      { icon: '😨', name: 'Miedo', face: [3, 1, 4], ask: '¿Puedes hacer una cara de miedo?', line: 'Parece miedo. El miedo nos avisa de un peligro para cuidarnos. ' },
      { icon: '😮', name: 'Sorpresa', face: [1, 1, 3], ask: '¿Puedes hacer una cara de sorpresa?', line: 'Parece sorpresa. La sorpresa llega cuando pasa algo que no esperábamos. ' }
    ];
    // pistas: puntos que cada rasgo [cejas, ojos, boca] suma a cada emoción
    const W = [
      [{ 0: 1, 1: 1 }, { 3: 2, 0: 1 }, { 1: 3 }],
      [{ 3: 2 }, { 2: 2, 0: 1 }, { 2: 2 }],
      [{ 2: 3 }, { 0: 1, 2: 1 }, { 4: 2, 2: 1 }],
      [{ 3: 1, 1: 1 }, { 1: 2 }, { 4: 2, 3: 1 }],
      [{ 1: 2 }, { 1: 2 }, { 3: 3 }]
    ];
    const NOPT = [4, 4, 5];
    const read = f => { // emoción clara (0-4) o -1 si la cara es una mezcla
      const s = W.map(w => w.reduce((a, o, k) => a + (o[f[k]] || 0), 0)), top = Math.max(...s), i = s.indexOf(top);
      return top >= 5 && s.every((v, k) => k === i || top - v >= 2) ? i : -1;
    };
    const mix = (a, b, k) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';
    const BODY = [150, 200, 240], HOT = [255, 120, 100];
    const st = { face: [0, 0, 0], col: mix(BODY, BODY, 0), goal: 0, made: new Set(), last: -2, changes: 0, sc: 0, picks: new Set(), solved: 0, locked: false, air: 0, hold: false, full: false, breaths: 0, done: false, pulse: 0 };

    /* ---------- dibujo de Pipo ---------- */
    function pipo(ctx, x, y, r, f, col, t) {
      ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 4); ctx.lineWidth = r * .05; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * r * .35, -r * .85); ctx.quadraticCurveTo(s * r * .5, -r * 1.3, s * r * .7, -r * 1.25); ctx.stroke();
        ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(s * r * .7, -r * 1.25, r * .09, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(s * r * .4, r * .93, r * .25, r * .13, 0, 0, 7); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .95, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(0, r * .35, r * .62, r * .45, 0, 0, 7); ctx.fill();
      const by = -r * .5;
      for (const s of [-1, 1]) {
        const ex = s * r * .36, ey = -r * .12, e = f[1];
        if (e === 3) { ctx.beginPath(); ctx.arc(ex, ey + r * .06, r * .16, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
        else {
          const er = r * (e === 1 ? .23 : .17);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex, ey + (e === 2 ? er * .4 : 0), er * (e === 1 ? .35 : .5), 0, 7); ctx.fill();
          if (e === 2) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ex, ey, er, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        }
        const b = f[0], yi = by + [0, -r * .13, r * .11, -r * .13][b], yo = by + [0, -r * .13, -r * .08, r * .05][b];
        ctx.beginPath(); ctx.moveTo(ex - s * r * .18, yi); ctx.quadraticCurveTo(ex, (yi + yo) / 2 - (b === 1 ? r * .07 : 0), ex + s * r * .18, yo); ctx.stroke();
      }
      const my = r * .42, m = f[2];
      ctx.beginPath();
      if (m === 0) { ctx.moveTo(-r * .2, my); ctx.lineTo(r * .2, my); ctx.stroke(); }
      else if (m === 1) { ctx.arc(0, my - r * .12, r * .3, Math.PI * .15, Math.PI * .85); ctx.stroke(); }
      else if (m === 2) { ctx.arc(0, my + r * .3, r * .3, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
      else if (m === 3) { ctx.fillStyle = '#7a2d3a'; ctx.ellipse(0, my + r * .04, r * .15, r * .2, 0, 0, 7); ctx.fill(); ctx.stroke(); }
      else {
        ctx.fillStyle = '#fff'; WE.art.rr(ctx, -r * .26, my - r * .08, r * .52, r * .2, r * .06); ctx.fill(); ctx.stroke();
        ctx.beginPath(); for (const k of [-1, 0, 1]) { ctx.moveTo(k * r * .13, my - r * .08); ctx.lineTo(k * r * .13, my + r * .12); } ctx.stroke();
      }
      ctx.restore();
    }
    function planet(ctx, t) {
      const g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#2b2f77'); g.addColorStop(1, '#7c6fd0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 26; i++) { const a = .4 + .6 * Math.abs(Math.sin(t + i)); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc((i * 137) % 1000, (i * 71) % 330, 2 + i % 3, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd9a8'; ctx.beginPath(); ctx.ellipse(500, 900, 900, 420, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#f5c58e'; for (const [x, y, r] of [[160, 545, 34], [820, 530, 46], [620, 575, 22]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * .35, 0, 0, 7); ctx.fill(); }
    }

    /* ---------- 0 · Caras ---------- */
    function change(k) {
      st.face[k] = (st.face[k] + 1) % NOPT[k]; st.changes++; api.sfx('tap'); st.pulse = 1;
      const r = read(st.face); if (r === st.last) return; st.last = r;
      if (r < 0) {
        if (st.made.size && st.changes > 4) api.discover('mezcla', '🧩', 'La cara da pistas', 'Una cara da pistas de lo que alguien siente, pero no lo dice todo. Para saberlo de verdad, lo mejor es preguntar.');
        return;
      }
      const first = !st.made.has(r); st.made.add(r); api.sfx(first ? 'good' : 'pop');
      if (r === st.goal) { let n = 0; while (st.made.has(st.goal) && n++ < 5) st.goal = (st.goal + 1) % 5; }
      const all = st.made.size === 5;
      api.say(EM[r].line + (all ? 'Ahora inventa caras nuevas. ¿Qué sentirá Pipo con cada una?' : EM[st.goal].ask));
      if (all) finish();
      if (all) api.discover('todas', '🌈', 'Cinco emociones', 'Alegría, tristeza, enojo, miedo y sorpresa. Ninguna es mala: cada una nos avisa algo importante.');
      else if (first) api.discover('caras', '🙂', 'La cara habla', 'Las cejas, los ojos y la boca cambian con lo que sentimos. Mirarlos ayuda a entender a los demás.');
    }

    /* ---------- 1 · Qué siente ---------- */
    const SC = [
      { icon: '🍦', text: 'A Pipo se le cayó su helado al suelo. ', common: [1, 2] },
      { icon: '🎁', text: 'Pipo recibió un regalo que no esperaba. ', common: [0, 4] },
      { icon: '🐕', text: 'Un perro grande le ladra a Pipo muy fuerte. ', common: [3, 4] },
      { icon: '🧸', text: 'Alguien le quitó su juguete a Pipo sin preguntar. ', common: [2, 1] },
      { icon: '🏫', text: 'Hoy Pipo va a un lugar nuevo donde no conoce a nadie. ', common: [3, 0] }
    ];
    function story() { st.picks.clear(); st.face = [0, 0, 0]; api.say(SC[st.sc].text + '¿Qué crees que siente?'); }
    function pick(i) {
      st.face = EM[i].face.slice(); st.pulse = 1; api.sfx('pop'); st.picks.add(i);
      const usual = SC[st.sc].common.includes(i);
      api.say((usual ? 'Muchos se sentirían así aquí. ' : 'También puede sentirse así. No todos sentimos lo mismo. ') + (st.picks.size === 1 ? '¿Podría sentir otra cosa también?' : ''));
      if (st.picks.size === 2) finish();
      if (st.picks.size >= 2) api.discover('dos', '🎭', 'Dos emociones a la vez', 'A veces sentimos dos emociones al mismo tiempo, como tristeza y enojo. Es normal.');
      else if (!usual) api.discover('distinto', '💛', 'Cada uno siente a su manera', 'Ante lo mismo, dos personas pueden sentir cosas distintas. Por eso sirve preguntar: ¿cómo te sientes?');
    }

    /* ---------- 2 · Respira ---------- */
    function breathe(dt) {
      st.air = Math.max(0, Math.min(1, st.air + (st.hold ? dt / 3 : -dt / 4)));
      if (st.air >= .97 && !st.full) { st.full = true; api.sfx('pop'); if (!st.done) api.say('Ahora suelta y sopla despacio.'); }
      if (st.air <= .03 && st.full) {
        st.full = false; if (st.done) return;
        st.breaths++; api.sfx('star');
        if (st.breaths < 3) api.say(st.breaths === 1 ? 'Una. Pipo se afloja un poco. Otra vez.' : 'Dos. Ya casi. Una más.');
        else {
          st.done = true; finish();
          api.discover('calma', '🎈', 'Respirar para calmarse', 'Respirar lento, soltando el aire despacio, ayuda al cuerpo a calmarse. El enojo no es malo: avisa que algo nos importa.', () =>
            api.ask('Pipo ya está tranquilo. ¿Qué puede hacer ahora?', [{ icon: '🗣️', label: 'Decir lo que siente', value: 0 }, { icon: '🤗', label: 'Pedir un abrazo', value: 1 }, { icon: '⏳', label: 'Esperar un ratito', value: 2 }])
              .then(() => { api.sfx('good'); api.say('Buena idea. Hay muchas formas de cuidar lo que sentimos.'); }));
        }
      }
      const calm = Math.min(1, (st.breaths + (st.full && !st.hold ? 1 - st.air : 0)) / 3);
      st.col = mix(HOT, BODY, st.done ? 1 : calm);
      st.face = st.done ? [0, 3, 1] : calm > .6 ? [0, 0, 0] : calm > .3 ? [2, 0, 0] : [2, 0, 4];
    }

    /* ---------- etapas ---------- */
    const SCHOOL = [
      { icon: '🙋', text: 'La profesora le pide a Pipo que hable delante de todos. ', common: [3, 0] },
      { icon: '⚽', text: 'En el recreo, nadie invitó a Pipo a jugar. ', common: [1, 2] },
      { icon: '🎨', text: 'Pipo terminó su dibujo y le quedó como quería. ', common: [0, 4] },
      { icon: '✂️', text: 'Alguien se coló en la fila delante de Pipo. ', common: [2, 4] }
    ];
    const BOTH = [
      { icon: '🚚', text: 'Pipo se muda a una casa nueva. Va a tener un cuarto para él, pero deja a su amigo. ', common: [0, 1] },
      { icon: '🎢', text: 'Pipo se sube por primera vez a un tobogán muy alto. ', common: [0, 3] },
      { icon: '🏗️', text: 'Alguien tumbó sin querer la torre que Pipo construyó con mucho trabajo. ', common: [1, 2] }
    ];
    const DO = [
      { icon: '🧱', em: 2, text: 'Pipo está enojado porque le quitaron un bloque. ¿Qué puede hacer? ', opts: [['🗣️', 'Pedirlo', 'Decir: lo estaba usando. Así el otro entiende lo que pasa.'], ['✊', 'Empujar', ''], ['🌬️', 'Respirar', 'Respirar primero ayuda a pensar qué decir.']] },
      { icon: '🌩️', em: 3, text: 'A Pipo le dan miedo los truenos. ¿Qué puede hacer? ', opts: [['🤗', 'Acompañarse', 'Estar cerca de alguien de confianza ayuda a sentirse seguro.'], ['📢', 'Gritarle', ''], ['🧸', 'Abrazar', 'Abrazar algo suave ayuda a calmar el cuerpo.']] },
      { icon: '🥅', em: 1, text: 'Pipo está triste porque su equipo perdió. ¿Qué puede hacer? ', opts: [['🗣️', 'Contarlo', 'Contar lo que siente hace que no lo cargue solo.'], ['💥', 'Romper', ''], ['⏳', 'Darse tiempo', 'La tristeza suele bajar con un rato y con compañía.']] }
    ];
    const HURT = [1, 1, 1];   // la opción del medio puede lastimar
    const STAGES = [['🙂', 'Pipo'], ['🏫', 'En la escuela'], ['🎭', 'Dos a la vez'], ['🤝', '¿Qué hago?']];
    let path = null, buttons = [], onward = null;
    const at = () => path ? path.at : 0;
    const list = () => [SC, SCHOOL, BOTH, DO][at()];
    const publish = () => { api.stage.dataset.e = JSON.stringify({ stage: at(), sc: st.sc, picks: [...st.picks], solved: st.solved }); };
    function finish() { if (at() || !path.isDone(0)) path.done(); onward.hidden = !path.more; }
    function scene0() {
      st.picks.clear(); st.locked = false; const a = at(), q = list()[st.sc];
      st.face = a === 3 ? EM[q.em].face.slice() : [0, 0, 0];
      api.say(q.text + (a === 1 ? '¿Qué crees que siente?' : a === 2 ? 'Elige dos cosas que puede sentir.' : ''), true);
      if (a === 3) actions();
      publish();
    }
    function solved() { st.solved++; if (st.solved >= list().length) finish(); publish(); }
    function pickStage(i) {
      const a = at(), q = list()[st.sc];
      st.face = EM[i].face.slice(); st.pulse = 1; api.sfx('pop');
      const fresh = !st.picks.has(i); st.picks.add(i);
      if (a === 1) {
        api.say(q.common.includes(i) ? 'Muchos se sentirían así en la escuela.' : 'También puede sentirse así. No todos sentimos lo mismo.');
        if (st.picks.size === 1) { solved(); api.after(900, () => api.discover('escuela', '🏫', 'En la escuela también', 'En la escuela pasan cosas que se sienten fuerte. Se le puede contar a un adulto de confianza.')); }
      } else {
        if (!fresh || st.locked) return publish();
        if (st.picks.size === 1) api.say('Esa es una. ¿Y qué más puede sentir a la vez?');
        else { st.locked = true; api.sfx('good'); api.say(q.common.every(c => st.picks.has(c)) ? 'Las dos al mismo tiempo. Muchos se sentirían así.' : 'Las dos al mismo tiempo. Cada uno lo siente a su manera.'); solved(); api.after(900, () => api.discover('ambas', '💞', 'Caben dos a la vez', 'Se puede estar contento y triste, o contento y con miedo, por lo mismo.')); }
      }
      publish();
    }
    function act(k) {
      const q = DO[st.sc], o = q.opts[k]; if (st.locked) return;
      if (HURT[k] && k === 1) { api.sfx('oops'); st.face = EM[1].face.slice(); st.pulse = 1; return api.say('Eso puede lastimar a alguien. Lo que siente está bien; busquemos otra forma.'); }
      st.locked = true; st.face = [0, 3, 1]; st.pulse = 1; api.sfx('good'); api.say(o[2]); solved();
      api.after(1500, () => api.discover('hacer', '🤝', 'Sentir y hacer', 'Todas las emociones se pueden sentir. Lo que se hace con ellas se puede elegir, cuidando a los demás.'));
    }
    const put = list_ => { buttons.forEach(b => b.remove()); buttons = list_; onward.before(...list_); };
    const other = () => api.button('➡️', 'Otra', () => { st.sc = (st.sc + 1) % list().length; api.sfx('tap'); at() ? scene0() : story(); }, 'go');
    function actions() { put([...DO[st.sc].opts.map((o, k) => api.button(o[0], o[1], () => act(k))), other()]); }
    function build() {
      const a = at(); st.sc = 0; st.solved = 0; st.picks.clear(); st.face = [0, 0, 0]; st.col = mix(BODY, BODY, 0); st.hold = false; onward.hidden = true;
      if (a === 1 || a === 2) { put([...EM.map((e, i) => api.button(e.icon, e.name, () => pickStage(i))), other()]); return scene0(); }
      if (a === 3) return scene0();
      publish();
      if (L === 0) { put([api.button('〰️', 'Cejas', () => change(0)), api.button('👀', 'Ojos', () => change(1)), api.button('👄', 'Boca', () => change(2))]); api.say('Este es Pipo. Toca sus cejas, sus ojos o su boca para cambiar su cara. ' + EM[0].ask); }
      else if (L === 1) { put([...EM.map((e, i) => api.button(e.icon, e.name, () => pick(i))), other()]); story(); }
      else { put([]); st.air = 0; st.full = false; st.breaths = 0; st.done = false; st.face = [2, 0, 4]; api.say('Pipo está muy enojado. Su cuerpo está caliente y apretado. Ayúdalo a respirar: mantén el dedo en el globo para llenarlo de aire.'); }
    }
    onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    path = api.path(STAGES, () => build());
    api.controls.append(path.button, onward);

    const PY = 320, mode = () => at() ? 1 : L, PX = () => [500, 640, 330][mode()], PR = () => mode() === 0 ? 170 : 140;
    const scene = api.scene({
      label: 'Pipo, una criatura redonda, y lo que le pasa. Su cara cambia al tocarla o al usar los botones; el globo se infla al mantener el dedo',
      down(x, y) {
        if (mode() === 2) { st.hold = true; return; }
        const r = PR(); if (mode() !== 0 || Math.abs(x - PX()) > r * 1.2 || Math.abs(y - PY) > r * 1.3) return;
        change(y < PY - r * .33 ? 0 : y < PY + r * .2 ? 1 : 2);
      },
      up() { st.hold = false; },
      draw(ctx, t, dt) {
        planet(ctx, t);
        if (mode() === 2) breathe(dt);
        st.pulse = Math.max(0, st.pulse - dt * 3);
        const shake = mode() === 2 && !st.done && st.breaths === 0 && !st.hold ? Math.sin(t * 40) * 3 : 0;
        if (mode() === 1) {
          const SC_ = list(); ctx.font = '150px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(SC_[st.sc].icon, 290, 330 + Math.sin(t * 1.5) * 6);
          if (at() === 2) { ctx.font = '72px serif'; [...st.picks].slice(0, 2).forEach((i, k) => ctx.fillText(EM[i].icon, 590 + k * 100, 70)); }
          SC_.forEach((s, i) => { ctx.fillStyle = i === st.sc ? '#ffc93c' : 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(440 + i * 30, 560, 8, 0, 7); ctx.fill(); });
        }
        if (mode() === 2) {
          const r = 50 + st.air * 110, bx = 700, by = 330 - r;
          ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx, by + r); ctx.quadraticCurveTo(bx + 20, 420, bx - 5, 500); ctx.stroke();
          ctx.fillStyle = '#ff8fb1'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(bx, by, r * .9, r, 0, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(bx - r * .35, by - r * .4, r * .16, r * .26, -.5, 0, 7); ctx.fill();
          for (let i = 0; i < 3; i++) { ctx.fillStyle = i < st.breaths ? '#ffc93c' : 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(660 + i * 40, 560, 12, 0, 7); ctx.fill(); ctx.stroke(); }
          if (!st.done) { ctx.fillStyle = '#fff'; ctx.font = '700 30px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(st.hold ? 'Toma aire…' : st.full ? 'Sopla despacio…' : 'Mantén el dedo aquí', 700, 50); }
        }
        pipo(ctx, PX() + shake, PY, PR() * (1 + st.pulse * .04 + (mode() === 2 ? st.air * .06 : 0)), st.face, st.col, t);
      }
    });

    build();
    return { destroy() { scene.destroy(); } };
  }
});
