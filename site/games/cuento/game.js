/* Silly Story — inglés con el método TPRS (cuento co-creado + preguntas en círculo + relectura), adaptado a 5 años y sin micrófono.
   1) El significado lo dan los dibujos: cada opción es una imagen y, al elegirla, la escena cambia mientras Pocket dice la frase.
   2) «Preguntar un cuento»: Pocket pregunta, el niño decide; después Pocket vuelve a preguntar (sí/no) para que la misma frase se oiga varias veces.
   3) Relectura: el cuento que armó se vuelve a oír completo, con la frase escrita.
   Equivocarse en una pregunta no resta nada: Pocket simplemente repite cómo es. Pocket solo habla inglés; Chispa presenta en español una vez.
   Camino de etapas: el cuento de siempre · amigos y lugares nuevos · ayer (pasado simple: was, went, saw, had).
   Niveles: Easy (is, has, wants) · Medium (goes to, sees, can, eats) · Hard (pasado: went, found, wanted… because / but). */
WE.register('cuento', {
  mount(api) {
    const L = api.level, A = api.art, INK = '#16264a';
    /*EN*/
    const WHO = [
      { e: '🐱', a: 'A cat!', s: 'The cat', is: 'Is the cat', does: 'Does the cat', can: 'Can the cat', did: 'Did the cat' },
      { e: '🐲', a: 'A dragon!', s: 'The dragon', is: 'Is the dragon', does: 'Does the dragon', can: 'Can the dragon', did: 'Did the dragon' },
      { e: '🤖', a: 'A robot!', s: 'The robot', is: 'Is the robot', does: 'Does the robot', can: 'Can the robot', did: 'Did the robot' }
    ];
    const HI = 'Hi! I am Pocket.', ASKWHO = 'Who is in the story?', YES = 'Yes!', NO = 'No!', END = 'The end!', GREAT = 'Great story!';
    const FRAMES = [
      [ // Easy
        [{ q: ['is', 'big or small?'], kind: 'size', o: [{ t: 'is big.', q: 'big?', set: { size: 1.5 } }, { t: 'is small.', q: 'small?', set: { size: .6 } }] },
          { q: ['does', 'want pizza, a hat or a ball?'], o: [{ e: '🍕', t: 'wants pizza.', q: 'want pizza?', t2: 'has pizza!', set: { wish: '🍕' } }, { e: '🎩', t: 'wants a hat.', q: 'want a hat?', t2: 'has a hat!', set: { wish: '🎩' } }, { e: '⚽', t: 'wants a ball.', q: 'want a ball?', t2: 'has a ball!', set: { wish: '⚽' } }] },
          { recap: 1 }, { fix: 'is happy!', set: { feel: '😀' } }],
        [{ q: ['is', 'red, blue or green?'], kind: 'color', o: [{ t: 'is red.', q: 'red?', set: { col: '#e63946' } }, { t: 'is blue.', q: 'blue?', set: { col: '#3aa0e8' } }, { t: 'is green.', q: 'green?', set: { col: '#2fbf71' } }] },
          { q: ['does', 'have a car, a balloon or a book?'], o: [{ e: '🚗', t: 'has a car.', q: 'have a car?', set: { prop: '🚗' } }, { e: '🎈', t: 'has a balloon.', q: 'have a balloon?', set: { prop: '🎈' } }, { e: '📚', t: 'has a book.', q: 'have a book?', set: { prop: '📚' } }] },
          { q: ['is', 'happy or sad?'], o: [{ e: '😀', t: 'is happy.', q: 'happy?', set: { feel: '😀' } }, { e: '😢', t: 'is sad.', q: 'sad?', set: { feel: '😢' } }] }]
      ],
      [ // Medium
        [{ q: ['does', 'go to the moon, the beach or the park?'], o: [{ e: '🌙', t: 'goes to the moon.', q: 'go to the moon?', set: { place: 0 } }, { e: '🏖️', t: 'goes to the beach.', q: 'go to the beach?', set: { place: 1 } }, { e: '🌳', t: 'goes to the park.', q: 'go to the park?', set: { place: 2 } }] },
          { q: ['does', 'see a star, a fish or a flower?'], o: [{ e: '⭐', t: 'sees a star.', q: 'see a star?', set: { prop: '⭐' } }, { e: '🐟', t: 'sees a fish.', q: 'see a fish?', set: { prop: '🐟' } }, { e: '🌸', t: 'sees a flower.', q: 'see a flower?', set: { prop: '🌸' } }] },
          { q: ['does', 'run, jump or dance?'], o: [{ e: '🏃', t: 'runs.', q: 'run?', set: { act: 1 } }, { e: '🦘', t: 'jumps.', q: 'jump?', set: { act: 2 } }, { e: '💃', t: 'dances.', q: 'dance?', set: { act: 3 } }] }],
        [{ q: ['can', 'fly, swim or sing?'], o: [{ e: '✈️', t: 'can fly.', q: 'fly?', set: { act: 4 } }, { e: '🏊', t: 'can swim.', q: 'swim?', set: { place: 1, act: 1 } }, { e: '🎤', t: 'can sing.', q: 'sing?', set: { prop: '🎵', act: 3 } }] },
          { q: ['does', 'eat an apple, a cookie or a banana?'], o: [{ e: '🍎', t: 'eats an apple.', q: 'eat an apple?', set: { wish: '🍎' } }, { e: '🍪', t: 'eats a cookie.', q: 'eat a cookie?', set: { wish: '🍪' } }, { e: '🍌', t: 'eats a banana.', q: 'eat a banana?', set: { wish: '🍌' } }] },
          { q: ['does', 'like it?'], o: [{ e: '😋', t: 'likes it.', q: 'like it?', set: { feel: '😋' } }, { e: '🤢', t: 'does not like it.', set: { feel: '🤢' } }] }]
      ],
      [ // Hard
        [{ q: ['did', 'feel sad, hungry or bored?'], o: [{ e: '😢', t: 'felt sad.', q: 'feel sad?', set: { feel: '😢' } }, { e: '🍽️', t: 'felt hungry.', q: 'feel hungry?', set: { feel: '🍽️' } }, { e: '🥱', t: 'felt bored.', q: 'feel bored?', set: { feel: '🥱' } }] },
          { q: ['did', 'go to the moon, the beach or the park?'], o: [{ e: '🌙', t: 'went to the moon.', q: 'go to the moon?', set: { place: 0 } }, { e: '🏖️', t: 'went to the beach.', q: 'go to the beach?', set: { place: 1 } }, { e: '🌳', t: 'went to the park.', q: 'go to the park?', set: { place: 2 } }] },
          { q: ['did', 'find a friend, a treasure or a cake?'], o: [{ e: '🧸', t: 'found a friend.', q: 'find a friend?', t2: 'was happy because it found a friend.', set: { prop: '🧸' } }, { e: '💎', t: 'found a treasure.', q: 'find a treasure?', t2: 'was happy because it found a treasure.', set: { prop: '💎' } }, { e: '🎂', t: 'found a cake.', q: 'find a cake?', t2: 'was happy because it found a cake.', set: { prop: '🎂' } }] },
          { recap: 2, set: { feel: '😀' } }],
        [{ q: ['did', 'want a bike, a kite or a drum?'], o: [{ e: '🚲', t: 'wanted a bike.', q: 'want a bike?', set: { wish: '🚲' } }, { e: '🪁', t: 'wanted a kite.', q: 'want a kite?', set: { wish: '🪁' } }, { e: '🥁', t: 'wanted a drum.', q: 'want a drum?', set: { wish: '🥁' } }] },
          { fix: 'had no money.', set: { feel: '😢' } },
          { q: ['did', 'make it, borrow it or ask for help?'], o: [{ e: '🔨', t: 'made it.', q: 'make it?', set: { got: 1 } }, { e: '🤝', t: 'borrowed it.', q: 'borrow it?', set: { got: 1 } }, { e: '🙋', t: 'asked for help.', q: 'ask for help?', set: { got: 1 } }] },
          { fix: 'was very happy!', set: { feel: '😀' } }]
      ]
    ];
    /* etapas: personajes nuevos y un cuento en presente y otro en pasado */
    const WHO2 = [
      { e: '🦖', a: 'A dinosaur!', s: 'The dinosaur', is: 'Is the dinosaur', does: 'Does the dinosaur', did: 'Did the dinosaur', was: 'Was the dinosaur' },
      { e: '🐧', a: 'A penguin!', s: 'The penguin', is: 'Is the penguin', does: 'Does the penguin', did: 'Did the penguin', was: 'Was the penguin' },
      { e: '👾', a: 'A monster!', s: 'The monster', is: 'Is the monster', does: 'Does the monster', did: 'Did the monster', was: 'Was the monster' }
    ];
    const EXTRA = [
      [{ q: ['does', 'go to the castle, the forest or the snow?'], o: [{ e: '🏰', t: 'goes to the castle.', q: 'go to the castle?', set: { place: 3 } }, { e: '🌲', t: 'goes to the forest.', q: 'go to the forest?', set: { place: 4 } }, { e: '⛄', t: 'goes to the snow.', q: 'go to the snow?', set: { place: 5 } }] },
        { q: ['is', 'purple, orange or pink?'], kind: 'color', o: [{ t: 'is purple.', q: 'purple?', set: { col: '#8338ec' } }, { t: 'is orange.', q: 'orange?', set: { col: '#ff7a00' } }, { t: 'is pink.', q: 'pink?', set: { col: '#ff5d8f' } }] },
        { q: ['does', 'have a drum, a flag or a crown?'], o: [{ e: '🥁', t: 'has a drum.', q: 'have a drum?', set: { prop: '🥁' } }, { e: '🚩', t: 'has a flag.', q: 'have a flag?', set: { prop: '🚩' } }, { e: '👑', t: 'has a crown.', q: 'have a crown?', set: { prop: '👑' } }] },
        { fix: 'is happy!', set: { feel: '😀' } }],
      [{ q: ['was', 'big or small?'], kind: 'size', o: [{ t: 'was big.', q: 'big?', set: { size: 1.5 } }, { t: 'was small.', q: 'small?', set: { size: .6 } }] },
        { q: ['did', 'go to the castle, the forest or the snow?'], o: [{ e: '🏰', t: 'went to the castle.', q: 'go to the castle?', set: { place: 3 } }, { e: '🌲', t: 'went to the forest.', q: 'go to the forest?', set: { place: 4 } }, { e: '⛄', t: 'went to the snow.', q: 'go to the snow?', set: { place: 5 } }] },
        { q: ['did', 'see a horse, an owl or a whale?'], o: [{ e: '🐴', t: 'saw a horse.', q: 'see a horse?', set: { prop: '🐴' } }, { e: '🦉', t: 'saw an owl.', q: 'see an owl?', set: { prop: '🦉' } }, { e: '🐳', t: 'saw a whale.', q: 'see a whale?', set: { prop: '🐳' } }] },
        { fix: 'was happy!', set: { feel: '😀' } }]
    ];
    /*NE*/
    const PLACES = [['#10143c', '#3b2f7a', '#b9bfd0', '🌙'], ['#8fd3ff', '#d9f2ff', '#f2d28a', '🏖️'], ['#8fd3ff', '#d9f2ff', '#7cc46a', '🌳'],
      ['#ffd6a5', '#fff1dc', '#9bbf6a', '🏰'], ['#a8e6cf', '#e3f7ee', '#4f9d5d', '🌲'], ['#b8d8f8', '#eaf4ff', '#f4f8ff', '⛄']];
    const STAGES = [['📖', 'Pocket'], ['🦖', 'Amigos nuevos'], ['⏳', 'Ayer']];
    const path = api.path(STAGES, () => api.setLevel(L)), at = path.at;
    const count = api.mark(), frame = at ? EXTRA[at - 1] : FRAMES[L][count % 2], CAST = at ? WHO2 : WHO;
    const st = { who: null, sc: { size: 1, col: null, place: -1, prop: null, wish: null, feel: null, act: 0, got: 0 }, cards: null, pick: null, pages: [], page: -1, right: 0, asked: 0, phase: 'play', pop: 0 };
    const pocket = new Image(); pocket.src = 'data:image/svg+xml,' + encodeURIComponent(WE.pocketSVG);
    const wait = ms => new Promise(r => api.after(ms, r)), dur = t => 1100 + t.length * 85;
    const tell = async t => { api.say(t); await wait(dur(t)); };
    /* tarjetas grandes en la escena; devuelve el índice elegido */
    const choose = cards => new Promise(r => { st.cards = cards; api.stage.dataset.n = cards.length; st.pick = i => { st.cards = null; api.stage.dataset.n = 0; api.sfx('pop'); r(i); }; });
    const apply = set => { if (!set) return; Object.assign(st.sc, set); if (set.got) { st.sc.prop = st.sc.wish; st.sc.wish = null; } st.pop = .35; };
    const snap = text => st.pages.push({ text, sc: Object.assign({}, st.sc) });

    async function run() {
      if (!count && L === 0) await tell('¡Te presento a Pocket! Solo habla inglés. Mira los dibujos y toca el que tú quieras.');
      await tell(HI);
      api.say(ASKWHO); const w = CAST[await choose(CAST.map(x => ({ e: x.e })))]; st.who = w; st.pop = .35; await tell(w.a); snap(w.a);
      for (const step of frame) {
        if (step.fix) { apply(step.set); const t = w.s + ' ' + step.fix; snap(t); await tell(t); continue; }
        if (step.recap != null) { const c = frame[step.recap].o[st.ans[step.recap]]; apply({ got: 1 }); apply(step.set); const t = w.s + ' ' + c.t2; snap(t); await tell(t); continue; }
        api.say(w[step.q[0]] + ' ' + step.q[1]);
        const i = await choose(step.o.map(o => ({ e: o.e, kind: step.kind, set: o.set }))), c = step.o[i]; (st.ans = st.ans || [])[frame.indexOf(step)] = i;
        apply(c.set); const t = w.s + ' ' + c.t; snap(t); await tell(t);
        /* pregunta en círculo: sí o no sobre lo mismo. Sea cual sea la respuesta, Pocket repite cómo es */
        const qs = step.o.filter(o => o.q), x = qs[Math.floor(Math.random() * qs.length)], truth = x === c;
        api.say(w[step.q[0]] + ' ' + x.q); const yes = (await choose([{ e: '👍', label: 'Yes' }, { e: '👎', label: 'No' }])) === 0;
        st.asked++; if (yes === truth) { st.right++; api.sfx('star'); }
        await tell((truth ? YES : NO) + ' ' + t);
      }
      await tell(END); st.phase = 'done'; api.sfx('good'); const n = api.best(count + 1) + 1; api.friend();
      api.say('¡Armaste un cuento en inglés! Toca el libro para oírlo completo.'); read.hidden = false; again.hidden = false; done.hidden = false;
      if (at || !path.isDone(0)) path.done(); onward.hidden = !path.more;
      st.after = () => {
        if (at === 1) return api.discover('amigos', '🦖', 'Personajes nuevos', 'Con las mismas palabras, goes, is y has, se puede contar de quien sea y en cualquier lugar.');
        if (at === 2) return api.discover('pasado', '🕰️', 'Lo que pasó ayer', 'Para contar lo que ya pasó, el inglés cambia algunas palabras: is se vuelve was, goes se vuelve went.');
        api.discover('primer', '📖', 'Tu primer cuento en inglés', 'Armaste un cuento entero en inglés con Pocket. Ahora cuéntaselo a alguien de tu casa.', () => {
          const a = () => st.right === st.asked ? api.discover('oido', '👂', 'Buen oído', 'Entendiste todas las preguntas de Pocket. Escuchar muchas veces es como se aprende un idioma.', b) : b();
          const b = () => n >= 3 ? api.discover('tres', '🎭', 'Cuentacuentos', 'Ya armaste tres cuentos distintos con las mismas palabras. Cambiar un detalle cambia todo el cuento.', c) : c();
          const c = () => L === 1 ? api.discover('viaje', '🧳', 'Cuentos que viajan', 'Con goes to, sees y can, tus personajes ya pueden ir a lugares y hacer cosas.', d) : d();
          const d = () => { if (L === 2) api.discover('ayer', '⏳', 'Cuentos de ayer', 'En inglés, lo que ya pasó se dice distinto: went, found, wanted.'); else if (n >= 2 && n % 2 === 0) api.say('¡Ya puedes probar el siguiente nivel! Toca Otro cuento.'); };
          a();
        });
      };
      api.after(1200, () => { if (st.page < 0) { st.after(); st.after = null; } });
    }
    /* relectura: el cuento completo, página por página */
    async function book() {
      if (st.page >= 0) return; api.sfx('pop');
      for (let i = 0; i < st.pages.length; i++) { st.page = i; st.pop = .35; await tell(st.pages[i].text); }
      await tell(GREAT); st.page = -1; if (st.after) { st.after(); st.after = null; }
    }

    const tint = document.createElement('canvas'); tint.width = tint.height = 220;
    function emoji(ctx, e, x, y, size, col) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (!col) { ctx.font = size + 'px system-ui, sans-serif'; ctx.fillText(e, x, y); ctx.textBaseline = 'alphabetic'; return; }
      const c = tint.getContext('2d'); c.clearRect(0, 0, 220, 220); c.globalCompositeOperation = 'source-over'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '170px system-ui, sans-serif'; c.fillText(e, 110, 118);
      c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .62; c.fillStyle = col; c.fillRect(0, 0, 220, 220); c.globalAlpha = 1;
      const k = size / 170; ctx.drawImage(tint, x - 110 * k, y - 118 * k, 220 * k, 220 * k); ctx.textBaseline = 'alphabetic';
    }
    function scene(ctx, sc, t) {
      const p = PLACES[sc.place] || ['#ffe9c2', '#fff6e0', '#f2c98f', ''];
      const g = ctx.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, p[0]); g.addColorStop(1, p[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600); ctx.fillStyle = p[2]; ctx.fillRect(0, 380, 1000, 220);
      if (p[3]) emoji(ctx, p[3], 820, 130, 150);
      if (!st.who) return;
      const bob = sc.act === 2 ? -Math.abs(Math.sin(t * 5)) * 70 : sc.act === 4 ? -120 + Math.sin(t * 2) * 20 : 0, sway = sc.act === 3 ? Math.sin(t * 6) * 26 : sc.act === 1 ? Math.sin(t * 3) * 120 : 0;
      const k = sc.size * (1 + st.pop), x = 500 + sway, y = 330 + bob - (sc.size - 1) * 40;
      emoji(ctx, st.who.e, x, y, 170 * k, sc.col);
      if (sc.prop) emoji(ctx, sc.prop, x + 150 * Math.max(.8, sc.size), y + 30, 96);
      if (sc.wish) { ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 150, y - 130, 62, 0, 7); ctx.fill(); ctx.stroke(); for (const [dx, dy, r] of [[86, -70, 14], [62, -44, 8]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); ctx.stroke(); } emoji(ctx, sc.wish, x + 150, y - 128, 72); }
      if (sc.feel) emoji(ctx, sc.feel, x - 140 * Math.max(.8, sc.size), y - 90, 76);
    }

    const read = api.button('📖', 'Leer', book, 'go'), again = api.button('🔁', 'Otro cuento', () => { api.sfx('tap'); api.setLevel(L < 2 && count + 1 >= 2 && (count + 1) % 2 === 0 ? L + 1 : L); }), done = api.button('🏠', 'Terminar', () => api.home());
    const onward = api.button('▶', 'Siguiente parada', () => { api.sfx('tap'); path.next(); }, 'go');
    read.hidden = again.hidden = done.hidden = onward.hidden = true; api.controls.append(path.button, read, again, onward, done);
    const cx = (i, n) => 500 + (i - (n - 1) / 2) * 250;
    const sceneObj = api.scene({
      label: 'Pocket, un amigo morado, arma un cuento contigo. Toca el dibujo que quieras para decidir qué pasa',
      down(x, y) { if (!st.cards || y < 400) return; const n = st.cards.length; for (let i = 0; i < n; i++) if (Math.abs(x - cx(i, n)) < 115) return st.pick(i); },
      draw(ctx, t, dt) {
        st.pop = Math.max(0, st.pop - dt);
        scene(ctx, st.page >= 0 ? st.pages[st.page].sc : st.sc, t);
        if (pocket.complete && pocket.naturalWidth) ctx.drawImage(pocket, 30, 250 + Math.sin(t * 2.5) * 6, 150, 150);
        if (st.page >= 0) { ctx.fillStyle = 'rgba(255,255,255,.92)'; A.rr(ctx, 200, 500, 600, 70, 20); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(st.pages[st.page].text, 500, 546); }
        if (st.cards) {
          const n = st.cards.length;
          st.cards.forEach((c, i) => {
            const x = cx(i, n); ctx.fillStyle = '#fff'; A.rr(ctx, x - 105, 420, 210, 160, 24); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
            if (c.kind === 'size') emoji(ctx, st.who.e, x, 500, 80 * c.set.size);
            else if (c.kind === 'color') { ctx.fillStyle = c.set.col; ctx.beginPath(); ctx.arc(x, 500, 52, 0, 7); ctx.fill(); ctx.stroke(); }
            else emoji(ctx, c.e, x, c.label ? 485 : 500, c.label ? 80 : 100);
            if (c.label) { ctx.font = '800 28px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(c.label, x, 562); }
          });
        }
      }
    });
    run();
    return { destroy() { sceneObj.destroy(); } };
  }
});
